import { Account } from "@/modules/identity/domain/entities/account"
import { AccountsRepository } from "@/modules/identity/domain/repositories/accounts.repository"

export class InMemoryAccountsRepository implements AccountsRepository {
  constructor(private readonly accountDatabase: Map<string, Account>) {}

  async add(account: Account) {
    this.accountDatabase.set(account.id, account)
  }

  async findById(accountId: string) {
    return this.accountDatabase.get(accountId) ?? null
  }

  async findByEmail(email: string) {
    return (
      Array.from(this.accountDatabase.values()).find(
        account => account.email === email
      ) ?? null
    )
  }
}
