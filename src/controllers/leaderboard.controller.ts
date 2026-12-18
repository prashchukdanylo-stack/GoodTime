import type express from "express";
import { leaderboardRepository } from "../repositories/leaderboard.repository.ts";
import {
  assertValidPositiveInt,
  validatePaginationInput,
} from "../validation/validators.ts";

async function handleLeaderboardRequest(
  rawLevelId: unknown,
  rawLimit: unknown,
  res: express.Response,
) {
  const levelId =
    rawLevelId !== undefined && rawLevelId !== ""
      ? assertValidPositiveInt(rawLevelId, "levelId")
      : undefined;
  const { limit } = validatePaginationInput(rawLimit, 0);
  const leaderboard = await leaderboardRepository.findLevelLeaderboard(
    levelId,
    limit,
  );
  res.json(leaderboard);
}

export async function getLeaderboard(
  req: express.Request,
  res: express.Response,
) {
  await handleLeaderboardRequest(req.query.levelId, req.query.limit, res);
}

export async function getLevelLeaderboard(
  req: express.Request,
  res: express.Response,
) {
  await handleLeaderboardRequest(req.params.levelId, req.query.limit, res);
}