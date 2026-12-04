export const IDENTITY_PROVIDER = Symbol("IDENTITY_PROVIDER")

export interface IdentityProvider {
  getCurrentSessionId(): string | null

  getCurrentAccountId(): string | null
}
