import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export const UNAUTHORIZED_EXCEPTION_CODE = "UNAUTHORIZED_EXCEPTION"

export class UnauthorizedException extends BaseException {
  public readonly code = UNAUTHORIZED_EXCEPTION_CODE

  constructor(message = "User unauthorized", details?: unknown) {
    super(message, details)
  }
}
