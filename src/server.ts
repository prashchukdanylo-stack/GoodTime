import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcrypt";

import { playerRepository } from "./repositories/player.repository.ts";
import {
  getPlayerGameSessions,
  finalizeGameSession,
  deleteGameSession,
} from "./services/gameSession.service.ts";
import { getPlayerInventory, usePlayerItem } from "./services/inventory.service.ts";
import { leaderboardRepository } from "./repositories/leaderboard.repository.ts";
import { db } from "./prisma/db.ts";
import { hashPassword } from "./utils/hashPassword.ts";
import { recordLevelResult } from "./services/levelResult.service.ts";
import { NotFoundError, ValidationError, ConflictError } from "./errors.ts";
import {
  assertValidPositiveInt,
  assertValidUuid,
  validateLoginInput,
  validatePaginationInput,
  validateRegisterInput,
  validateUpdateCharactersInput,
} from "./validation/validators.ts";

const app = express();

const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());

function isUniqueViolation(error: unknown): boolean {
  const err = error as {
    code?: string;
    cause?: { code?: string };
    message?: string;
  };
  const pgCode = err?.code ?? err?.cause?.code;
  return (
    pgCode === "23505" ||
    Boolean(err?.message && err.message.toLowerCase().includes("unique"))
  );
}

async function getSelectedNames(player: {
  maleCharacterId?: string | null;
  femaleCharacterId?: string | null;
}) {
  try {
    const male = player.maleCharacterId
      ? await db.orm.public.Character.first({ id: player.maleCharacterId })
      : undefined;

    const female = player.femaleCharacterId
      ? await db.orm.public.Character.first({ id: player.femaleCharacterId })
      : undefined;

    return {
      male: male?.name ?? undefined,
      female: female?.name ?? undefined,
    };
  } catch (err) {
    console.error("Error in getSelectedNames:", err);
    return { male: undefined, female: undefined };
  }
}

async function getActiveLevelIds(): Promise<number[]> {
  const levels = await db.orm.public.Level.where({ isActive: true }).all();
  return levels.map((lvl) => lvl.id);
}

async function requireActivePlayer(playerId: string) {
  const player = await playerRepository.findById(playerId);
  if (!player || player.deletedAt) {
    throw new NotFoundError("player is not found");
  }
  return player;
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

app.get("/api/players", async (req, res) => {
  const { limit, offset } = validatePaginationInput(
    req.query.limit,
    req.query.offset,
  );
  const players = await playerRepository.listPlayers(limit, offset);
  res.json(players);
});

app.get("/api/players/active", async (req, res) => {
  const { limit, offset } = validatePaginationInput(
    req.query.limit,
    req.query.offset,
  );
  const players = await playerRepository.listActivePlayers(limit, offset);
  res.json(players);
});

app.get("/api/players/:id", async (req, res) => {
  const id = assertValidUuid(req.params.id, "playerId");
  const player = await requireActivePlayer(id);
  const { password: _omit, ...safePlayer } = player;
  res.json(safePlayer);
});

app.post("/api/register", async (req, res) => {
  const { username, email, password } = validateRegisterInput(req.body);
  const dbPassword = await hashPassword(password);
  try {
    const newPlayer = await playerRepository.create(username, email, dbPassword);
    const { password: _omit, ...safePlayer } = newPlayer;
    res.status(201).json(safePlayer);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError("player with this email already exists");
    }
    throw error;
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = validateLoginInput(req.body);
  const player = await db.orm.public.Player.first({ email });
  if (!player || player.deletedAt) {
    throw new NotFoundError("player with this email is not found");
  }
  const isMatch = await bcrypt.compare(password, player.password);
  if (!isMatch) {
    return res.status(401).json({ error: "invalid password" });
  }
  res.json({
    id: player.id,
    username: player.username,
    email: player.email,
    selectedCharacters: await getSelectedNames(player),
  });
});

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
  const leaderboard = await leaderboardRepository.findLevelLeaderboard(levelId, limit);
  res.json(leaderboard);
}

app.get("/api/leaderboard", async (req, res) => {
  await handleLeaderboardRequest(req.query.levelId, req.query.limit, res);
});

app.get("/api/levels/:levelId/leaderboard", async (req, res) => {
  await handleLeaderboardRequest(req.params.levelId, req.query.limit, res);
});

app.get("/api/player-progress/:playerId", async (req, res) => {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  await requireActivePlayer(playerId);

  const progressList = await db.orm.public.PlayerLevelProgress.where({
    playerId,
  }).all();
  res.json(progressList);
});

app.post("/api/level-result", async (req, res) => {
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
});

app.get("/api/characters", async (_req, res) => {
  const characters = await db.orm.public.Character.all();
  res.json(characters);
});

app.put("/api/players/:id/characters", async (req, res) => {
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
});

app.get("/api/levels", async (_req, res) => {
  const levels = await db.orm.public.Level.where({ isActive: true }).all();
  res.json(levels);
});

app.get("/api/players/:id/inventory", async (req, res) => {
  const playerId = assertValidUuid(req.params.id, "playerId");
  await requireActivePlayer(playerId);
  const inventory = await getPlayerInventory(playerId);
  res.json(inventory);
});

app.post("/api/players/:playerId/inventory/use/:itemId", async (req, res) => {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const itemId = assertValidUuid(req.params.itemId, "itemId");
  const quantity =
    req.body?.quantity !== undefined
      ? assertValidPositiveInt(req.body.quantity, "quantity")
      : 1;
  const result = await usePlayerItem(playerId, itemId, quantity);
  res.json(result);
});

app.get("/api/players/:playerId/sessions", async (req, res) => {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  await requireActivePlayer(playerId);
  const filters = parseSessionFilters(req.query);
  const sessions = await getPlayerGameSessions(playerId, filters);
  res.json(sessions);
});

app.delete("/api/players/:playerId", async (req, res) => {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const result = await playerRepository.softDelete(playerId);
  res.json(result);
});

app.post("/api/players/:playerId/restore", async (req, res) => {
  const playerId = assertValidUuid(req.params.playerId, "playerId");
  const result = await playerRepository.restore(playerId);
  res.json(result);
});

app.post(
  "/api/players/:playerId/sessions/:sessionId/finalize",
  async (req, res) => {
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
  },
);

app.delete(
  "/api/players/:playerId/sessions/:sessionId",
  async (req, res) => {
    const playerId = assertValidUuid(req.params.playerId, "playerId");
    const sessionId = assertValidUuid(req.params.sessionId, "sessionId");

    await requireActivePlayer(playerId);

    const result = await deleteGameSession(sessionId, playerId);
    res.status(200).json(result);
  },
);

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (
      error instanceof ValidationError ||
      error instanceof NotFoundError ||
      error instanceof ConflictError
    ) {
      return res.status(error.status).json({ error: error.message });
    }

    console.error(error);
    if (!res.headersSent) {
      return res.status(500).json({ error: "Internal server error" });
    }
  },
);

app.listen(PORT, () => {
  console.log(`server is running on port ${PORT}`);
});
