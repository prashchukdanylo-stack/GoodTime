import { db } from "../prisma/db.ts";
import { NotFoundError } from "../errors";
import { playerRepository } from "../repositories/player.repository";
import { gameSessionRepository } from "../repositories/gameSession.repository.ts";
import { playerLevelProgressRepository } from "../repositories/playerLevelProgress.repository.ts";
import { itemRepository } from "../repositories/item.repository";
import { playerItemRepository } from "../repositories/playerItem.repository.ts";
import type { DbTransaction, RecordLevelResultInput } from "../types";
import { validateLevelResultInput, computeNextProgress } from "./levelResultRules.ts";
 
async function grantLevelReward(tx: DbTransaction, playerId: string, levelId: number) {
  const levelItem = await itemRepository.findByLevelId(tx, levelId);
  if (!levelItem) return undefined;
 
  const existing = await playerItemRepository.findByPlayerAndItem(tx, playerId, levelItem.id);
 
  if (existing) {
    const updated = await playerItemRepository.updateQuantity(
      tx,
      existing.id,
      existing.quantity + 1,
    );
    return { item: levelItem, quantity: updated.quantity };
  }
 
  const created = await playerItemRepository.create(tx, {
    playerId,
    itemId: levelItem.id,
    quantity: 1,
  });
  return { item: levelItem, quantity: created.quantity };
}
 
export async function recordLevelResult(input: RecordLevelResultInput) {
  const { playerId, levelId, roundsCompleted, won } = validateLevelResultInput(input);
 
  const player = await playerRepository.findById(playerId);
  if (!player || player.deletedAt) {
    throw new NotFoundError("player is not found");
  }
 
  return await db.transaction(async (tx: DbTransaction) => {
    const session = await gameSessionRepository.create(tx, {
      playerId,
      levelId,
      roundsCompleted,
      won,
      status: won ? "completed" : "abandoned",
    });
 
    const existingProgress = await playerLevelProgressRepository.findByPlayerAndLevel(
      tx,
      playerId,
      levelId,
    );
    const nextProgress = computeNextProgress(existingProgress, roundsCompleted, won);
 
    if (existingProgress) {
      await playerLevelProgressRepository.update(tx, existingProgress.id, nextProgress);
    } else {
      await playerLevelProgressRepository.create(tx, { playerId, levelId, ...nextProgress });
    }
 
    const reward = won ? await grantLevelReward(tx, playerId, levelId) : undefined;
 
    return { session, progress: nextProgress, reward };
  });
}
 