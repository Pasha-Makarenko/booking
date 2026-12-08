import { Account } from "@/modules/identity/domain/entities/account"
import { AccountsRepository } from "@/modules/identity/domain/repositories/accounts.repository"
import { HashService } from "@/modules/identity/domain/services/hash.service"
import { ConflictException } from "@/modules/shared/domain/exceptions/conflict.exception"
import { IdGenerator } from "@/modules/shared/domain/services/id-generator.service"

export const ACCOUNT_FACTORY = "ACCOUNT_FACTORY"

export class AccountFactory {
  constructor(
    private readonly accountsRepository: AccountsRepository,
    private readonly hashService: HashService,
    private readonly idGenerator: IdGenerator
  ) {}

  async create(email: string, password: string) {
    const existedAccount = await this.accountsRepository.findByEmail(email)

    if (existedAccount) {
      throw new ConflictException("Account already exists", {
        email
      })
    }

    const hashedPassword = await this.hashService.hash(password)

    return new Account(this.idGenerator.generate(), email, hashedPassword)
  }
}
