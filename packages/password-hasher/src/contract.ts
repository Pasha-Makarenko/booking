export interface ScryptParams {
  readonly cost: number
  readonly blockSize: number
  readonly parallelization: number
  readonly keyLength: number
}

export interface CryptoPrimitives {
  randomBytes(size: number): Uint8Array
  deriveKey(
    password: string,
    salt: Uint8Array,
    params: ScryptParams
  ): Promise<Uint8Array>
  equals(left: Uint8Array, right: Uint8Array): boolean
}

export interface PasswordHasherOptions {
  readonly params: ScryptParams
  readonly maxConcurrent: number
  readonly saltLength: number
}

export interface PasswordHasherDependencies {
  readonly crypto: CryptoPrimitives
  readonly options?: Partial<PasswordHasherOptions>
}

export interface PasswordHasher {
  hash(password: string): Promise<string>
  verify(password: string, stored: string): Promise<boolean>
}

export const DEFAULT_PARAMS: ScryptParams = {
  cost: 16384,
  blockSize: 8,
  parallelization: 1,
  keyLength: 64
}

export const DEFAULT_OPTIONS: PasswordHasherOptions = {
  params: DEFAULT_PARAMS,
  maxConcurrent: 4,
  saltLength: 16
}
