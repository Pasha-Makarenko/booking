import { Module } from "@nestjs/common"
import { BookingModule } from "@/modules/booking/booking.module"
import { IdentityModule } from "@/modules/identity/identity.module"
import { SharedModule } from "@/modules/shared/shared.module"

@Module({
  imports: [SharedModule, IdentityModule, BookingModule]
})
export class AppModule {}
