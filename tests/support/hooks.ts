import { after, beforeEach } from "node:test"
import { RequestContext } from "@mikro-orm/core"
import { closeOrm, getOrm, resetDatabase } from "./db"
import { buildStack } from "./stack"

type Stack = ReturnType<typeof buildStack>

export const useDatabase = () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  after(async () => {
    await closeOrm()
  })

  return async <T>(
    accountId: string | null,
    fn: (stack: Stack) => Promise<T>
  ): Promise<T> => {
    const { em } = await getOrm()

    return RequestContext.create(em, () => fn(buildStack(em, accountId)))
  }
}
