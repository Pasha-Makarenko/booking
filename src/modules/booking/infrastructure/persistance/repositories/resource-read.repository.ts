import { raw } from "@mikro-orm/core"
import { EntityManager } from "@mikro-orm/postgresql"
import { ResourceReadRepository } from "@/modules/booking/application/interfaces/resource-read.repository"
import { Booking } from "@/modules/booking/domain/entities/booking"
import { Resource } from "@/modules/booking/domain/entities/resource"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { escapeLike } from "@/modules/shared/infrastructure/persistance/utils/escape-like.util"

export class MikroOrmResourceReadRepository implements ResourceReadRepository {
  constructor(private readonly em: EntityManager) {}

  async findResources(
    offset: number,
    take: number,
    search?: string,
    timeslot?: Timeslot,
    onlyAvailable?: boolean
  ) {
    if (!timeslot) {
      const [items, total] = await this.em.findAndCount(
        Resource,
        search !== undefined
          ? { name: { $ilike: `%${escapeLike(search)}%` } }
          : {},
        { offset, limit: take }
      )

      return {
        resources: items.map(resource => ({ resource, isAvailable: null })),
        total
      }
    }

    const qb = this.em.createQueryBuilder(Resource, "r")

    if (search !== undefined) {
      qb.andWhere({ name: { $ilike: `%${escapeLike(search)}%` } })
    }

    if (onlyAvailable) {
      qb.andWhere(
        raw(
          alias =>
            `not exists (
              select 1 from bookings b
              where b.resource_id = ${alias}.id
                and b.cancelled_at is null
                and tstzrange(b.start_date, b.end_date) && tstzrange(?::timestamptz, ?::timestamptz)
            )`,
          [timeslot.startDate, timeslot.endDate]
        )
      )

      const [items, total] = await qb
        .offset(offset)
        .limit(take)
        .getResultAndCount()

      return {
        resources: items.map(resource => ({ resource, isAvailable: true })),
        total
      }
    }

    const [items, total] = await qb
      .offset(offset)
      .limit(take)
      .getResultAndCount()

    if (items.length === 0) {
      return { resources: [], total }
    }

    const resourceIds = items.map(r => r.id)
    const busyBookings = await this.em.find(
      Booking,
      {
        resource: { $in: resourceIds },
        cancelledAt: null,
        timeslot: {
          startDate: { $lt: timeslot.endDate },
          endDate: { $gt: timeslot.startDate }
        }
      },
      { fields: ["resource"] }
    )

    const busyResourceIds = new Set(busyBookings.map(b => b.resource.id))

    return {
      resources: items.map(resource => ({
        resource,
        isAvailable: !busyResourceIds.has(resource.id)
      })),
      total
    }
  }
}
