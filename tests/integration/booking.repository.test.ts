import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { CancelBookingDto } from "@/modules/booking/application/dto/cancel-booking.dto"
import { CreateBookingDto } from "@/modules/booking/application/dto/create-booking.dto"
import { Booking } from "@/modules/booking/domain/entities/booking"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { CONFLICT_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/conflict.exception"
import { getOrm } from "../support/db"
import { useDatabase } from "../support/hooks"
import { createResource } from "../support/stack"

const at = (hour: number) => new Date(Date.UTC(2030, 0, 1, hour))
const slot = (from: number, to: number) => new Timeslot(at(from), at(to))
const ACCOUNT = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b"

describe("booking repository on real postgres", () => {
  const as = useDatabase()

  const book = (resourceId: string, timeslot: Timeslot) =>
    as(ACCOUNT, stack =>
      stack.createBooking.execute(
        new CreateBookingDto(resourceId, timeslot.startDate, timeslot.endDate)
      )
    )

  const cancel = (bookingId: string) =>
    as(ACCOUNT, stack =>
      stack.cancelBooking.execute(new CancelBookingDto(bookingId))
    )

  const newResource = async () => {
    const { em } = await getOrm()

    return createResource(em)
  }

  it("stores a booking and reads it back with its timeslot", async () => {
    const resource = await newResource()
    const id = await book(resource.id, slot(10, 11))

    const stored = await as(ACCOUNT, stack => stack.bookings.findById(id))

    assert.ok(stored)
    assert.equal(stored.accountId, ACCOUNT)
    assert.equal(stored.resource.id, resource.id)
    assert.equal(stored.timeslot.startDate.getTime(), at(10).getTime())
    assert.equal(stored.timeslot.endDate.getTime(), at(11).getTime())
    assert.equal(stored.cancelledAt, null)
  })

  it("returns null for an unknown booking", async () => {
    const found = await as(ACCOUNT, stack =>
      stack.bookings.findById("0190a1b2-c3d4-7e5f-8a9b-000000000000")
    )

    assert.equal(found, null)
  })

  it("counts only active overlapping bookings of the same resource", async () => {
    const room = await newResource()
    const other = await newResource()

    await book(room.id, slot(10, 12))
    await book(other.id, slot(10, 12))

    const count = (from: number, to: number) =>
      as(ACCOUNT, stack =>
        stack.bookings.countOverlapping(room.id, slot(from, to))
      )

    assert.equal(await count(11, 13), 1)
    assert.equal(await count(9, 11), 1)
    assert.equal(await count(9, 13), 1)
    assert.equal(await count(12, 13), 0)
    assert.equal(await count(8, 10), 0)
    assert.equal(await count(14, 15), 0)
  })

  it("does not count a cancelled booking", async () => {
    const room = await newResource()
    const id = await book(room.id, slot(10, 12))

    await cancel(id)

    const count = await as(ACCOUNT, stack =>
      stack.bookings.countOverlapping(room.id, slot(10, 12))
    )
    assert.equal(count, 0)
  })

  it("lets a cancelled slot be booked again", async () => {
    const room = await newResource()
    const id = await book(room.id, slot(10, 12))

    await cancel(id)

    await assert.doesNotReject(book(room.id, slot(10, 12)))
  })

  it("lets neighbouring slots exist on the same resource", async () => {
    const room = await newResource()

    await book(room.id, slot(10, 11))

    await assert.doesNotReject(book(room.id, slot(11, 12)))
    await assert.doesNotReject(book(room.id, slot(9, 10)))
  })

  it("database rejects an overlap that the code check did not see", async () => {
    const room = await newResource()
    await book(room.id, slot(10, 12))

    await assert.rejects(
      as(ACCOUNT, async stack => {
        const resource = await stack.resources.findById(room.id)
        assert.ok(resource)
        const clash = new Booking(
          stack.ids.generate(),
          ACCOUNT,
          resource,
          slot(11, 13)
        )

        await stack.transactions.transaction(() => stack.bookings.add(clash))
      }),
      (error: any) => error.code === CONFLICT_EXCEPTION_CODE
    )
  })

  it("database rejects a booking whose end is not after start", async () => {
    const room = await newResource()
    const { em } = await getOrm()

    await assert.rejects(
      em.getConnection().execute(
        `insert into bookings (id, account_id, resource_id, start_date, end_date, created_at, updated_at)
         values (gen_random_uuid(), ?, ?, ?, ?, now(), now())`,
        [ACCOUNT, room.id, at(11), at(10)]
      ),
      (error: any) => error.code === "23514"
    )
  })
})
