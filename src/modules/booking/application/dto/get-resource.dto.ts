import { Resource } from "@/modules/booking/domain/entities/resource"
import {
  Dto,
  ResponseDto
} from "@/modules/shared/application/interfaces/dto.interface"
import {
  isBoolean,
  isDate,
  isUndefined,
  isUuid
} from "@/modules/shared/domain/validators"

export class GetResourceDto implements Dto {
  constructor(
    public readonly resourceId: string,
    public readonly startDate?: Date,
    public readonly endDate?: Date,
    public readonly onlyAvailable?: boolean
  ) {}

  isValid() {
    return (
      isUuid(this.resourceId) &&
      ((isDate(this.startDate) && isDate(this.endDate)) ||
        (isUndefined(this.startDate) && isUndefined(this.endDate))) &&
      (isBoolean(this.onlyAvailable) || isUndefined(this.onlyAvailable)) &&
      (this.onlyAvailable !== true ||
        (isDate(this.startDate) && isDate(this.endDate)))
    )
  }
}

export class ResourceResponseDto implements ResponseDto {
  public readonly resourceId: string
  public readonly name: string
  public readonly description: string
  public readonly isAvailable: boolean | null
  public readonly createdAt: Date
  public readonly updatedAt: Date

  constructor(resource: Resource, isAvailable: boolean | null = null) {
    this.resourceId = resource.id
    this.name = resource.name
    this.description = resource.description
    this.isAvailable = isAvailable
    this.createdAt = resource.createdAt
    this.updatedAt = resource.updatedAt
  }
}
