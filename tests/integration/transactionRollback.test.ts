import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import { pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("Транзакції: ROLLBACK (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("відкочує транзакцію (ROLLBACK) при виникненні помилки", async () => {
    const player = await playerRepository.create(
      "rollback_user",
      "rollback@example.com",
      "hashed_pw",
    );
 
    await expect(
      db.transaction(async (tx: any) => {
        await tx.orm.public.GameSession.create({
          playerId: player.id,
          levelId: 1,
          roundsCompleted: 2,
          won: false,
        });
 
        throw new Error("Simulated failure in transaction");
      }),
    ).rejects.toThrow("Simulated failure in transaction");
 
    const sessions = await db.orm.public.GameSession.where({
      playerId: player.id,
    }).all();
    expect(sessions.length).toBe(0);
  });
});
 