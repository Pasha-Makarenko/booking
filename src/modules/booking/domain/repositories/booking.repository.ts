import { Booking } from "../entities/booking.entity"
import { Timeslot } from "../value-objects/timeslot.value-object"

export const BOOKING_REPOSITORY = Symbol("BOOKING_REPOSITORY")

export interface BookingRepository {
  add(booking: Booking): Promise<void>

  findById(bookingId: string): Promise<Booking | null>

  countOverlapping(resourceId: string, timeslot: Timeslot): Promise<number>
}
