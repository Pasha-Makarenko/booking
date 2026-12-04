import { EntityManager } from "@mikro-orm/postgresql"
import { Session } from "@/modules/identity/domain/entities/session"
import { SessionsRepository } from "@/modules/identity/domain/repositories/sessions.repository"

export class MikroORMSessionsRepository implements SessionsRepository {
  constructor(private readonly em: EntityManager) {}

  async add(session: Session) {
    this.em.persist(session)
  }

  async findById(sessionId: string) {
    return await this.em.findOne(
      Session,
      {
        id: sessionId,
        destroyedAt: null
      },
      {
        populate: ["account"]
      }
    )
  }
}
