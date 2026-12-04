import { ArgumentsHost, HttpStatus } from "@nestjs/common"
import { FastifyRequest } from "fastify"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { NotFoundException } from "@/modules/shared/domain/exceptions/not-found.exception"
import { errorMessage } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export class NotFoundExceptionFilter
  implements ExceptionHandler<NotFoundException>
{
  constructor(private readonly logger: Logger) {}

  handle(exception: NotFoundException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const request = ctx.getRequest<FastifyRequest>()

    this.logger.warn(
      errorMessage(
        "NotFoundExceptionFilter.handle",
        "NotFoundExceptionFilter caught",
        exception,
        request
      )
    )

    return {
      status: HttpStatus.NOT_FOUND,
      message: exception.message
    }
  }
}
