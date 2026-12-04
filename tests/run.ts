import { spawn } from "node:child_process"
import { PostgreSqlContainer } from "@testcontainers/postgresql"

const run = (cmd: string, args: string[], env: NodeJS.ProcessEnv) =>
  new Promise<number>(resolve => {
    const child = spawn(cmd, args, { stdio: "inherit", env })
    child.on("exit", code => resolve(code ?? 1))
  })

const main = async () => {
  const container = await new PostgreSqlContainer("postgres:18-alpine")
    .withDatabase("booking")
    .withUsername("booking")
    .withPassword("booking")
    .start()

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_ENV: "test",
    DB_HOST: container.getHost(),
    DB_PORT: String(container.getPort()),
    DB_USER: container.getUsername(),
    DB_PASSWORD: container.getPassword(),
    DB_NAME: container.getDatabase(),
    API_PORT: "3000",
    API_COOKIE_SECRET: "test-secret",
    API_AUTH_SESSION_TTL: "86400000",
    API_AUTH_SESSION_REFRESH_FACTOR: "0.7",
    API_AUTH_TOKEN_TTL: "3600000"
  }

  let code = 1

  try {
    code = await run("pnpm", ["migration:up"], env)

    if (code === 0) {
      code = await run("pnpm", ["build"], env)
    }

    if (code === 0) {
      const files = process.argv.slice(2)
      code = await run(
        process.execPath,
        [
          "--import",
          "tsx",
          "--test",
          ...(process.env.COVERAGE ? ["--experimental-test-coverage"] : []),
          "--test-concurrency=1",
          ...(files.length > 0
            ? files
            : [
                "tests/unit/*.test.ts",
                "tests/integration/*.test.ts",
                "tests/e2e/*.test.ts"
              ])
        ],
        env
      )
    }
  } finally {
    await container.stop()
  }

  return code
}

main().then(
  code => process.exit(code),
  error => {
    console.error(error)
    process.exit(1)
  }
)
