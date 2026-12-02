import {
  BookingResponseDto,
  GetBookingDto
} from "@/modules/booking/application/dto/get-booking.dto"
import { BookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { ForbiddenException } from "@/modules/shared/domain/exceptions/forbidden.exception"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { NotFoundException } from "@/modules/shared/domain/exceptions/not-found.exception"
import { UnauthorizedException } from "@/modules/shared/domain/exceptions/unauthorized.exception"

export class GetBooking {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly identityProvider: IdentityProvider,
    private readonly logger: Logger
  ) {}

  async execute(dto: GetBookingDto) {
    const { bookingId } = dto

    this.logger.log({
      operation: "GetBooking.execute",
      message: "Trying to get booking",
      dto: dto
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Invalid booking data", dto)
    }

    const accountId = this.identityProvider.getCurrentAccountId()

    if (!accountId) {
      throw new UnauthorizedException("Unauthorized")
    }

    const booking = await this.bookingRepository.findById(bookingId)

    if (!booking) {
      throw new NotFoundException("Booking not found", bookingId)
    }

    if (booking.accountId !== accountId) {
      throw new ForbiddenException("Forbidden")
    }

    this.logger.log({
      operation: "GetBooking.execute",
      message: "Booking found",
      dto: dto
    })

    return new BookingResponseDto(booking)
  }
}
