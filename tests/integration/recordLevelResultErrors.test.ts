import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { recordLevelResult } from "../../src/services/levelResult.service.ts";
import { NotFoundError } from "../../src/errors.ts";
import { ALLOWED_LEVELS, pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("recordLevelResult: помилки (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("кидає NotFoundError, якщо гравця не існує", async () => {
    await expect(
      recordLevelResult({
        playerId: "01933e2a-9999-7000-8000-000000000099",
        levelId: 1,
        roundsCompleted: 1,
        won: false,
        allowedLevelIds: ALLOWED_LEVELS,
      }),
    ).rejects.toThrow(NotFoundError);
  });
});
 