import { AccountsRepository } from "@/modules/identity/domain/repositories/accounts.repository"
import { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { UnauthorizedException } from "@/modules/shared/domain/exceptions/unauthorized.exception"

export class GetMe {
  constructor(
    private readonly identityProvider: IdentityProvider,
    private readonly accountsRepository: AccountsRepository
  ) {}

  async execute() {
    const accountId = this.identityProvider.getCurrentAccountId()

    if (!accountId) {
      throw new UnauthorizedException("Account not found")
    }

    const account = await this.accountsRepository.findById(accountId)

    if (!account) {
      throw new UnauthorizedException("Account not found")
    }

    return {
      id: accountId,
      email: account.email
    }
  }
}
