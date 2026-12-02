import { Booking } from "@/modules/booking/domain/entities/booking.entity"

export const BOOKING_READ_REPOSITORY = Symbol("BOOKING_READ_REPOSITORY")

export interface BookingReadRepository {
  findBookings(
    accountId: string,
    offset: number,
    take: number,
    isCancelled?: boolean,
    resourceId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<{ bookings: Booking[]; total: number }>
}
