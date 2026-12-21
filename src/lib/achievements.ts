import type { GameRecord } from "./store";

export function earnedAchievementIds(
  record: Pick<GameRecord, "difficulty" | "timeSec" | "gestureMoves" | "efficiency">,
  completedCount: number,
): string[] {
  const ids = ["first_puzzle"];
  if (record.timeSec < 60) ids.push("fast_solver");
  if (record.difficulty === "expert") ids.push("ai_master");
  if (record.efficiency === 100) ids.push("perfect_accuracy");
  if (record.gestureMoves > 0) ids.push("gesture_pro");
  if (completedCount >= 10) ids.push("puzzle_champion");
  return ids;
}
