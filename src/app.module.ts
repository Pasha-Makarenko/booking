import { MikroOrmModule } from "@mikro-orm/nestjs"
import { PostgreSqlDriver } from "@mikro-orm/postgresql"
import { Module } from "@nestjs/common"
import { getMikroOrmConfig } from "@/config/database.config"
import { BookingModule } from "@/modules/booking/booking.module"
import { IdentityModule } from "@/modules/identity/identity.module"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"
import { SharedModule } from "@/modules/shared/shared.module"

@Module({
  imports: [
    MikroOrmModule.forRootAsync({
      imports: [SharedModule],
      useFactory: getMikroOrmConfig,
      driver: PostgreSqlDriver,
      inject: [ConfigService]
    }),
    SharedModule,
    IdentityModule,
    BookingModule
  ]
})
export class AppModule {}
