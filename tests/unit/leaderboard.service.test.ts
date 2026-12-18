import { describe, it, expect, vi } from "vitest";
 
vi.mock("../../src/prisma/db.ts", () => ({ db: {} }));
 
import { getLevelLeaderboard } from "../../src/services/leaderboard.service.ts";
import { ValidationError } from "../../src/errors.ts";
 
describe("leaderboard.service validation", () => {
  it("throws ValidationError for invalid levelId", async () => {
    for (const badLevelId of [0, -2, 2.5, NaN]) {
      await expect(getLevelLeaderboard(badLevelId)).rejects.toThrow(ValidationError);
    }
  });
});
 