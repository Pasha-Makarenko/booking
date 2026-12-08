import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { RegisterDto } from "@/modules/identity/application/dto/register.dto"
import { CONFLICT_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/conflict.exception"
import { getOrm } from "../support/db"
import { useDatabase } from "../support/hooks"

const PASSWORD = "Passw0rd!x"

describe("accounts on real postgres", () => {
  const as = useDatabase()

  const register = (email: string) =>
    as(null, stack => stack.register.execute(new RegisterDto(email, PASSWORD)))

  it("stores a hashed password, never the plain one", async () => {
    const id = await register("a@example.com")

    const account = await as(null, stack => stack.accounts.findById(id))

    assert.ok(account)
    assert.equal(account.email, "a@example.com")
    assert.notEqual(account.hashedPassword, PASSWORD)
    assert.match(
      account.hashedPassword,
      /^scrypt\$\d+\$\d+\$\d+\$[0-9a-f]+\$[0-9a-f]+$/
    )
    assert.ok(!account.hashedPassword.includes(PASSWORD))
  })

  it("rejects the same email twice", async () => {
    await register("dup@example.com")

    await assert.rejects(
      register("dup@example.com"),
      (error: any) => error.code === CONFLICT_EXCEPTION_CODE
    )
  })

  it("rejects the same email in parallel, the unique index decides", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => register("race@example.com"))
    )

    assert.equal(results.filter(r => r.status === "fulfilled").length, 1)
    for (const r of results.filter(r => r.status === "rejected")) {
      assert.equal((r.reason as { code: string }).code, CONFLICT_EXCEPTION_CODE)
    }
  })

  it("finds nothing by email for a deleted account and frees the email", async () => {
    const id = await register("gone@example.com")

    await as(null, stack =>
      stack.transactions.transaction(async () => {
        const account = await stack.accounts.findById(id)
        account?.delete()
      })
    )

    assert.equal(
      await as(null, stack => stack.accounts.findByEmail("gone@example.com")),
      null
    )
    assert.equal(await as(null, stack => stack.accounts.findById(id)), null)
    await assert.doesNotReject(register("gone@example.com"))
  })

  it("keeps the partial unique index in the schema", async () => {
    const { em } = await getOrm()

    const rows = await em
      .getConnection()
      .execute(
        "select indexdef from pg_indexes where tablename = 'accounts' and indexdef ilike '%unique%'"
      )

    assert.ok(rows.some(r => /deleted_at/i.test(String(r.indexdef))))
  })
})
