import type { ServerResponse } from "node:http"
import {
  Inject,
  Injectable,
  Logger as NestLogger,
  NestMiddleware
} from "@nestjs/common"
import { FastifyReply, FastifyRequest } from "fastify"
import { Refresh } from "@/modules/identity/application/commands/refresh.command"
import { Session } from "@/modules/identity/domain/entities/session"
import {
  SESSIONS_REPOSITORY,
  SessionsRepository
} from "@/modules/identity/domain/repositories/sessions.repository"
import { AlsService } from "@/modules/identity/infrastructure/services/als.service"
import { Logger } from "@/modules/shared/application/interfaces/logger.interface"

@Injectable()
export class IdentityMiddleware implements NestMiddleware {
  private readonly logger: Logger = new NestLogger(IdentityMiddleware.name)

  constructor(
    @Inject(AlsService)
    private readonly alsService: AlsService,
    @Inject(SESSIONS_REPOSITORY)
    private readonly sessionsRepository: SessionsRepository,
    @Inject(Refresh)
    private readonly refreshUseCase: Refresh
  ) {}

  async use(req: FastifyRequest, res: FastifyReply, next: () => void) {
    this.logger.log({
      operation: "IdentityMiddleware.use",
      message: "Trying to get session from cookies"
    })

    const cookies = this.getCookies(req)
    const sessionId = cookies ? cookies["sid"] : undefined

    let session: Session | null = null

    if (!sessionId) {
      return this.alsService.storage.run({ session: null }, () => next())
    }

    session = await this.sessionsRepository.findById(sessionId)

    if (!session?.account) {
      this.logger.warn({
        operation: "IdentityMiddleware.use",
        message: "Session from cookie not found, treating request as anonymous"
      })
      this.clearSessionCookie(res)

      return this.alsService.storage.run({ session: null }, () => next())
    }

    const isActive = await this.refreshUseCase.execute(session)

    if (!isActive) {
      this.clearSessionCookie(res)

      return this.alsService.storage.run({ session: null }, () => next())
    }

    this.alsService.storage.run({ session }, () => next())
  }

  private clearSessionCookie(res: FastifyReply) {
    const raw = (res as unknown as { raw?: ServerResponse }).raw ?? res
    ;(raw as unknown as ServerResponse).setHeader(
      "Set-Cookie",
      "sid=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict"
    )
  }

  private getCookies(req: FastifyRequest) {
    if (req.cookies) {
      return req.cookies
    }

    const header = req.headers?.cookie

    if (!header) {
      return undefined
    }

    return header.split(";").reduce<Record<string, string>>((acc, item) => {
      const [key, ...rest] = item.trim().split("=")

      if (!key) {
        return acc
      }

      acc[key] = rest.join("=")

      return acc
    }, {})
  }
}
