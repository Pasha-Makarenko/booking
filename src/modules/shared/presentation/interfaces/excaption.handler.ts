import { ArgumentsHost } from "@nestjs/common"

export interface ExceptionHandler<T> {
  handle(
    exception: T,
    host: ArgumentsHost
  ): {
    status: number
    message: string
  }
}
