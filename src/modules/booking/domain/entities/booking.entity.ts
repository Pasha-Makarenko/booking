import { BaseEntity } from "@/modules/shared/domain/entites/base.entity"
import { ConflictException } from "@/modules/shared/domain/exceptions/conflict.exception"
import { Timeslot } from "../value-objects/timeslot.value-object"
import { Resource } from "./resource.entity"

export class Booking extends BaseEntity {
  private _cancelledAt: Date | null = null

  constructor(
    id: string,
    private _accountId: string,
    private _resource: Resource,
    private _timeslot: Timeslot
  ) {
    super(id)
  }

  get resource() {
    return this._resource
  }

  get accountId() {
    return this._accountId
  }

  get timeslot() {
    return this._timeslot
  }

  get cancelledAt() {
    return this._cancelledAt
  }

  cancel() {
    if (this._cancelledAt) {
      throw new ConflictException("Booking already cancelled")
    }

    this._cancelledAt = new Date()
  }
}
