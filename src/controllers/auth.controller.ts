import type express from "express";
import bcrypt from "bcrypt";
import { playerRepository } from "../repositories/player.repository.ts";
import { db } from "../prisma/db.ts";
import { hashPassword } from "../utils/hashPassword.ts";
import { ConflictError, NotFoundError } from "../errors.ts";
import {
  validateLoginInput,
  validateRegisterInput,
} from "../validation/validators.ts";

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

export async function register(req: express.Request, res: express.Response) {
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
}

export async function login(req: express.Request, res: express.Response) {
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
}