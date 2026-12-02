import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Query
} from "@nestjs/common"
import { GetResourceDto } from "@/modules/booking/application/dto/get-resource.dto"
import { GetResourceListDto } from "@/modules/booking/application/dto/get-resource-list.dto"
import { GetResource } from "@/modules/booking/application/queries/get-resource.query"
import { GetResourceList } from "@/modules/booking/application/queries/get-resource-list.query"

@Controller({
  path: "resources",
  version: "1"
})
export class ResourceController {
  constructor(
    @Inject(GetResource)
    private readonly getResourceUseCase: GetResource,
    @Inject(GetResourceList)
    private readonly getResourceListUseCase: GetResourceList
  ) {}

  @HttpCode(HttpStatus.OK)
  @Get()
  async getResourceList(
    @Query("offset") offset?: string,
    @Query("take") take?: string,
    @Query("search") search?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("onlyAvailable") onlyAvailable?: string
  ) {
    return await this.getResourceListUseCase.execute(
      new GetResourceListDto(
        offset !== undefined ? Number(offset) : 0,
        take !== undefined ? Number(take) : 20,
        search,
        startDate !== undefined ? new Date(startDate) : undefined,
        endDate !== undefined ? new Date(endDate) : undefined,
        onlyAvailable !== undefined ? onlyAvailable === "true" : undefined
      )
    )
  }

  @HttpCode(HttpStatus.OK)
  @Get(":id")
  async getResource(
    @Param("id") id: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("onlyAvailable") onlyAvailable?: string
  ) {
    return await this.getResourceUseCase.execute(
      new GetResourceDto(
        id,
        startDate !== undefined ? new Date(startDate) : undefined,
        endDate !== undefined ? new Date(endDate) : undefined,
        onlyAvailable !== undefined ? onlyAvailable === "true" : undefined
      )
    )
  }
}
