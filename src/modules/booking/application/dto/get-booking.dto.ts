import { Booking } from "@/modules/booking/domain/entities/booking.entity"
import {
  Dto,
  ResponseDto
} from "@/modules/shared/application/interfaces/dto.interface"
import { isString } from "@/modules/shared/domain/validators"

export class GetBookingDto implements Dto {
  constructor(public readonly bookingId: string) {}

  isValid() {
    return isString(this.bookingId)
  }
}

export class BookingResponseDto implements ResponseDto {
  public readonly bookingId: string
  public readonly accountId: string
  public readonly resourceId: string
  public readonly startDate: Date
  public readonly endDate: Date
  public readonly createdAt: Date
  public readonly updatedAt: Date
  public readonly cancelledAt: Date | null

  constructor(booking: Booking) {
    this.bookingId = booking.id
    this.accountId = booking.accountId
    this.resourceId = booking.resource.id
    this.startDate = booking.timeslot.startDate
    this.endDate = booking.timeslot.endDate
    this.createdAt = booking.createdAt
    this.updatedAt = booking.updatedAt
    this.cancelledAt = booking.cancelledAt
  }
}
