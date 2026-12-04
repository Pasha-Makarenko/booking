import { ArgumentsHost, HttpStatus } from "@nestjs/common"
import { FastifyRequest } from "fastify"
import { DataSourceUnavailableException } from "@/modules/shared/application/exceptions/data-source-unavailable.exception"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { errorMessage } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export class DataSourceUnavailableExceptionFilter
  implements ExceptionHandler<DataSourceUnavailableException>
{
  constructor(private readonly logger: Logger) {}

  handle(exception: DataSourceUnavailableException, host: ArgumentsHost) {
    const request = host.switchToHttp().getRequest<FastifyRequest>()

    this.logger.error(
      errorMessage(
        "DataSourceUnavailableExceptionFilter.handle",
        "Data source is unavailable",
        exception,
        request
      )
    )

    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      message: "Service temporarily unavailable"
    }
  }
}
