import { Router } from "express";
import {
  getPlayerById,
  listActivePlayers,
  listPlayers,
  restorePlayer,
  softDeletePlayer,
  updatePlayerCharacters,
} from "../controllers/player.controller.ts";

export const playerRoutes = Router();

playerRoutes.get("/players", listPlayers);
playerRoutes.get("/players/active", listActivePlayers);
playerRoutes.get("/players/:id", getPlayerById);
playerRoutes.put("/players/:id/characters", updatePlayerCharacters);
playerRoutes.delete("/players/:playerId", softDeletePlayer);
playerRoutes.post("/players/:playerId/restore", restorePlayer);