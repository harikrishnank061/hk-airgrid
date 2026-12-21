export type Tile = { id: number; correct: number; current: number };

export function createPuzzle(size: number): Tile[] {
  const tiles: Tile[] = Array.from({ length: size * size }, (_, i) => ({
    id: i,
    correct: i,
    current: i,
  }));
  return shufflePuzzle(tiles);
}

export function shufflePuzzle(tiles: Tile[]): Tile[] {
  const positions = tiles.map((t) => t.current);
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  // ensure not already solved
  if (positions.every((p, i) => p === i)) {
    [positions[0], positions[1]] = [positions[1], positions[0]];
  }
  return tiles.map((t, i) => ({ ...t, current: positions[i] }));
}

export function isSolved(tiles: Tile[]): boolean {
  return tiles.every((t) => t.current === t.correct);
}

export function swap(tiles: Tile[], a: number, b: number): Tile[] {
  if (a === b) return tiles;
  const next = tiles.map((t) => ({ ...t }));
  const tileA = next.find((t) => t.current === a)!;
  const tileB = next.find((t) => t.current === b)!;
  tileA.current = b;
  tileB.current = a;
  return next;
}

export function accuracy(tiles: Tile[]): number {
  const correct = tiles.filter((t) => t.current === t.correct).length;
  return Math.round((correct / tiles.length) * 100);
}

// Any two positions may be swapped. A cycle of length n needs n - 1 swaps.
export function minimumSwaps(tiles: Tile[]): number {
  const byPosition = [...tiles].sort((a, b) => a.current - b.current);
  const visited = new Set<number>();
  let swaps = 0;
  for (let start = 0; start < byPosition.length; start++) {
    if (visited.has(start)) continue;
    let position = start;
    let cycleLength = 0;
    while (!visited.has(position)) {
      visited.add(position);
      position = byPosition[position].correct;
      cycleLength++;
    }
    swaps += Math.max(0, cycleLength - 1);
  }
  return swaps;
}

export function moveEfficiency(optimalMoves: number, actualMoves: number): number {
  if (optimalMoves <= 0 || actualMoves <= 0) return 0;
  return Math.min(100, Math.round((optimalMoves / actualMoves) * 100));
}
