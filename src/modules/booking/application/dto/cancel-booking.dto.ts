import { Dto } from "@/modules/shared/application/interfaces/dto.interface"
import { isUuid } from "@/modules/shared/domain/validators"

export class CancelBookingDto implements Dto {
  constructor(public readonly bookingId: string) {}

  isValid() {
    return isUuid(this.bookingId)
  }
}
