import { ResourceReadRepository } from "@/modules/booking/application/interfaces/resource-read.repository"
import { Booking } from "@/modules/booking/domain/entities/booking.entity"
import { Resource } from "@/modules/booking/domain/entities/resource.entity"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"

export class InMemoryResourceReadRepository implements ResourceReadRepository {
  constructor(
    private readonly resourceDatabase: Map<string, Resource>,
    private readonly bookingDatabase: Map<string, Booking>
  ) {}

  async findResources(
    offset: number,
    take: number,
    search?: string,
    timeslot?: Timeslot,
    onlyAvailable?: boolean
  ) {
    const resources = Array.from(this.resourceDatabase.values())
      .filter(resource => {
        let condition = true

        if (search !== undefined) {
          condition =
            condition &&
            resource.name.toLowerCase().includes(search.toLowerCase())
        }

        return condition
      })
      .map(resource => {
        let isAvailable = true

        if (timeslot !== undefined) {
          isAvailable =
            Array.from(this.bookingDatabase.values()).filter(
              booking =>
                booking.resource.id === resource.id &&
                booking.timeslot.isOverlapping(timeslot) &&
                !booking.cancelledAt
            ).length === 0
        }

        return { resource, isAvailable }
      })
      .filter(resource => {
        if (onlyAvailable === true) {
          return resource.isAvailable
        }

        return true
      })

    const total = resources.length

    return {
      resources: resources.slice(offset, offset + take),
      total
    }
  }
}
