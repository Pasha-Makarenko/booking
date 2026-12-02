import { IdGenerator } from "@/modules/shared/domain/services/id-generator.service"
import { uuidv7 } from "@/modules/shared/infrastructure/utils/uuidv7"

export class CryptoIdGenerator implements IdGenerator {
  generate() {
    return uuidv7()
  }
}
