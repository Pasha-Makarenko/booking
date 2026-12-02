import { ResponseDto } from "@/modules/shared/application/interfaces/dto.interface"

export class PaginationDto implements ResponseDto {
  constructor(
    public readonly offset: number,
    public readonly take: number,
    public readonly total: number
  ) {}
}
