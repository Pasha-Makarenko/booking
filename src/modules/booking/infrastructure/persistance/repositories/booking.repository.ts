import { EntityManager } from "@mikro-orm/postgresql"
import { Booking } from "@/modules/booking/domain/entities/booking"
import { BookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"

export class MikroORMBookingRepository implements BookingRepository {
  constructor(private readonly em: EntityManager) {}

  async add(booking: Booking) {
    this.em.persist(booking)
  }

  async findById(bookingId: string) {
    return this.em.findOne(
      Booking,
      {
        id: bookingId
      },
      {
        populate: ["resource"]
      }
    )
  }

  async countOverlapping(resourceId: string, timeslot: Timeslot) {
    return this.em.count(Booking, {
      resource: resourceId,
      cancelledAt: null,
      timeslot: {
        startDate: { $lt: timeslot.endDate },
        endDate: { $gt: timeslot.startDate }
      }
    })
  }
}
