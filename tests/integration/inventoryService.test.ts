import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import { getPlayerInventory, usePlayerItem } from "../../src/services/inventory.service.ts";
import { ConflictError, NotFoundError } from "../../src/errors.ts";
import { pool, resetTestDb } from "../../src/helpers/db.ts";
 
async function createPlayerWithItem(username: string, quantity: number) {
  const player = await playerRepository.create(username, `${username}@example.com`, "hashed_pw");
 
  const item = await db.orm.public.Item.first({});
  if (!item) throw new Error("Seed items first");
 
  await db.orm.public.PlayerItem.create({
    playerId: player.id,
    itemId: item.id,
    quantity,
  });
 
  return { player, item };
}
 
describe("inventory.service (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  describe("usePlayerItem (Conditional UPDATE)", () => {
    it("зменшує кількість предмета та видаляє запис при досягненні 0", async () => {
      const { player, item } = await createPlayerWithItem("item_user", 2);
 
      const firstUse = await usePlayerItem(player.id, item.id);
      expect(firstUse.remainingQuantity).toBe(1);
      expect(firstUse.action).toBe("decremented");
 
      const secondUse = await usePlayerItem(player.id, item.id);
      expect(secondUse.remainingQuantity).toBe(0);
      expect(secondUse.action).toBe("consumed_and_removed");
 
      await expect(usePlayerItem(player.id, item.id)).rejects.toThrow(NotFoundError);
    });
 
    it("списує кілька одиниць предмета за один виклик та кидає ConflictError при нестачі", async () => {
      const { player, item } = await createPlayerWithItem("bulk_item_user", 3);
 
      const firstUse = await usePlayerItem(player.id, item.id, 2);
      expect(firstUse.remainingQuantity).toBe(1);
      expect(firstUse.action).toBe("decremented");
 
      await expect(usePlayerItem(player.id, item.id, 2)).rejects.toThrow(ConflictError);
 
      const remaining = await getPlayerInventory(player.id);
      expect(remaining[0]?.quantity).toBe(1);
    });
 
    it("коректно обробляє паралельні виклики usePlayerItem (FOR UPDATE блокування)", async () => {
      const { player, item } = await createPlayerWithItem("concurrent_item_user", 1);
 
      const results = await Promise.allSettled([
        usePlayerItem(player.id, item.id, 1),
        usePlayerItem(player.id, item.id, 1),
      ]);
 
      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");
 
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      if (rejected[0]?.status === "rejected") {
        expect(rejected[0].reason).toBeInstanceOf(NotFoundError);
      }
    });
  });
 
  describe("getPlayerInventory (JOIN)", () => {
    it("повертає інвентар гравця з JOIN до таблиці Item", async () => {
      const { player, item } = await createPlayerWithItem("inv_user", 3);
 
      const inventory = await getPlayerInventory(player.id);
      expect(inventory.length).toBe(1);
      expect(inventory[0].itemName).toBe(item.name);
      expect(inventory[0].itemDescription).toBe(item.description);
      expect(inventory[0].quantity).toBe(3);
    });
  });
});
 