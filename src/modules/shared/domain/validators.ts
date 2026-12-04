export const isBoolean = (value: unknown) => typeof value === "boolean"
export const isNumber = (value: unknown) => Number.isFinite(value)
export const isInteger = (value: unknown) => Number.isInteger(value)
export const minValue = (value: number, min: number) =>
  isNumber(value) && value >= min
export const maxValue = (value: number, max: number) =>
  isNumber(value) && value <= max
export const isDate = (value: unknown) =>
  value instanceof Date && !Number.isNaN(value.getTime())
export const isString = (value: unknown) => typeof value === "string"

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (value: unknown) =>
  typeof value === "string" && uuidRegex.test(value)
export const minLength = (value: string, length: number) =>
  isString(value) && value.length >= length
export const maxLength = (value: string, length: number) =>
  isString(value) && value.length <= length
export const isLength = (value: unknown, length: number) =>
  isString(value) && value.length === length
export const isUndefined = (value: unknown) => value === undefined

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
export const isEmail = (value: string) =>
  isString(value) && emailRegex.test(value)

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
export const isPassword = (value: string) =>
  isString(value) && maxLength(value, 16) && passwordRegex.test(value)
