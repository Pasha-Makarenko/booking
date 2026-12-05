import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"

export class Timeslot {
  constructor(
    private _startDate: Date,
    private _endDate: Date
  ) {
    if (!(this._startDate <= this._endDate)) {
      throw new InvalidDataException("Start date must be before end date")
    }
  }

  get startDate() {
    return this._startDate
  }

  get endDate() {
    return this._endDate
  }

  isOverlapping(other: Timeslot) {
    return this._startDate < other.endDate && this._endDate > other.startDate
  }
}
