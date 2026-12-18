import type express from "express";
import { db } from "../prisma/db.ts";
import {
  getPlayerGameSessions,
  finalizeGameSession,
  deleteGameSession,
} from "../services/gameSession.service.ts";
import {
  getPlayerInventory,
  usePlayerItem,
} from "../services/inventory.service.ts";
import { recordLevelResult } from "../services/levelResult.service.ts";
import { ValidationError } from "../errors.ts";
import {
  assertValidPositiveInt,
  assertValidUuid,
  validatePaginationInput,
} from "../validation/validators.ts";
import { requireActivePlayer } from "../middleware/requireActivePlayer.ts";

async function getActiveLevelIds(): Promise<number[]> {
  const levels = await db.orm.public.Level.where({ isActive: true }).all();
  return levels.map((lvl) => lvl.id);
}

function parseSessionFilters(query: express.Request["query"]) {
  const { limit, offset } = validatePaginationInput(query.limit, query.offset);

  let status: "in_progress" | "completed" | "abandoned" | undefined;
  if (query.status !== undefined && query.status !== "") {
    if (
      query.status !== "in_progress" &&
      query.status !== "completed" &&
      query.status !== "abandoned"
    ) {
      throw new ValidationError(
        "status must be 'in_progress', 'completed', or 'abandoned'",
      );
    }
    status = query.status;
  }

  let won: boolean | undefined;
  if (query.won !== undefined && query.won !== "") {
    if (query.won === "true") {
      won = true;
    } else if (query.won === "false") {
      won = false;
    } else {
      throw new ValidationError("won must be 'true' or 'false'");
    }
  }

  return { limit, offset, status, won };
}

export async function getPlayerProgress(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  await requireActivePlayer(playerId);

  const progressList = await db.orm.public.PlayerLevelProgress.where({
    playerId,
  }).all();
  res.json(progressList);
}

export async function submitLevelResult(
  req: express.Request,
  res: express.Response,
) {
  const { playerId, levelId, roundsCompleted, won } = req.body ?? {};
  assertValidUuid(playerId, "playerId");

  const allowedLevelIds = await getActiveLevelIds();
  const result = await recordLevelResult({
    playerId,
    levelId,
    roundsCompleted,
    won,
    allowedLevelIds,
  });

  res.json({
    success: true,
    ...result.progress,
    session: result.session,
    reward: result.reward,
  });
}

export async function getInventory(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.id, "playerId");
  await requireActivePlayer(playerId);
  const inventory = await getPlayerInventory(playerId);
  res.json(inventory);
}

export async function useInventoryItem(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const itemId = assertValidUuid(req.params.itemId, "itemId");
  const quantity =
    req.body?.quantity !== undefined
      ? assertValidPositiveInt(req.body.quantity, "quantity")
      : 1;
  const result = await usePlayerItem(playerId, itemId, quantity);
  res.json(result);
}

export async function listPlayerSessions(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  await requireActivePlayer(playerId);
  const filters = parseSessionFilters(req.query);
  const sessions = await getPlayerGameSessions(playerId, filters);
  res.json(sessions);
}

export async function finalizeSession(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const sessionId = assertValidUuid(req.params.sessionId, "sessionId");

  await requireActivePlayer(playerId);

  const { targetStatus, roundsCompleted } = req.body ?? {};
  if (targetStatus !== "completed" && targetStatus !== "abandoned") {
    throw new ValidationError(
      "targetStatus must be either 'abandoned' or 'completed'.",
    );
  }

  if (
    roundsCompleted !== undefined &&
    (typeof roundsCompleted !== "number" ||
      !Number.isInteger(roundsCompleted) ||
      roundsCompleted < 0)
  ) {
    throw new ValidationError("roundsCompleted must be non-negative integer.");
  }

  const result = await finalizeGameSession(
    sessionId,
    playerId,
    targetStatus,
    roundsCompleted,
  );
  res.status(200).json(result);
}

export async function deleteSession(
  req: express.Request,
  res: express.Response,
) {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const sessionId = assertValidUuid(req.params.sessionId, "sessionId");

  await requireActivePlayer(playerId);

  const result = await deleteGameSession(sessionId, playerId);
  res.status(200).json(result);
}