// All Word Qube tuning numbers live here. Change them in one place.

export type Mode = "arcade" | "learn";
export type CubeKind = "normal" | "advantage" | "keep";
export type RowPattern = "plain" | "split" | "advantage" | "keep";

export const COLUMNS = 5;
export const BOARD_ROWS = 6; // starting runway; index 0 = platform edge
export const START_RUNWAY = BOARD_ROWS;
export const MAX_RUNWAY = 8;
export const STARTING_ROWS = 4;

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = COLUMNS;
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

const STEP_TIMES = [4.4, 3.9, 3.5, 3.1];
const ROWS_TO_PASS = [6, 6, 8, 8];
const MIN_STEP_TIME = 2.0;

export function getLevelConfig(level: number, mode: Mode): LevelConfig {
  const lvl = Math.max(1, Math.floor(level));

  let base: number;
  if (lvl <= STEP_TIMES.length) {
    base = STEP_TIMES[lvl - 1];
  } else {
    base = Math.max(
      MIN_STEP_TIME,
      STEP_TIMES[STEP_TIMES.length - 1] - 0.2 * (lvl - STEP_TIMES.length)
    );
  }

  const speedFactor = mode === "learn" ? LEARN_SPEED_FACTOR : 1;
  const stepTime = Math.round(base * speedFactor * 100) / 100;

  const rowsToPass = lvl <= ROWS_TO_PASS.length ? ROWS_TO_PASS[lvl - 1] : 10;

  let minWordLength = 3;
  let maxWordLength = 5;
  if (lvl <= 2) {
    minWordLength = 3;
    maxWordLength = 4;
  } else if (lvl <= 4) {
    minWordLength = 3;
    maxWordLength = 5;
  } else {
    minWordLength = 4;
    maxWordLength = 5;
  }

  return { stepTime, rowsToPass, minWordLength, maxWordLength };
}
