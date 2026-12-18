import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import { recordLevelResult } from "../../src/services/levelResult.service.ts";
import { ALLOWED_LEVELS, pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("recordLevelResult: Session + Progress + Reward Item (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("створює сесію, прогрес та нараховує предмет в інвентар при перемозі", async () => {
    const player = await playerRepository.create(
      "champion",
      "champion@example.com",
      "hashed_pw",
    );
 
    const item =
      (await db.orm.public.Item.first({ levelId: 1 })) ??
      (await db.orm.public.Item.create({
        name: "Prater Test Cap",
        description: "Exclusive souvenir cap",
        levelId: 1,
      }));
 
    const result = await recordLevelResult({
      playerId: player.id,
      levelId: 1,
      roundsCompleted: 3,
      won: true,
      allowedLevelIds: ALLOWED_LEVELS,
    });
 
    expect(result.session.id).toBeDefined();
    expect(result.session.won).toBe(true);
    expect(result.session.status).toBe("completed");
 
    expect(result.progress.maxRoundReached).toBe(3);
    expect(result.progress.isCompleted).toBe(true);
 
    expect(result.reward).toBeDefined();
    expect(result.reward?.item.id).toBe(item.id);
    expect(result.reward?.quantity).toBe(1);
 
    const secondResult = await recordLevelResult({
      playerId: player.id,
      levelId: 1,
      roundsCompleted: 3,
      won: true,
      allowedLevelIds: ALLOWED_LEVELS,
    });
 
    expect(secondResult.reward?.quantity).toBe(2);
  });
});
 