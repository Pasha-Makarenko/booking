import { defineEntity, p } from "@mikro-orm/core"
import { Account } from "@/modules/identity/domain/entities/account"
import { BaseSchema } from "@/modules/shared/infrastructure/persistance/schemas/base.schema"
import { bindAccessors } from "@/modules/shared/infrastructure/persistance/utils/bind-accesors.util"

bindAccessors(Account, ["email", "hashedPassword", "deletedAt"])

export const AccountSchema = defineEntity({
  name: "Account",
  extends: BaseSchema,
  tableName: "accounts",
  uniques: [
    {
      name: "accounts_email_active_unique",
      expression:
        'create unique index "accounts_email_active_unique" on "accounts" ("email") where "deleted_at" is null'
    }
  ],
  properties: {
    email: p.string().length(255).fieldName("email").accessor(),
    hashedPassword: p
      .string()
      .length(255)
      .fieldName("hashed_password")
      .accessor(),
    deletedAt: p.datetime().nullable().fieldName("deleted_at").accessor()
  }
})

AccountSchema.setClass(Account)
