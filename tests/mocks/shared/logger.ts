import type { Logger } from "@/modules/shared/application/interfaces/logger.interface"
import { spy, unused } from "../spy"

export const loggerSpy = () =>
  ({
    log: spy((_message: unknown) => {}),
    warn: unused("Logger.warn"),
    error: unused("Logger.error")
  }) satisfies Logger
