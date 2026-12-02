import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Res
} from "@nestjs/common"
import { FastifyReply } from "fastify"
import { Login } from "@/modules/identity/application/commands/login.command"
import { Logout } from "@/modules/identity/application/commands/logout.command"
import { Register } from "@/modules/identity/application/commands/register.command"
import { LoginDto } from "@/modules/identity/application/dto/login.dto"
import { RegisterDto } from "@/modules/identity/application/dto/register.dto"
import { GetMe } from "@/modules/identity/application/queries/get-me.query"
import { ConfigService } from "@/modules/shared/presentation/services/config.service"

@Controller({
  path: "auth",
  version: "1"
})
export class IdentityController {
  constructor(
    @Inject(Register)
    private readonly registerUseCase: Register,
    @Inject(Login)
    private readonly loginUseCase: Login,
    @Inject(Logout)
    private readonly logoutUseCase: Logout,
    @Inject(GetMe)
    private readonly getMeUseCase: GetMe,
    @Inject(ConfigService)
    private readonly configService: ConfigService
  ) {}

  @HttpCode(HttpStatus.CREATED)
  @Post("register")
  async register(@Body() dto: RegisterDto) {
    await this.registerUseCase.execute(new RegisterDto(dto.email, dto.password))
  }

  @HttpCode(HttpStatus.OK)
  @Post("login")
  async login(
    @Body() dto: LoginDto,
    @Headers("user-agent") userAgent: string,
    @Res({ passthrough: true }) res: FastifyReply
  ) {
    const sessionId = await this.loginUseCase.execute(
      new LoginDto(dto.email, dto.password, userAgent)
    )

    res.setCookie("sid", sessionId, {
      httpOnly: true,
      secure: this.configService.isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: this.configService.values.api.auth.sessionTtl
    })

    return { success: true }
  }

  @HttpCode(HttpStatus.OK)
  @Post("logout")
  async logout(@Res({ passthrough: true }) res: FastifyReply) {
    await this.logoutUseCase.execute()

    res.setCookie("sid", "", {
      httpOnly: true,
      secure: this.configService.isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: 0
    })

    return { success: true }
  }

  @HttpCode(HttpStatus.OK)
  @Get("me")
  async getMe() {
    return await this.getMeUseCase.execute()
  }
}
