export const HASH_SERVICE = Symbol("HASH_SERVICE")

export interface HashService {
  hash(value: string): string

  compare(value: string, hash: string): boolean
}
