import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { performance } from "node:perf_hooks"
import { setTimeout as sleep } from "node:timers/promises"

const env = (name, fallback) => process.env[name] ?? fallback
const BASE_URL = env("BASE_URL", "http://localhost:3000")
const DURATION = Number(env("DURATION", "20")) * 1000
const WARMUP = Number(env("WARMUP", "3")) * 1000
const CONCURRENCY = Number(env("CONCURRENCY", "32"))
const RUNS = Number(env("RUNS", "3"))
const USERS = Number(env("USERS", "40"))
const PASSWORD = env("LOAD_PASSWORD", "Passw0rd!x")
const SERVER_PID = env("PID", "")
const OUT = env("OUT", "reports/load/result.json")

const API = `${BASE_URL}/api/v1`

const MIX = [
  ["resources", 40],
  ["resources-window", 10],
  ["bookings", 25],
  ["booking-write", 10],
  ["me", 8],
  ["login", 7]
]

const pick = () => {
  let n = Math.random() * 100
  for (const [name, weight] of MIX) {
    n -= weight
    if (n < 0) return name
  }
  return MIX[0][0]
}

const request = async (method, path, { cookie, body } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(body ? { "content-type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  return { status: res.status, text, headers: res.headers }
}

const sidFrom = headers => {
  const raw = headers.getSetCookie?.() ?? []
  const sid = raw.find(c => c.startsWith("sid="))
  return sid ? sid.split(";")[0] : null
}

const login = async n => {
  const res = await request("POST", "/auth/login", {
    body: { email: `load-${n}@example.com`, password: PASSWORD }
  })
  if (res.status !== 200) {
    throw new Error(
      `login load-${n} дав ${res.status}, чи засіяні дані: make load-seed`
    )
  }
  return sidFrom(res.headers)
}

const quantile = (sorted, q) =>
  sorted.length === 0
    ? 0
    : sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]

const summarize = (samples, seconds) => {
  const sorted = [...samples].sort((a, b) => a - b)
  return {
    count: sorted.length,
    rps: Number((sorted.length / seconds).toFixed(1)),
    p50: Number(quantile(sorted, 0.5).toFixed(1)),
    p95: Number(quantile(sorted, 0.95).toFixed(1)),
    p99: Number(quantile(sorted, 0.99).toFixed(1)),
    max: Number((sorted.at(-1) ?? 0).toFixed(1))
  }
}

const readProc = pid => {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, "utf8")
      .split(") ")[1]
      .split(" ")
    const ticks = Number(stat[11]) + Number(stat[12])
    const status = readFileSync(`/proc/${pid}/status`, "utf8")
    const rss = Number(/VmRSS:\s+(\d+)/.exec(status)?.[1] ?? 0) / 1024
    return { cpuMs: (ticks / 100) * 1000, rssMb: rss }
  } catch {
    return null
  }
}

const sessions = []
const resourceIds = []

const scenarios = {
  resources: s =>
    request(
      "GET",
      `/resources?take=20&offset=${Math.floor(Math.random() * 1000)}`,
      s
    ),
  "resources-window": s => {
    const day = 1 + Math.floor(Math.random() * 300)
    const start = new Date(Date.UTC(2031, 0, 1) + day * 86400000).toISOString()
    const end = new Date(Date.parse(start) + 3600000).toISOString()
    return request(
      "GET",
      `/resources?startDate=${start}&endDate=${end}&onlyAvailable=true&take=20`,
      s
    )
  },
  bookings: s =>
    request(
      "GET",
      `/bookings?take=20&offset=${Math.floor(Math.random() * 20)}`,
      s
    ),
  me: s => request("GET", "/auth/me", s),
  login: async s =>
    request("POST", "/auth/login", {
      body: { email: `load-${s.n}@example.com`, password: PASSWORD }
    }),
  "booking-write": async s => {
    const resourceId =
      resourceIds[Math.floor(Math.random() * resourceIds.length)]
    const hour = Math.floor(Math.random() * 24 * 365 * 5)
    const startDate = new Date(Date.UTC(2040, 0, 1) + hour * 3600000)
    const endDate = new Date(startDate.getTime() + 3600000)
    const created = await request("POST", "/bookings", {
      ...s,
      body: {
        resourceId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      }
    })
    if (created.status === 201) {
      await request(
        "DELETE",
        `/bookings/${created.text.replaceAll('"', "")}`,
        s
      )
    }
    return created
  }
}

