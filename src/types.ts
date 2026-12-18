export interface SessionFilterOptions {
  status?: "in_progress" | "completed" | "abandoned";
  won?: boolean;
  limit?: number;
  offset?: number;
}
 
export interface GameSessionWithLevel {
  id: string;
  playerId: string;
  levelId: number;
  status: string;
  roundsCompleted: number;
  won: boolean;
  createdAt: Date;
  levelTitle: string;
  levelCode: string;
  district: string;
  totalRounds: number;
}
 
export interface PlayerInventoryItem {
  id: string;
  playerId: string;
  itemId: string;
  quantity: number;
  acquiredAt: Date;
  itemName: string;
  itemDescription: string;
  levelId: number | null;
}
 
export interface LevelLeaderboardEntry {
  levelId: number;
  levelTitle: string;
  district: string;
  playerId: string;
  playerName: string;
  attempts: number;
  wins: number;
  avgRounds: number;
  lastPlayedAt: Date;
  rankInLevel: number;
}
 

export type DbTransaction = any;
 
export interface RecordLevelResultInput {
  playerId: unknown;
  levelId: unknown;
  roundsCompleted: unknown;
  won: unknown;
  allowedLevelIds: readonly number[];
}
 