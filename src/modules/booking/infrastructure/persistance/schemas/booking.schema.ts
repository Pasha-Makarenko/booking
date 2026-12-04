import { defineEntity, p } from "@mikro-orm/core"
import { Booking } from "@/modules/booking/domain/entities/booking"
import { ResourceSchema } from "@/modules/booking/infrastructure/persistance/schemas/resource.schema"
import { TimeslotSchema } from "@/modules/booking/infrastructure/persistance/schemas/timeslot.schema"
import { BaseSchema } from "@/modules/shared/infrastructure/persistance/schemas/base.schema"
import { bindAccessors } from "@/modules/shared/infrastructure/persistance/utils/bind-accesors.util"

bindAccessors(Booking, ["accountId", "resource", "timeslot", "cancelledAt"])

export const BookingSchema = defineEntity({
  name: "Booking",
  extends: BaseSchema,
  tableName: "bookings",
  checks: [
    {
      name: "bookings_timeslot_valid",
      expression: '"end_date" > "start_date"'
    }
  ],
  properties: {
    accountId: p.uuid().fieldName("account_id").index().accessor(),
    resource: () =>
      p
        .manyToOne(ResourceSchema)
        .deleteRule("cascade")
        .fieldName("resource_id")
        .index()
        .accessor(),
    timeslot: () => p.embedded(TimeslotSchema).prefix(false).accessor(),
    cancelledAt: p.datetime().nullable().fieldName("cancelled_at").accessor()
  }
})

BookingSchema.setClass(Booking)
