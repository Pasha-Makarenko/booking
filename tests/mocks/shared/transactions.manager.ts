import type { TransactionsManager } from "@/modules/shared/application/interfaces/transactions.manager"
import { spy } from "../spy"

export const transactionsManagerStub = () => ({
  transaction: spy((callback =>
    callback()) as TransactionsManager["transaction"])
})
