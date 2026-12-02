import { Session } from "@/modules/identity/domain/entities/session"
import { SessionsRepository } from "@/modules/identity/domain/repositories/sessions.repository"

export class InMemorySessionsRepository implements SessionsRepository {
  constructor(private readonly sessionDatabase: Map<string, Session>) {}

  async add(session: Session) {
    this.sessionDatabase.set(session.id, session)
  }

  async findById(sessionId: string) {
    return this.sessionDatabase.get(sessionId) ?? null
  }
}
