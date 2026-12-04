import { Dto } from "@/modules/shared/application/interfaces/dto.interface"
import { isDate, isUuid } from "@/modules/shared/domain/validators"

export class CreateBookingDto implements Dto {
  constructor(
    public readonly resourceId: string,
    public readonly startDate: Date,
    public readonly endDate: Date
  ) {}

  isValid() {
    return (
      isUuid(this.resourceId) && isDate(this.startDate) && isDate(this.endDate)
    )
  }
}
