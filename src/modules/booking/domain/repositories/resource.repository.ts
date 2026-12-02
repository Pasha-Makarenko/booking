import { Resource } from "../entities/resource.entity"

export const RESOURCE_REPOSITORY = Symbol("RESOURCE_REPOSITORY")

export interface ResourceRepository {
  add(resource: Resource): Promise<void>

  findById(resourceId: string): Promise<Resource | null>
}
