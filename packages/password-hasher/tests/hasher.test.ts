import assert from "node:assert/strict"
import { randomBytes, scryptSync } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, it } from "node:test"
import { setImmediate as nextTick } from "node:timers/promises"
import {
  type CryptoPrimitives,
  createPasswordHasher,
  NodeCrypto,
  type ScryptParams
} from "../src"
import { Semaphore } from "../src/semaphore"

const fakeCrypto = (): CryptoPrimitives & { calls: number } => ({
  calls: 0,
  randomBytes: size => new Uint8Array(size).fill(7),
  async deriveKey(password, salt) {
    this.calls++
    return new TextEncoder().encode(`${password}|${salt.length}`)
  },
  equals: (left, right) => Buffer.from(left).equals(Buffer.from(right))
})

describe("createPasswordHasher з дублером", () => {
  it("hash пише параметри в сам хеш", async () => {
    const hasher = createPasswordHasher({ crypto: fakeCrypto() })
    const stored = await hasher.hash("secret")

    assert.match(stored, /^scrypt\$16384\$8\$1\$(07){16}\$[0-9a-f]+$/)
  })

  it("verify приймає свій хеш і відхиляє чужий пароль", async () => {
    const hasher = createPasswordHasher({ crypto: fakeCrypto() })
    const stored = await hasher.hash("secret")

    assert.equal(await hasher.verify("secret", stored), true)
    assert.equal(await hasher.verify("other", stored), false)
  })

  it("verify бере параметри зі збереженого хеша, а не з налаштувань", async () => {
    const seen: ScryptParams[] = []
    const crypto: CryptoPrimitives = {
      ...fakeCrypto(),
      async deriveKey(password, _salt, params) {
        seen.push(params)
        return new TextEncoder().encode(password)
      }
    }
    const old = createPasswordHasher({
      crypto,
      options: {
        params: { cost: 1024, blockSize: 4, parallelization: 2, keyLength: 6 }
      }
    })
    const current = createPasswordHasher({ crypto })
    const stored = await old.hash("secret")

    assert.equal(await current.verify("secret", stored), true)
    assert.equal(seen.at(-1)?.cost, 1024)
    assert.equal(seen.at(-1)?.blockSize, 4)
    assert.equal(seen.at(-1)?.parallelization, 2)
  })

  it("зіпсований хеш не валить, а просто не збігається", async () => {
    const crypto = fakeCrypto()
    const hasher = createPasswordHasher({ crypto })
    const broken = [
      "",
      "abc",
      "a:b:c",
      "scrypt$x$8$1$aa$bb",
      "scrypt$1$1$1$zz$bb",
      "a:zz"
    ]

    for (const stored of broken) {
      assert.equal(await hasher.verify("secret", stored), false, stored)
    }
    assert.equal(crypto.calls, 0)
  })

  it("не більше maxConcurrent виведень ключа одночасно", async () => {
    let active = 0
    let peak = 0
    const crypto: CryptoPrimitives = {
      ...fakeCrypto(),
      async deriveKey() {
        active++
        peak = Math.max(peak, active)
        await nextTick()
        await nextTick()
        active--
        return new Uint8Array(1)
      }
    }
    const hasher = createPasswordHasher({
      crypto,
      options: { maxConcurrent: 2 }
    })

    await Promise.all(Array.from({ length: 10 }, () => hasher.hash("x")))

    assert.equal(peak, 2)
  })
})

describe("справжній scrypt", () => {
  const legacy = (password: string) => {
    const salt = randomBytes(16).toString("hex")
    return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`
  }

  it("перевіряє формат salt:key, який писав застосунок до виносу", async () => {
    const hasher = createPasswordHasher({ crypto: new NodeCrypto() })
    const stored = legacy("Passw0rd!x")

    assert.equal(await hasher.verify("Passw0rd!x", stored), true)
    assert.equal(await hasher.verify("wrong", stored), false)
  })

  it("новий хеш проходить круг", async () => {
    const hasher = createPasswordHasher({ crypto: new NodeCrypto() })
    const stored = await hasher.hash("Passw0rd!x")

    assert.equal(await hasher.verify("Passw0rd!x", stored), true)
    assert.equal(await hasher.verify("wrong", stored), false)
  })

  it("під час хешування таймери продовжують спрацьовувати", async () => {
    const hasher = createPasswordHasher({ crypto: new NodeCrypto() })
    let ticks = 0
    const timer = setInterval(() => ticks++, 5)

    await Promise.all(
      Array.from({ length: 4 }, () => hasher.hash("Passw0rd!x"))
    )
    clearInterval(timer)

    assert.ok(ticks >= 3, `таймер спрацював лише ${ticks} разів`)
  })
})

describe("Semaphore", () => {
  it("відхиляє некоректний ліміт", () => {
    assert.throws(() => new Semaphore(0), RangeError)
    assert.throws(() => new Semaphore(1.5), RangeError)
  })

  it("звільняє слот навіть коли задача падає", async () => {
    const semaphore = new Semaphore(1)

    await assert.rejects(semaphore.run(() => Promise.reject(new Error("boom"))))
    assert.equal(await semaphore.run(async () => "ok"), "ok")
  })

  it("віддає чергу за порядком надходження", async () => {
    const semaphore = new Semaphore(1)
    const order: number[] = []

    await Promise.all(
      [1, 2, 3].map(n =>
        semaphore.run(async () => {
          await nextTick()
          order.push(n)
        })
      )
    )

    assert.deepEqual(order, [1, 2, 3])
  })
})

describe("межа модуля", () => {
  const src = join(__dirname, "..", "src")
  const core = readdirSync(src).filter(
    name => name.endsWith(".ts") && name !== "index.ts"
  )

  it("ядро (без index) імпортує лише сусідні файли, без node: і без адаптерів", () => {
    assert.ok(core.length >= 4)

    for (const file of core) {
      const text = readFileSync(join(src, file), "utf8")
      const imports = [...text.matchAll(/from\s+"([^"]+)"/g)].map(m => m[1])

      for (const target of imports) {
        assert.ok(target.startsWith("./"), `${file} імпортує ${target}`)
        assert.ok(!target.includes("adapters"), `${file} імпортує ${target}`)
      }
    }
  })

  it("публічний індекс віддає лише фабрику, налаштування за замовчуванням і адаптер", async () => {
    const api = await import("../src")

    assert.deepEqual(Object.keys(api).sort(), [
      "DEFAULT_OPTIONS",
      "DEFAULT_PARAMS",
      "NodeCrypto",
      "createPasswordHasher"
    ])
  })
})
