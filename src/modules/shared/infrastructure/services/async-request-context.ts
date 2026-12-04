import { AsyncLocalStorage } from "node:async_hooks"
import { RequestContext } from "@/modules/shared/application/interfaces/request-context"

interface RequestStore {
  requestId: string
}

export class AsyncRequestContext implements RequestContext {
  private readonly storage = new AsyncLocalStorage<RequestStore>()

  run<T>(requestId: string, callback: () => T): T {
    return this.storage.run({ requestId }, callback)
  }

  getRequestId() {
    return this.storage.getStore()?.requestId
  }
}
