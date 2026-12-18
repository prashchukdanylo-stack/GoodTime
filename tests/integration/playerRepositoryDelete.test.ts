import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { Temporal } from "temporal-polyfill";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import { ConflictError } from "../../src/errors.ts";
import { pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("player.repository: видалення (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("виконує м'яке видалення (Soft Delete) та фільтрацію в activePlayers", async () => {
    const player = await playerRepository.create(
      "soft_user",
      "soft@example.com",
      "hashed_pw",
    );
 
    const activeBefore = await playerRepository.listActivePlayers();
    expect(activeBefore.some((p: any) => p.id === player.id)).toBe(true);
 
    const softResult = await playerRepository.softDelete(player.id);
    expect(softResult.success).toBe(true);
    expect(softResult.deletedAt).toBeDefined();
 
    await expect(playerRepository.softDelete(player.id)).rejects.toThrow(ConflictError);
 
    const activeAfter = await playerRepository.listActivePlayers();
    expect(activeAfter.some((p: any) => p.id === player.id)).toBe(false);
 
    await playerRepository.restore(player.id);
    const activeRestored = await playerRepository.listActivePlayers();
    expect(activeRestored.some((p: any) => p.id === player.id)).toBe(true);
  });
 
  it("демонструє жорстке видалення (Hard Delete) з каскадним видаленням пов'язаних записів", async () => {
    const player = await playerRepository.create(
      "cascade_user",
      "cascade@example.com",
      "hashed_pw",
    );
 
    await db.orm.public.GameSession.create({
      playerId: player.id,
      levelId: 1,
      roundsCompleted: 2,
      won: false,
    });
 
    await db.orm.public.PlayerLevelProgress.create({
      playerId: player.id,
      levelId: 1,
      maxRoundReached: 2,
      isCompleted: false,
    });
 
    await db.orm.public.Player.where({ id: player.id }).delete();
 
    const found = await playerRepository.findById(player.id);
    expect(found).toBeNull();
 
    const sessions = await db.orm.public.GameSession.where({ playerId: player.id }).all();
    expect(sessions.length).toBe(0);
 
    const progress = await db.orm.public.PlayerLevelProgress.where({
      playerId: player.id,
    }).all();
    expect(progress.length).toBe(0);
  });
 
  it("фіксує deletedAt при м'якому видаленні гравця", async () => {
    const player = await playerRepository.create(
      "soft_del_player",
      "soft.del@example.com",
      "hashed_pw_1",
    );
 
    const deletedAt = Temporal.Now.instant();
    await db.orm.public.Player.where({ id: player.id }).update({ deletedAt });
 
    const found = await playerRepository.findById(player.id);
    expect(found?.deletedAt).not.toBeNull();
  });
});
 