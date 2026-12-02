import { AsyncLocalStorage } from "node:async_hooks"
import { Session } from "@/modules/identity/domain/entities/session"

export interface SessionContext {
  session: Session | null
}

export class AlsService {
  public readonly storage = new AsyncLocalStorage<SessionContext>()
}
