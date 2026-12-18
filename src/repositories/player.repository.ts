import { db } from "../prisma/db.ts";
import { ConflictError, NotFoundError } from "../errors.ts";
import { Temporal } from "temporal-polyfill";
 
export const playerRepository = {
  listPlayers(limit = 20, offset = 0) {
    return db.orm.public.Player.orderBy((player) => player.username.asc())
      .limit(limit)
      .offset(offset)
      .all();
  },

  listActivePlayers(limit = 20, offset = 0) {
    return db.orm.public.Player.where((player) => player.deletedAt.isNull())
      .orderBy((player) => player.username.asc())
      .limit(limit)
      .offset(offset)
      .all();
  },

  findById(playerId: string) {
    return db.orm.public.Player.first({ id: playerId });
  },

  create(username: string, email: string, password: string) {
    return db.orm.public.Player.create({ username, email, password });
  },

  async softDelete(playerId: string) {
    const player = await db.orm.public.Player.first({ id: playerId });
    if (!player) {
      throw new NotFoundError("player is not found");
    }
    if (player.deletedAt) {
      throw new ConflictError("player is already deleted");
    }

    const deletedAt = Temporal.Now.instant();
    await db.orm.public.Player.where({ id: playerId }).update({ deletedAt });
    return { success: true, deletedAt };
  },

  async restore(playerId: string) {
    const player = await db.orm.public.Player.first({ id: playerId });
    if (!player) {
      throw new NotFoundError("player is not found");
    }

    await db.orm.public.Player.where({ id: playerId }).update({ deletedAt: null });
    return { success: true };
  },
};
 