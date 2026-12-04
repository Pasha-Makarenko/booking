import { Logger } from "@nestjs/common"
import { DATA_SOURCE_UNAVAILABLE_EXCEPTION_CODE } from "@/modules/shared/application/exceptions/data-source-unavailable.exception"
import { TRANSACTION_EXCEPTION_CODE } from "@/modules/shared/application/exceptions/transaction.exeption"
import { CONFLICT_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/conflict.exception"
import { FORBIDDEN_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/forbidden.exception"
import { INVALID_DATA_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { NOT_FOUND_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/not-found.exception"
import { UNAUTHORIZED_EXCEPTION_CODE } from "@/modules/shared/domain/exceptions/unauthorized.exception"
import { ConflictExceptionFilter } from "@/modules/shared/presentation/filters/conflict.exception.filter"
import { DataSourceUnavailableExceptionFilter } from "@/modules/shared/presentation/filters/data-source-unavailable.exception.filter"
import { ForbiddenExceptionFilter } from "@/modules/shared/presentation/filters/forbidden.exception.filter"
import { InvalidDataExceptionFilter } from "@/modules/shared/presentation/filters/invalid-data.exception.filter"
import { NotFoundExceptionFilter } from "@/modules/shared/presentation/filters/not-found.exception.filter"
import { TransactionExceptionFilter } from "@/modules/shared/presentation/filters/transaction.exception.filter"
import { UnauthorizedExceptionFilter } from "@/modules/shared/presentation/filters/unauthorized.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export const exceptionFilters = new Map<string, ExceptionHandler<unknown>>()
exceptionFilters.set(
  INVALID_DATA_EXCEPTION_CODE,
  new InvalidDataExceptionFilter(new Logger(InvalidDataExceptionFilter.name))
)
exceptionFilters.set(
  CONFLICT_EXCEPTION_CODE,
  new ConflictExceptionFilter(new Logger(ConflictExceptionFilter.name))
)
exceptionFilters.set(
  NOT_FOUND_EXCEPTION_CODE,
  new NotFoundExceptionFilter(new Logger(NotFoundExceptionFilter.name))
)
exceptionFilters.set(
  TRANSACTION_EXCEPTION_CODE,
  new TransactionExceptionFilter(new Logger(TRANSACTION_EXCEPTION_CODE))
)
exceptionFilters.set(
  UNAUTHORIZED_EXCEPTION_CODE,
  new UnauthorizedExceptionFilter(new Logger(UnauthorizedExceptionFilter.name))
)
exceptionFilters.set(
  FORBIDDEN_EXCEPTION_CODE,
  new ForbiddenExceptionFilter(new Logger(ForbiddenExceptionFilter.name))
)
exceptionFilters.set(
  DATA_SOURCE_UNAVAILABLE_EXCEPTION_CODE,
  new DataSourceUnavailableExceptionFilter(
    new Logger(DataSourceUnavailableExceptionFilter.name)
  )
)
