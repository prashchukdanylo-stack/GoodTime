import type express from "express";
import { db } from "../prisma/db.ts";

export async function listCharacters(
  _req: express.Request,
  res: express.Response,
) {
  const characters = await db.orm.public.Character.all();
  res.json(characters);
}

export async function listActiveLevels(
  _req: express.Request,
  res: express.Response,
) {
  const levels = await db.orm.public.Level.where({ isActive: true }).all();
  res.json(levels);
}