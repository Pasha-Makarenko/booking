import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"

const at = (hour: number) => new Date(Date.UTC(2030, 0, 1, hour))

describe("Timeslot constructor", () => {
  it("keeps start and end as given", () => {
    const slot = new Timeslot(at(10), at(11))

    assert.equal(slot.startDate.getTime(), at(10).getTime())
    assert.equal(slot.endDate.getTime(), at(11).getTime())
  })

  it("rejects end before start", () => {
    assert.throws(() => new Timeslot(at(11), at(10)), InvalidDataException)
  })

  it("rejects zero length slot", () => {
    assert.throws(() => new Timeslot(at(10), at(10)), InvalidDataException)
  })

  it("accepts a slot of one millisecond", () => {
    const start = at(10)
    const end = new Date(start.getTime() + 1)

    assert.doesNotThrow(() => new Timeslot(start, end))
  })

  it("rejects invalid dates", () => {
    assert.throws(
      () => new Timeslot(new Date("garbage"), at(10)),
      InvalidDataException
    )
    assert.throws(
      () => new Timeslot(at(10), new Date("garbage")),
      InvalidDataException
    )
  })
})

describe("Timeslot.isOverlapping", () => {
  const base = new Timeslot(at(10), at(12))

  it("is true for identical slots", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(10), at(12))), true)
  })

  it("is true when other starts inside", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(11), at(13))), true)
  })

  it("is true when other ends inside", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(9), at(11))), true)
  })

  it("is true when other covers the slot", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(9), at(13))), true)
  })

  it("is true when other lies inside the slot", () => {
    assert.equal(
      base.isOverlapping(new Timeslot(at(11), new Date(at(11).getTime() + 1))),
      true
    )
  })

  it("is false when other starts exactly where slot ends", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(12), at(13))), false)
  })

  it("is false when other ends exactly where slot starts", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(8), at(10))), false)
  })

  it("is false for slots far after", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(15), at(16))), false)
  })

  it("is false for slots far before", () => {
    assert.equal(base.isOverlapping(new Timeslot(at(1), at(2))), false)
  })

  it("is symmetric", () => {
    const other = new Timeslot(at(11), at(13))

    assert.equal(base.isOverlapping(other), other.isOverlapping(base))
  })
})
