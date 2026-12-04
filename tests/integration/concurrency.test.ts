import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { CreateBookingDto } from "@/modules/booking/application/dto/create-booking.dto"
import { CONFLICT_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/conflict.exception"
import { getOrm } from "../support/db"
import { useDatabase } from "../support/hooks"
import { createResource } from "../support/stack"

const ACCOUNT = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b"

describe("parallel bookings of one slot", () => {
  const as = useDatabase()

  it("lets exactly one through and reports conflict to the rest", async () => {
    const { em } = await getOrm()
    const room = await createResource(em)
    const dto = () =>
      new CreateBookingDto(
        room.id,
        new Date("2030-01-01T10:00:00Z"),
        new Date("2030-01-01T11:00:00Z")
      )

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        as(ACCOUNT, stack => stack.createBooking.execute(dto()))
      )
    )

    const ok = results.filter(r => r.status === "fulfilled")
    const failed = results.filter(r => r.status === "rejected")

    assert.equal(ok.length, 1)
    assert.equal(failed.length, 9)
    for (const r of failed) {
      assert.equal((r.reason as { code: string }).code, CONFLICT_EXCEPTION_CODE)
    }

    const rows = await em
      .getConnection()
      .execute("select count(*)::int as n from bookings")
    assert.equal(rows[0].n, 1)
  })
})
