import { MikroOrmModuleOptions } from "@mikro-orm/nestjs"
import { PostgreSqlDriver } from "@mikro-orm/postgresql"
import { Logger } from "@nestjs/common"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"

const dbLogger = new Logger("Database")

export const getMikroOrmConfig = (
  configService: ConfigService
): MikroOrmModuleOptions => ({
  driver: PostgreSqlDriver,
  host: configService.values.database.host,
  port: configService.values.database.port,
  user: configService.values.database.user,
  password: configService.values.database.password,
  dbName: configService.values.database.name,
  debug: !configService.isProduction,
  logger: message => dbLogger.log(message),
  pool: {
    min: 2,
    max: 10,
    idleTimeoutMillis: 30000
  },
  driverOptions: { statement_timeout: 5000, connectionTimeoutMillis: 5000 },
  autoLoadEntities: true,
  registerRequestContext: true
})
