import type { IncomingMessage, ServerResponse } from "node:http"
import fastifyCookie from "@fastify/cookie"
import { MikroORM } from "@mikro-orm/postgresql"
import { Logger, RequestMethod, VersioningType } from "@nestjs/common"
import { NestFactory } from "@nestjs/core"
import {
  FastifyAdapter,
  NestFastifyApplication
} from "@nestjs/platform-fastify"
import { AppModule } from "@/app.module"
import { exceptionFilters } from "@/config/exceptions.filters"
import { EXCEPTION_TRANSLATOR } from "@/modules/shared/application/interfaces/exception.translator"
import { AsyncRequestContext } from "@/modules/shared/infrastructure/services/async-request-context"
import { uuidv7 } from "@/modules/shared/infrastructure/utils/uuidv7"
import { GlobalExceptionFilter } from "@/modules/shared/presentation/filters/global.exception.filter"
import { RequestIdLogger } from "@/modules/shared/presentation/logging/request-id.logger"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"

const REQUEST_ID_PATTERN = /^[\w-]{8,64}$/

async function bootstrap() {
  const requestContext = new AsyncRequestContext()

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    {
      logger: new RequestIdLogger(requestContext, {
        json: true,
        colors: process.env.NODE_ENV !== "production"
      })
    }
  )
  const configService = app.get(ConfigService)
  const orm = app.get(MikroORM)

  await orm.em.getConnection().execute("select now()")

  const httpLogger = new Logger("HTTP")

  app.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const incoming = req.headers["x-request-id"]
    const requestId =
      typeof incoming === "string" && REQUEST_ID_PATTERN.test(incoming)
        ? incoming
        : uuidv7()
    const startedAt = performance.now()

    res.setHeader("x-request-id", requestId)
    requestContext.run(requestId, () => {
      httpLogger.log({
        message: "Request received",
        method: req.method,
        url: req.url
      })
      res.on("finish", () =>
        requestContext.run(requestId, () =>
          httpLogger.log({
            message: "Request completed",
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            durationMs: Math.round(performance.now() - startedAt)
          })
        )
      )
      next()
    })
  })

  await app.register(fastifyCookie as any, {
    secret: configService.values.api.cookie.secret
  })

  app.enableCors({
    credentials: true,
    origin: "*"
  })
  app.enableShutdownHooks()
  app.setGlobalPrefix("api", {
    exclude: [{ path: "version", method: RequestMethod.GET }]
  })
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: "1"
  })
  app.useGlobalFilters(
    new GlobalExceptionFilter(
      exceptionFilters,
      new Logger(GlobalExceptionFilter.name),
      app.get(EXCEPTION_TRANSLATOR)
    )
  )

  await app.listen(configService.values.api.port, "0.0.0.0")
}

bootstrap()

export const n: number = "text"