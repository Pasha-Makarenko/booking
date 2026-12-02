import { TransactionException } from "@/modules/shared/application/exceptions/transaction.exeption"
import { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export class MikroORMTransactionsManager implements TransactionsManager {
  async transaction<T>(callback: () => Promise<T>): Promise<T> {
    try {
      return await callback()
    } catch (error) {
      if (error instanceof BaseException) {
        throw error
      }

      throw new TransactionException(
        "Transaction failed",
        error instanceof Error ? error.message : "Unknown error"
      )
    }
  }
}
