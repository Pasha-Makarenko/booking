import { randomBytes, scrypt, timingSafeEqual } from "node:crypto"
import type { CryptoPrimitives, ScryptParams } from "../contract"

export class NodeCrypto implements CryptoPrimitives {
  randomBytes(size: number) {
    return randomBytes(size)
  }

  deriveKey(password: string, salt: Uint8Array, params: ScryptParams) {
    return new Promise<Uint8Array>((resolve, reject) => {
      scrypt(
        password,
        salt,
        params.keyLength,
        {
          N: params.cost,
          r: params.blockSize,
          p: params.parallelization
        },
        (error, key) => (error ? reject(error) : resolve(key))
      )
    })
  }

  equals(left: Uint8Array, right: Uint8Array) {
    return left.length === right.length && timingSafeEqual(left, right)
  }
}
