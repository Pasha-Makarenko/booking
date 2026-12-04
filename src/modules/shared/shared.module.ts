import { EntityManager } from "@mikro-orm/postgresql"
import { Logger, Module } from "@nestjs/common"
import { createConfig } from "@/config/config.init"
import { EXCEPTION_TRANSLATOR } from "@/modules/shared/application/interfaces/exception.translator"
import { TRANSACTIONS_MANAGER } from "@/modules/shared/application/interfaces/transactions.manager"
import { ID_GENERATOR } from "@/modules/shared/domain/services/id-generator.service"
import { MikroORMTransactionsManager } from "@/modules/shared/infrastructure/persistance/managers/transactions.manager"
import { PostgresExceptionTranslator } from "@/modules/shared/infrastructure/persistance/translators/postgres.exception.translator"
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
      provide: EXCEPTION_TRANSLATOR,
      useFactory: () => new PostgresExceptionTranslator()
    },
    {
      provide: TRANSACTIONS_MANAGER,
      useFactory: (
        em: EntityManager,
        translator: PostgresExceptionTranslator
      ) =>
        new MikroORMTransactionsManager(
          em,
          translator,
          new Logger(MikroORMTransactionsManager.name)
        ),
      inject: [EntityManager, EXCEPTION_TRANSLATOR]
    }
  ],
  exports: [
    ConfigService,
    ID_GENERATOR,
    TRANSACTIONS_MANAGER,
    EXCEPTION_TRANSLATOR
  ]
})
export class SharedModule {}
