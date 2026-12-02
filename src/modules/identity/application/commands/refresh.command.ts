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
    this.logger.log({
      operation: "Refresh.execute",
      message: "Trying to refresh session",
      sessionId: session.id
    })

    await this.transactionsManager.transaction(async () => {
      session.refresh(this.sessionTtl, this.refreshFactor)
    })

    this.logger.log({
      operation: "Refresh.execute",
      message: "Session refreshed successfully",
      sessionId: session.id
    })
  }
}
