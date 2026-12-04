import { EntityManager } from "@mikro-orm/postgresql"
import { TransactionException } from "@/modules/shared/application/exceptions/transaction.exeption"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { PostgresExceptionTranslator } from "@/modules/shared/infrastructure/persistance/translators/postgres.exception.translator"

const MAX_ATTEMPTS = 3
const BACKOFF_MS = 50

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export class MikroORMTransactionsManager implements TransactionsManager {
  constructor(
    private readonly em: EntityManager,
    private readonly translator: PostgresExceptionTranslator,
    private readonly logger: Logger
  ) {}

  async transaction<T>(callback: () => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.em.transactional(callback)
      } catch (error) {
        if (this.translator.isRetryable(error) && attempt < MAX_ATTEMPTS) {
          this.logger.warn({
            operation: "MikroORMTransactionsManager.transaction",
            message: "Transient database error, retrying transaction",
            attempt
          })
          await sleep(BACKOFF_MS * attempt)
          continue
        }

        const translated = this.translator.translate(error)

        if (translated) {
          throw translated
        }

        throw new TransactionException(
          "Transaction failed",
          error instanceof Error ? error.message : "Unknown error"
        )
      }
    }
  }
}
