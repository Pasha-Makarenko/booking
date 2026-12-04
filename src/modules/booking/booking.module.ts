import { MikroOrmModule } from "@mikro-orm/nestjs"
import { EntityManager } from "@mikro-orm/postgresql"
import { Logger, Module } from "@nestjs/common"
import { CancelBooking } from "@/modules/booking/application/commands/cancel-booking.command"
import { CreateBooking } from "@/modules/booking/application/commands/create-booking.command"
import {
  BOOKING_READ_REPOSITORY,
  BookingReadRepository
} from "@/modules/booking/application/interfaces/booking-read.repository"
import {
  RESOURCE_READ_REPOSITORY,
  ResourceReadRepository
} from "@/modules/booking/application/interfaces/resource-read.repository"
import { GetBooking } from "@/modules/booking/application/queries/get-booking.query"
import { GetBookingList } from "@/modules/booking/application/queries/get-booking-list.query"
import { GetResource } from "@/modules/booking/application/queries/get-resource.query"
import { GetResourceList } from "@/modules/booking/application/queries/get-resource-list.query"
import {
  BOOKING_FACTORY,
  BookingFactory
} from "@/modules/booking/domain/factories/booking.factory"
import {
  BOOKING_REPOSITORY,
  BookingRepository
} from "@/modules/booking/domain/repositories/booking.repository"
import {
  RESOURCE_REPOSITORY,
  ResourceRepository
} from "@/modules/booking/domain/repositories/resource.repository"
import { MikroORMBookingRepository } from "@/modules/booking/infrastructure/persistance/repositories/booking.repository"
import { MikroOrmBookingReadRepository } from "@/modules/booking/infrastructure/persistance/repositories/booking-read.repository"
import { MikroOrmResourceRepository } from "@/modules/booking/infrastructure/persistance/repositories/resource.repository"
import { MikroOrmResourceReadRepository } from "@/modules/booking/infrastructure/persistance/repositories/resource-read.repository"
import { ResourceSchema } from "@/modules/booking/infrastructure/persistance/schemas/resource.schema"
import { TimeslotSchema } from "@/modules/booking/infrastructure/persistance/schemas/timeslot.schema"
import { BookingController } from "@/modules/booking/presentation/controllers/booking.controller"
import { ResourceController } from "@/modules/booking/presentation/controllers/resource.controller"
import { IdentityModule } from "@/modules/identity/identity.module"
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
import { SharedModule } from "@/modules/shared/shared.module"
import { BookingSchema } from "./infrastructure/persistance/schemas/booking.schema"

@Module({
  imports: [
    SharedModule,
    IdentityModule,
    MikroOrmModule.forFeature([
      BaseSchema,
      ResourceSchema,
      BookingSchema,
      TimeslotSchema
    ])
  ],
  controllers: [BookingController, ResourceController],
  providers: [
    {
      provide: BOOKING_REPOSITORY,
      useFactory: (em: EntityManager) => new MikroORMBookingRepository(em),
      inject: [EntityManager]
    },
    {
      provide: BOOKING_READ_REPOSITORY,
      useFactory: (em: EntityManager) => new MikroOrmBookingReadRepository(em),
      inject: [EntityManager]
    },
    {
      provide: RESOURCE_REPOSITORY,
      useFactory: (em: EntityManager) => new MikroOrmResourceRepository(em),
      inject: [EntityManager]
    },
    {
      provide: RESOURCE_READ_REPOSITORY,
      useFactory: (em: EntityManager) => new MikroOrmResourceReadRepository(em),
      inject: [EntityManager]
    },
    {
      provide: BOOKING_FACTORY,
      useFactory: (
        resourceRepository: ResourceRepository,
        bookingRepository: BookingRepository,
        idGenerator: IdGenerator
      ) =>
        new BookingFactory(resourceRepository, bookingRepository, idGenerator),
      inject: [RESOURCE_REPOSITORY, BOOKING_REPOSITORY, ID_GENERATOR]
    },
    {
      provide: CreateBooking,
      useFactory: (
        transactionsManager: TransactionsManager,
        bookingRepository: BookingRepository,
        bookingFactory: BookingFactory,
        identityProvider: IdentityProvider
      ) =>
        new CreateBooking(
          transactionsManager,
          bookingRepository,
          bookingFactory,
          identityProvider,
          new Logger(CreateBooking.name)
        ),
      inject: [
        TRANSACTIONS_MANAGER,
        BOOKING_REPOSITORY,
        BOOKING_FACTORY,
        IDENTITY_PROVIDER
      ]
    },
    {
      provide: CancelBooking,
      useFactory: (
        transactionsManager: TransactionsManager,
        bookingRepository: BookingRepository,
        identityProvider: IdentityProvider
      ) =>
        new CancelBooking(
          transactionsManager,
          bookingRepository,
          identityProvider,
          new Logger(CancelBooking.name)
        ),
      inject: [TRANSACTIONS_MANAGER, BOOKING_REPOSITORY, IDENTITY_PROVIDER]
    },
    {
      provide: GetBooking,
      useFactory: (
        bookingRepository: BookingRepository,
        identityProvider: IdentityProvider
      ) =>
        new GetBooking(
          bookingRepository,
          identityProvider,
          new Logger(GetBooking.name)
        ),
      inject: [BOOKING_REPOSITORY, IDENTITY_PROVIDER]
    },
    {
      provide: GetBookingList,
      useFactory: (
        bookingReadRepository: BookingReadRepository,
        identityProvider: IdentityProvider
      ) =>
        new GetBookingList(
          bookingReadRepository,
          identityProvider,
          new Logger(GetBookingList.name)
        ),
      inject: [BOOKING_READ_REPOSITORY, IDENTITY_PROVIDER]
    },
    {
      provide: GetResource,
      useFactory: (
        resourceRepository: ResourceRepository,
        bookingRepository: BookingRepository
      ) =>
        new GetResource(
          resourceRepository,
          bookingRepository,
          new Logger(GetResource.name)
        ),
      inject: [RESOURCE_REPOSITORY, BOOKING_REPOSITORY]
    },
    {
      provide: GetResourceList,
      useFactory: (resourceReadRepository: ResourceReadRepository) =>
        new GetResourceList(
          resourceReadRepository,
          new Logger(GetResourceList.name)
        ),
      inject: [RESOURCE_READ_REPOSITORY]
    }
  ]
})
export class BookingModule {}
