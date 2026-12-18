import { describe, it, expect } from "vitest";
import { computeNextProgress } from "../../src/services/levelResultRules.ts";
 
describe("computeNextProgress", () => {
  it("creates initial progress, if no query", () => {
    expect(computeNextProgress(null, 2, false)).toEqual({
      maxRoundReached: 2,
      isCompleted: false,
    });
  });
 
  it("increases maxRoundReached, when more rounds are completed", () => {
    expect(
      computeNextProgress({ maxRoundReached: 2, isCompleted: false }, 4, true),
    ).toEqual({
      maxRoundReached: 4,
      isCompleted: true,
    });
  });
 
  it("doesn't decrease maxRoundReached and doesn't drop isCompleted if played badly", () => {
    expect(
      computeNextProgress({ maxRoundReached: 5, isCompleted: true }, 1, false),
    ).toEqual({
      maxRoundReached: 5,
      isCompleted: true,
    });
  });
});
 