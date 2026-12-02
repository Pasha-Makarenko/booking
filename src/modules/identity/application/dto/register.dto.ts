import { Dto } from "@/modules/shared/application/interfaces/dto.interface"
import { isEmail, isPassword } from "@/modules/shared/domain/validators"

export class RegisterDto implements Dto {
  constructor(
    public readonly email: string,
    public readonly password: string
  ) {}

  isValid() {
    return isEmail(this.email) && isPassword(this.password)
  }
}
