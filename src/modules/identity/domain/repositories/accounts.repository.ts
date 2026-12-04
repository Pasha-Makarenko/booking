import { Account } from "@/modules/identity/domain/entities/account"

export const ACCOUNTS_REPOSITORY = Symbol("ACCOUNTS_REPOSITORY")

export interface AccountsRepository {
  add(account: Account): Promise<void>

  findById(accountId: string): Promise<Account | null>

  findByEmail(email: string): Promise<Account | null>
}
