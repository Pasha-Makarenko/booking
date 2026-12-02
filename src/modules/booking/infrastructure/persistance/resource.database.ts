import { Resource } from "@/modules/booking/domain/entities/resource.entity"
import { uuidv7 } from "@/modules/shared/infrastructure/utils/uuidv7"

export const resourceDatabase = new Map<string, Resource>()

const seedResources = [
  new Resource(
    uuidv7(),
    "Conference Room A",
    "Large conference room with projector and whiteboard"
  ),
  new Resource(
    uuidv7(),
    "Meeting Room B",
    "Small meeting room for up to 4 people"
  ),
  new Resource(uuidv7(), "Hot Desk C", "Standing desk near the window")
]

for (const resource of seedResources) {
  resourceDatabase.set(resource.id, resource)
}
