export interface Reply<T = any> {
  status: number
  body: T
}

export class Client {
  private cookie = ""

  constructor(private readonly baseUrl: string) {}

  async request<T = any>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<Reply<T>> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "content-type": "application/json" }),
        ...(this.cookie && { cookie: this.cookie })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
    const setCookie = res.headers.getSetCookie().find(c => c.startsWith("sid="))

    if (setCookie) {
      const value = setCookie.split(";")[0]
      this.cookie = value === "sid=" ? "" : value
    }

    const text = await res.text()
    let parsed: unknown = text

    try {
      parsed = JSON.parse(text)
    } catch {
      // not json, keep text
    }

    return { status: res.status, body: parsed as T }
  }

  get<T = any>(path: string) {
    return this.request<T>("GET", path)
  }

  post<T = any>(path: string, body?: unknown) {
    return this.request<T>("POST", path, body)
  }

  delete<T = any>(path: string) {
    return this.request<T>("DELETE", path)
  }

  get sessionCookie() {
    return this.cookie
  }
}
