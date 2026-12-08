import {
  DEFAULT_OPTIONS,
  type PasswordHasher,
  type PasswordHasherDependencies,
  type PasswordHasherOptions
} from "./contract"
import { formatHash, parseHash } from "./format"
import { Semaphore } from "./semaphore"

export const createPasswordHasher = (
  dependencies: PasswordHasherDependencies
): PasswordHasher => {
  const { crypto } = dependencies
  const options: PasswordHasherOptions = {
    ...DEFAULT_OPTIONS,
    ...dependencies.options
  }
  const limiter = new Semaphore(options.maxConcurrent)

  return {
    async hash(password) {
      const salt = crypto.randomBytes(options.saltLength)
      const key = await limiter.run(() =>
        crypto.deriveKey(password, salt, options.params)
      )

      return formatHash(options.params, salt, key)
    },

    async verify(password, stored) {
      const parsed = parseHash(stored)

      if (!parsed) {
        return false
      }

      const key = await limiter.run(() =>
        crypto.deriveKey(password, parsed.salt, parsed.params)
      )

      return crypto.equals(key, parsed.key)
    }
  }
}
