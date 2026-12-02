import { ArgumentsHost, HttpStatus } from "@nestjs/common"
import { FastifyRequest } from "fastify"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import { errorMessage } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export class InvalidDataExceptionFilter
  implements ExceptionHandler<InvalidDataException>
{
  constructor(private readonly logger: Logger) {}

  handle(exception: InvalidDataException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const request = ctx.getRequest<FastifyRequest>()

    this.logger.warn(
      errorMessage(
        "InvalidDataExceptionFilter.handle",
        "InvalidDataExceptionFilter caught",
        exception,
        request
      )
    )

    return {
      status: HttpStatus.BAD_REQUEST,
      message: exception.message
    }
  }
}
