import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import { MikroORM } from "@mikro-orm/postgresql"
import config from "./mikro-orm.config"

const dir = process.argv[2]

const main = async () => {
  if (!dir) {
    throw new Error("Usage: sql-steps.ts <dir>")
  }

  const orm = await MikroORM.init(config)
  const db = orm.em.getConnection()

  try {
    await db.execute(
      "create table if not exists db_steps (name text primary key, applied_at timestamptz not null default now())"
    )
    const applied = new Set(
      (await db.execute<{ name: string }[]>("select name from db_steps")).map(
        row => row.name
      )
    )
    const files = (await readdir(dir)).filter(f => f.endsWith(".sql")).sort()

    for (const file of files) {
      const name = join(dir, file)
      if (applied.has(name)) {
        console.log(`skip ${name}`)
        continue
      }
      const started = Date.now()
      await db.execute(await readFile(name, "utf8"))
      await db.execute("insert into db_steps (name) values (?)", [name])
      console.log(`applied ${name} in ${Date.now() - started} ms`)
    }
  } finally {
    await orm.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
