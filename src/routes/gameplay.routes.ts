import { Router } from "express";
import {
  deleteSession,
  finalizeSession,
  getInventory,
  getPlayerProgress,
  listPlayerSessions,
  submitLevelResult,
  useInventoryItem,
} from "../controllers/gameplay.controller.ts";

export const gameplayRoutes = Router();

gameplayRoutes.get("/player-progress/:playerId", getPlayerProgress);
gameplayRoutes.post("/level-result", submitLevelResult);

gameplayRoutes.get("/players/:id/inventory", getInventory);
gameplayRoutes.post(
  "/players/:playerId/inventory/use/:itemId",
  useInventoryItem,
);

gameplayRoutes.get("/players/:playerId/sessions", listPlayerSessions);
gameplayRoutes.post(
  "/players/:playerId/sessions/:sessionId/finalize",
  finalizeSession,
);
gameplayRoutes.delete(
  "/players/:playerId/sessions/:sessionId",
  deleteSession,
);