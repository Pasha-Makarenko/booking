import { FilterQuery } from "@mikro-orm/core"
import { EntityManager } from "@mikro-orm/postgresql"
import { BookingReadRepository } from "@/modules/booking/application/interfaces/booking-read.repository"
import { Booking } from "@/modules/booking/domain/entities/booking"

export class MikroOrmBookingReadRepository implements BookingReadRepository {
  constructor(private readonly em: EntityManager) {}

  async findBookings(
    accountId: string,
    offset: number,
    take: number,
    isCancelled?: boolean,
    resourceId?: string,
    startDate?: Date,
    endDate?: Date
  ) {
    const where: FilterQuery<Booking> = {
      accountId
    }

    if (isCancelled !== undefined) {
      where.cancelledAt = isCancelled ? { $ne: null } : null
    }

    if (resourceId !== undefined) {
      where.resource = resourceId
    }

    if (startDate !== undefined || endDate !== undefined) {
      where.timeslot = {
        ...(startDate !== undefined && { startDate: { $gte: startDate } }),
        ...(endDate !== undefined && { endDate: { $lte: endDate } })
      }
    }

    const [bookings, total] = await this.em.findAndCount(Booking, where, {
      populate: ["resource"],
      offset,
      limit: take
    })

    return { bookings, total }
  }
}
