import {
  BookingListResponseDto,
  GetBookingListDto
} from "@/modules/booking/application/dto/get-booking-list.dto"
import { BookingReadRepository } from "@/modules/booking/application/interfaces/booking-read.repository"
import { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { UnauthorizedException } from "@/modules/shared/domain/exceptions/unauthorized.exception"

export class GetBookingList {
  constructor(
    private readonly bookingReadRepository: BookingReadRepository,
    private readonly identityProvider: IdentityProvider,
    private readonly logger: Logger
  ) {}

  async execute(dto: GetBookingListDto) {
    const { offset, take, isCancelled, resourceId, startDate, endDate } = dto

    this.logger.log({
      operation: "GetBookingList.execute",
      message: "Trying to get booking list",
      dto: dto
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Invalid booking list data", dto)
    }

    const accountId = this.identityProvider.getCurrentAccountId()

    if (!accountId) {
      throw new UnauthorizedException("Unauthorized")
    }

    const { bookings, total } = await this.bookingReadRepository.findBookings(
      accountId,
      offset,
      take,
      isCancelled,
      resourceId,
      startDate,
      endDate
    )

    const responseDto = new BookingListResponseDto(
      bookings,
      offset,
      take,
      total
    )

    this.logger.log({
      operation: "GetBookingList.execute",
      message: "Booking list found",
      dto: dto,
      bookings: responseDto.bookings.length
    })

    return responseDto
  }
}
