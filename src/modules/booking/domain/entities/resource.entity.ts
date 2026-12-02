import { BaseEntity } from "@/modules/shared/domain/entites/base.entity"

export class Resource extends BaseEntity {
  constructor(
    id: string,
    private _name: string,
    private _description: string
  ) {
    super(id)
  }

  get name() {
    return this._name
  }

  get description() {
    return this._description
  }
}
