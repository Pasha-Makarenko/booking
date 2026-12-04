import { Account } from "@/modules/identity/domain/entities/account"
import { BaseEntity } from "@/modules/shared/domain/entites/base.entity"
import { ConflictException } from "@/modules/shared/domain/exceptions/conflict.exception"

export class Session extends BaseEntity {
  private _destroyedAt: Date | null = null

  constructor(
    id: string,
    private _account: Account,
    private _userAgent: string,
    private _expiredAt: Date
  ) {
    super(id)
  }

  get account() {
    return this._account
  }

  get userAgent() {
    return this._userAgent
  }

  get expiredAt() {
    return this._expiredAt
  }

  get destroyedAt() {
    return this._destroyedAt
  }

  needsRefresh(ttl: number, remainingFactor: number) {
    return this._expiredAt.getTime() - Date.now() <= ttl * remainingFactor
  }

  refresh(ttl: number, remainingFactor: number) {
    const now = Date.now()
    const remainingTtl = this._expiredAt.getTime() - now

    if (remainingTtl < 0) {
      return this.destroy()
    }

    if (remainingTtl > ttl * remainingFactor) {
      return
    }

    this._expiredAt = new Date(now + ttl)
  }

  destroy() {
    if (this._destroyedAt) {
      throw new ConflictException("Session is already destroyed", {
        sessionId: this._id
      })
    }

    this._destroyedAt = new Date()
  }
}
