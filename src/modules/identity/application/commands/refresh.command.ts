import { Session } from "@/modules/identity/domain/entities/session"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"

export class Refresh {
  constructor(
    private readonly transactionsManager: TransactionsManager,
    private readonly logger: Logger,
    private readonly sessionTtl: number,
    private readonly refreshFactor: number
  ) {}

  async execute(session: Session) {
    if (!session.needsRefresh(this.sessionTtl, this.refreshFactor)) {
      return true
    }

    this.logger.log({
      operation: "Refresh.execute",
      message: "Trying to refresh session",
      sessionId: session.id
    })

    await this.transactionsManager.transaction(async () => {
      session.refresh(this.sessionTtl, this.refreshFactor)
    })

    const isActive = session.destroyedAt === null

    this.logger.log({
      operation: "Refresh.execute",
      message: isActive ? "Session refreshed" : "Session expired and destroyed",
      sessionId: session.id
    })

    return isActive
  }
}
