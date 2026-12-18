import { describe, it, expect, vi } from "vitest";
 
vi.mock("../../src/prisma/db.ts", () => ({ db: {} }));
 
import { usePlayerItem } from "../../src/services/inventory.service.ts";
import { ValidationError } from "../../src/errors.ts";
 
describe("inventory.service validation", () => {
  it("usePlayerItem throws ValidationError for non-positive or non-integer quantity", async () => {
    const playerId = "01933e2a-1111-7000-8000-000000000001";
    const itemId = "01933e2a-1111-7000-8000-000000000002";
 
    for (const badQty of [0, -1, 1.5, NaN]) {
      await expect(usePlayerItem(playerId, itemId, badQty)).rejects.toThrow(
        ValidationError,
      );
    }
  });
});
 