import { BaseException } from "@/modules/shared/domain/exceptions/base.exception"

export const EXCEPTION_TRANSLATOR = Symbol("EXCEPTION_TRANSLATOR")

export interface ExceptionTranslator {
  translate(error: unknown): BaseException | null
}