const runOnce = async index => {
  const samples = new Map(MIX.map(([name]) => [name, []]))
  const all = []
  const statuses = new Map()
  const startProc = SERVER_PID ? readProc(SERVER_PID) : null
  const t0 = performance.now()
  let measureFrom = t0 + WARMUP
  const stopAt = t0 + WARMUP + DURATION
  let rssMax = startProc?.rssMb ?? 0

  const sampler = SERVER_PID
    ? setInterval(() => {
        const p = readProc(SERVER_PID)
        if (p) rssMax = Math.max(rssMax, p.rssMb)
      }, 500)
    : null

  let cpuAtMeasure = null
  const mark = setTimeout(() => {
    cpuAtMeasure = SERVER_PID ? readProc(SERVER_PID) : null
    measureFrom = performance.now()
  }, WARMUP)

  const worker = async w => {
    while (performance.now() < stopAt) {
      const name = pick()
      const session =
        sessions[(w * 7 + Math.floor(Math.random() * 1000)) % sessions.length]
      const begin = performance.now()
      let status = 0
      try {
        status = (await scenarios[name](session)).status
      } catch {
        status = -1
      }
      const took = performance.now() - begin
      if (begin >= measureFrom) {
        samples.get(name).push(took)
        all.push(took)
        const key = `${name}:${status}`
        statuses.set(key, (statuses.get(key) ?? 0) + 1)
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, (_, w) => worker(w)))
  clearTimeout(mark)
  if (sampler) clearInterval(sampler)

  const seconds = (performance.now() - measureFrom) / 1000
  const endProc = SERVER_PID ? readProc(SERVER_PID) : null
  const cpu =
    cpuAtMeasure && endProc
      ? Number(
          (
            ((endProc.cpuMs - cpuAtMeasure.cpuMs) / 1000 / seconds) *
            100
          ).toFixed(0)
        )
      : null

  const bad = [...statuses].filter(([key]) => {
    const code = Number(key.split(":")[1])
    return code >= 500 || code < 0
  })

  return {
    run: index + 1,
    seconds: Number(seconds.toFixed(1)),
    overall: summarize(all, seconds),
    perScenario: Object.fromEntries(
      [...samples].map(([name, list]) => [name, summarize(list, seconds)])
    ),
    cpuPercentOfOneCore: cpu,
    rssMaxMb: Number(rssMax.toFixed(0)),
    serverErrors: bad.reduce((sum, [, n]) => sum + n, 0)
  }
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const main = async () => {
  const health = await request("GET", "/resources?take=1")
  if (health.status !== 200)
    throw new Error(`сервер не відповідає: ${health.status}`)

  const list = await request("GET", "/resources?take=100&search=Load")
  for (const item of JSON.parse(list.text).resources)
    resourceIds.push(item.resourceId)
  if (resourceIds.length === 0)
    throw new Error("немає load ресурсів, спершу make load-seed")

  for (let n = 1; n <= USERS; n++) {
    sessions.push({ n, cookie: await login(n) })
  }

  const version = await fetch(`${BASE_URL}/version`).then(r => r.text())
  const runs = []
  for (let i = 0; i < RUNS; i++) {
    const result = await runOnce(i)
    runs.push(result)
    const o = result.overall
    console.log(
      `run ${result.run}: ${o.rps} rps, p50 ${o.p50} p95 ${o.p95} p99 ${o.p99} ms, ` +
        `cpu ${result.cpuPercentOfOneCore ?? "n/a"}%, rss ${result.rssMaxMb} MB, 5xx ${result.serverErrors}`
    )
    await sleep(1000)
  }

  const summary = {
    version: version.trim(),
    config: {
      CONCURRENCY,
      DURATION: DURATION / 1000,
      WARMUP: WARMUP / 1000,
      RUNS,
      USERS,
      MIX
    },
    runs,
    median: {
      rps: median(runs.map(r => r.overall.rps)),
      p50: median(runs.map(r => r.overall.p50)),
      p95: median(runs.map(r => r.overall.p95)),
      p99: median(runs.map(r => r.overall.p99))
    },
    spread: {
      p95: [
        Math.min(...runs.map(r => r.overall.p95)),
        Math.max(...runs.map(r => r.overall.p95))
      ],
      p99: [
        Math.min(...runs.map(r => r.overall.p99)),
        Math.max(...runs.map(r => r.overall.p99))
      ]
    }
  }

  console.log("\nper scenario, медіана по прогонах")
  for (const [name] of MIX) {
    const pick = key => median(runs.map(r => r.perScenario[name][key]))
    console.log(
      `${name.padEnd(17)} p50 ${String(pick("p50")).padStart(7)}  p95 ${String(pick("p95")).padStart(7)}  p99 ${String(pick("p99")).padStart(7)}  n ${pick("count")}`
    )
  }
  console.log(
    `\nmedian: ${summary.median.rps} rps, p50 ${summary.median.p50} p95 ${summary.median.p95} p99 ${summary.median.p99} ms`
  )
  console.log(
    `spread p95 ${summary.spread.p95.join("..")} p99 ${summary.spread.p99.join("..")}`
  )

  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, `${JSON.stringify(summary, null, 2)}\n`)
  console.log(`report: ${OUT}`)

  if (runs.some(r => r.serverErrors > 0)) {
    console.error("були відповіді 5xx")
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error.message)
  process.exit(1)
})
