import { defineEntity, p } from "@mikro-orm/core"
import { Resource } from "@/modules/booking/domain/entities/resource"
import { BaseSchema } from "@/modules/shared/infrastructure/persistance/schemas/base.schema"
import { bindAccessors } from "@/modules/shared/infrastructure/persistance/utils/bind-accesors.util"

bindAccessors(Resource, ["name", "description"])

export const ResourceSchema = defineEntity({
  name: "Resource",
  extends: BaseSchema,
  tableName: "resources",
  uniques: [{ properties: ["name"] as const }],
  properties: {
    name: p.string().length(255).index().fieldName("name").accessor(),
    description: p.string().fieldName("description").accessor()
  }
})

ResourceSchema.setClass(Resource)
