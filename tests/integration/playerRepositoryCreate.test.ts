import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../../src/prisma/db.ts";
import { playerRepository } from "../../src/repositories/player.repository.ts";
import { pool, resetTestDb } from "../../src/helpers/db.ts";
 
describe("player.repository: створення (integration)", () => {
  beforeEach(async () => {
    await resetTestDb();
  });
 
  afterAll(async () => {
    await db.close();
    await pool.end();
  });
 
  it("створює гравця та повертає його за id", async () => {
    const created = await playerRepository.create(
      "danylo_test",
      "danylo.test@example.com",
      "hashed_pw_1",
    );
 
    expect(created.id).toBeTruthy();
    expect(created.email).toBe("danylo.test@example.com");
 
    const found = await playerRepository.findById(created.id);
    expect(found?.username).toBe("danylo_test");
  });
 
  it("кидає помилку при спробі створити гравця з дублікатом email", async () => {
    await playerRepository.create("player_one", "duplicate@example.com", "hashed_pw_1");
 
    await expect(
      playerRepository.create("player_two", "duplicate@example.com", "hashed_pw_2"),
    ).rejects.toThrow();
  });
});
 