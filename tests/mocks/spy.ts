export type Spy<F extends (...args: any[]) => any> = F & {
  calls: Parameters<F>[]
  readonly count: number
}

export const spy = <F extends (...args: any[]) => any>(impl: F): Spy<F> => {
  const calls: Parameters<F>[] = []
  const wrapped = ((...args: Parameters<F>) => {
    calls.push(args)

    return impl(...args)
  }) as Spy<F>

  wrapped.calls = calls
  Object.defineProperty(wrapped, "count", { get: () => calls.length })

  return wrapped
}

export const unused = (name: string) =>
  spy((): never => {
    throw new Error(`${name} must not be called in this test`)
  })
