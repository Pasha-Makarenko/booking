import { readFileSync } from "node:fs"

const file = process.argv[2]
const top = Number(process.argv[3] ?? 12)
if (!file) {
  console.error(
    "usage: node scripts/profile-report.mjs <file.cpuprofile> [top]"
  )
  process.exit(1)
}

const profile = JSON.parse(readFileSync(file, "utf8"))
const nodes = new Map(profile.nodes.map(n => [n.id, n]))
const self = new Map()

for (let i = 0; i < profile.samples.length; i++) {
  const id = profile.samples[i]
  self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0))
}

const byFunction = new Map()
let total = 0
for (const [id, micros] of self) {
  const { callFrame } = nodes.get(id)
  const name = callFrame.functionName || "(anonymous)"
  if (name === "(idle)") continue
  const where = callFrame.url
    ? `${callFrame.url.replace(/^.*node_modules\//, "").replace(/^file:\/\//, "")}:${callFrame.lineNumber + 1}`
    : ""
  const key = `${name} ${where}`.trim()
  byFunction.set(key, (byFunction.get(key) ?? 0) + micros)
  total += micros
}

const rows = [...byFunction].sort((a, b) => b[1] - a[1]).slice(0, top)

console.log(`busy cpu time: ${(total / 1000).toFixed(0)} ms`)
for (const [key, micros] of rows) {
  const share = ((micros / total) * 100).toFixed(1).padStart(5)
  console.log(`${share}%  ${(micros / 1000).toFixed(0).padStart(7)} ms  ${key}`)
}

const scrypt = [...byFunction]
  .filter(([key]) => /scrypt/i.test(key))
  .reduce((sum, [, micros]) => sum + micros, 0)
const share = ((scrypt / total) * 100).toFixed(1)
console.log(`\nscrypt: ${share}% busy time, ${(scrypt / 1000).toFixed(0)} ms`)
