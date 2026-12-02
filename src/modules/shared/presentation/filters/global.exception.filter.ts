import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus
} from "@nestjs/common"
import { FastifyReply, FastifyRequest } from "fastify"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

export const errorMessage = (
  operation: string,
  message: string,
  exception: Error,
  request: FastifyRequest
) => {
  const result = {
    operation,
    message,
    exception: {
      name: exception.name,
      message: exception.message,
      stack: exception.stack,
      ...(exception instanceof BaseException && {
        code: exception.code,
        ...(exception.details !== undefined && {
          details: exception.details
        })
      })
    },
    request: {
      method: request.method,
      url: request.url,
      headers: request.headers,
      body: request.body
    }
  }

  return result
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(
    private filters: Map<string, ExceptionHandler<unknown>>,
    private readonly logger: Logger
  ) {}

  catch(exception: Error, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<FastifyReply>()
    const request = ctx.getRequest<FastifyRequest>()

    if (request.url === "/favicon.ico") {
      return response.status(HttpStatus.NO_CONTENT).send()
    }

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let message = "Internal server error"

    if (exception instanceof BaseException) {
      const filter = this.filters.get(exception.code)

      if (filter) {
        const result = filter.handle(exception, host)
        status = result.status
        message = result.message
      }
    } else {
      this.logger.error(
        errorMessage(
          "GlobalExceptionFilter.catch",
          "Unhandled exception caught by global filter",
          exception,
          request
        )
      )
    }

    const payload = { statusCode: status, message }

    if (typeof response.code === "function") {
      return response.code(status).send(payload)
    }

    if (typeof response.status === "function") {
      return response.status(status).send(payload)
    }
  }
}
