import {
  GetResourceDto,
  ResourceResponseDto
} from "@/modules/booking/application/dto/get-resource.dto"
import { BookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { ResourceRepository } from "@/modules/booking/domain/repositories/resource.repository"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { NotFoundException } from "@/modules/shared/domain/exceptions/not-found.exception"

export class GetResource {
  constructor(
    private readonly resourceRepository: ResourceRepository,
    private readonly bookingRepository: BookingRepository,
    private readonly logger: Logger
  ) {}

  async execute(dto: GetResourceDto) {
    const { resourceId, startDate, endDate, onlyAvailable } = dto

    this.logger.log({
      operation: "GetResource.execute",
      message: "Trying to get resource",
      dto: dto
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Invalid resource data", dto)
    }

    const resource = await this.resourceRepository.findById(resourceId)

    if (!resource) {
      throw new NotFoundException("Resource not found", resourceId)
    }

    this.logger.log({
      operation: "GetResource.execute",
      message: "Resource found",
      dto: dto
    })

    if (!startDate || !endDate) {
      return new ResourceResponseDto(resource, null)
    }

    const timeslot = new Timeslot(startDate, endDate)

    const isAvailable =
      (await this.bookingRepository.countOverlapping(resourceId, timeslot)) ===
      0

    if (onlyAvailable && !isAvailable) {
      throw new NotFoundException("Resource not found", resourceId)
    }

    return new ResourceResponseDto(resource, isAvailable)
  }
}
