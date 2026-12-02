import { ArgumentsHost, HttpStatus } from "@nestjs/common"
import { FastifyRequest } from "fastify"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { ConflictException } from "@/modules/shared/domain/exceptions/conflict.exception"
import { errorMessage } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export class ConflictExceptionFilter
  implements ExceptionHandler<ConflictException>
{
  constructor(private readonly logger: Logger) {}

  handle(exception: ConflictException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const request = ctx.getRequest<FastifyRequest>()

    this.logger.warn(
      errorMessage(
        "ConflictExceptionFilter.handle",
        "ConflictException caught",
        exception,
        request
      )
    )

    return {
      status: HttpStatus.CONFLICT,
      message: exception.message || "Conflict occurred"
    }
  }
}
