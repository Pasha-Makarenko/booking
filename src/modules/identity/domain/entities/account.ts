import { BaseEntity } from "@/modules/shared/domain/entites/base.entity"
import { ConflictException } from "@/modules/shared/domain/exceptions/conflict.exception"

export class Account extends BaseEntity {
  private _deletedAt: Date | null = null

  constructor(
    id: string,
    private _email: string,
    private _hashedPassword: string
  ) {
    super(id)
  }

  get email() {
    return this._email
  }

  get hashedPassword() {
    return this._hashedPassword
  }

  get deletedAt() {
    return this._deletedAt
  }

  delete() {
    if (this._deletedAt) {
      throw new ConflictException("Account is already deleted", {
        accountId: this._id
      })
    }

    this._deletedAt = new Date()
  }
}
