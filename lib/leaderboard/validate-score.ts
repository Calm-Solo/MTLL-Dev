import {
  COLUMNS,
  MAX_COMBO_MULTIPLIER,
  POINTS_PER_LETTER,
  WIDE_COLUMNS,
  type Difficulty,
  type Mode,
} from "@/lib/word-qube/config";
import { isBoardColumns, isDifficulty, isMode } from "./boards";

export interface ScorePayload {
  mode: Mode;
  difficulty: Difficulty;
  columns: number;
  score: number;
  level: number;
  rowsCleared: number;
  perfectClears: number;
  bestCombo: number;
}

function asInt(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  return value;
}

function rowsToPass(level: number) {
  if (level <= 2) return 6;
  if (level <= 4) return 8;
  return 10;
}

function rowsToReach(level: number) {
  let rows = 0;
  for (let current = 1; current < level; current += 1) {
    rows += rowsToPass(current);
  }
  return rows;
}

export function parseScorePayload(body: unknown): ScorePayload | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "Score payload is required." };
  }

  const input = body as Record<string, unknown>;
  const mode = typeof input.mode === "string" ? input.mode : null;
  const difficulty = typeof input.difficulty === "string" ? input.difficulty : null;
  const columns = asInt(input.columns);
  const score = asInt(input.score);
  const level = asInt(input.level);
  const rowsCleared = asInt(input.rowsCleared);
  const perfectClears = asInt(input.perfectClears);
  const bestCombo = asInt(input.bestCombo);

  if (!isMode(mode) || !isDifficulty(difficulty) || columns === null || !isBoardColumns(columns)) {
    return { error: "Unknown board." };
  }
  if (
    score === null ||
    level === null ||
    rowsCleared === null ||
    perfectClears === null ||
    bestCombo === null
  ) {
    return { error: "Score details must be whole numbers." };
  }

  if (score < 0 || level < 1 || level > 200 || rowsCleared < 0 || perfectClears < 0 || bestCombo < 0) {
    return { error: "Score details are out of range." };
  }
  if (perfectClears > rowsCleared) {
    return { error: "Perfect clears cannot exceed rows cleared." };
  }
  if (rowsCleared < rowsToReach(level) || rowsCleared >= rowsToReach(level) + rowsToPass(level)) {
    return { error: "Level and rows cleared do not match." };
  }
  if (score > 0 && bestCombo < 1) {
    return { error: "A scoring run needs a combo." };
  }
  if (bestCombo > 5000) {
    return { error: "Combo is out of range." };
  }

  const maxWordsPerRow = columns === WIDE_COLUMNS ? 2 : 1;
  const maxWords = (rowsCleared + 16) * maxWordsPerRow + 8;
  const maxWordScore = POINTS_PER_LETTER * columns * MAX_COMBO_MULTIPLIER;
  const maxScore = maxWords * maxWordScore + rowsCleared * 120 + 200;
  if (score > maxScore) {
    return { error: "Score is higher than this run could produce." };
  }

  if (columns !== COLUMNS && columns !== WIDE_COLUMNS) {
    return { error: "Unknown board." };
  }

  return {
    mode,
    difficulty,
    columns,
    score,
    level,
    rowsCleared,
    perfectClears,
    bestCombo,
  };
}
