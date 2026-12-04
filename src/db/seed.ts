import { MikroORM } from "@mikro-orm/postgresql"
import config from "./mikro-orm.config"
import { DatabaseSeeder } from "./seeders/DatabaseSeeder"

const main = async () => {
  const orm = await MikroORM.init(config)
  try {
    await orm.seeder.seed(DatabaseSeeder)
  } finally {
    await orm.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
