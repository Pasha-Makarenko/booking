import { Session } from "@/modules/identity/domain/entities/session"

export const SESSIONS_REPOSITORY = "SESSIONS_REPOSITORY"

export interface SessionsRepository {
  add(session: Session): Promise<void>

  findById(sessionId: string): Promise<Session | null>
}
