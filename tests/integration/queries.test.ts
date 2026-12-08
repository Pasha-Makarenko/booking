import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { CancelBookingDto } from "@/modules/booking/application/dto/cancel-booking.dto"
import { CreateBookingDto } from "@/modules/booking/application/dto/create-booking.dto"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { getOrm } from "../support/db"
import { useDatabase } from "../support/hooks"
import { createResource } from "../support/stack"

const ME = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b"
const OTHER = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c"
const at = (hour: number) => new Date(Date.UTC(2030, 0, 1, hour))

describe("read repositories on real postgres", () => {
  const as = useDatabase()

  const book = (
    accountId: string,
    resourceId: string,
    from: number,
    to: number
  ) =>
    as(accountId, stack =>
      stack.createBooking.execute(
        new CreateBookingDto(resourceId, at(from), at(to))
      )
    )

  const list = (accountId: string, ...args: unknown[]) =>
    as(accountId, stack =>
      (stack.bookingReads.findBookings as (...a: unknown[]) => Promise<any>)(
        accountId,
        ...args
      )
    )

  it("lists only bookings of the asked account", async () => {
    const { em } = await getOrm()
    const room = await createResource(em)
    await book(ME, room.id, 10, 11)
    await book(OTHER, room.id, 12, 13)

    const { bookings, total } = await list(ME, 0, 20)

    assert.equal(total, 1)
    assert.equal(bookings.length, 1)
    assert.equal(bookings[0].accountId, ME)
  })

  it("paginates and reports the total", async () => {
    const { em } = await getOrm()
    const room = await createResource(em)
    for (const h of [8, 9, 10, 11, 12]) {
      await book(ME, room.id, h, h + 1)
    }

    const page = await list(ME, 2, 2)

    assert.equal(page.total, 5)
    assert.equal(page.bookings.length, 2)
  })

  it("filters by cancelled state", async () => {
    const { em } = await getOrm()
    const room = await createResource(em)
    await book(ME, room.id, 10, 11)
    const toCancel = await book(ME, room.id, 12, 13)
    await as(ME, stack =>
      stack.cancelBooking.execute(new CancelBookingDto(toCancel))
    )

    assert.equal((await list(ME, 0, 20, true)).total, 1)
    assert.equal((await list(ME, 0, 20, false)).total, 1)
    assert.equal((await list(ME, 0, 20)).total, 2)
  })

  it("filters by resource and by window", async () => {
    const { em } = await getOrm()
    const a = await createResource(em)
    const b = await createResource(em)
    await book(ME, a.id, 10, 11)
    await book(ME, b.id, 14, 15)

    assert.equal((await list(ME, 0, 20, undefined, a.id)).total, 1)
    assert.equal((await list(ME, 0, 20, undefined, undefined, at(13))).total, 1)
    assert.equal(
      (await list(ME, 0, 20, undefined, undefined, undefined, at(12))).total,
      1
    )
  })

  it("marks resources busy or free in a window and can hide the busy ones", async () => {
    const { em } = await getOrm()
    const busy = await createResource(em)
    const free = await createResource(em)
    await book(ME, busy.id, 10, 12)
    const window = new Timeslot(at(11), at(13))

    const all = await as(ME, stack =>
      stack.resourceReads.findResources(0, 20, undefined, window, false)
    )
    const flag = (id: string) =>
      all.resources.find(r => r.resource.id === id)?.isAvailable

    assert.equal(flag(busy.id), false)
    assert.equal(flag(free.id), true)

    const onlyFree = await as(ME, stack =>
      stack.resourceReads.findResources(0, 20, undefined, window, true)
    )
    assert.deepEqual(
      onlyFree.resources.map(r => r.resource.id),
      [free.id]
    )
  })

  it("treats a neighbour slot and a cancelled booking as free in a window", async () => {
    const { em } = await getOrm()
    const neighbour = await createResource(em)
    const cancelled = await createResource(em)
    const inside = await createResource(em)
    await book(ME, neighbour.id, 8, 10)
    await book(ME, inside.id, 10, 12)
    const toCancel = await book(ME, cancelled.id, 10, 12)
    await as(ME, stack =>
      stack.cancelBooking.execute(new CancelBookingDto(toCancel))
    )

    const found = await as(ME, stack =>
      stack.resourceReads.findResources(
        0,
        20,
        undefined,
        new Timeslot(at(10), at(11)),
        true
      )
    )
    const ids = found.resources.map(r => r.resource.id).sort()

    assert.deepEqual(ids, [neighbour.id, cancelled.id].sort())
  })

  it("searches resources by name and treats like wildcards literally", async () => {
    const { em } = await getOrm()
    await createResource(em, "Alpha 100%")
    await createResource(em, "Alpha 1000")

    const res = await as(ME, stack =>
      stack.resourceReads.findResources(0, 20, "100%")
    )

    assert.equal(res.total, 1)
    assert.equal(res.resources[0].resource.name, "Alpha 100%")
  })
})
