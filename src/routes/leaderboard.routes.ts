import { Router } from "express";
import {
  getLeaderboard,
  getLevelLeaderboard,
} from "../controllers/leaderboard.controller.ts";

export const leaderboardRoutes = Router();

leaderboardRoutes.get("/leaderboard", getLeaderboard);
leaderboardRoutes.get("/levels/:levelId/leaderboard", getLevelLeaderboard);