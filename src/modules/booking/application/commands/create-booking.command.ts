import { CreateBookingDto } from "@/modules/booking/application/dto/create-booking.dto"
import { BookingFactory } from "@/modules/booking/domain/factories/booking.factory"
import { BookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { UnauthorizedException } from "@/modules/shared/domain/exceptions/unauthorized.exception"

export class CreateBooking {
  constructor(
    private readonly transactionsManager: TransactionsManager,
    private readonly bookingRepository: BookingRepository,
    private readonly bookingFactory: BookingFactory,
    private readonly identityProvider: IdentityProvider,
    private readonly logger: Logger
  ) {}

  async execute(dto: CreateBookingDto) {
    const { resourceId, startDate, endDate } = dto

    this.logger.log({
      operation: "CreateBooking.execute",
      message: "Trying to create booking",
      dto: dto
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Invalid booking data", dto)
    }

    const timeslot = new Timeslot(startDate, endDate)

    const accountId = this.identityProvider.getCurrentAccountId()

    if (!accountId) {
      throw new UnauthorizedException("Unauthorized")
    }

    const bookingId = await this.transactionsManager.transaction(async () => {
      const booking = await this.bookingFactory.create(
        resourceId,
        accountId,
        timeslot
      )

      await this.bookingRepository.add(booking)

      return booking.id
    })

    this.logger.log({
      operation: "CreateBooking.execute",
      message: "Booking created successfully",
      dto: dto,
      bookingId: bookingId
    })

    return bookingId
  }
}
