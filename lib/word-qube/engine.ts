// Word Qube game engine. Pure functions only: take a state, return a new state.
// No React, no DOM, no timers. Easy to test and easy to move.

import {
  BOARD_ROWS,
  HINTS_PER_LEVEL,
  MAX_COMBO_MULTIPLIER,
  MAX_INTEGRITY,
  MAX_WORD_LENGTH,
  MIN_WORD_LENGTH,
  POINTS_PER_LETTER,
  SLOW_CAP_PER_STEP_SECONDS,
  SLOW_PER_PERFECT_CLEAR_SECONDS,
  SLOW_PER_WORD_SECONDS,
  START_INTEGRITY,
  getLevelConfig,
  type Mode,
} from "./config";
import { generateRowLetters } from "./generator";
import { bestHintForRow, isValidWord } from "./words";

export type Phase = "menu" | "playing" | "paused" | "over";
export type MessageKind = "info" | "good" | "bad";

export interface Row {
  id: number;
  letters: string[]; // cubes stay close together: no gaps inside this list
  used: string[]; // words already played on this row
}

export interface Selection {
  rowId: number;
  indices: number[]; // indices into row.letters, in the order picked
}

export interface Hint {
  rowId: number;
  indices: number[];
  word: string;
}

export interface GameState {
  phase: Phase;
  mode: Mode;
  level: number;
  score: number;
  combo: number; // consecutive valid words
  integrity: number; // platform segments left
  clearedRows: number; // perfect clears in the current level
  board: (Row | null)[]; // index 0 = platform edge, last = back
  timer: number; // seconds left in the current step
  stepTime: number; // base seconds per step for this level and mode
  stepSlowBonus: number; // slow seconds already added to this step
  selection: Selection | null;
  hintsLeft: number;
  hint: Hint | null;
  message: string | null;
  messageKind: MessageKind;
  lastWord: string | null;
  wordCount: number; // increments on each valid word (for read-aloud)
  nextRowId: number;
  rand: () => number;
}

function emptyBoard(): (Row | null)[] {
  return new Array<Row | null>(BOARD_ROWS).fill(null);
}

export function createMenuState(
  mode: Mode = "arcade",
  rand: () => number = Math.random
): GameState {
  const cfg = getLevelConfig(1, mode);
  return {
    phase: "menu",
    mode,
    level: 1,
    score: 0,
    combo: 0,
    integrity: START_INTEGRITY,
    clearedRows: 0,
    board: emptyBoard(),
    timer: cfg.stepTime,
    stepTime: cfg.stepTime,
    stepSlowBonus: 0,
    selection: null,
    hintsLeft: HINTS_PER_LEVEL,
    hint: null,
    message: null,
    messageKind: "info",
    lastWord: null,
    wordCount: 0,
    nextRowId: 1,
    rand,
  };
}

export function startGame(mode: Mode, rand: () => number = Math.random): GameState {
  const base = createMenuState(mode, rand);
  const cfg = getLevelConfig(1, mode);
  const board = emptyBoard();
  board[BOARD_ROWS - 1] = { id: 1, letters: generateRowLetters(1, mode, rand), used: [] };
  return {
    ...base,
    phase: "playing",
    board,
    timer: cfg.stepTime,
    stepTime: cfg.stepTime,
    nextRowId: 2,
  };
}

export function backToMenu(state: GameState): GameState {
  return createMenuState(state.mode, state.rand);
}

export function pauseGame(state: GameState): GameState {
  return state.phase === "playing" ? { ...state, phase: "paused" } : state;
}

export function resumeGame(state: GameState): GameState {
  return state.phase === "paused" ? { ...state, phase: "playing" } : state;
}

// Advance the step timer by dt seconds. When the timer ends, move all rows one step.
export function tick(state: GameState, dtSeconds: number): GameState {
  if (state.phase !== "playing") return state;
  const dt = Math.max(0, dtSeconds);
  if (state.timer - dt > 0) {
    return { ...state, timer: state.timer - dt };
  }
  return advanceStep(state);
}

