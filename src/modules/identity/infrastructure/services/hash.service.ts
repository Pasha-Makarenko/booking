import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { HashService } from "@/modules/identity/domain/services/hash.service"

const SEPARATOR = ":"

export class CryptoHashService implements HashService {
  hash(value: string) {
    const salt = randomBytes(16).toString("hex")
    const derivedKey = scryptSync(value, salt, 64)
    return salt + SEPARATOR + derivedKey.toString("hex")
  }

  compare(value: string, hash: string) {
    const [salt, key] = hash.split(SEPARATOR)
    const keyBuffer = Buffer.from(key, "hex")
    const derivedKey = scryptSync(value, salt, 64)
    return timingSafeEqual(keyBuffer, derivedKey)
  }
}
