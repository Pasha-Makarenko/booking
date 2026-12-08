import { createPasswordHasher, NodeCrypto } from "@booking/password-hasher"
import { MikroOrmModule } from "@mikro-orm/nestjs"
import { EntityManager } from "@mikro-orm/postgresql"
import { Logger, MiddlewareConsumer, Module, NestModule } from "@nestjs/common"
import { Login } from "@/modules/identity/application/commands/login.command"
import { Logout } from "@/modules/identity/application/commands/logout.command"
import { Refresh } from "@/modules/identity/application/commands/refresh.command"
import { Register } from "@/modules/identity/application/commands/register.command"
import { GetMe } from "@/modules/identity/application/queries/get-me.query"
import {
  ACCOUNT_FACTORY,
  AccountFactory
} from "@/modules/identity/domain/factories/account.factory"
import {
  ACCOUNTS_REPOSITORY,
  AccountsRepository
} from "@/modules/identity/domain/repositories/accounts.repository"
import {
  SESSIONS_REPOSITORY,
  SessionsRepository
} from "@/modules/identity/domain/repositories/sessions.repository"
import {
  HASH_SERVICE,
  HashService
} from "@/modules/identity/domain/services/hash.service"
import { MikroORMAccountsRepository } from "@/modules/identity/infrastructure/persistance/repositories/accounts.repository"
import { MikroORMSessionsRepository } from "@/modules/identity/infrastructure/persistance/repositories/sessions.repository"
import { AccountSchema } from "@/modules/identity/infrastructure/persistance/schemas/account.schema"
import { SessionSchema } from "@/modules/identity/infrastructure/persistance/schemas/session.schema"
import { AlsService } from "@/modules/identity/infrastructure/services/als.service"
import { PasswordHasherHashService } from "@/modules/identity/infrastructure/services/hash.service"
import { AlsIdentityProvider } from "@/modules/identity/infrastructure/services/identity.provider"
import { IdentityController } from "@/modules/identity/presentation/controllers/identity.controller"
import { IdentityMiddleware } from "@/modules/identity/presentation/middlewares/identity.middleware"
import {
  IDENTITY_PROVIDER,
  IdentityProvider
} from "@/modules/shared/application/interfaces/identity.provider"
import {
  TRANSACTIONS_MANAGER,
  TransactionsManager
} from "@/modules/shared/application/interfaces/transactions.manager"
import {
  ID_GENERATOR,
  IdGenerator
} from "@/modules/shared/domain/services/id-generator.service"
import { BaseSchema } from "@/modules/shared/infrastructure/persistance/schemas/base.schema"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"
import { SharedModule } from "@/modules/shared/shared.module"

@Module({
  imports: [
    SharedModule,
    MikroOrmModule.forFeature([BaseSchema, AccountSchema, SessionSchema])
  ],
  providers: [
    {
      provide: HASH_SERVICE,
      useFactory: () =>
        new PasswordHasherHashService(
          createPasswordHasher({ crypto: new NodeCrypto() })
        )
    },
    {
      provide: AlsService,
      useClass: AlsService
    },
    {
      provide: IDENTITY_PROVIDER,
      useFactory: (alsService: AlsService) =>
        new AlsIdentityProvider(
          alsService,
          new Logger(AlsIdentityProvider.name)
        ),
      inject: [AlsService]
    },
    {
      provide: ACCOUNTS_REPOSITORY,
      useFactory: (em: EntityManager) => new MikroORMAccountsRepository(em),
      inject: [EntityManager]
    },
    {
      provide: SESSIONS_REPOSITORY,
      useFactory: (em: EntityManager) => new MikroORMSessionsRepository(em),
      inject: [EntityManager]
    },
    {
      provide: ACCOUNT_FACTORY,
      useFactory: (
        accountsRepository: AccountsRepository,
        hashService: HashService,
        idGenerator: IdGenerator
      ) => new AccountFactory(accountsRepository, hashService, idGenerator),
      inject: [ACCOUNTS_REPOSITORY, HASH_SERVICE, ID_GENERATOR]
    },
    {
      provide: Register,
      useFactory: (
        accountFactory: AccountFactory,
        accountsRepository: AccountsRepository,
        transactionsManager: TransactionsManager
      ) =>
        new Register(
          accountFactory,
          accountsRepository,
          transactionsManager,
          new Logger(Register.name)
        ),
      inject: [ACCOUNT_FACTORY, ACCOUNTS_REPOSITORY, TRANSACTIONS_MANAGER]
    },
    {
      provide: Login,
      useFactory: (
        transactionsManager: TransactionsManager,
        accountsRepository: AccountsRepository,
        sessionsRepository: SessionsRepository,
        hashService: HashService,
        configService: ConfigService,
        idGenerator: IdGenerator
      ) =>
        new Login(
          transactionsManager,
          accountsRepository,
          sessionsRepository,
          hashService,
          new Logger(Login.name),
          configService.values.api.auth.sessionTtl,
          idGenerator
        ),
      inject: [
        TRANSACTIONS_MANAGER,
        ACCOUNTS_REPOSITORY,
        SESSIONS_REPOSITORY,
        HASH_SERVICE,
        ConfigService,
        ID_GENERATOR
      ]
    },
    {
      provide: Refresh,
      useFactory: (
        transactionsManager: TransactionsManager,
        configService: ConfigService
      ) =>
        new Refresh(
          transactionsManager,
          new Logger(Refresh.name),
          configService.values.api.auth.sessionTtl,
          configService.values.api.auth.sessionRefreshFactor
        ),
      inject: [TRANSACTIONS_MANAGER, ConfigService]
    },
    {
      provide: Logout,
      useFactory: (
        identityProvider: IdentityProvider,
        transactionsManager: TransactionsManager,
        sessionsRepository: SessionsRepository
      ) =>
        new Logout(
          identityProvider,
          transactionsManager,
          sessionsRepository,
          new Logger(Logout.name)
        ),
      inject: [IDENTITY_PROVIDER, TRANSACTIONS_MANAGER, SESSIONS_REPOSITORY]
    },
    {
      provide: GetMe,
      useFactory: (
        identityProvider: IdentityProvider,
        accountsRepository: AccountsRepository
      ) => new GetMe(identityProvider, accountsRepository),
      inject: [IDENTITY_PROVIDER, ACCOUNTS_REPOSITORY]
    }
  ],
  controllers: [IdentityController],
  exports: [IDENTITY_PROVIDER]
})
export class IdentityModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(IdentityMiddleware).forRoutes("*path")
  }
}
