import { MikroORM } from "@mikro-orm/postgresql"
import config from "../../mikro-orm.config"

const init = async () =>
  (await MikroORM.init({ ...config, debug: false })) as unknown as MikroORM

let orm: MikroORM | undefined

export const getOrm = async () => {
  orm ??= await init()

  return orm
}

export const closeOrm = async () => {
  await orm?.close()
  orm = undefined
}

export const resetDatabase = async () => {
  const { em } = await getOrm()

  await em
    .getConnection()
    .execute(
      "truncate table bookings, sessions, accounts, resources restart identity cascade"
    )
}
