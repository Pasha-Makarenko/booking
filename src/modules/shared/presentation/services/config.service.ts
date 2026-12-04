export interface AppConfig {
  database: {
    host: string
    port: number
    user: string
    password: string
    name: string
  }
  api: {
    port: number
    cookie: {
      secret: string
    }
    auth: {
      sessionTtl: number
      sessionRefreshFactor: number
      tokenTtl: number
    }
  }
  nodeEnv: "development" | "production" | "test"
}

export class ConfigService {
  constructor(private readonly config: AppConfig) {}

  get values() {
    return this.config
  }

  get isDevelopment() {
    return this.config.nodeEnv === "development"
  }

  get isProduction() {
    return this.config.nodeEnv === "production"
  }

  get isTest() {
    return this.config.nodeEnv === "test"
  }
}
