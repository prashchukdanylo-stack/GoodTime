import { db } from "../prisma/db.ts";
import type { DbTransaction } from "../types";
 
export const playerItemRepository = {
  findPositiveByPlayerWithItem(playerId: string) {
    return db.orm.public.PlayerItem
      .where((pi) => pi.playerId.eq(playerId))
      .where((pi) => pi.quantity.gt(0))
      .select("id", "playerId", "itemId", "quantity", "acquiredAt")
      .include("item", (i) => i.select("name", "description", "levelId"))
      .orderBy((pi) => pi.acquiredAt.desc())
      .all();
  },
 
  async lockByPlayerAndItem(tx: DbTransaction, playerId: string, itemId: string) {
    const plan = tx.raw.sql`
      SELECT id, quantity
      FROM player_item
      WHERE player_id = ${playerId}
        AND item_id = ${itemId}
      FOR UPDATE
    `
      .returnsRow({
        id: "pg/uuid@1",
        quantity: "pg/int4@1",
      })
      .build();
 
    const rows = await tx.query(plan);
    return rows[0] as { id: string; quantity: number } | undefined;
  },
 
  updateQuantity(tx: DbTransaction, id: string, quantity: number) {
    return tx.orm.public.PlayerItem.where({ id }).update({ quantity });
  },
 
  delete(tx: DbTransaction, id: string) {
    return tx.orm.public.PlayerItem.where({ id }).delete();
  },
 
  findByPlayerAndItem(tx: DbTransaction, playerId: string, itemId: string) {
    return tx.orm.public.PlayerItem.first({ playerId, itemId });
  },
 
  create(tx: DbTransaction, data: { playerId: string; itemId: string; quantity: number }) {
    return tx.orm.public.PlayerItem.create(data);
  },
};
 