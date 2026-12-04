import { BookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { ForbiddenException } from "@/modules/shared/domain/exceptions/forbidden.exception"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { NotFoundException } from "@/modules/shared/domain/exceptions/not-found.exception"
import { UnauthorizedException } from "@/modules/shared/domain/exceptions/unauthorized.exception"
import { CancelBookingDto } from "../dto/cancel-booking.dto"

export class CancelBooking {
  constructor(
    private readonly transactionsManager: TransactionsManager,
    private readonly bookingRepository: BookingRepository,
    private readonly identityProvider: IdentityProvider,
    private readonly logger: Logger
  ) {}

  async execute(dto: CancelBookingDto) {
    const { bookingId } = dto

    this.logger.log({
      operation: "CancelBooking.execute",
      message: "Trying to cancel booking",
      dto: dto
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Invalid booking data", dto)
    }

    const accountId = this.identityProvider.getCurrentAccountId()

    if (!accountId) {
      throw new UnauthorizedException("Unauthorized")
    }

    await this.transactionsManager.transaction(async () => {
      const booking = await this.bookingRepository.findById(bookingId)

      if (!booking) {
        throw new NotFoundException("Booking not found", bookingId)
      }

      if (booking.accountId !== accountId) {
        throw new ForbiddenException("Forbidden")
      }

      booking.cancel()
    })

    this.logger.log({
      operation: "CancelBooking.execute",
      message: "Booking cancelled successfully",
      dto: dto
    })

    return bookingId
  }
}
