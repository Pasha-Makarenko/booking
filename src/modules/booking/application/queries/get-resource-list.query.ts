import {
  GetResourceListDto,
  ResourceListResponseDto
} from "@/modules/booking/application/dto/get-resource-list.dto"
import { ResourceReadRepository } from "@/modules/booking/application/interfaces/resource-read.repository"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"

export class GetResourceList {
  constructor(
    private readonly resourceReadRepository: ResourceReadRepository,
    private readonly logger: Logger
  ) {}

  async execute(dto: GetResourceListDto) {
    const { offset, take, search, startDate, endDate, onlyAvailable } = dto

    this.logger.log({
      operation: "GetResourceList.execute",
      message: "Trying to get resource list",
      dto: dto
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Invalid resource list data", dto)
    }

    const { resources, total } =
      await this.resourceReadRepository.findResources(
        offset,
        take,
        search,
        startDate && endDate ? new Timeslot(startDate, endDate) : undefined,
        onlyAvailable
      )

    const responseDto = new ResourceListResponseDto(
      resources,
      offset,
      take,
      total
    )

    this.logger.log({
      operation: "GetResourceList.execute",
      message: "Resource list found",
      dto: dto,
      resources: responseDto.resources.length
    })

    return responseDto
  }
}
