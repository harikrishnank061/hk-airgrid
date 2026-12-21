import assert from "node:assert/strict";
import test from "node:test";
import { createPuzzle, isSolved, minimumSwaps, moveEfficiency, swap } from "../src/lib/puzzle.ts";
import { earnedAchievementIds } from "../src/lib/achievements.ts";
import { imageFileError } from "../src/lib/image.ts";

test("generated puzzles contain every tile and start unsolved", () => {
  for (const size of [3, 4, 5, 6]) {
    for (let run = 0; run < 20; run++) {
      const puzzle = createPuzzle(size);
      assert.equal(puzzle.length, size * size);
      assert.deepEqual(
        puzzle.map((tile) => tile.current).sort((a, b) => a - b),
        Array.from({ length: size * size }, (_, i) => i),
      );
      assert.equal(isSolved(puzzle), false);
      assert.ok(minimumSwaps(puzzle) > 0);
    }
  }
});

test("swap solves a two-tile cycle without mutating the original", () => {
  const tiles = [
    { id: 0, correct: 0, current: 1 },
    { id: 1, correct: 1, current: 0 },
    { id: 2, correct: 2, current: 2 },
  ];
  assert.equal(minimumSwaps(tiles), 1);
  const solved = swap(tiles, 0, 1);
  assert.equal(isSolved(solved), true);
  assert.equal(isSolved(tiles), false);
  assert.equal(moveEfficiency(1, 1), 100);
  assert.equal(moveEfficiency(1, 2), 50);
});

test("achievement rules require actual efficient and gesture play", () => {
  const basic = { difficulty: "easy", timeSec: 90, gestureMoves: 0, efficiency: 50 };
  assert.deepEqual(earnedAchievementIds(basic, 1), ["first_puzzle"]);
  assert.deepEqual(
    earnedAchievementIds(
      { ...basic, difficulty: "expert", timeSec: 45, gestureMoves: 3, efficiency: 100 },
      10,
    ),
    [
      "first_puzzle",
      "fast_solver",
      "ai_master",
      "perfect_accuracy",
      "gesture_pro",
      "puzzle_champion",
    ],
  );
});

test("uploads reject non-images, empty files, and files over 10 MB", () => {
  assert.equal(imageFileError({ type: "text/plain", size: 100 }), "Choose an image file.");
  assert.equal(imageFileError({ type: "image/png", size: 0 }), "This image file is empty.");
  assert.equal(
    imageFileError({ type: "image/png", size: 11 * 1024 * 1024 }),
    "Choose an image smaller than 10 MB.",
  );
  assert.equal(imageFileError({ type: "image/jpeg", size: 1024 }), null);
});
