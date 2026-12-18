import { Router } from "express";
import {
  listActiveLevels,
  listCharacters,
} from "../controllers/catalog.controller.ts";

export const catalogRoutes = Router();

catalogRoutes.get("/characters", listCharacters);
catalogRoutes.get("/levels", listActiveLevels);