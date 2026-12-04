import { AlsService } from "@/modules/identity/infrastructure/services/als.service"
import { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"

export class AlsIdentityProvider implements IdentityProvider {
  constructor(
    private readonly alsService: AlsService,
    private readonly logger: Logger
  ) {}

  getCurrentAccountId() {
    const store = this.alsService.storage.getStore()

    if (!store?.session) {
      return null
    }

    this.logger.log({
      operation: "AlsIdentityProvider.getCurrentAccountId",
      message: "Account was successfully parsed",
      accountId: store.session.account.id
    })

    return store.session.account.id
  }

  getCurrentSessionId() {
    const store = this.alsService.storage.getStore()

    if (!store?.session) {
      return null
    }

    this.logger.log({
      operation: "AlsIdentityProvider.getCurrentSession",
      message: "Session was successfully parsed",
      sessionId: store.session.id
    })

    return store.session.id
  }
}
