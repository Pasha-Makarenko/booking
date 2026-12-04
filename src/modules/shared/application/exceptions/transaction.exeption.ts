import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export const TRANSACTION_EXCEPTION_CODE = "TRANSACTION"

export class TransactionException extends BaseException {
  public readonly code = TRANSACTION_EXCEPTION_CODE

  constructor(
    message = "Transaction failed",
    public details?: unknown
  ) {
    super(message)
  }
}
