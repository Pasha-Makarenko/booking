import { Booking } from "@/modules/booking/domain/entities/booking.entity"
import { PaginationDto } from "@/modules/shared/application/dto/pagination.dto"
import {
  Dto,
  ResponseDto
} from "@/modules/shared/application/interfaces/dto.interface"
import {
  isBoolean,
  isDate,
  isNumber,
  isString,
  isUndefined
} from "@/modules/shared/domain/validators"
import { BookingResponseDto } from "./get-booking.dto"

export class GetBookingListDto implements Dto {
  constructor(
    public readonly offset: number = 0,
    public readonly take: number = 20,
    public readonly isCancelled?: boolean,
    public readonly resourceId?: string,
    public readonly startDate?: Date,
    public readonly endDate?: Date
  ) {}

  isValid() {
    return (
      isNumber(this.offset) &&
      isNumber(this.take) &&
      (isBoolean(this.isCancelled) || isUndefined(this.isCancelled)) &&
      (isString(this.resourceId) || isUndefined(this.resourceId)) &&
      (isDate(this.startDate) || isUndefined(this.startDate)) &&
      (isDate(this.endDate) || isUndefined(this.endDate))
    )
  }
}

export class BookingListResponseDto implements ResponseDto {
  public readonly bookings: BookingResponseDto[]
  public readonly pagination: PaginationDto

  constructor(
    bookings: Booking[],
    offset: number,
    take: number,
    total: number
  ) {
    this.bookings = bookings.map(booking => new BookingResponseDto(booking))
    this.pagination = new PaginationDto(offset, take, total)
  }
}
