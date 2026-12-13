import { db } from "../prisma/db.ts";
import { NotFoundError, ConflictError, ValidationError } from "../errors";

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

export async function getPlayerGameSessions(
  playerId: string,
  options: SessionFilterOptions = {},
): Promise<GameSessionWithLevel[]> {
  const limit = Math.max(1, Math.min(options.limit ?? 20, 100));
  const offset = Math.max(0, options.offset ?? 0);

  let query = db.orm.public.GameSession.where((gs) => gs.playerId.eq(playerId));

  if (options.status) {
    const status = options.status;
    query = query.where((gs) => gs.status.eq(status));
  }

  if (typeof options.won === "boolean") {
    const won = options.won;
    query = query.where((gs) => gs.won.eq(won));
  }

  const rows = await query
    .select("id", "playerId", "levelId", "status", "roundsCompleted", "won", "createdAt")
    .include("level", (l) => l.select("title", "code", "district", "totalRounds"))
    .orderBy((gs) => gs.createdAt.desc())
    .limit(limit)
    .offset(offset)
    .all();

  return rows.flatMap((row) =>
    row.level
      ? [
          {
            id: row.id,
            playerId: row.playerId,
            levelId: row.levelId,
            status: row.status,
            roundsCompleted: row.roundsCompleted,
            won: row.won,
            createdAt: new Date(row.createdAt.epochMilliseconds),
            levelTitle: row.level.title,
            levelCode: row.level.code,
            district: row.level.district,
            totalRounds: row.level.totalRounds,
          },
        ]
      : [],
  );
}


export async function getPlayerInventory(
  playerId: string,
): Promise<PlayerInventoryItem[]> {
  const rows = await db.orm.public.PlayerItem
    .where((pi) => pi.playerId.eq(playerId))
    .where((pi) => pi.quantity.gt(0))
    .select("id", "playerId", "itemId", "quantity", "acquiredAt")
    .include("item", (i) => i.select("name", "description", "levelId"))
    .orderBy((pi) => pi.acquiredAt.desc())
    .all();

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

  const player = await db.orm.public.Player.first({ id: playerId });
  if (!player || player.deletedAt) {
    throw new NotFoundError("Player not found or deactivated");
  }

  return await db.transaction(async (tx: any) => {
    const lockedPlan = tx.raw.sql`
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

    const rows = await tx.query(lockedPlan);
    const existing = rows[0];

    if (!existing || existing.quantity <= 0) {
      throw new NotFoundError("Item not found in player inventory");
    }

    if (existing.quantity < quantity) {
      throw new ConflictError(
        `Not enough items in inventory (have ${existing.quantity}, need ${quantity})`,
      );
    }

    if (existing.quantity > quantity) {
      const updated = await tx.orm.public.PlayerItem.where({
        id: existing.id,
      }).update({
        quantity: existing.quantity - quantity,
      });

      return {
        success: true,
        remainingQuantity: updated.quantity,
        action: "decremented",
      };
    } else {
      await tx.orm.public.PlayerItem.where({ id: existing.id }).delete();
      return {
        success: true,
        remainingQuantity: 0,
        action: "consumed_and_removed",
      };
    }
  });
}


export async function finalizeGameSession(
  sessionId: string,
  playerId: string,
  targetStatus: "completed" | "abandoned",
  roundsCompleted?: number,
) {
  return await db.transaction(async (tx: any) => {
    const lockedPlan = tx.raw.sql`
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

    const rows = await tx.query(lockedPlan);
    const session = rows[0];

    if (!session || session.player_id !== playerId) {
      throw new NotFoundError("Game session not found");
    }

    if (session.status !== "in_progress") {
      throw new ConflictError(
        `Cannot update session: current status is '${session.status}' (expected 'in_progress')`,
      );
    }

    const updated = await tx.orm.public.GameSession.where({
      id: sessionId,
    }).update({
      status: targetStatus,
      roundsCompleted: roundsCompleted ?? session.rounds_completed,
      won: targetStatus === "completed",
    });

    return {
      success: true,
      session: updated,
    };
  });
}


export async function deleteGameSession(sessionId: string, playerId: string) {
  const session = await db.orm.public.GameSession.first({ id: sessionId });
  if (!session || session.playerId !== playerId) {
    throw new NotFoundError("Game session not found");
  }

  await db.orm.public.GameSession.where({ id: sessionId }).delete();
  return { success: true, deletedSessionId: sessionId };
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


export async function getLevelLeaderboard(
  levelId?: number,
  limit: number = 10,
): Promise<LevelLeaderboardEntry[]> {
  if (
    levelId !== undefined &&
    (!Number.isInteger(levelId) || levelId < 1)
  ) {
    throw new ValidationError("levelId must be a positive integer");
  }

  const safeLimit = Number.isFinite(limit)
    ? Math.max(1, Math.min(Math.trunc(limit), 100))
    : 10;

  const plan = db.raw.sql`
    with player_level_stats as (
      select l.id as "levelId",
      l.title as "levelTitle",
      l.district as "district",
      p.id as "playerId",
      coalesce(p.username, 'Anonymous') as "playerName",
      count(gs.id)::int as "attempts",
      sum(case when gs.won then 1 else 0 end)::int as "wins",
      round(avg(gs.rounds_completed), 2)::float as "avgRounds",
      max(gs.created_at) as "lastPlayedAt"

      from game_session gs
      join player p on gs.player_id = p.id
      join level l on gs.level_id = l.id
      where p.deleted_at is null
      and l.is_active = true
      and gs.status <> 'in_progress'
      and (${levelId === undefined} or l.id = ${levelId ?? 0})
      group by l.id, l.title, l.district, p.id, p.username
    ),
    ranked_stats as (
      select *,
        dense_rank() over (
          partition by "levelId"
          order by "wins" desc, "avgRounds" desc, "attempts" desc
        )::int as "rankInLevel"
      from player_level_stats
    )
    select *
    from ranked_stats
    where (${levelId !== undefined} or "rankInLevel" <= ${safeLimit})
    order by "levelId" asc, "rankInLevel" asc, "attempts" desc, "lastPlayedAt" desc
    limit ${levelId !== undefined ? safeLimit : 500}`
    
    .returnsRow({
      levelId: "pg/int4@1",
      levelTitle: "pg/text@1",
      district: "pg/text@1",
      playerId: "pg/uuid@1",
      playerName: "pg/text@1",
      attempts: "pg/int4@1",
      wins: "pg/int4@1",
      avgRounds: "pg/float8@1",
      lastPlayedAt: "pg/timestamptz-temporal@1",
      rankInLevel: "pg/int4@1",
    })
    .build();

  const rows = await db.query(plan);
  return rows.map((row) => ({
    ...row,
    lastPlayedAt: new Date(row.lastPlayedAt.epochMilliseconds),
  }));
}