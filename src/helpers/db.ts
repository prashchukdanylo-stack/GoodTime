import pg from "pg";
 
export const ALLOWED_LEVELS = [1, 2, 3, 4, 5];
 
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
 
export async function resetTestDb() {
  await pool.query(
    `TRUNCATE TABLE "game_session", "player_level_progress", "player_item", "player" RESTART IDENTITY CASCADE`,
  );
}
 