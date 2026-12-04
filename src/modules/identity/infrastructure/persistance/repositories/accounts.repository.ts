import { EntityManager } from "@mikro-orm/postgresql"
import { Account } from "@/modules/identity/domain/entities/account"
import { AccountsRepository } from "@/modules/identity/domain/repositories/accounts.repository"

export class MikroORMAccountsRepository implements AccountsRepository {
  constructor(private readonly em: EntityManager) {}

  async add(account: Account) {
    this.em.persist(account)
  }

  async findById(accountId: string) {
    return await this.em.findOne(Account, {
      id: accountId,
      deletedAt: null
    })
  }

  async findByEmail(email: string) {
    return await this.em.findOne(Account, {
      email: email,
      deletedAt: null
    })
  }
}
