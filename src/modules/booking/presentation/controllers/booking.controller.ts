import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query
} from "@nestjs/common"
import { CancelBooking } from "@/modules/booking/application/commands/cancel-booking.command"
import { CreateBooking } from "@/modules/booking/application/commands/create-booking.command"
import { CancelBookingDto } from "@/modules/booking/application/dto/cancel-booking.dto"
import { CreateBookingDto } from "@/modules/booking/application/dto/create-booking.dto"
import { GetBookingDto } from "@/modules/booking/application/dto/get-booking.dto"
import { GetBookingListDto } from "@/modules/booking/application/dto/get-booking-list.dto"
import { GetBooking } from "@/modules/booking/application/queries/get-booking.query"
import { GetBookingList } from "@/modules/booking/application/queries/get-booking-list.query"

@Controller({
  path: "bookings",
  version: "1"
})
export class BookingController {
  constructor(
    @Inject(CreateBooking)
    private readonly createBookingUseCase: CreateBooking,
    @Inject(CancelBooking)
    private readonly cancelBookingUseCase: CancelBooking,
    @Inject(GetBooking)
    private readonly getBookingUseCase: GetBooking,
    @Inject(GetBookingList)
    private readonly getBookingListUseCase: GetBookingList
  ) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  async createBooking(
    @Body()
    body: { resourceId: string; startDate: string; endDate: string }
  ) {
    return await this.createBookingUseCase.execute(
      new CreateBookingDto(
        body.resourceId,
        new Date(body.startDate),
        new Date(body.endDate)
      )
    )
  }

  @HttpCode(HttpStatus.OK)
  @Get()
  async getBookingList(
    @Query("offset") offset?: string,
    @Query("take") take?: string,
    @Query("isCancelled") isCancelled?: string,
    @Query("resourceId") resourceId?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string
  ) {
    return await this.getBookingListUseCase.execute(
      new GetBookingListDto(
        offset !== undefined ? Number(offset) : 0,
        take !== undefined ? Number(take) : 20,
        isCancelled !== undefined ? isCancelled === "true" : undefined,
        resourceId,
        startDate !== undefined ? new Date(startDate) : undefined,
        endDate !== undefined ? new Date(endDate) : undefined
      )
    )
  }

  @HttpCode(HttpStatus.OK)
  @Get(":id")
  async getBooking(@Param("id") id: string) {
    return await this.getBookingUseCase.execute(new GetBookingDto(id))
  }

  @HttpCode(HttpStatus.OK)
  @Delete(":id")
  async cancelBooking(@Param("id") id: string) {
    return await this.cancelBookingUseCase.execute(new CancelBookingDto(id))
  }
}
