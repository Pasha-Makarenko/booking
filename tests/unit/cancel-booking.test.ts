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

const failsWith =
  (expectedCode: string, message: string) => (error: unknown) => {
    const { code, message: actual } = error as {
      code?: string
      message?: string
    }

    return code === expectedCode && actual === message
  }

describe("CancelBooking use case", () => {
  it("cancels the booking of the owner and returns its id", async () => {
    const booking = newBooking()
    const { run, repository, transactions, identity, logger } = setup(
      booking,
      OWNER
    )

    assert.equal(await run(), BOOKING_ID)

    assert.notEqual(booking.cancelledAt, null)
    assert.equal(repository.findById.count, 1)
    assert.deepEqual(repository.findById.calls[0], [BOOKING_ID])
    assert.equal(transactions.transaction.count, 1)
    assert.equal(identity.getCurrentAccountId.count, 1)
    assert.equal(logger.log.count, 2)
  })

  it("rejects a booking id that is not a uuid before touching anything", async () => {
    const { run, repository, transactions, identity, logger } = setup(
      newBooking(),
      OWNER
    )

    await assert.rejects(
      run("123"),
      failsWith(INVALID_DATA_EXCEPTION_CODE, "Invalid booking data")
    )

    assert.equal(repository.findById.count, 0)
    assert.equal(transactions.transaction.count, 0)
    assert.equal(identity.getCurrentAccountId.count, 0)
    assert.equal(logger.log.count, 1)
  })

  it("rejects an anonymous caller without opening a transaction", async () => {
    const booking = newBooking()
    const { run, repository, transactions } = setup(booking, null)

    await assert.rejects(
      run(),
      failsWith(UNAUTHORIZED_EXCEPTION_CODE, "Unauthorized")
    )

    assert.equal(booking.cancelledAt, null)
    assert.equal(repository.findById.count, 0)
    assert.equal(transactions.transaction.count, 0)
  })

  it("reports a missing booking as not found", async () => {
    const { run, repository, transactions, logger } = setup(null, OWNER)

    await assert.rejects(
      run(),
      failsWith(NOT_FOUND_EXCEPTION_CODE, "Booking not found")
    )

    assert.equal(repository.findById.count, 1)
    assert.equal(transactions.transaction.count, 1)
    assert.equal(logger.log.count, 1)
  })

  it("forbids cancelling a booking of someone else and leaves it untouched", async () => {
    const booking = newBooking()
    const { run, repository, logger } = setup(booking, STRANGER)

    await assert.rejects(
      run(),
      failsWith(FORBIDDEN_EXCEPTION_CODE, "Forbidden")
    )

    assert.equal(booking.cancelledAt, null)
    assert.equal(repository.findById.count, 1)
    assert.equal(logger.log.count, 1)
  })

  it("reports a second cancel as conflict", async () => {
    const { run, repository, transactions, logger } = setup(newBooking(), OWNER)

    await run()

    await assert.rejects(
      run(),
      failsWith(CONFLICT_EXCEPTION_CODE, "Booking already cancelled")
    )

    assert.equal(repository.findById.count, 2)
    assert.equal(transactions.transaction.count, 2)
    assert.equal(logger.log.count, 3)
  })
})
