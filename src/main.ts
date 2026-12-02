import fastifyCookie from "@fastify/cookie"
import {
  ConsoleLogger,
  Logger,
  RequestMethod,
  VersioningType
} from "@nestjs/common"
import { NestFactory } from "@nestjs/core"
import {
  FastifyAdapter,
  NestFastifyApplication
} from "@nestjs/platform-fastify"
import { AppModule } from "@/app.module"
import { exceptionFilters } from "@/config/exceptions.filters"
import { GlobalExceptionFilter } from "@/modules/shared/presentation/filters/global.exception.filter"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    {
      logger: new ConsoleLogger({
        json: true,
        colors: true
      })
    }
  )
  const configService = app.get(ConfigService)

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
      new Logger(GlobalExceptionFilter.name)
    )
  )

  await app.listen(configService.values.api.port, "0.0.0.0")
}

bootstrap()
