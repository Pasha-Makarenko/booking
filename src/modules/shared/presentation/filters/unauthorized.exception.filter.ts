import { ArgumentsHost, HttpStatus } from "@nestjs/common"
import { FastifyRequest } from "fastify"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { UnauthorizedException } from "@/modules/shared/domain/exceptions/unauthorized.exception"
import { errorMessage } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export class UnauthorizedExceptionFilter
  implements ExceptionHandler<UnauthorizedException>
{
  constructor(private readonly logger: Logger) {}

  handle(exception: UnauthorizedException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const request = ctx.getRequest<FastifyRequest>()

    this.logger.warn(
      errorMessage(
        "UnauthorizedExceptionFilter.handle",
        "UnauthorizedExceptionFilter caught",
        exception,
        request
      )
    )

    return {
      status: HttpStatus.UNAUTHORIZED,
      message: exception.message
    }
  }
}
