import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export const INVALID_DATA_EXCEPTION_CODE = "INVALID_DATA"

export class InvalidDataException extends BaseException {
  public readonly code = INVALID_DATA_EXCEPTION_CODE

  constructor(message = "Invalid data provided", details?: unknown) {
    super(message, details)
  }
}
