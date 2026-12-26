// All Word Qube tuning numbers live here. Change them in one place.

export type Mode = "arcade" | "learn";
export type Difficulty = "easy" | "normal" | "hard";
export type CubeKind = "normal" | "advantage" | "keep";
export type RowPattern = "plain" | "split" | "advantage" | "keep";

export const DEFAULT_DIFFICULTY: Difficulty = "normal";
export const DIFFICULTIES: Difficulty[] = ["easy", "normal", "hard"];

export const COLUMNS = 5; // default / classic board
export const WIDE_COLUMNS = 6;
export const MAX_COLUMNS = 7;
export const BOARD_ROWS = 6; // starting runway; index 0 = platform edge
export const START_RUNWAY = BOARD_ROWS;
export const MAX_RUNWAY = 8;
export const STARTING_ROWS = 4;

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = MAX_COLUMNS;
export const DUMP_MAX_LEFTOVERS = 2;

export const MAX_INTEGRITY = 4;
export const START_INTEGRITY = 3;

export const MAX_COMBO_MULTIPLIER = 5;
export const POINTS_PER_LETTER = 20;
export const CLEAN_CLEAR_BONUS = 40;
export const CLEAN_PERFECT_BONUS = 120;

// "Slow" effect: extra time added to the current step timer.
export const SLOW_PER_WORD_SECONDS = 1.2;
export const SLOW_PER_PERFECT_CLEAR_SECONDS = 0.8;
export const SLOW_CAP_PER_STEP_SECONDS = 2.4;

export const LEARN_SPEED_FACTOR = 1.4;
export const HINTS_PER_LEVEL = 3;
export const HINT_DURATION_MS = 2000;
export const FLASH_DURATION_MS = 450;

export const ADVANTAGE_START_LEVEL = 2;
export const KEEP_START_LEVEL = 3;

// Letters used to fill empty cells in a row. Common letters repeat more.
export const FILL_LETTERS =
  "eeeeeeeeeeeeeettttttttttaaaaaaaaaooooooooiiiiiiiinnnnnnnssssssshhhhhhrrrrrrddddllllccccuuuummmwwffggyyppbbvvkkjxqz";

export interface LevelConfig {
  stepTime: number; // seconds per step
  rowsToPass: number; // cleared rows needed to pass the level
  minWordLength: number;
  maxWordLength: number;
}

const STEP_TIMES: Record<Difficulty, number[]> = {
  easy: [6.2, 5.7, 5.2, 4.8],
  normal: [5.4, 5.0, 4.6, 4.2],
  hard: [4.4, 3.9, 3.5, 3.1],
};
const MIN_STEP_TIMES: Record<Difficulty, number> = {
  easy: 3.4,
  normal: 2.8,
  hard: 2.0,
};
const ROWS_TO_PASS = [6, 6, 8, 8];

export function getLevelConfig(
  level: number,
  mode: Mode,
  difficulty: Difficulty = DEFAULT_DIFFICULTY,
  columns: number = COLUMNS
): LevelConfig {
  const lvl = Math.max(1, Math.floor(level));
  const stepTimes = STEP_TIMES[difficulty];
  const minStepTime = MIN_STEP_TIMES[difficulty];

  let base: number;
  if (lvl <= stepTimes.length) {
    base = stepTimes[lvl - 1];
  } else {
    base = Math.max(
      minStepTime,
      stepTimes[stepTimes.length - 1] - 0.2 * (lvl - stepTimes.length)
    );
  }

  const speedFactor = mode === "learn" ? LEARN_SPEED_FACTOR : 1;
  const stepTime = Math.round(base * speedFactor * 100) / 100;

  const rowsToPass = lvl <= ROWS_TO_PASS.length ? ROWS_TO_PASS[lvl - 1] : 10;

  const boardMax = Math.max(COLUMNS, Math.min(MAX_COLUMNS, Math.floor(columns)));
  let minWordLength = 3;
  let maxWordLength = Math.min(5, boardMax);
  if (lvl <= 2) {
    minWordLength = 3;
    maxWordLength = Math.min(4, boardMax);
  } else if (lvl <= 4) {
    minWordLength = 3;
    maxWordLength = Math.min(5, boardMax);
  } else if (boardMax <= 5) {
    minWordLength = 4;
    maxWordLength = 5;
  } else {
    minWordLength = 4;
    maxWordLength = boardMax;
  }

  return { stepTime, rowsToPass, minWordLength, maxWordLength };
}
