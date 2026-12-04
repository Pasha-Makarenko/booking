import type { IdentityProvider } from "@/modules/shared/application/interfaces/identity.provider"
import { spy, unused } from "../spy"

export const identityProviderStub = (accountId: string | null) =>
  ({
    getCurrentAccountId: spy(() => accountId),
    getCurrentSessionId: unused("IdentityProvider.getCurrentSessionId")
  }) satisfies IdentityProvider
