import { ArgumentsHost, HttpStatus } from "@nestjs/common"
import { FastifyRequest } from "fastify"
import { TransactionException } from "@/modules/shared/application/exceptions/transaction.exeption"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { errorMessage } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export class TransactionExceptionFilter
  implements ExceptionHandler<TransactionException>
{
  constructor(private readonly logger: Logger) {}

  handle(exception: TransactionException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const request = ctx.getRequest<FastifyRequest>()

    this.logger.warn(
      errorMessage(
        "TransactionExceptionFilter.handle",
        "TransactionExceptionFilter caught",
        exception,
        request
      )
    )

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: exception.message
    }
  }
}
