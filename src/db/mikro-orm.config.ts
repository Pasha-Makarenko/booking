import { defineConfig } from "@mikro-orm/core"
import { Migrator } from "@mikro-orm/migrations"
import { PostgreSqlDriver } from "@mikro-orm/postgresql"
import { SeedManager } from "@mikro-orm/seeder"
import { createConfig } from "@/config/config.init"
import { BookingSchema } from "@/modules/booking/infrastructure/persistance/schemas/booking.schema"
import { ResourceSchema } from "@/modules/booking/infrastructure/persistance/schemas/resource.schema"
import { TimeslotSchema } from "@/modules/booking/infrastructure/persistance/schemas/timeslot.schema"
import { AccountSchema } from "@/modules/identity/infrastructure/persistance/schemas/account.schema"
import { SessionSchema } from "@/modules/identity/infrastructure/persistance/schemas/session.schema"
import { BaseSchema } from "@/modules/shared/infrastructure/persistance/schemas/base.schema"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"

const config = new ConfigService(createConfig(process.env))

export default defineConfig({
  driver: PostgreSqlDriver,
  host: config.values.database.host,
  port: config.values.database.port,
  user: config.values.database.user,
  password: config.values.database.password,
  dbName: config.values.database.name,
  entities: [
    AccountSchema,
    SessionSchema,
    ResourceSchema,
    BookingSchema,
    TimeslotSchema,
    BaseSchema
  ],
  debug: !config.isProduction,
  migrations: {
    tableName: "mikro_orm_migrations",
    path: "./dist/db/migrations",
    pathTs: "./src/db/migrations",
    glob: "!(*.d).{js,ts,cjs,mjs}",
    transactional: true,
    disableForeignKeys: false,
    allOrNothing: true
  },
  seeder: {
    defaultSeeder: "DatabaseSeeder",
    path: "./dist/db/seeders",
    pathTs: "./src/db/seeders",
    glob: "!(*.d).{js,ts,cjs,mjs}",
    emit: "ts",
    fileName: (className: string) => className
  },
  extensions: [Migrator, SeedManager]
})
