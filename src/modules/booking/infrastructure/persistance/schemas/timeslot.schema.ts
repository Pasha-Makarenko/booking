import { defineEntity, p } from "@mikro-orm/core"
import { Timeslot } from "@/modules/booking/domain/value-objects/timeslot.value-object"
import { bindAccessors } from "@/modules/shared/infrastructure/persistance/utils/bind-accesors.util"

bindAccessors(Timeslot, ["startDate", "endDate"])

export const TimeslotSchema = defineEntity({
  name: "Timeslot",
  embeddable: true,
  properties: {
    startDate: p.datetime().fieldName("start_date").accessor(),
    endDate: p.datetime().fieldName("end_date").accessor()
  }
})

TimeslotSchema.setClass(Timeslot)
