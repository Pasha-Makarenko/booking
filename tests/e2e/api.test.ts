import assert from "node:assert/strict"
import { randomBytes, scryptSync } from "node:crypto"
import { after, before, beforeEach, describe, it } from "node:test"
import { Client } from "../support/client"
import { closeOrm, getOrm, resetDatabase } from "../support/db"
import { type RunningServer, startServer } from "../support/server"
import { createResource } from "../support/stack"

const PASSWORD = "Passw0rd!x"
const API = "/api/v1"
const UNKNOWN_ID = "0190a1b2-c3d4-7e5f-8a9b-000000000000"

let server: RunningServer
let counter = 0

const newClient = () => new Client(server.baseUrl)

const signedIn = async () => {
  const client = newClient()
  const email = `user-${++counter}-${Date.now()}@example.com`

  assert.equal(
    (await client.post(`${API}/auth/register`, { email, password: PASSWORD }))
      .status,
    201
  )
  assert.equal(
    (await client.post(`${API}/auth/login`, { email, password: PASSWORD }))
      .status,
    200
  )

  return { client, email }
}

const newResource = async () => {
  const { em } = await getOrm()

  return createResource(em)
}

const slot = (from: number, to: number) => ({
  startDate: new Date(Date.UTC(2030, 0, 1, from)).toISOString(),
  endDate: new Date(Date.UTC(2030, 0, 1, to)).toISOString()
})

