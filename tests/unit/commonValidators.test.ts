import { describe, it, expect } from "vitest";
import {
  assertValidPositiveInt,
  validatePaginationInput,
} from "../../src/validation/validators.ts";
import { ValidationError } from "../../src/errors.ts";
 
describe("validatePaginationInput", () => {
  it("повертає дефолтні або валідні limit та offset", () => {
    expect(validatePaginationInput(undefined, undefined)).toEqual({
      limit: 10,
      offset: 0,
    });
 
    expect(validatePaginationInput("25", "15")).toEqual({
      limit: 25,
      offset: 15,
    });
  });
 
  it("кидає ValidationError при виході за межі або нецілих значеннях", () => {
    expect(() => validatePaginationInput("0", "0")).toThrow(ValidationError);
    expect(() => validatePaginationInput("101", "0")).toThrow(ValidationError);
    expect(() => validatePaginationInput("10", "-1")).toThrow(ValidationError);
    expect(() => validatePaginationInput("abc", "0")).toThrow(ValidationError);
  });
});
 
describe("assertValidPositiveInt", () => {
  it("accepts positive integers from numbers or numeric strings", () => {
    expect(assertValidPositiveInt(1, "levelId")).toBe(1);
    expect(assertValidPositiveInt(" 42 ", "levelId")).toBe(42);
  });
 
  it("throws ValidationError for invalid values", () => {
    for (const bad of ["0", "-3", "1abc", "1.5", "", undefined, NaN, 0]) {
      expect(() => assertValidPositiveInt(bad, "levelId")).toThrow(
        ValidationError,
      );
    }
  });
});
 