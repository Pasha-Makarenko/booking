import { Booking } from "@/modules/booking/domain/entities/booking.entity"
import { BookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"

export class InMemoryBookingRepository implements BookingRepository {
  constructor(private readonly bookingDatabase: Map<string, Booking>) {}

  async add(booking: Booking) {
    this.bookingDatabase.set(booking.id, booking)
  }

  async findById(bookingId: string) {
    return this.bookingDatabase.get(bookingId) ?? null
  }

  async countOverlapping(resourceId: string, timeslot: Timeslot) {
    return Array.from(this.bookingDatabase.values()).filter(
      booking =>
        booking.resource.id === resourceId &&
        booking.timeslot.isOverlapping(timeslot) &&
        !booking.cancelledAt
    ).length
  }
}
