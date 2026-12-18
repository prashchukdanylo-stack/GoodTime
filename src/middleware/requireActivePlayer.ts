import { playerRepository } from "../repositories/player.repository.ts";
import { NotFoundError } from "../errors.ts";

export async function requireActivePlayer(playerId: string) {
  const player = await playerRepository.findById(playerId);
  if (!player || player.deletedAt) {
    throw new NotFoundError("player is not found");
  }
  return player;
}