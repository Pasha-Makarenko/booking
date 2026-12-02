import { Controller, Get, VERSION_NEUTRAL } from "@nestjs/common"

@Controller({
  path: "version",
  version: VERSION_NEUTRAL
})
export class VersionController {
  @Get()
  getVersion(): string {
    return process.env.GIT_SHA ?? "unknown"
  }
}
