import {
  ADVANTAGE_START_LEVEL,
  COLUMNS,
  FILL_LETTERS,
  KEEP_START_LEVEL,
  getLevelConfig,
  type CubeKind,
  type Mode,
  type RowPattern,
} from "./config";
import { commonWordsForRange, findWordsInRow, hasKeepSafeWord } from "./words";

export interface GeneratedRow {
  letters: string[];
  kinds: CubeKind[];
  pattern: RowPattern;
}

// Build one row of letters.
// Patterns: plain, split, advantage, keep.
// Every row has at least one valid word. Keep rows also have a word that avoids Keep cubes.
export function generateRow(
  level: number,
  mode: Mode,
  rand: () => number = Math.random,
  columns: number = COLUMNS
): GeneratedRow {
  const pattern = pickPattern(level, mode, rand);
  for (let attempt = 0; attempt < 24; attempt++) {
    const row = buildPattern(pattern, level, mode, rand, columns);
    if (row && isPlayable(row, columns, level, mode)) return row;
  }
  for (let attempt = 0; attempt < 24; attempt++) {
    const fallback = buildPlain(level, mode, rand, columns);
    if (isPlayable(fallback, columns, level, mode)) return fallback;
  }
  return buildPlain(level, mode, rand, columns);
}

export function generateRowLetters(
  level: number,
  mode: Mode,
  rand: () => number = Math.random,
  columns: number = COLUMNS
): string[] {
  return generateRow(level, mode, rand, columns).letters;
}

function pickPattern(level: number, mode: Mode, rand: () => number): RowPattern {
  const roll = rand();
  const allowAdvantage = level >= ADVANTAGE_START_LEVEL;
  const allowKeep = level >= KEEP_START_LEVEL && !(mode === "learn" && level <= 2);

  if (allowKeep && roll < 0.2) return "keep";
  if (allowAdvantage && roll < 0.45) return "advantage";
  if (roll < 0.7) return "split";
  return "plain";
}

function buildPattern(
  pattern: RowPattern,
  level: number,
  mode: Mode,
  rand: () => number,
  columns: number
): GeneratedRow | null {
  if (pattern === "split") return buildSplit(level, mode, rand, columns);
  if (pattern === "advantage") return buildAdvantage(level, mode, rand, columns);
  if (pattern === "keep") return buildKeep(level, mode, rand, columns);
  return buildPlain(level, mode, rand, columns);
}

function buildPlain(
  level: number,
  mode: Mode,
  rand: () => number,
  columns: number
): GeneratedRow {
  const target = pickTarget(level, mode, rand, columns);
  const letters = placeWord(target, rand, columns);
  return {
    letters,
    kinds: letters.map(() => "normal" as const),
    pattern: "plain",
  };
}

function buildSplit(
  level: number,
  mode: Mode,
  rand: () => number,
  columns: number
): GeneratedRow | null {
  const cfg = getLevelConfig(level, mode, "normal", columns);
  const splitMax = Math.min(columns > COLUMNS ? 3 : 4, cfg.maxWordLength);
  const splitMin = columns > COLUMNS ? 3 : cfg.minWordLength;
  const pool = commonWordsForRange(splitMin, splitMax);
  if (pool.length < 2) return null;

  const first = pool[Math.floor(rand() * pool.length)] ?? pool[0];
  for (let i = 0; i < 20; i++) {
    const second = pool[Math.floor(rand() * pool.length)] ?? pool[0];
    if (second === first) continue;
    const merged = mergeWords(first, second, columns);
    if (!merged || merged.length > columns) continue;
    const letters = fillToColumns(merged, rand, columns);
    shuffleInPlace(letters, rand);
    return {
      letters,
      kinds: letters.map(() => "normal" as const),
      pattern: "split",
    };
  }
  return null;
}

function buildAdvantage(
  level: number,
  mode: Mode,
  rand: () => number,
  columns: number
): GeneratedRow | null {
  const plain = buildPlain(level, mode, rand, columns);
  const words = findWordsInRow(plain.letters);
  const target = words.sort((a, b) => b.word.length - a.word.length)[0];
  if (!target || target.indices.length === 0) return null;
  const mark = target.indices[Math.floor(rand() * target.indices.length)] ?? target.indices[0];
  const kinds = plain.kinds.slice();
  kinds[mark] = "advantage";
  return { letters: plain.letters, kinds, pattern: "advantage" };
}

