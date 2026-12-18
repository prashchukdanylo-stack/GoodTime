import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { recordLevelResult } from "../../src/services/levelResult.service.ts";
import { ALLOWED_LEVELS, pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("recordLevelResult: створення та оновлення (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("створює сесію та прогрес при першому проходженні рівня", async () => {
    const player = await db.orm.public.Player.create({
      username: "test_player",
      email: "test@example.com",
      password: "hashed_password",
    });
 
    const result = await recordLevelResult({
      playerId: player.id,
      levelId: 1,
      roundsCompleted: 3,
      won: true,
      allowedLevelIds: ALLOWED_LEVELS,
    });
 
    expect(result.session).toBeDefined();
    expect(result.progress).toEqual({
      maxRoundReached: 3,
      isCompleted: true,
    });
 
    const progress = await db.orm.public.PlayerLevelProgress.first({
      playerId: player.id,
      levelId: 1,
    });
    expect(progress?.maxRoundReached).toBe(3);
    expect(progress?.isCompleted).toBe(true);
  });
 
  it("додає нову сесію та оновлює прогрес при наступній спробі", async () => {
    const player = await db.orm.public.Player.create({
      username: "test_player_2",
      email: "test2@example.com",
      password: "hashed_password",
    });
 
    await recordLevelResult({
      playerId: player.id,
      levelId: 2,
      roundsCompleted: 2,
      won: false,
      allowedLevelIds: ALLOWED_LEVELS,
    });
 
    const second = await recordLevelResult({
      playerId: player.id,
      levelId: 2,
      roundsCompleted: 5,
      won: true,
      allowedLevelIds: ALLOWED_LEVELS,
    });
 
    expect(second.progress).toEqual({
      maxRoundReached: 5,
      isCompleted: true,
    });
  });
});
 