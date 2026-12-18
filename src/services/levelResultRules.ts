import { ValidationError } from "../errors";
import type { RecordLevelResultInput } from "../types";
 
export function validateLevelResultInput(input: RecordLevelResultInput) {
  const { playerId, levelId, roundsCompleted, won, allowedLevelIds } = input;
 
  if (typeof playerId !== "string" || playerId.trim().length === 0) {
    throw new ValidationError("invalid playerId");
  }
  if (typeof levelId !== "number" || !allowedLevelIds.includes(levelId)) {
    throw new ValidationError("invalid levelId");
  }
  if (
    typeof roundsCompleted !== "number" ||
    !Number.isInteger(roundsCompleted) ||
    roundsCompleted < 0
  ) {
    throw new ValidationError("invalid roundsCompleted");
  }
  if (typeof won !== "boolean") {
    throw new ValidationError("won must be boolean");
  }
 
  return { playerId, levelId, roundsCompleted, won };
}
 
export function computeNextProgress(
  current: { maxRoundReached: number; isCompleted: boolean } | null | undefined,
  roundsCompleted: number,
  won: boolean,
) {
  return {
    maxRoundReached: Math.max(current?.maxRoundReached ?? 0, roundsCompleted),
    isCompleted: (current?.isCompleted ?? false) || won,
  };
}
 