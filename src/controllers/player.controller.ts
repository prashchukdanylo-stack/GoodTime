import type express from "express";
import { playerRepository } from "../repositories/player.repository.ts";
import { db } from "../prisma/db.ts";
import { NotFoundError } from "../errors.ts";
import {
  assertValidUuid,
  validatePaginationInput,
  validateUpdateCharactersInput,
} from "../validation/validators.ts";
import { requireActivePlayer } from "../middleware/requireActivePlayer.ts";

export async function listPlayers(req: express.Request, res: express.Response) {
  const { limit, offset } = validatePaginationInput(
    req.query.limit,
    req.query.offset,
  );
  const players = await playerRepository.listPlayers(limit, offset);
  res.json(players);
}

export async function listActivePlayers(
  req: express.Request,
  res: express.Response,
) {
  const { limit, offset } = validatePaginationInput(
    req.query.limit,
    req.query.offset,
  );
  const players = await playerRepository.listActivePlayers(limit, offset);
  res.json(players);
}

export async function getPlayerById(
  req: express.Request,
  res: express.Response,
) {
  const id = assertValidUuid(req.params.id, "playerId");
  const player = await requireActivePlayer(id);
  const { password: _omit, ...safePlayer } = player;
  res.json(safePlayer);
}

export async function updatePlayerCharacters(
  req: express.Request,
  res: express.Response,
) {
  const { playerId, maleCharacterId, femaleCharacterId } =
    validateUpdateCharactersInput(req.params.id, req.body);

  await requireActivePlayer(playerId);

  const male = await db.orm.public.Character.first({ id: maleCharacterId });
  const female = await db.orm.public.Character.first({
    id: femaleCharacterId,
  });

  if (!male || !female) {
    throw new NotFoundError("characters not found");
  }

  await db.orm.public.Player.where({ id: playerId }).update({
    maleCharacterId,
    femaleCharacterId,
  });

  res.json({
    success: true,
    selectedCharacters: { male: male.name, female: female.name },
  });
}

export async function softDeletePlayer(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const result = await playerRepository.softDelete(playerId);
  res.json(result);
}

export async function restorePlayer(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const result = await playerRepository.restore(playerId);
  res.json(result);
}