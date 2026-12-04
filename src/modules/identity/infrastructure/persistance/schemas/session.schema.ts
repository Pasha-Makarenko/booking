import { defineEntity, p } from "@mikro-orm/core"
import { Session } from "@/modules/identity/domain/entities/session"
import { AccountSchema } from "@/modules/identity/infrastructure/persistance/schemas/account.schema"
import { BaseSchema } from "@/modules/shared/infrastructure/persistance/schemas/base.schema"
import { bindAccessors } from "@/modules/shared/infrastructure/persistance/utils/bind-accesors.util"

bindAccessors(Session, ["account", "userAgent", "expiredAt", "destroyedAt"])

export const SessionSchema = defineEntity({
  name: "Session",
  extends: BaseSchema,
  tableName: "sessions",
  properties: {
    account: () =>
      p
        .manyToOne(AccountSchema)
        .deleteRule("cascade")
        .fieldName("account_id")
        .index()
        .accessor(),
    userAgent: p.string().length(255).fieldName("user_agent").accessor(),
    expiredAt: p.datetime().index().fieldName("expired_at").accessor(),
    destroyedAt: p.datetime().nullable().fieldName("destroyed_at").accessor()
  }
})

SessionSchema.setClass(Session)
