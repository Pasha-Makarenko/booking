import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from "@nestjs/common"
import { FastifyReply, FastifyRequest } from "fastify"
import { ExceptionTranslator } from "@/modules/shared/application/interfaces/exception.translator"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"
import { ExceptionHandler } from "@/modules/shared/presentation/interfaces/excaption.handler"

const SENSITIVE_HEADERS = ["cookie", "authorization", "set-cookie"]
const SENSITIVE_FIELDS = ["password", "hashedPassword", "token"]

const redactHeaders = (headers: FastifyRequest["headers"]) =>
  Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [
      key,
      SENSITIVE_HEADERS.includes(key.toLowerCase()) ? "[redacted]" : value
    ])
  )

const redactBody = (body: unknown): unknown =>
  typeof body === "object" && body !== null
    ? Object.fromEntries(
        Object.entries(body).map(([key, value]) => [
          key,
          SENSITIVE_FIELDS.includes(key) ? "[redacted]" : value
        ])
      )
    : body

const clientErrorStatus = (error: unknown) => {
  const status = (error as { statusCode?: unknown })?.statusCode

  return typeof status === "number" && status >= 400 && status < 500
    ? status
    : null
}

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
      headers: redactHeaders(request.headers),
      body: redactBody(request.body)
    }
  }

  return result
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(
    private filters: Map<string, ExceptionHandler<unknown>>,
    private readonly logger: Logger,
    private readonly translator?: ExceptionTranslator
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

    const error =
      exception instanceof BaseException
        ? exception
        : (this.translator?.translate(exception) ?? exception)

    if (error instanceof BaseException) {
      const filter = this.filters.get(error.code)

      if (filter) {
        const result = filter.handle(error, host)
        status = result.status
        message = result.message
      }
    } else if (exception instanceof HttpException) {
      status = exception.getStatus()
      message = exception.message
    } else if (clientErrorStatus(exception) !== null) {
      status = clientErrorStatus(exception) as number
      message = exception.message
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
