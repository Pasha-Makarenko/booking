import type { Booking } from "@/modules/booking/domain/entities/booking"
import type { BookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { spy, unused } from "../spy"

export const bookingRepositoryStub = (booking: Booking | null) =>
  ({
    findById: spy(async (_bookingId: string) => booking),
    add: unused("BookingRepository.add"),
    countOverlapping: unused("BookingRepository.countOverlapping")
  }) satisfies BookingRepository
