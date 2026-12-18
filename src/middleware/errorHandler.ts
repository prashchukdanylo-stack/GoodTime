import type express from "express";
import { NotFoundError, ValidationError, ConflictError } from "../errors.ts";

export function errorHandler(
  error: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction,
) {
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
}