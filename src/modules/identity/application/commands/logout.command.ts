import { SessionsRepository } from "@/modules/identity/domain/repositories/sessions.repository"
import { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { NotFoundException } from "@/modules/shared/domain/exceptions/not-found.exception"
import { UnauthorizedException } from "@/modules/shared/domain/exceptions/unauthorized.exception"

export class Logout {
  constructor(
    private readonly identityProvider: IdentityProvider,
    private readonly transactionsManager: TransactionsManager,
    private readonly sessionsRepository: SessionsRepository,
    private readonly logger: Logger
  ) {}

  async execute() {
    const sessionId = this.identityProvider.getCurrentSessionId()

    if (!sessionId) {
      throw new UnauthorizedException("Session not found")
    }

    await this.transactionsManager.transaction(async () => {
      const session = await this.sessionsRepository.findById(sessionId)

      if (!session) {
        throw new NotFoundException("Session not found")
      }

      session.destroy()
    })

    this.logger.log({
      operation: "Logout.execute",
      message: "Session destroyed successfully",
      sessionId: sessionId
    })

    return sessionId
  }
}
