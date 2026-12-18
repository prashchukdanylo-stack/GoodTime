import { Router } from "express";
import { authRoutes } from "./auth.routes.ts";
import { playerRoutes } from "./player.routes.ts";
import { gameplayRoutes } from "./gameplay.routes.ts";
import { leaderboardRoutes } from "./leaderboard.routes.ts";
import { catalogRoutes } from "./catalog.routes.ts";

export const apiRouter = Router();

apiRouter.use(authRoutes);
apiRouter.use(playerRoutes);
apiRouter.use(gameplayRoutes);
apiRouter.use(leaderboardRoutes);
apiRouter.use(catalogRoutes);