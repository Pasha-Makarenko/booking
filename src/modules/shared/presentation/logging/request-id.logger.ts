import { ConsoleLogger, ConsoleLoggerOptions, LogLevel } from "@nestjs/common"
import { RequestContext } from "@/modules/shared/application/interfaces/request-context"

export class RequestIdLogger extends ConsoleLogger {
  constructor(
    private readonly requestContext: RequestContext,
    options: ConsoleLoggerOptions
  ) {
    super(options)
  }

  protected getJsonLogObject(
    message: unknown,
    options: {
      context: string
      logLevel: LogLevel
      writeStreamType?: "stdout" | "stderr"
      errorStack?: unknown
    }
  ) {
    return {
      ...super.getJsonLogObject(message, options),
      requestId: this.requestContext.getRequestId() ?? null
    }
  }
}
