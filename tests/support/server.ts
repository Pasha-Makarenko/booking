import { type ChildProcess, spawn } from "node:child_process"
import { createServer } from "node:net"

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const server = createServer()
    server.listen(0, () => {
      const { port } = server.address() as { port: number }
      server.close(() => resolve(port))
    })
    server.on("error", reject)
  })

export interface RunningServer {
  baseUrl: string
  stop(): Promise<void>
}

export const startServer = async (
  extraEnv: Record<string, string> = {}
): Promise<RunningServer> => {
  const port = await freePort()
  const child: ChildProcess = spawn(process.execPath, ["dist/main.js"], {
    env: {
      ...process.env,
      API_PORT: String(port),
      GIT_SHA: "test",
      ...extraEnv
    },
    stdio: ["ignore", "ignore", "inherit"]
  })
  const baseUrl = `http://127.0.0.1:${port}`
  const deadline = Date.now() + 30_000

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Server exited early with code ${child.exitCode}`)
    }

    try {
      const res = await fetch(`${baseUrl}/version`)

      if (res.ok) {
        break
      }
    } catch {
      // server is not listening yet
    }

    await new Promise(resolve => setTimeout(resolve, 100))
  }

  if (Date.now() >= deadline) {
    child.kill("SIGKILL")
    throw new Error("Server did not start in time")
  }

  return {
    baseUrl,
    stop: () =>
      new Promise(resolve => {
        child.once("exit", () => resolve())
        child.kill("SIGTERM")
      })
  }
}
