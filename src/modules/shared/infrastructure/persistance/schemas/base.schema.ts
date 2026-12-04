import { defineEntity, p } from "@mikro-orm/core"
import { BaseEntity } from "@/modules/shared/domain/entites/base.entity"
import { bindAccessors } from "@/modules/shared/infrastructure/persistance/utils/bind-accesors.util"

bindAccessors(BaseEntity, ["id", "createdAt", "updatedAt"])

export const BaseSchema = defineEntity({
  name: "BaseEntity",
  abstract: true,
  properties: {
    id: p.uuid().primary().fieldName("id").accessor(),
    createdAt: p
      .datetime()
      .onCreate(() => new Date())
      .fieldName("created_at")
      .accessor(),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date())
      .fieldName("updated_at")
      .accessor()
  }
})
BaseSchema.setClass(BaseEntity)
