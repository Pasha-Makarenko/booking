import { ConflictException } from "@/modules/shared/domain/exceptions/conflict.exception"
import { NotFoundException } from "@/modules/shared/domain/exceptions/not-found.exception"
import { IdGenerator } from "@/modules/shared/domain/services/id-generator.service"
import { Booking } from "../entities/booking.entity"
import { BookingRepository } from "../repositories/booking.repository"
import { ResourceRepository } from "../repositories/resource.repository"
import { Timeslot } from "../value-objects/timeslot.value-object"

export const BOOKING_FACTORY = Symbol("BOOKING_FACTORY")

export class BookingFactory {
  constructor(
    private readonly resourceRepository: ResourceRepository,
    private readonly bookingRepository: BookingRepository,
    private readonly idGenerator: IdGenerator
  ) {}

  async create(resourceId: string, accountId: string, timeslot: Timeslot) {
    const overlappingBookings = await this.bookingRepository.countOverlapping(
      resourceId,
      timeslot
    )

    if (overlappingBookings > 0) {
      throw new ConflictException("Resource is already booked", resourceId)
    }

    const resource = await this.resourceRepository.findById(resourceId)

    if (!resource) {
      throw new NotFoundException("Resource not found", resourceId)
    }

    const booking = new Booking(
      this.idGenerator.generate(),
      accountId,
      resource,
      timeslot
    )

    return booking
  }
}
