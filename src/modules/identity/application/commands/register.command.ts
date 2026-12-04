import { RegisterDto } from "@/modules/identity/application/dto/register.dto"
import { AccountFactory } from "@/modules/identity/domain/factories/account.factory"
import { AccountsRepository } from "@/modules/identity/domain/repositories/accounts.repository"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"

export class Register {
  constructor(
    private readonly accountFactory: AccountFactory,
    private readonly accountsRepository: AccountsRepository,
    private readonly transactionsManager: TransactionsManager,
    private readonly logger: Logger
  ) {}

  async execute(dto: RegisterDto) {
    const { email, password } = dto

    this.logger.log({
      operation: "Register.execute",
      message: "Trying to register account",
      dto: {
        email,
        password
      }
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Account credentials invalid")
    }

    const accountId = await this.transactionsManager.transaction(async () => {
      const account = await this.accountFactory.create(email, password)

      await this.accountsRepository.add(account)

      return account.id
    })

    this.logger.log({
      operation: "Register.execute",
      message: "Account creation successfully",
      dto: {
        email,
        password
      },
      accountId: accountId
    })

    return accountId
  }
}
