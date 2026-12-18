import { describe, it, expect } from "vitest";
import {
  assertValidUuid,
  validateUpdateCharactersInput,
} from "../../src/validation/validators.ts";
import { ValidationError } from "../../src/errors.ts";
 
describe("validateUpdateCharactersInput та assertValidUuid", () => {
  const playerId = "01933e2a-1111-7000-8000-000000000001";
  const maleCharacterId = "01933e2a-1111-7000-8000-000000000002";
  const femaleCharacterId = "01933e2a-1111-7000-8000-000000000003";
 
  it("повертає валідні UUID для гравця та персонажів", () => {
    expect(
      validateUpdateCharactersInput(playerId, {
        maleCharacterId,
        femaleCharacterId,
      }),
    ).toEqual({
      playerId,
      maleCharacterId,
      femaleCharacterId,
    });
  });
 
  it("кидає ValidationError при некоректному UUID", () => {
    expect(() => assertValidUuid("not-a-uuid", "playerId")).toThrow(
      ValidationError,
    );
 
    expect(() =>
      validateUpdateCharactersInput("bad-id", {
        maleCharacterId,
        femaleCharacterId,
      }),
    ).toThrow(ValidationError);
  });
});
 