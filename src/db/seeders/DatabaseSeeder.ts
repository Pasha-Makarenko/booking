import type { EntityManager } from "@mikro-orm/core"
import { Seeder } from "@mikro-orm/seeder"
import { Resource } from "@/modules/booking/domain/entities/resource"
import { CryptoIdGenerator } from "@/modules/shared/infrastructure/services/id-generator.service"

const RESOURCES = [
  { name: "Room A", description: "Small meeting room, 4 seats" },
  { name: "Room B", description: "Meeting room with projector, 8 seats" },
  { name: "Room C", description: "Conference hall, 20 seats" }
]

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager) {
    const ids = new CryptoIdGenerator()
    const existing = await em.find(Resource, {
      name: { $in: RESOURCES.map(r => r.name) }
    })
    const known = new Set(existing.map(r => r.name))

    for (const { name, description } of RESOURCES) {
      if (!known.has(name)) {
        em.persist(new Resource(ids.generate(), name, description))
      }
    }
  }
}