// One step: every row moves toward the edge. The front row leaves the board.
export function advanceStep(state: GameState): GameState {
  let integrity = state.integrity;
  let combo = state.combo;
  let message = state.message;
  let messageKind = state.messageKind;

  const front = state.board[0];
  if (front) {
    integrity -= 1;
    combo = 0;
    message = "A row reached the edge! -1 shield";
    messageKind = "bad";
  }

  if (integrity <= 0) {
    return {
      ...state,
      integrity: 0,
      combo: 0,
      phase: "over",
      selection: null,
      hint: null,
      timer: 0,
      message: "The platform is lost. Game over.",
      messageKind: "bad",
    };
  }

  const newRow: Row = {
    id: state.nextRowId,
    letters: generateRowLetters(state.level, state.mode, state.rand),
    used: [],
  };

  const board: (Row | null)[] = [];
  for (let i = 0; i < BOARD_ROWS - 1; i++) board.push(state.board[i + 1]);
  board.push(newRow);

  const selection =
    state.selection && board.some((r) => r !== null && r.id === state.selection!.rowId)
      ? state.selection
      : null;

  return {
    ...state,
    board,
    nextRowId: state.nextRowId + 1,
    integrity,
    combo,
    timer: state.stepTime,
    stepSlowBonus: 0,
    selection,
    hint: null,
    message,
    messageKind,
  };
}

// Tap or click one cube.
export function selectLetter(state: GameState, rowId: number, index: number): GameState {
  if (state.phase !== "playing") return state;

  const row = state.board.find((r) => r !== null && r.id === rowId);
  if (!row) return state;
  if (index < 0 || index >= row.letters.length) return state;

  if (state.selection) {
    if (state.selection.rowId !== rowId) return state; // one row per word

    if (state.selection.indices.includes(index)) {
      // Tap a selected cube again to take it out of the word.
      const indices = state.selection.indices.filter((i) => i !== index);
      return {
        ...state,
        selection: indices.length > 0 ? { rowId, indices } : null,
        hint: null,
      };
    }

    if (state.selection.indices.length >= MAX_WORD_LENGTH) return state;

    return {
      ...state,
      selection: { rowId, indices: [...state.selection.indices, index] },
      hint: null,
      message: null,
    };
  }

  return {
    ...state,
    selection: { rowId, indices: [index] },
    hint: null,
    message: null,
  };
}

// Keyboard input: pick the first unused cube with this letter.
// If a row is already active, stay in that row. Else use the front-most row.
export function selectLetterByChar(state: GameState, char: string): GameState {
  if (state.phase !== "playing") return state;
  const ch = char.toLowerCase();
  if (!/^[a-z]$/.test(ch)) return state;

  if (state.selection) {
    if (state.selection.indices.length >= MAX_WORD_LENGTH) return state;
    const row = state.board.find((r) => r !== null && r.id === state.selection!.rowId);
    if (!row) return state;
    const idx = row.letters.findIndex(
      (l, i) => l === ch && !state.selection!.indices.includes(i)
    );
    if (idx < 0) return state;
    return selectLetter(state, row.id, idx);
  }

  for (let i = 0; i < state.board.length; i++) {
    const row = state.board[i];
    if (!row) continue;
    const idx = row.letters.findIndex((l) => l === ch);
    if (idx >= 0) return selectLetter(state, row.id, idx);
  }
  return state;
}

export function clearSelection(state: GameState): GameState {
  if (state.phase !== "playing" || !state.selection) return state;
  return { ...state, selection: null };
}

export function backspaceSelection(state: GameState): GameState {
  if (state.phase !== "playing" || !state.selection) return state;
  const indices = state.selection.indices.slice(0, -1);
  return {
    ...state,
    selection: indices.length > 0 ? { rowId: state.selection.rowId, indices } : null,
  };
}

