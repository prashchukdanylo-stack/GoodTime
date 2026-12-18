import type { DbTransaction } from "../types";
 
export interface ProgressData {
  maxRoundReached: number;
  isCompleted: boolean;
}
 
export const playerLevelProgressRepository = {
  findByPlayerAndLevel(tx: DbTransaction, playerId: string, levelId: number) {
    return tx.orm.public.PlayerLevelProgress.first({ playerId, levelId });
  },
 
  create(tx: DbTransaction, data: ProgressData & { playerId: string; levelId: number }) {
    return tx.orm.public.PlayerLevelProgress.create(data);
  },
 
  update(tx: DbTransaction, id: string, data: ProgressData) {
    return tx.orm.public.PlayerLevelProgress.where({ id }).update(data);
  },
};
 