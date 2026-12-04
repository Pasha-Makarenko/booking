export function bindAccessors<T extends object>(
  ctor: abstract new (...args: never[]) => T,
  props: (keyof T)[]
) {
  for (const prop of props) {
    const backingField = `_${String(prop)}`
    Object.defineProperty(ctor.prototype, prop, {
      set(value: unknown) {
        ;(this as Record<string, unknown>)[backingField] = value
      },
      configurable: true
    })
  }
}
