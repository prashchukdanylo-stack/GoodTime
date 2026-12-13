import { describe, it, expect } from "vitest";
import { usePlayerItem, getLevelLeaderboard } from "../../src/repositories/gameRepository.ts";
import { ConflictError, NotFoundError, ValidationError } from "../../src/errors.ts";

describe("gameRepository validation (unit)", () => {
  it("usePlayerItem throws ValidationError for non-positive or non-integer quantity", async () => {
    const playerId = "01933e2a-1111-7000-8000-000000000001";
    const itemId = "01933e2a-1111-7000-8000-000000000002";

    for (const badQty of [0, -1, 1.5, NaN]) {
      await expect(usePlayerItem(playerId, itemId, badQty)).rejects.toThrow(
        ValidationError,
      );
    }
  });

  it("getLevelLeaderboard throws ValidationError for invalid levelId", async () => {
    for (const badLevelId of [0, -2, 2.5, NaN]) {
      await expect(getLevelLeaderboard(badLevelId)).rejects.toThrow(
        ValidationError,
      );
    }
  });
});

describe("Error classes (unit)", () => {
  it("exposes expected HTTP status codes and names", () => {
    const validationErr = new ValidationError("bad input");
    expect(validationErr.status).toBe(400);
    expect(validationErr.name).toBe("ValidationError");

    const notFoundErr = new NotFoundError("missing");
    expect(notFoundErr.status).toBe(404);
    expect(notFoundErr.name).toBe("NotFoundError");

    const conflictErr = new ConflictError("conflict");
    expect(conflictErr.status).toBe(409);
    expect(conflictErr.name).toBe("ConflictError");
  });
});
