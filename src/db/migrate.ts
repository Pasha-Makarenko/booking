import { MikroORM } from "@mikro-orm/postgresql"
import config from "./mikro-orm.config"

const main = async () => {
  const orm = await MikroORM.init(config)
  try {
    await orm.migrator.up()
  } finally {
    await orm.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
