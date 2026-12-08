import { writeSync } from "node:fs"
import { ConsoleLogger, ConsoleLoggerOptions, LogLevel } from "@nestjs/common"
import { RequestContext } from "@/modules/shared/application/interfaces/request-context"

type Stream = "stdout" | "stderr"

const FD: Record<Stream, number> = { stdout: 1, stderr: 2 }
const FLUSH_INTERVAL_MS = 10

type JsonLogOptions = {
  context: string
  logLevel: LogLevel
  writeStreamType?: Stream
  errorStack?: unknown
}

export class RequestIdLogger extends ConsoleLogger {
  private readonly pending: Record<Stream, string[]> = {
    stdout: [],
    stderr: []
  }
  private timer: NodeJS.Timeout | null = null

  constructor(
    private readonly requestContext: RequestContext,
    private readonly jsonOptions: ConsoleLoggerOptions
  ) {
    super(jsonOptions)
    process.on("exit", () => this.flush())
  }

  protected getJsonLogObject(message: unknown, options: JsonLogOptions) {
    return {
      ...super.getJsonLogObject(message, options),
      requestId: this.requestContext.getRequestId() ?? null
    }
  }

  protected printAsJson(message: unknown, options: JsonLogOptions) {
    if (!this.jsonOptions.json || this.jsonOptions.colors) {
      return super.printAsJson(message, options)
    }

    const stream = options.writeStreamType ?? "stdout"
    const line = this.stringifyJsonLogObject(
      this.getJsonLogObject(message, options)
    )

    this.pending[stream].push(line)

    if (stream === "stderr") {
      return this.flush()
    }

    this.timer ??= setTimeout(() => this.flush(), FLUSH_INTERVAL_MS).unref()
  }

  flush() {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }

    for (const stream of ["stdout", "stderr"] as const) {
      const lines = this.pending[stream]

      if (lines.length === 0) {
        continue
      }

      this.pending[stream] = []
      this.write(FD[stream], `${lines.join("\n")}\n`)
    }
  }

  private write(fd: number, text: string) {
    let buffer = Buffer.from(text)

    while (buffer.length > 0) {
      try {
        const written = writeSync(fd, buffer)
        buffer = buffer.subarray(written)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EAGAIN") {
          return
        }
      }
    }
  }
}