export function submitWord(state: GameState): GameState {
  if (state.phase !== "playing" || !state.selection) return state;

  const { rowId, indices } = state.selection;
  const rowIndex = state.board.findIndex((r) => r !== null && r.id === rowId);
  const row = rowIndex >= 0 ? state.board[rowIndex] : null;
  if (!row) return { ...state, selection: null };

  if (indices.length < MIN_WORD_LENGTH) {
    return {
      ...state,
      message: `Use at least ${MIN_WORD_LENGTH} letters`,
      messageKind: "bad",
      hint: null,
    };
  }

  const word = indices.map((i) => row.letters[i]).join("");

  if (row.used.includes(word)) {
    return {
      ...state,
      message: `${word.toUpperCase()} was already used on this row`,
      messageKind: "bad",
      hint: null,
    };
  }

  if (!isValidWord(word)) {
    const combo = state.mode === "arcade" ? 0 : state.combo;
    return {
      ...state,
      combo,
      message: `${word.toUpperCase()} is not in the word list`,
      messageKind: "bad",
      hint: null,
    };
  }

  // Valid word.
  const nextCombo = state.combo + 1;
  const multiplier = Math.min(nextCombo, MAX_COMBO_MULTIPLIER);
  const points = POINTS_PER_LETTER * word.length * multiplier;

  const remaining = row.letters.filter((_, i) => !indices.includes(i));
  const used = [...row.used, word];

  // A row is done when fewer than MIN_WORD_LENGTH cubes are left.
  // With 5 columns and words of 3+ letters, any valid word finishes the row.
  // A perfect clear uses every cube in the word (no cubes left).
  const rowCleared = remaining.length < MIN_WORD_LENGTH;
  const perfect = remaining.length === 0;

  const board = [...state.board];
  let integrity = state.integrity;
  let clearedRows = state.clearedRows;
  let slowAdd = SLOW_PER_WORD_SECONDS;
  const parts = [`${word.toUpperCase()} +${points}`];

  if (rowCleared) {
    board[rowIndex] = null;
    clearedRows += 1;
    parts.push(perfect ? "Perfect clear!" : "Row cleared");
    if (perfect) {
      integrity = Math.min(MAX_INTEGRITY, integrity + 1);
      slowAdd += SLOW_PER_PERFECT_CLEAR_SECONDS;
      parts.push("+1 shield");
    }
  } else {
    board[rowIndex] = { ...row, letters: remaining, used };
  }

  const levelBefore = getLevelConfig(state.level, state.mode);
  let level = state.level;
  let stepTime = state.stepTime;
  let timer = state.timer;
  let stepSlowBonus = state.stepSlowBonus;
  let hintsLeft = state.hintsLeft;

  if (clearedRows >= levelBefore.rowsToPass) {
    level += 1;
    clearedRows = 0;
    const cfg = getLevelConfig(level, state.mode);
    stepTime = cfg.stepTime;
    timer = cfg.stepTime;
    stepSlowBonus = 0;
    hintsLeft = HINTS_PER_LEVEL;
    parts.push(`Level ${level}!`);
  } else {
    const allowed = Math.max(0, SLOW_CAP_PER_STEP_SECONDS - stepSlowBonus);
    const add = Math.min(slowAdd, allowed);
    timer = state.timer + add;
    stepSlowBonus += add;
  }

  return {
    ...state,
    score: state.score + points,
    combo: nextCombo,
    integrity,
    clearedRows,
    board,
    level,
    stepTime,
    timer,
    stepSlowBonus,
    hintsLeft,
    selection: null,
    hint: null,
    message: parts.join(" · "),
    messageKind: "good",
    lastWord: word,
    wordCount: state.wordCount + 1,
  };
}

// Learn mode only: show one valid word for the front-most row that has one.
export function requestHint(state: GameState): GameState {
  if (state.phase !== "playing" || state.mode !== "learn" || state.hintsLeft <= 0) {
    return state;
  }

  for (let i = 0; i < state.board.length; i++) {
    const row = state.board[i];
    if (!row) continue;
    const found = bestHintForRow(row.letters, row.used);
    if (!found) continue;

    return {
      ...state,
      hintsLeft: state.hintsLeft - 1,
      hint: { rowId: row.id, indices: found.indices, word: found.word },
      message: `Hint: ${found.word.toUpperCase()}`,
      messageKind: "info",
      selection: null,
    };
  }
  return state;
}

export function clearHint(state: GameState): GameState {
  if (!state.hint) return state;
  return { ...state, hint: null };
}
