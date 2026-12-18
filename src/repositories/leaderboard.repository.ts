import { db } from "../prisma/db.ts";
import { ValidationError } from "../errors.ts";
 
export const leaderboardRepository = {
  async findLevelLeaderboard(levelId?: number, limit = 10) {
    if (levelId !== undefined && (!Number.isInteger(levelId) || levelId < 1)) {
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
  },
};
 