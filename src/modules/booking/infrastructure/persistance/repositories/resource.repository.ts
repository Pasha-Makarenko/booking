import { Resource } from "@/modules/booking/domain/entities/resource.entity"
import { ResourceRepository } from "@/modules/booking/domain/repositories/resource.repository"

export class InMemoryResourceRepository implements ResourceRepository {
  constructor(private readonly resourceDatabase: Map<string, Resource>) {}

  async add(resource: Resource) {
    this.resourceDatabase.set(resource.id, resource)
  }

  async findById(resourceId: string) {
    return this.resourceDatabase.get(resourceId) ?? null
  }
}
