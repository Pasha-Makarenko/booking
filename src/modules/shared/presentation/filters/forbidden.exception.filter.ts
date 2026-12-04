import { ArgumentsHost, HttpStatus } from "@nestjs/common"
import { FastifyRequest } from "fastify"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { ForbiddenException } from "@/modules/shared/domain/exceptions/forbidden.exception"
import { errorMessage } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export class ForbiddenExceptionFilter
  implements ExceptionHandler<ForbiddenException>
{
  constructor(private readonly logger: Logger) {}

  handle(exception: ForbiddenException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const request = ctx.getRequest<FastifyRequest>()

    this.logger.warn(
      errorMessage(
        "ForbiddenExceptionFilter.handle",
        "ForbiddenException caught",
        exception,
        request
      )
    )

    return {
      status: HttpStatus.FORBIDDEN,
      message: exception.message || "Forbidden"
    }
  }
}
