import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  isBoolean,
  isDate,
  isEmail,
  isInteger,
  isLength,
  isNumber,
  isPassword,
  isString,
  isUndefined,
  isUuid,
  maxLength,
  maxValue,
  minLength,
  minValue
} from "@/modules/shared/domain/validators"

describe("type guards", () => {
  it("isBoolean accepts only booleans", () => {
    assert.equal(isBoolean(true), true)
    assert.equal(isBoolean(false), true)
    assert.equal(isBoolean(0), false)
    assert.equal(isBoolean("true"), false)
    assert.equal(isBoolean(null), false)
  })

  it("isNumber accepts finite numbers only", () => {
    assert.equal(isNumber(0), true)
    assert.equal(isNumber(-1.5), true)
    assert.equal(isNumber(Number.NaN), false)
    assert.equal(isNumber(Number.POSITIVE_INFINITY), false)
    assert.equal(isNumber("1"), false)
  })

  it("isInteger rejects fractions and non numbers", () => {
    assert.equal(isInteger(3), true)
    assert.equal(isInteger(-3), true)
    assert.equal(isInteger(3.5), false)
    assert.equal(isInteger("3"), false)
  })

  it("isString accepts only strings", () => {
    assert.equal(isString(""), true)
    assert.equal(isString("a"), true)
    assert.equal(isString(1), false)
    assert.equal(isString(undefined), false)
  })

  it("isUndefined is true only for undefined", () => {
    assert.equal(isUndefined(undefined), true)
    assert.equal(isUndefined(null), false)
    assert.equal(isUndefined(0), false)
  })

  it("isDate accepts Date instances and rejects the rest", () => {
    assert.equal(isDate(new Date()), true)
    assert.equal(isDate("2030-01-01"), false)
    assert.equal(isDate(1893456000000), false)
  })

  it("isDate rejects an invalid date", () => {
    assert.equal(isDate(new Date("garbage")), false)
  })
})

describe("number bounds", () => {
  it("minValue includes the bound", () => {
    assert.equal(minValue(5, 5), true)
    assert.equal(minValue(6, 5), true)
    assert.equal(minValue(4, 5), false)
  })

  it("maxValue includes the bound", () => {
    assert.equal(maxValue(5, 5), true)
    assert.equal(maxValue(4, 5), true)
    assert.equal(maxValue(6, 5), false)
  })

  it("bounds reject non finite numbers", () => {
    assert.equal(minValue(Number.NaN, 0), false)
    assert.equal(maxValue(Number.NaN, 0), false)
    assert.equal(minValue(Number.POSITIVE_INFINITY, 0), false)
    assert.equal(maxValue(Number.NEGATIVE_INFINITY, 0), false)
  })
})

describe("string length", () => {
  it("minLength includes the bound", () => {
    assert.equal(minLength("abc", 3), true)
    assert.equal(minLength("abcd", 3), true)
    assert.equal(minLength("ab", 3), false)
  })

  it("maxLength includes the bound", () => {
    assert.equal(maxLength("abc", 3), true)
    assert.equal(maxLength("ab", 3), true)
    assert.equal(maxLength("abcd", 3), false)
  })

  it("isLength needs the exact length", () => {
    assert.equal(isLength("abc", 3), true)
    assert.equal(isLength("ab", 3), false)
    assert.equal(isLength("abcd", 3), false)
  })

  it("length checks reject non strings", () => {
    assert.equal(minLength(123 as unknown as string, 1), false)
    assert.equal(maxLength(123 as unknown as string, 5), false)
    assert.equal(isLength(123, 3), false)
  })
})

describe("isUuid", () => {
  it("accepts lower and upper case uuid", () => {
    assert.equal(isUuid("0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b"), true)
    assert.equal(isUuid("0190A1B2-C3D4-7E5F-8A9B-0C1D2E3F4A5B"), true)
  })

  it("rejects wrong shape", () => {
    assert.equal(isUuid(""), false)
    assert.equal(isUuid("not-a-uuid"), false)
    assert.equal(isUuid("0190a1b2c3d47e5f8a9b0c1d2e3f4a5b"), false)
    assert.equal(isUuid("0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5"), false)
    assert.equal(isUuid("0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b0"), false)
    assert.equal(isUuid("g190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b"), false)
  })

  it("rejects text around a valid uuid", () => {
    assert.equal(isUuid(" 0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b"), false)
    assert.equal(isUuid("0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b\n"), false)
  })

  it("rejects non strings", () => {
    assert.equal(isUuid(undefined), false)
    assert.equal(isUuid(12345678), false)
  })
})

describe("isEmail", () => {
  it("accepts common addresses", () => {
    assert.equal(isEmail("user@example.com"), true)
    assert.equal(isEmail("first.last+tag@sub.example.org"), true)
  })

  it("rejects missing parts", () => {
    assert.equal(isEmail("userexample.com"), false)
    assert.equal(isEmail("@example.com"), false)
    assert.equal(isEmail("user@"), false)
    assert.equal(isEmail("user@example"), false)
    assert.equal(isEmail("user@example.c"), false)
  })

  it("rejects whitespace and extra text", () => {
    assert.equal(isEmail(" user@example.com"), false)
    assert.equal(isEmail("user@example.com "), false)
    assert.equal(isEmail("a b@example.com"), false)
  })

  it("rejects non strings", () => {
    assert.equal(isEmail(undefined as unknown as string), false)
  })
})

describe("isPassword", () => {
  it("accepts a password with all character classes", () => {
    assert.equal(isPassword("Passw0rd!x"), true)
  })

  it("accepts the boundary lengths 8 and 16", () => {
    assert.equal(isPassword("Abcdef1!"), true)
    assert.equal(isPassword("Abcdefghijklm1!x"), true)
  })

  it("rejects 7 and 17 characters", () => {
    assert.equal(isPassword("Abcde1!"), false)
    assert.equal(isPassword("Abcdefghijklm1!xy"), false)
  })

  it("rejects when a class is missing", () => {
    assert.equal(isPassword("passw0rd!x"), false)
    assert.equal(isPassword("PASSW0RD!X"), false)
    assert.equal(isPassword("Password!x"), false)
    assert.equal(isPassword("Passw0rdxx"), false)
  })

  it("rejects characters outside the allowed set", () => {
    assert.equal(isPassword("Passw0rd!x "), false)
    assert.equal(isPassword("Passw0rd#x"), false)
  })

  it("accepts lowercase letter, digit and symbol anywhere in the string", () => {
    assert.equal(isPassword("ABC1!defg"), true)
    assert.equal(isPassword("ABCDEFG1!a"), true)
    assert.equal(isPassword("abcdefgH1!"), true)
  })

  it("rejects a forbidden character at the start", () => {
    assert.equal(isPassword("#Passw0rd!x"), false)
    assert.equal(isPassword(" Passw0rd!x"), false)
  })

  it("rejects non strings", () => {
    assert.equal(isPassword(undefined as unknown as string), false)
  })
})
