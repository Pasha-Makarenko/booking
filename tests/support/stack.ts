import { createPasswordHasher, NodeCrypto } from "@booking/password-hasher"
import type { EntityManager } from "@mikro-orm/postgresql"
import { CancelBooking } from "@/modules/booking/application/commands/cancel-booking.command"
import { CreateBooking } from "@/modules/booking/application/commands/create-booking.command"
import { Resource } from "@/modules/booking/domain/entities/resource"
import { BookingFactory } from "@/modules/booking/domain/factories/booking.factory"
import { MikroORMBookingRepository } from "@/modules/booking/infrastructure/persistance/repositories/booking.repository"
import { MikroOrmBookingReadRepository } from "@/modules/booking/infrastructure/persistance/repositories/booking-read.repository"
import { MikroOrmResourceRepository } from "@/modules/booking/infrastructure/persistance/repositories/resource.repository"
import { MikroOrmResourceReadRepository } from "@/modules/booking/infrastructure/persistance/repositories/resource-read.repository"
import { Register } from "@/modules/identity/application/commands/register.command"
import { AccountFactory } from "@/modules/identity/domain/factories/account.factory"
import { MikroORMAccountsRepository } from "@/modules/identity/infrastructure/persistance/repositories/accounts.repository"
import { MikroORMSessionsRepository } from "@/modules/identity/infrastructure/persistance/repositories/sessions.repository"
import { PasswordHasherHashService } from "@/modules/identity/infrastructure/services/hash.service"
import type { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { MikroORMTransactionsManager } from "@/modules/shared/infrastructure/persistance/managers/transactions.manager"
import { PostgresExceptionTranslator } from "@/modules/shared/infrastructure/persistance/translators/postgres.exception.translator"
import { CryptoIdGenerator } from "@/modules/shared/infrastructure/services/id-generator.service"
import { identityProviderStub } from "../mocks/shared/identity.provider"

export const silentLogger: Logger = {
  log: () => {},
  warn: () => {},
  error: () => {}
}

export const buildStack = (em: EntityManager, accountId: string | null) => {
  const ids = new CryptoIdGenerator()
  const translator = new PostgresExceptionTranslator()
  const transactions = new MikroORMTransactionsManager(
    em,
    translator,
    silentLogger
  )
  const bookings = new MikroORMBookingRepository(em)
  const resources = new MikroOrmResourceRepository(em)
  const accounts = new MikroORMAccountsRepository(em)
  const sessions = new MikroORMSessionsRepository(em)
  const identity = identityProviderStub(accountId)
  const bookingFactory = new BookingFactory(resources, bookings, ids)
  const accountFactory = new AccountFactory(
    accounts,
    new PasswordHasherHashService(
      createPasswordHasher({ crypto: new NodeCrypto() })
    ),
    ids
  )

  return {
    ids,
    transactions,
    bookings,
    resources,
    accounts,
    sessions,
    bookingReads: new MikroOrmBookingReadRepository(em),
    resourceReads: new MikroOrmResourceReadRepository(em),
    createBooking: new CreateBooking(
      transactions,
      bookings,
      bookingFactory,
      identity,
      silentLogger
    ),
    cancelBooking: new CancelBooking(
      transactions,
      bookings,
      identity,
      silentLogger
    ),
    register: new Register(accountFactory, accounts, transactions, silentLogger)
  }
}

export const createResource = async (em: EntityManager, name?: string) => {
  const ids = new CryptoIdGenerator()
  const resource = new Resource(
    ids.generate(),
    name ?? `Room ${ids.generate()}`,
    "test resource"
  )

  await em.fork().persist(resource).flush()

  return resource
}
