import { BookingReadRepository } from "@/modules/booking/application/interfaces/booking-read.repository"
import { Booking } from "@/modules/booking/domain/entities/booking.entity"

export class InMemoryBookingReadRepository implements BookingReadRepository {
  constructor(private readonly bookingDatabase: Map<string, Booking>) {}

  async findBookings(
    accountId: string,
    offset: number,
    take: number,
    isCancelled?: boolean,
    resourceId?: string,
    startDate?: Date,
    endDate?: Date
  ) {
    const bookings = Array.from(this.bookingDatabase.values()).filter(
      booking => {
        let condition = booking.accountId === accountId

        if (isCancelled !== undefined) {
          condition =
            condition && (booking.cancelledAt !== null) === isCancelled
        }
        if (resourceId !== undefined) {
          condition = condition && booking.resource.id === resourceId
        }
        if (startDate !== undefined) {
          condition = condition && booking.timeslot.startDate >= startDate
        }
        if (endDate !== undefined) {
          condition = condition && booking.timeslot.endDate <= endDate
        }

        return condition
      }
    )

    const total = bookings.length

    return {
      bookings: bookings.slice(offset, offset + take),
      total
    }
  }
}
