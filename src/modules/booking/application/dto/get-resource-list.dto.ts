import { Resource } from "@/modules/booking/domain/entities/resource"
import { PaginationDto } from "@/modules/shared/application/dto/pagination.dto"
import {
  Dto,
  ResponseDto
} from "@/modules/shared/application/interfaces/dto.interface"
import {
  isBoolean,
  isDate,
  isNumber,
  isString,
  isUndefined,
  maxLength,
  minLength
} from "@/modules/shared/domain/validators"
import { ResourceResponseDto } from "./get-resource.dto"

export class GetResourceListDto implements Dto {
  constructor(
    public readonly offset: number = 0,
    public readonly take: number = 20,
    public readonly search?: string,
    public readonly startDate?: Date,
    public readonly endDate?: Date,
    public readonly onlyAvailable?: boolean
  ) {}

  isValid() {
    return (
      isNumber(this.offset) &&
      isNumber(this.take) &&
      ((isString(this.search) &&
        minLength(this.search, 3) &&
        maxLength(this.search, 100)) ||
        isUndefined(this.search)) &&
      ((isDate(this.startDate) && isDate(this.endDate)) ||
        (isUndefined(this.startDate) && isUndefined(this.endDate))) &&
      (isBoolean(this.onlyAvailable) || isUndefined(this.onlyAvailable)) &&
      (this.onlyAvailable !== true ||
        (isDate(this.startDate) && isDate(this.endDate)))
    )
  }
}

export class ResourceListResponseDto implements ResponseDto {
  public readonly resources: ResourceResponseDto[]
  public readonly pagination: PaginationDto

  constructor(
    resources: { resource: Resource; isAvailable: boolean | null }[],
    offset: number,
    take: number,
    total: number
  ) {
    this.resources = resources.map(
      ({ resource, isAvailable }) =>
        new ResourceResponseDto(resource, isAvailable)
    )
    this.pagination = new PaginationDto(offset, take, total)
  }
}
