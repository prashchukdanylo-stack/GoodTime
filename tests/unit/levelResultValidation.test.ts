import { describe, it, expect } from "vitest";
import { validateLevelResultInput } from "../../src/services/levelResultRules.ts";
import { ValidationError } from "../../src/errors.ts";
 
const ALLOWED_LEVELS = [1, 2, 3, 4, 5];
 
const validInput = {
  playerId: "01933e2a-1111-7000-8000-000000000001",
  levelId: 2,
  roundsCompleted: 3,
  won: true,
  allowedLevelIds: ALLOWED_LEVELS,
};
 
describe("validateLevelResultInput", () => {
  it("returns valid data for correct input", () => {
    expect(validateLevelResultInput(validInput)).toEqual({
      playerId: "01933e2a-1111-7000-8000-000000000001",
      levelId: 2,
      roundsCompleted: 3,
      won: true,
    });
  });
 
  it("throws ValidationError, if playerId is empty or not string", () => {
    for (const playerId of ["   ", "", 123, null, undefined]) {
      expect(() => validateLevelResultInput({ ...validInput, playerId })).toThrow(
        ValidationError,
      );
    }
  });
 
  it("throws ValidationError, if levelId out of allowed levels array", () => {
    for (const levelId of [99, "1", undefined]) {
      expect(() => validateLevelResultInput({ ...validInput, levelId })).toThrow(
        ValidationError,
      );
    }
  });
 
  it("throws ValidationError, if roundsCompleted < 0 or not integer", () => {
    for (const roundsCompleted of [-1, 1.5, NaN, "1"]) {
      expect(() =>
        validateLevelResultInput({ ...validInput, roundsCompleted }),
      ).toThrow(ValidationError);
    }
  });
 
  it("throws ValidationError, if won is not boolean", () => {
    for (const won of ["true", 1, null, undefined]) {
      expect(() => validateLevelResultInput({ ...validInput, won })).toThrow(
        ValidationError,
      );
    }
  });
});
 