describe("api end to end", () => {
  before(async () => {
    server = await startServer()
  })

  beforeEach(async () => {
    await resetDatabase()
  })

  after(async () => {
    await server.stop()
    await closeOrm()
  })

  describe("service", () => {
    it("reports the build sha", async () => {
      const res = await newClient().get("/version")

      assert.equal(res.status, 200)
      assert.equal(res.body, "test")
    })

    it("answers 404 for an unknown route", async () => {
      assert.equal((await newClient().get(`${API}/nothing`)).status, 404)
    })

    it("answers 400 for a broken json body", async () => {
      const res = await fetch(`${server.baseUrl}${API}/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{broken"
      })

      assert.equal(res.status, 400)
    })
  })

  describe("auth", () => {
    it("registers, logs in and returns the current account", async () => {
      const { client, email } = await signedIn()

      const me = await client.get(`${API}/auth/me`)

      assert.equal(me.status, 200)
      assert.equal(me.body.email, email)
    })

    it("logs in with a password hashed in the format before the hasher library", async () => {
      const { em } = await getOrm()
      const email = `legacy-${Date.now()}@example.com`
      const salt = randomBytes(16).toString("hex")
      const legacy = `${salt}:${scryptSync(PASSWORD, salt, 64).toString("hex")}`

      await em
        .getConnection()
        .execute(
          "insert into accounts (id, created_at, updated_at, email, hashed_password) values (?, now(), now(), ?, ?)",
          [UNKNOWN_ID, email, legacy]
        )

      const client = newClient()
      const ok = await client.post(`${API}/auth/login`, {
        email,
        password: PASSWORD
      })
      const bad = await newClient().post(`${API}/auth/login`, {
        email,
        password: "Wrong0pass!x"
      })

      assert.equal(ok.status, 200)
      assert.equal(bad.status, 401)
    })

    it("sets the session cookie as http only", async () => {
      const client = newClient()
      const email = `cookie-${Date.now()}@example.com`
      await client.post(`${API}/auth/register`, { email, password: PASSWORD })

      const res = await fetch(`${server.baseUrl}${API}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password: PASSWORD })
      })
      const cookie = res.headers.getSetCookie().find(c => c.startsWith("sid="))

      assert.ok(cookie)
      assert.match(cookie, /HttpOnly/i)
      assert.match(cookie, /SameSite=Strict/i)
    })

    it("answers 409 for a repeated email", async () => {
      const { client, email } = await signedIn()

      const res = await client.post(`${API}/auth/register`, {
        email,
        password: PASSWORD
      })

      assert.equal(res.status, 409)
    })

    it("answers 400 for a bad email or a weak password", async () => {
      const client = newClient()

      assert.equal(
        (
          await client.post(`${API}/auth/register`, {
            email: "nope",
            password: PASSWORD
          })
        ).status,
        400
      )
      assert.equal(
        (
          await client.post(`${API}/auth/register`, {
            email: "ok@example.com",
            password: "weak"
          })
        ).status,
        400
      )
    })

    it("answers the same 401 for a wrong password and an unknown email", async () => {
      const { email } = await signedIn()
      const client = newClient()

      const wrong = await client.post(`${API}/auth/login`, {
        email,
        password: "Wrong0pass!"
      })
      const unknown = await client.post(`${API}/auth/login`, {
        email: "nobody@example.com",
        password: PASSWORD
      })

      assert.equal(wrong.status, 401)
      assert.equal(unknown.status, 401)
      assert.deepEqual(wrong.body, unknown.body)
    })

    it("answers 401 on me without a session", async () => {
      assert.equal((await newClient().get(`${API}/auth/me`)).status, 401)
    })

    it("ends the session on logout", async () => {
      const { client } = await signedIn()
      const stale = client.sessionCookie

      assert.equal((await client.post(`${API}/auth/logout`)).status, 200)
      assert.equal((await client.get(`${API}/auth/me`)).status, 401)

      const replay = await fetch(`${server.baseUrl}${API}/auth/me`, {
        headers: { cookie: stale }
      })
      assert.equal(replay.status, 401)
    })

    it("treats an unknown session id as anonymous", async () => {
      const res = await fetch(`${server.baseUrl}${API}/auth/me`, {
        headers: { cookie: `sid=${UNKNOWN_ID}` }
      })

      assert.equal(res.status, 401)
    })

    it("treats an expired session as anonymous", async () => {
      const { client } = await signedIn()
      const { em } = await getOrm()
      await em
        .getConnection()
        .execute("update sessions set expired_at = now() - interval '1 day'")

      assert.equal((await client.get(`${API}/auth/me`)).status, 401)
    })
  })

  describe("bookings", () => {
    it("requires a session", async () => {
      const client = newClient()
      const resource = await newResource()

      assert.equal((await client.get(`${API}/bookings`)).status, 401)
      assert.equal(
        (
          await client.post(`${API}/bookings`, {
            resourceId: resource.id,
            ...slot(10, 11)
          })
        ).status,
        401
      )
    })

    it("creates a booking and returns it by id", async () => {
      const { client } = await signedIn()
      const resource = await newResource()

      const created = await client.post(`${API}/bookings`, {
        resourceId: resource.id,
        ...slot(10, 11)
      })
      const found = await client.get(`${API}/bookings/${created.body}`)

      assert.equal(created.status, 201)
      assert.equal(found.status, 200)
      assert.equal(found.body.bookingId, created.body)
      assert.equal(found.body.resourceId, resource.id)
      assert.equal(found.body.cancelledAt, null)
    })

    it("answers 409 for an overlapping slot and 201 for a neighbour", async () => {
      const { client } = await signedIn()
      const resource = await newResource()
      const book = (from: number, to: number) =>
        client.post(`${API}/bookings`, {
          resourceId: resource.id,
          ...slot(from, to)
        })

      assert.equal((await book(10, 12)).status, 201)
      assert.equal((await book(11, 13)).status, 409)
      assert.equal((await book(12, 13)).status, 201)
    })

    it("answers 409 across different users on the same resource", async () => {
      const first = await signedIn()
      const second = await signedIn()
      const resource = await newResource()
      const body = { resourceId: resource.id, ...slot(10, 11) }

      assert.equal(
        (await first.client.post(`${API}/bookings`, body)).status,
        201
      )
      assert.equal(
        (await second.client.post(`${API}/bookings`, body)).status,
        409
      )
    })

    it("answers 400 when end is not after start", async () => {
      const { client } = await signedIn()
      const resource = await newResource()

      for (const [from, to] of [
        [11, 10],
        [10, 10]
      ]) {
        const res = await client.post(`${API}/bookings`, {
          resourceId: resource.id,
          ...slot(from, to)
        })
        assert.equal(res.status, 400)
      }
    })

    it("answers 400 for an invalid date instead of failing with 500", async () => {
      const { client } = await signedIn()
      const resource = await newResource()

      const res = await client.post(`${API}/bookings`, {
        resourceId: resource.id,
        startDate: "garbage",
        endDate: "2030-01-01T11:00:00Z"
      })

      assert.equal(res.status, 400)
    })

    it("answers 400 for a resource id that is not a uuid", async () => {
      const { client } = await signedIn()

      const res = await client.post(`${API}/bookings`, {
        resourceId: "not-a-uuid",
        ...slot(10, 11)
      })

      assert.equal(res.status, 400)
    })

    it("answers 404 for an unknown resource", async () => {
      const { client } = await signedIn()

      const res = await client.post(`${API}/bookings`, {
        resourceId: UNKNOWN_ID,
        ...slot(10, 11)
      })

      assert.equal(res.status, 404)
    })

    it("lets only the owner cancel and cancel once", async () => {
      const owner = await signedIn()
      const stranger = await signedIn()
      const resource = await newResource()
      const created = await owner.client.post(`${API}/bookings`, {
        resourceId: resource.id,
        ...slot(10, 11)
      })
      const path = `${API}/bookings/${created.body}`

      assert.equal((await stranger.client.delete(path)).status, 403)
      assert.equal((await owner.client.delete(path)).status, 200)
      assert.equal((await owner.client.delete(path)).status, 409)

      const after = await owner.client.get(path)
      assert.notEqual(after.body.cancelledAt, null)
    })

    it("answers 404 when cancelling an unknown booking", async () => {
      const { client } = await signedIn()

      assert.equal(
        (await client.delete(`${API}/bookings/${UNKNOWN_ID}`)).status,
        404
      )
    })

    it("answers 400 for a booking id that is not a uuid", async () => {
      const { client } = await signedIn()

      assert.equal((await client.get(`${API}/bookings/123`)).status, 400)
      assert.equal((await client.delete(`${API}/bookings/123`)).status, 400)
    })

    it("hides a booking of someone else", async () => {
      const owner = await signedIn()
      const stranger = await signedIn()
      const resource = await newResource()
      const created = await owner.client.post(`${API}/bookings`, {
        resourceId: resource.id,
        ...slot(10, 11)
      })

      const res = await stranger.client.get(`${API}/bookings/${created.body}`)

      assert.equal(res.status, 403)
    })

    it("frees the slot after cancel", async () => {
      const { client } = await signedIn()
      const resource = await newResource()
      const body = { resourceId: resource.id, ...slot(10, 11) }
      const created = await client.post(`${API}/bookings`, body)

      await client.delete(`${API}/bookings/${created.body}`)

      assert.equal((await client.post(`${API}/bookings`, body)).status, 201)
    })

    it("lists only own bookings and filters them", async () => {
      const me = await signedIn()
      const other = await signedIn()
      const resource = await newResource()
      await me.client.post(`${API}/bookings`, {
        resourceId: resource.id,
        ...slot(10, 11)
      })
      const second = await me.client.post(`${API}/bookings`, {
        resourceId: resource.id,
        ...slot(12, 13)
      })
      await other.client.post(`${API}/bookings`, {
        resourceId: resource.id,
        ...slot(14, 15)
      })
      await me.client.delete(`${API}/bookings/${second.body}`)

      const all = await me.client.get(`${API}/bookings`)
      const active = await me.client.get(`${API}/bookings?isCancelled=false`)
      const cancelled = await me.client.get(`${API}/bookings?isCancelled=true`)

      assert.equal(all.body.pagination.total, 2)
      assert.equal(active.body.bookings.length, 1)
      assert.equal(cancelled.body.bookings.length, 1)
      assert.equal(cancelled.body.bookings[0].bookingId, second.body)
    })

    it("answers 400 for a malformed list filter", async () => {
      const { client } = await signedIn()

      assert.equal(
        (await client.get(`${API}/bookings?resourceId=x`)).status,
        400
      )
      assert.equal(
        (await client.get(`${API}/bookings?startDate=garbage`)).status,
        400
      )
    })

    it("gives one 201 and nine 409 for ten parallel requests on a slot", async () => {
      const { client } = await signedIn()
      const resource = await newResource()
      const body = { resourceId: resource.id, ...slot(10, 11) }

      const replies = await Promise.all(
        Array.from({ length: 10 }, () => client.post(`${API}/bookings`, body))
      )
      const statuses = replies.map(r => r.status).sort()

      assert.deepEqual(statuses, [201, ...Array(9).fill(409)])
    })
  })

  describe("resources", () => {
    it("lists resources and gets one by id without a session", async () => {
      const resource = await newResource()
      const client = newClient()

      const list = await client.get(`${API}/resources`)
      const one = await client.get(`${API}/resources/${resource.id}`)

      assert.equal(list.status, 200)
      assert.equal(list.body.resources.length, 1)
      assert.equal(one.status, 200)
      assert.equal(one.body.resourceId, resource.id)
    })

    it("answers 404 for an unknown resource and 400 for a bad id", async () => {
      const client = newClient()

      assert.equal(
        (await client.get(`${API}/resources/${UNKNOWN_ID}`)).status,
        404
      )
      assert.equal((await client.get(`${API}/resources/xyz`)).status, 400)
    })

    it("shows availability in a window and hides busy ones on request", async () => {
      const { client } = await signedIn()
      const busy = await newResource()
      const free = await newResource()
      await client.post(`${API}/bookings`, {
        resourceId: busy.id,
        ...slot(10, 12)
      })
      const { startDate, endDate } = slot(11, 13)
      const window = `startDate=${startDate}&endDate=${endDate}`

      const all = await client.get(`${API}/resources?${window}`)
      const only = await client.get(
        `${API}/resources?${window}&onlyAvailable=true`
      )
      const flag = (id: string) =>
        all.body.resources.find((r: any) => r.resourceId === id)?.isAvailable

      assert.equal(flag(busy.id), false)
      assert.equal(flag(free.id), true)
      assert.deepEqual(
        only.body.resources.map((r: any) => r.resourceId),
        [free.id]
      )

      const one = await client.get(`${API}/resources/${busy.id}?${window}`)
      assert.equal(one.body.isAvailable, false)
    })
  })
})
