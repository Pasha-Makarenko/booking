import { EntityManager } from "@mikro-orm/postgresql"
import { Resource } from "@/modules/booking/domain/entities/resource"
import { ResourceRepository } from "@/modules/booking/domain/repositories/resource.repository"

export class MikroOrmResourceRepository implements ResourceRepository {
  constructor(private readonly em: EntityManager) {}

  async add(resource: Resource) {
    this.em.persist(resource)
  }

  async findById(resourceId: string) {
    return this.em.findOne(Resource, { id: resourceId })
  }
}
