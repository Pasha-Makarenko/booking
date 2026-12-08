import { DEFAULT_PARAMS, type ScryptParams } from "./contract"

const PREFIX = "scrypt"
const SEPARATOR = "$"
const LEGACY_SEPARATOR = ":"

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("")

const fromHex = (value: string) => {
  if (
    value.length === 0 ||
    value.length % 2 !== 0 ||
    /[^0-9a-f]/i.test(value)
  ) {
    return null
  }

  const bytes = new Uint8Array(value.length / 2)

  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16)
  }

  return bytes
}

export interface ParsedHash {
  readonly params: ScryptParams
  readonly salt: Uint8Array
  readonly key: Uint8Array
}

export const formatHash = (
  params: ScryptParams,
  salt: Uint8Array,
  key: Uint8Array
) =>
  [
    PREFIX,
    params.cost,
    params.blockSize,
    params.parallelization,
    toHex(salt),
    toHex(key)
  ].join(SEPARATOR)

export const parseHash = (stored: string): ParsedHash | null => {
  if (stored.startsWith(PREFIX + SEPARATOR)) {
    const [, cost, blockSize, parallelization, saltHex, keyHex, ...rest] =
      stored.split(SEPARATOR)
    const salt = fromHex(saltHex ?? "")
    const key = fromHex(keyHex ?? "")
    const numbers = [cost, blockSize, parallelization].map(Number)

    if (
      rest.length > 0 ||
      !salt ||
      !key ||
      numbers.some(n => !Number.isInteger(n) || n < 1)
    ) {
      return null
    }

    return {
      params: {
        cost: numbers[0],
        blockSize: numbers[1],
        parallelization: numbers[2],
        keyLength: key.length
      },
      salt,
      key
    }
  }

  const parts = stored.split(LEGACY_SEPARATOR)

  if (parts.length !== 2) {
    return null
  }

  const salt = new TextEncoder().encode(parts[0])
  const key = fromHex(parts[1])

  if (parts[0].length === 0 || !key) {
    return null
  }

  return { params: { ...DEFAULT_PARAMS, keyLength: key.length }, salt, key }
}
