import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import { getLevelLeaderboard } from "../../src/services/leaderboard.service.ts";
import { ValidationError } from "../../src/errors.ts";
import { pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("leaderboard.service (integration: Aggregation + Window Function)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("ранжує гравців за перемогами і середніми раундами, фільтрує soft-deleted та in_progress сесії", async () => {
    const topPlayer = await playerRepository.create("top_player", "top@example.com", "hashed_pw");
    const secondPlayer = await playerRepository.create(
      "second_player",
      "second@example.com",
      "hashed_pw",
    );
    const deletedPlayer = await playerRepository.create(
      "deleted_player",
      "deleted@example.com",
      "hashed_pw",
    );
    await playerRepository.softDelete(deletedPlayer.id);
 
    const sessions = [
      { playerId: topPlayer.id, levelId: 1, status: "completed", roundsCompleted: 3, won: true },
      { playerId: topPlayer.id, levelId: 1, status: "completed", roundsCompleted: 3, won: true },
      { playerId: secondPlayer.id, levelId: 1, status: "completed", roundsCompleted: 3, won: true },
      { playerId: secondPlayer.id, levelId: 1, status: "in_progress", roundsCompleted: 1, won: false },
      { playerId: deletedPlayer.id, levelId: 1, status: "completed", roundsCompleted: 3, won: true },
      { playerId: secondPlayer.id, levelId: 2, status: "completed", roundsCompleted: 4, won: true },
    ] as const;
    for (const s of sessions) {
      await db.orm.public.GameSession.create(s);
    }
 
    const level1Board = await getLevelLeaderboard(1, 10);
    expect(level1Board.length).toBe(2);
    expect(level1Board[0].playerId).toBe(topPlayer.id);
    expect(level1Board[0].wins).toBe(2);
    expect(level1Board[0].rankInLevel).toBe(1);
    expect(level1Board[1].playerId).toBe(secondPlayer.id);
    expect(level1Board[1].attempts).toBe(1);
    expect(level1Board[1].rankInLevel).toBe(2);
    expect(level1Board[0].lastPlayedAt).toBeInstanceOf(Date);
 
    const allLevelsBoard = await getLevelLeaderboard(undefined, 1);
    expect(allLevelsBoard.some((row) => row.levelId === 1)).toBe(true);
    expect(allLevelsBoard.some((row) => row.levelId === 2)).toBe(true);
  });
 
  it("кидає ValidationError при некоректному levelId", async () => {
    await expect(getLevelLeaderboard(0)).rejects.toThrow(ValidationError);
    await expect(getLevelLeaderboard(NaN)).rejects.toThrow(ValidationError);
  });
});
 