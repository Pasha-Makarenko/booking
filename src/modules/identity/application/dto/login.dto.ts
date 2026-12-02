import { Dto } from "@/modules/shared/application/interfaces/dto.interface"
import {
  isEmail,
  isPassword,
  isString
} from "@/modules/shared/domain/validators"

export class LoginDto implements Dto {
  constructor(
    public readonly email: string,
    public readonly password: string,
    public readonly userAgent: string
  ) {}

  isValid() {
    return (
      isEmail(this.email) &&
      isPassword(this.password) &&
      isString(this.userAgent)
    )
  }
}
