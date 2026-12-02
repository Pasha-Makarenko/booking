import { Module } from "@nestjs/common"
import { createConfig } from "@/config/config.init"
import { TRANSACTIONS_MANAGER } from "@/modules/shared/application/interfaces/transactions.manager"
import { ID_GENERATOR } from "@/modules/shared/domain/services/id-generator.service"
import { MikroORMTransactionsManager } from "@/modules/shared/infrastructure/persistance/managers/transactions.manager"
import { CryptoIdGenerator } from "@/modules/shared/infrastructure/services/id-generator.service"
import { VersionController } from "@/modules/shared/presentation/controllers/version.controller"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"

@Module({
  controllers: [VersionController],
  providers: [
    {
      provide: ConfigService,
      useValue: new ConfigService(createConfig(process.env))
    },
    {
      provide: ID_GENERATOR,
      useFactory: () => new CryptoIdGenerator()
    },
    {
      provide: TRANSACTIONS_MANAGER,
      useValue: new MikroORMTransactionsManager()
    }
  ],
  exports: [ConfigService, ID_GENERATOR, TRANSACTIONS_MANAGER]
})
export class SharedModule {}
