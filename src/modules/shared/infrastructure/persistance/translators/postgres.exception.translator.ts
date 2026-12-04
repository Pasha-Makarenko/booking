import { DataSourceUnavailableException } from "@/modules/shared/application/exceptions/data-source-unavailable.exception"
import { ExceptionTranslator } from "@/modules/shared/application/interfaces/exception.translator"
import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"
import { ConflictException } from "@/modules/shared/domain/exceptions/conflict.exception"

const UNIQUE_VIOLATION = "23505"
const EXCLUSION_VIOLATION = "23P01"
const SERIALIZATION_FAILURE = "40001"
const DEADLOCK_DETECTED = "40P01"
const ADMIN_SHUTDOWN = "57P01"
const TOO_MANY_CONNECTIONS = "53300"
const NETWORK_ERRORS = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "ETIMEDOUT",
  "EPIPE"
])

const codeOf = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null) {
    return undefined
  }

  const code = (error as { code?: unknown }).code

  return typeof code === "string" ? code : undefined
}

export class PostgresExceptionTranslator implements ExceptionTranslator {
  translate(error: unknown): BaseException | null {
    if (error instanceof BaseException) {
      return error
    }

    const code = codeOf(error)

    if (code === UNIQUE_VIOLATION || code === EXCLUSION_VIOLATION) {
      return new ConflictException("Data conflicts with existing records", {
        constraint: (error as { constraint?: string }).constraint
      })
    }

    if (
      code !== undefined &&
      (NETWORK_ERRORS.has(code) ||
        code.startsWith("08") ||
        code === ADMIN_SHUTDOWN ||
        code === TOO_MANY_CONNECTIONS)
    ) {
      return new DataSourceUnavailableException("Data source is unavailable", {
        code
      })
    }

    return null
  }

  isRetryable(error: unknown) {
    const code = codeOf(error)

    return code === SERIALIZATION_FAILURE || code === DEADLOCK_DETECTED
  }
}
