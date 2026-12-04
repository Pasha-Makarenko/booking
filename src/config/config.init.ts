import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { InvalidDataException } from "@/modules/shared/domain/exceptions/invalid-data.exception"
import {
  isInteger,
  isNumber,
  isString,
  maxValue,
  minValue
} from "@/modules/shared/domain/validators"
import { AppConfig } from "@/modules/shared/presentation/services/config.service"

const nodeEnv = process.env.NODE_ENV ?? "development"
loadEnv({ path: resolve(process.cwd(), `.env.${nodeEnv}`) })

const validate = <T>(
  value: unknown,
  key: string,
  filter: (value: unknown) => boolean,
  transform: (v: unknown) => T
): T => {
  const val = transform(value)
  if (value === undefined || value === null || value === "" || !filter(val)) {
    throw new InvalidDataException(
      `Config validation error: invalid or missing ${key}`
    )
  }
  return val
}

const isPort = (value: unknown) =>
  isNumber(value) &&
  isInteger(value as number) &&
  minValue(value as number, 1) &&
  maxValue(value as number, 65535)

export const createConfig: (env: Record<string, unknown>) => AppConfig =
  env => ({
    database: {
      host: validate(env.DB_HOST, "DB_HOST", isString, String),
      port: validate(env.DB_PORT, "DB_PORT", isPort, Number),
      user: validate(env.DB_USER, "DB_USER", isString, String),
      password: validate(env.DB_PASSWORD, "DB_PASSWORD", isString, String),
      name: validate(env.DB_NAME, "DB_NAME", isString, String)
    },
    api: {
      port: validate(env.API_PORT, "API_PORT", isPort, Number),
      cookie: {
        secret: validate(
          env.API_COOKIE_SECRET,
          "API_COOKIE_SECRET",
          isString,
          String
        )
      },
      auth: {
        sessionTtl: validate(
          env.API_AUTH_SESSION_TTL,
          "API_AUTH_SESSION_TTL",
          isInteger,
          Number
        ),
        sessionRefreshFactor: validate(
          env.API_AUTH_SESSION_REFRESH_FACTOR,
          "API_AUTH_SESSION_REFRESH_FACTOR",
          v =>
            isNumber(v) && minValue(v as number, 0) && maxValue(v as number, 1),
          Number
        ),
        tokenTtl: validate(
          env.API_AUTH_TOKEN_TTL,
          "API_AUTH_TOKEN_TTL",
          isInteger,
          Number
        )
      }
    },
    nodeEnv: validate(
      env.NODE_ENV,
      "NODE_ENV",
      v =>
        isString(v) &&
        ["development", "production", "test"].includes(v as string),
      String
    ) as "development" | "production" | "test"
  })
