import { LoginDto } from "@/modules/identity/application/dto/login.dto"
import { Session } from "@/modules/identity/domain/entities/session"
import { AccountsRepository } from "@/modules/identity/domain/repositories/accounts.repository"
import { SessionsRepository } from "@/modules/identity/domain/repositories/sessions.repository"
import { HashService } from "@/modules/identity/domain/services/hash.service"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { NotFoundException } from "@/modules/shared/domain/exceptions/not-found.exception"
import { IdGenerator } from "@/modules/shared/domain/services/id-generator.service"

export class Login {
  constructor(
    private readonly transactionsManager: TransactionsManager,
    private readonly accountsRepository: AccountsRepository,
    private readonly sessionsRepository: SessionsRepository,
    private readonly hashService: HashService,
    private readonly logger: Logger,
    private readonly sessionTtl: number,
    private readonly idGenerator: IdGenerator
  ) {}

  async execute(dto: LoginDto) {
    const { email, password, userAgent } = dto

    this.logger.log({
      operation: "Login.execute",
      message: "Trying to login",
      dto: {
        email,
        userAgent
      }
    })

    if (!dto.isValid()) {
      throw new InvalidDataException("Account credentials invalid", {
        email,
        userAgent
      })
    }

    const account = await this.accountsRepository.findByEmail(email)

    if (!account) {
      throw new NotFoundException("Account not found", {
        email
      })
    }

    const isMatches = this.hashService.compare(password, account.hashedPassword)

    if (!isMatches) {
      throw new InvalidDataException("Account credentials invalid", {
        email,
        userAgent
      })
    }

    const session = new Session(
      this.idGenerator.generate(),
      account,
      userAgent,
      new Date(Date.now() + this.sessionTtl)
    )

    await this.transactionsManager.transaction(async () => {
      await this.sessionsRepository.add(session)
    })

    this.logger.log({
      operation: "Login.execute",
      message: "Session created successfully",
      dto: {
        email,
        userAgent
      },
      sessionId: session.id
    })

    return session.id
  }
}
