import { db } from "../prisma/db.ts";
import type { DbTransaction, SessionFilterOptions } from "../types";
 
export interface FindSessionsParams extends Pick<SessionFilterOptions, "status" | "won"> {
  playerId: string;
  limit: number;
  offset: number;
}
 
export const gameSessionRepository = {
  findByPlayerWithLevel({ playerId, status, won, limit, offset }: FindSessionsParams) {
    let query = db.orm.public.GameSession.where((gs) => gs.playerId.eq(playerId));
 
    if (status) {
      query = query.where((gs) => gs.status.eq(status));
    }
    if (typeof won === "boolean") {
      query = query.where((gs) => gs.won.eq(won));
    }
 
    return query
      .select("id", "playerId", "levelId", "status", "roundsCompleted", "won", "createdAt")
      .include("level", (l) => l.select("title", "code", "district", "totalRounds"))
      .orderBy((gs) => gs.createdAt.desc())
      .limit(limit)
      .offset(offset)
      .all();
  },
 
  findById(sessionId: string) {
    return db.orm.public.GameSession.first({ id: sessionId });
  },
 
  async lockById(tx: DbTransaction, sessionId: string) {
    const plan = tx.raw.sql`
      SELECT id, player_id, status, rounds_completed
      FROM game_session
      WHERE id = ${sessionId}
      FOR UPDATE
    `
      .returnsRow({
        id: "pg/uuid@1",
        player_id: "pg/uuid@1",
        status: "pg/text@1",
        rounds_completed: "pg/int4@1",
      })
      .build();
 
    const rows = await tx.query(plan);
    return rows[0] as
      | { id: string; player_id: string; status: string; rounds_completed: number }
      | undefined;
  },
 
  update(
    tx: DbTransaction,
    sessionId: string,
    data: { status: string; roundsCompleted: number; won: boolean },
  ) {
    return tx.orm.public.GameSession.where({ id: sessionId }).update(data);
  },
 
  delete(sessionId: string) {
    return db.orm.public.GameSession.where({ id: sessionId }).delete();
  },
 
  create(
    tx: DbTransaction,
    data: {
      playerId: string;
      levelId: number;
      roundsCompleted: number;
      won: boolean;
      status: "completed" | "abandoned";
    },
  ) {
    return tx.orm.public.GameSession.create(data);
  },
};
 