function buildKeep(
  level: number,
  mode: Mode,
  rand: () => number,
  columns: number
): GeneratedRow | null {
  const cfg = getLevelConfig(level, mode, "normal", columns);
  const pool = commonWordsForRange(cfg.minWordLength, Math.min(4, cfg.maxWordLength));
  if (pool.length === 0) return null;
  const target = pool[Math.floor(rand() * pool.length)] ?? pool[0];
  const letters = placeWord(target, rand, columns);
  const placed = findWordsInRow(letters).find((w) => w.word === target);
  const used = new Set(placed?.indices ?? []);
  const fillerIndexes = letters.map((_, i) => i).filter((i) => !used.has(i));
  if (fillerIndexes.length === 0) return null;
  const keepIndex = fillerIndexes[Math.floor(rand() * fillerIndexes.length)] ?? fillerIndexes[0];
  const kinds = letters.map((_, i) => (i === keepIndex ? "keep" : "normal")) as CubeKind[];
  if (!hasKeepSafeWord(letters, kinds)) return null;
  return { letters, kinds, pattern: "keep" };
}

function isPlayable(row: GeneratedRow, columns: number, level: number, mode: Mode): boolean {
  if (row.letters.length !== columns || row.kinds.length !== columns) return false;
  const cfg = getLevelConfig(level, mode, "normal", columns);
  const inRange = (letters: string[], kinds?: GeneratedRow["kinds"]) =>
    findWordsInRow(letters, [], kinds).some(
      (word) => word.word.length >= cfg.minWordLength && word.word.length <= cfg.maxWordLength
    );
  if (row.pattern === "keep") {
    return hasKeepSafeWord(row.letters, row.kinds) && inRange(row.letters, row.kinds);
  }
  return inRange(row.letters);
}

function pickTarget(level: number, mode: Mode, rand: () => number, columns: number): string {
  const cfg = getLevelConfig(level, mode, "normal", columns);
  const pool = commonWordsForRange(cfg.minWordLength, cfg.maxWordLength);
  if (pool.length === 0) {
    throw new Error("Word pool is empty for this level");
  }
  return pool[Math.floor(rand() * pool.length)] ?? pool[0];
}

function placeWord(target: string, rand: () => number, columns: number): string[] {
  const targetLetters = target.slice(0, columns).split("");
  const slots = Array.from({ length: columns }, (_, i) => i);
  shuffleInPlace(slots, rand);
  const chosen = slots.slice(0, targetLetters.length).sort((a, b) => a - b);

  const cells: string[] = new Array(columns).fill("");
  targetLetters.forEach((letter, k) => {
    cells[chosen[k]] = letter;
  });

  for (let i = 0; i < columns; i++) {
    if (!cells[i]) cells[i] = randomFillLetter(rand);
  }
  return cells;
}

function mergeWords(a: string, b: string, columns: number): string[] | null {
  const counts = new Map<string, number>();
  for (const word of [a, b]) {
    const local = new Map<string, number>();
    for (const ch of word) local.set(ch, (local.get(ch) ?? 0) + 1);
    local.forEach((n, ch) => {
      counts.set(ch, Math.max(counts.get(ch) ?? 0, n));
    });
  }
  const letters: string[] = [];
  counts.forEach((n, ch) => {
    for (let i = 0; i < n; i++) letters.push(ch);
  });
  return letters.length <= columns ? letters : null;
}

function fillToColumns(letters: string[], rand: () => number, columns: number): string[] {
  const cells = letters.slice(0, columns);
  while (cells.length < columns) cells.push(randomFillLetter(rand));
  return cells;
}

function shuffleInPlace<T>(items: T[], rand: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
}

function randomFillLetter(rand: () => number): string {
  const idx = Math.min(FILL_LETTERS.length - 1, Math.floor(rand() * FILL_LETTERS.length));
  return FILL_LETTERS[idx];
}
