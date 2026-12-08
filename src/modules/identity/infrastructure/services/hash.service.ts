import type { PasswordHasher } from "@booking/password-hasher"
import { HashService } from "@/modules/identity/domain/services/hash.service"

export class PasswordHasherHashService implements HashService {
  constructor(private readonly hasher: PasswordHasher) {}

  hash(value: string) {
    return this.hasher.hash(value)
  }

  compare(value: string, hash: string) {
    return this.hasher.verify(value, hash)
  }
}
