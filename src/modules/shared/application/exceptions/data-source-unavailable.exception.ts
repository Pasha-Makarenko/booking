import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export const DATA_SOURCE_UNAVAILABLE_EXCEPTION_CODE = "DATA_SOURCE_UNAVAILABLE"

export class DataSourceUnavailableException extends BaseException {
  public readonly code = DATA_SOURCE_UNAVAILABLE_EXCEPTION_CODE

  constructor(message = "Data source is unavailable", details?: unknown) {
    super(message, details)
  }
}
