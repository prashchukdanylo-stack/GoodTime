import { describe, it, expect, beforeEach, afterEach, afterAll, vi } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { recordLevelResult } from "../../src/services/levelResult.service.ts";
import { playerLevelProgressRepository } from "../../src/repositories/playerLevelProgress.repository.ts";
import { ALLOWED_LEVELS, pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("recordLevelResult: ROLLBACK (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterEach(() => {
    vi.restoreAllMocks();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("відкочує транзакцію (ROLLBACK), якщо створення прогресу падає з помилкою", async () => {
    const player = await db.orm.public.Player.create({
      username: "rollback_player",
      email: "rollback@example.com",
      password: "hashed_password",
    });
 
    vi.spyOn(playerLevelProgressRepository, "create").mockRejectedValue(
      new Error("Simulated DB failure on progress create"),
    );
 
    await expect(
      recordLevelResult({
        playerId: player.id,
        levelId: 3,
        roundsCompleted: 2,
        won: false,
        allowedLevelIds: ALLOWED_LEVELS,
      }),
    ).rejects.toThrow("Simulated DB failure on progress create");
 
    const sessions = await db.orm.public.GameSession.where({
      playerId: player.id,
    }).all();
    expect(sessions).toHaveLength(0);
  });
});
 