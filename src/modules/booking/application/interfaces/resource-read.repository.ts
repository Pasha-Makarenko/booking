import { Resource } from "@/modules/booking/domain/entities/resource"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"

export const RESOURCE_READ_REPOSITORY = Symbol("RESOURCE_READ_REPOSITORY")

export interface ResourceReadRepository {
  findResources(
    offset: number,
    take: number,
    search?: string,
    timeslot?: Timeslot,
    onlyAvailable?: boolean
  ): Promise<{
    resources: { resource: Resource; isAvailable: boolean | null }[]
    total: number
  }>
}
