import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import {
  deleteGameSession,
  finalizeGameSession,
  getPlayerGameSessions,
} from "../../src/services/gameSession.service.ts";
import { ConflictError, NotFoundError } from "../../src/errors.ts";
import { pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("game-session.service (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  describe("finalizeGameSession (Race Condition / Conflict)", () => {
    it("забороняє фіналізацію сесії, яка вже була завершена", async () => {
      const player = await playerRepository.create(
        "session_user",
        "session@example.com",
        "hashed_pw",
      );
 
      const session = await db.orm.public.GameSession.create({
        playerId: player.id,
        levelId: 1,
        status: "in_progress",
        roundsCompleted: 1,
      });
 
      const finalized = await finalizeGameSession(session.id, player.id, "completed", 3);
      expect(finalized.session?.status).toBe("completed");
 
      await expect(
        finalizeGameSession(session.id, player.id, "abandoned"),
      ).rejects.toThrow(ConflictError);
    });
 
    it("дозволяє завершити сесію лише одному з двох паралельних запитів (FOR UPDATE)", async () => {
      const player = await playerRepository.create(
        "concurrent_session_user",
        "concurrent_session@example.com",
        "hashed_pw",
      );
 
      const session = await db.orm.public.GameSession.create({
        playerId: player.id,
        levelId: 1,
        status: "in_progress",
        roundsCompleted: 1,
      });
 
      const results = await Promise.allSettled([
        finalizeGameSession(session.id, player.id, "completed", 3),
        finalizeGameSession(session.id, player.id, "abandoned", 1),
      ]);
 
      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");
 
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      if (rejected[0]?.status === "rejected") {
        expect(rejected[0].reason).toBeInstanceOf(ConflictError);
      }
    });
  });
 
  describe("deleteGameSession (Hard Delete)", () => {
    it("виконує жорстке видалення окремої ігрової сесії", async () => {
      const player = await playerRepository.create(
        "del_session_user",
        "del_session@example.com",
        "hashed_pw",
      );
 
      const session = await db.orm.public.GameSession.create({
        playerId: player.id,
        levelId: 1,
        status: "abandoned",
        roundsCompleted: 1,
        won: false,
      });
 
      const res = await deleteGameSession(session.id, player.id);
      expect(res).toEqual({ success: true, deletedSessionId: session.id });
 
      await expect(deleteGameSession(session.id, player.id)).rejects.toThrow(NotFoundError);
    });
  });
 
  describe("getPlayerGameSessions (WHERE, JOIN, ORDER BY, LIMIT/OFFSET)", () => {
    it("повертає історію сесій гравця з JOIN до таблиці Level та сортуванням", async () => {
      const player = await playerRepository.create(
        "select_user",
        "select@example.com",
        "hashed_pw",
      );
 
      await db.orm.public.GameSession.create({
        playerId: player.id,
        levelId: 1,
        status: "completed",
        roundsCompleted: 3,
        won: true,
      });
 
      await db.orm.public.GameSession.create({
        playerId: player.id,
        levelId: 2,
        status: "abandoned",
        roundsCompleted: 1,
        won: false,
      });
 
      const sessions = await getPlayerGameSessions(player.id, { limit: 10, offset: 0 });
 
      expect(sessions.length).toBe(2);
      expect(sessions[0].levelTitle).toBeDefined();
      expect(sessions[0].district).toBeDefined();
      expect(sessions[0].createdAt).toBeDefined();
 
      const completedSessions = await getPlayerGameSessions(player.id, {
        status: "completed",
      });
      expect(completedSessions.length).toBe(1);
      expect(completedSessions[0].status).toBe("completed");
    });
  });
});
 