import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export const FORBIDDEN_EXCEPTION_CODE = "FORBIDDEN"

export class ForbiddenException extends BaseException {
  public readonly code = FORBIDDEN_EXCEPTION_CODE

  constructor(message = "Forbidden", details?: unknown) {
    super(message, details)
  }
}
