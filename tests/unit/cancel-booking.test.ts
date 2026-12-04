import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { CancelBooking } from "@/modules/booking/application/commands/cancel-booking.command"
import { CancelBookingDto } from "@/modules/booking/application/dto/cancel-booking.dto"
import { Booking } from "@/modules/booking/domain/entities/booking"
import { Resource } from "@/modules/booking/domain/entities/resource"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"

import { CONFLICT_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/conflict.exception"
import { FORBIDDEN_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/forbidden.exception"
import { INVALID_DATA_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { NOT_FOUND_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/not-found.exception"
import { UNAUTHORIZED_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/unauthorized.exception"

import { bookingRepositoryStub } from "../mocks/booking/booking.repository"
import { identityProviderStub } from "../mocks/shared/identity.provider"
import { loggerSpy } from "../mocks/shared/logger"
import { transactionsManagerStub } from "../mocks/shared/transactions.manager"

const BOOKING_ID = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b"
const OWNER = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a01"
const STRANGER = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a02"

const newBooking = () =>
  new Booking(
    BOOKING_ID,
    OWNER,
    new Resource("r1", "Room", "test"),
    new Timeslot(
      new Date("2030-01-01T10:00:00Z"),
      new Date("2030-01-01T11:00:00Z")
    )
  )

const setup = (booking: Booking | null, accountId: string | null) => {
  const repository = bookingRepositoryStub(booking)
  const transactions = transactionsManagerStub()
  const identity = identityProviderStub(accountId)
  const logger = loggerSpy()

  return {
    repository,
    transactions,
    identity,
    logger,
    run: (id = BOOKING_ID) =>
      new CancelBooking(transactions, repository, identity, logger).execute(
        new CancelBookingDto(id)
      )
  }
}

const failsWith = (expectedCode: string) => (error: unknown) =>
  (error as { code?: string }).code === expectedCode

describe("CancelBooking use case", () => {
  it("cancels the booking of the owner and returns its id", async () => {
    const booking = newBooking()
    const { run } = setup(booking, OWNER)

    assert.equal(await run(), BOOKING_ID)

    assert.notEqual(booking.cancelledAt, null)
  })

  it("rejects a booking id that is not a uuid before touching anything", async () => {
    const { run } = setup(newBooking(), OWNER)

    await assert.rejects(run("123"), failsWith(INVALID_DATA_EXCEPTION_CODE))
  })

  it("rejects an anonymous caller without opening a transaction", async () => {
    const booking = newBooking()
    const { run } = setup(booking, null)

    await assert.rejects(run(), failsWith(UNAUTHORIZED_EXCEPTION_CODE))

    assert.equal(booking.cancelledAt, null)
  })

  it("reports a missing booking as not found", async () => {
    const { run } = setup(null, OWNER)

    await assert.rejects(run(), failsWith(NOT_FOUND_EXCEPTION_CODE))
  })

  it("forbids cancelling a booking of someone else and leaves it untouched", async () => {
    const booking = newBooking()
    const { run } = setup(booking, STRANGER)

    await assert.rejects(run(), failsWith(FORBIDDEN_EXCEPTION_CODE))

    assert.equal(booking.cancelledAt, null)
  })

  it("reports a second cancel as conflict", async () => {
    const { run } = setup(newBooking(), OWNER)

    await run()

    await assert.rejects(run(), failsWith(CONFLICT_EXCEPTION_CODE))
  })
})
