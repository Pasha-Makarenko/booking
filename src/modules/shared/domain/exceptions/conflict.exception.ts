import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export const CONFLICT_EXCEPTION_CODE = "CONFLICT"

export class ConflictException extends BaseException {
  public readonly code = CONFLICT_EXCEPTION_CODE

  constructor(message = "Conflict occurred", details?: unknown) {
    super(message, details)
  }
}
