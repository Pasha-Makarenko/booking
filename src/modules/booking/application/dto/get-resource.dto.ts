import { Resource } from "@/modules/booking/domain/entities/resource.entity"
import {
  Dto,
  ResponseDto
} from "@/modules/shared/application/interfaces/dto.interface"
import {
  isBoolean,
  isDate,
  isString,
  isUndefined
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
      isString(this.resourceId) &&
      ((isDate(this.startDate) && isDate(this.endDate)) ||
        (isUndefined(this.startDate) && isUndefined(this.endDate))) &&
      (isBoolean(this.onlyAvailable) || isUndefined(this.onlyAvailable))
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
