import { ValidationError } from "../errors";
import { leaderboardRepository } from "../repositories/leaderboard.repository";
import type { LevelLeaderboardEntry } from "../types";
 
export async function getLevelLeaderboard(
  levelId?: number,
  limit: number = 10,
): Promise<LevelLeaderboardEntry[]> {
  if (levelId !== undefined && (!Number.isInteger(levelId) || levelId < 1)) {
    throw new ValidationError("levelId must be a positive integer");
  }
 
  const safeLimit = Number.isFinite(limit)
    ? Math.max(1, Math.min(Math.trunc(limit), 100))
    : 10;
 
  const rows = await leaderboardRepository.findLevelLeaderboard(levelId, safeLimit);
 
  return rows.map((row) => ({
    ...row,
    lastPlayedAt: new Date(row.lastPlayedAt.getMilliseconds()),
  }));
}
 