import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import { pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("Player characters (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("оновлює вибраних чоловічого та жіночого персонажів гравця", async () => {
    const maleChar = await db.orm.public.Character.first({ name: "Greg" });
    const femaleChar = await db.orm.public.Character.first({ name: "Laura" });
 
    if (!maleChar || !femaleChar) {
      throw new Error("Запусти seed.ts перед інтеграційними тестами персонажів");
    }
 
    const player = await playerRepository.create(
      "char_player",
      "char.player@example.com",
      "hashed_pw_1",
    );
 
    await db.orm.public.Player.where({ id: player.id }).update({
      maleCharacterId: maleChar.id,
      femaleCharacterId: femaleChar.id,
    });
 
    const updated = await playerRepository.findById(player.id);
    expect(updated?.maleCharacterId).toBe(maleChar.id);
    expect(updated?.femaleCharacterId).toBe(femaleChar.id);
  });
});
 