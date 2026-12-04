export const TRANSACTIONS_MANAGER = Symbol("TRANSACTIONS_MANAGER")

export interface TransactionsManager {
  transaction<T>(callback: () => Promise<T>): Promise<T>
}
