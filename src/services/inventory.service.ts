import { db } from "../prisma/db.ts";
import { NotFoundError, ConflictError, ValidationError } from "../errors";
import { playerRepository } from "../repositories/player.repository.ts";
import { playerItemRepository } from "../repositories/playerItem.repository.ts";
import type { DbTransaction, PlayerInventoryItem } from "../types";
 
export async function getPlayerInventory(
  playerId: string,
): Promise<PlayerInventoryItem[]> {
  const rows = await playerItemRepository.findPositiveByPlayerWithItem(playerId);
 
  return rows.flatMap((row) =>
    row.item
      ? [
          {
            id: row.id,
            playerId: row.playerId,
            itemId: row.itemId,
            quantity: row.quantity,
            acquiredAt: new Date(row.acquiredAt.epochMilliseconds),
            itemName: row.item.name,
            itemDescription: row.item.description,
            levelId: row.item.levelId,
          },
        ]
      : [],
  );
}
 
export async function usePlayerItem(
  playerId: string,
  itemId: string,
  quantity = 1,
) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ValidationError("quantity must be a positive integer");
  }
 
  const player = await playerRepository.findById(playerId);
  if (!player || player.deletedAt) {
    throw new NotFoundError("Player not found or deactivated");
  }
 
  return await db.transaction(async (tx: DbTransaction) => {
    const existing = await playerItemRepository.lockByPlayerAndItem(tx, playerId, itemId);
 
    if (!existing || existing.quantity <= 0) {
      throw new NotFoundError("Item not found in player inventory");
    }
 
    if (existing.quantity < quantity) {
      throw new ConflictError(
        `Not enough items in inventory (have ${existing.quantity}, need ${quantity})`,
      );
    }
 
    if (existing.quantity > quantity) {
      const updated = await playerItemRepository.updateQuantity(
        tx,
        existing.id,
        existing.quantity - quantity,
      );
      return {
        success: true,
        remainingQuantity: updated.quantity,
        action: "decremented",
      };
    }
 
    await playerItemRepository.delete(tx, existing.id);
    return {
      success: true,
      remainingQuantity: 0,
      action: "consumed_and_removed",
    };
  });
}
 