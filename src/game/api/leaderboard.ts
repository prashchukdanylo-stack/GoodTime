import { API_URL } from "./config";

export interface LeaderboardEntry {
  levelId: number;
  levelTitle: string;
  district: string;
  playerId: string;
  playerName: string;
  attempts: number;
  wins: number;
  avgRounds: number;
  lastPlayedAt: string;
  rankInLevel: number;
}

export async function fetchLevelLeaderboard(
  levelId?: number,
  limit = 10,
): Promise<LeaderboardEntry[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  const endpoint =
    levelId !== undefined
      ? `${API_URL}/api/levels/${levelId}/leaderboard?${params.toString()}`
      : `${API_URL}/api/leaderboard?${params.toString()}`;

  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  return res.json();
}
