import { db } from "../prisma/db.ts";
import { NotFoundError, ConflictError } from "../errors";
import { gameSessionRepository } from "../repositories/gameSession.repository.ts";
import type {
  DbTransaction,
  GameSessionWithLevel,
  SessionFilterOptions,
} from "../types";

export async function getPlayerGameSessions(
  playerId: string,
  options: SessionFilterOptions = {},
): Promise<GameSessionWithLevel[]> {
  const limit = Math.max(1, Math.min(options.limit ?? 20, 100));
  const offset = Math.max(0, options.offset ?? 0);

  const rows = await gameSessionRepository.findByPlayerWithLevel({
    playerId,
    status: options.status,
    won: options.won,
    limit,
    offset,
  });

  return rows.flatMap((row) =>
    row.level
      ? [
          {
            id: row.id,
            playerId: row.playerId,
            levelId: row.levelId,
            status: row.status,
            roundsCompleted: row.roundsCompleted,
            won: row.won,
            createdAt: new Date(row.createdAt.epochMilliseconds),
            levelTitle: row.level.title,
            levelCode: row.level.code,
            district: row.level.district,
            totalRounds: row.level.totalRounds,
          },
        ]
      : [],
  );
}

export async function finalizeGameSession(
  sessionId: string,
  playerId: string,
  targetStatus: "completed" | "abandoned",
  roundsCompleted?: number,
) {
  return await db.transaction(async (tx: DbTransaction) => {
    const session = await gameSessionRepository.lockById(tx, sessionId);

    if (!session || session.player_id !== playerId) {
      throw new NotFoundError("Game session not found");
    }

    if (session.status !== "in_progress") {
      throw new ConflictError(
        `Cannot update session: current status is '${session.status}' (expected 'in_progress')`,
      );
    }

    const updated = await gameSessionRepository.update(tx, sessionId, {
      status: targetStatus,
      roundsCompleted: roundsCompleted ?? session.rounds_completed,
      won: targetStatus === "completed",
    });

    return { success: true, session: updated };
  });
}

export async function deleteGameSession(sessionId: string, playerId: string) {
  const session = await gameSessionRepository.findById(sessionId);
  if (!session || session.playerId !== playerId) {
    throw new NotFoundError("Game session not found");
  }

  await gameSessionRepository.delete(sessionId);
  return { success: true, deletedSessionId: sessionId };
}