import { COLUMNS, FILL_LETTERS, getLevelConfig, type Mode } from "./config";
import { commonWordsForRange } from "./words";

// Build one row of letters.
// 1. Pick a real word from the level's common word pool.
// 2. Place its letters in random columns.
// 3. Fill the other cells with common letters.
// The row always has at least one valid word (the target word).
export function generateRowLetters(
  level: number,
  mode: Mode,
  rand: () => number = Math.random
): string[] {
  const cfg = getLevelConfig(level, mode);
  const pool = commonWordsForRange(cfg.minWordLength, cfg.maxWordLength);
  if (pool.length === 0) {
    throw new Error("Word pool is empty for this level");
  }

  const target = pool[Math.floor(rand() * pool.length)] ?? pool[0];
  const targetLetters = target.slice(0, COLUMNS).split("");

  // Shuffle the column indices and pick one column per target letter.
  const columns = Array.from({ length: COLUMNS }, (_, i) => i);
  for (let i = columns.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [columns[i], columns[j]] = [columns[j], columns[i]];
  }
  const chosen = columns.slice(0, targetLetters.length).sort((a, b) => a - b);

  const cells: string[] = new Array(COLUMNS).fill("");
  targetLetters.forEach((letter, k) => {
    cells[chosen[k]] = letter;
  });

  for (let i = 0; i < COLUMNS; i++) {
    if (!cells[i]) cells[i] = randomFillLetter(rand);
  }
  return cells;
}

function randomFillLetter(rand: () => number): string {
  const idx = Math.min(FILL_LETTERS.length - 1, Math.floor(rand() * FILL_LETTERS.length));
  return FILL_LETTERS[idx];
}
