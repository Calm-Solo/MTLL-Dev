// Word Qube game engine. Pure functions only: take a state, return a new state.
// No React, no DOM, no timers. Easy to test and easy to move.

import {
  CLEAN_CLEAR_BONUS,
  CLEAN_PERFECT_BONUS,
  DUMP_MAX_LEFTOVERS,
  HINTS_PER_LEVEL,
  MAX_COMBO_MULTIPLIER,
  MAX_INTEGRITY,
  MAX_RUNWAY,
  MIN_WORD_LENGTH,
  POINTS_PER_LETTER,
  SLOW_CAP_PER_STEP_SECONDS,
  SLOW_PER_PERFECT_CLEAR_SECONDS,
  SLOW_PER_WORD_SECONDS,
  START_INTEGRITY,
  START_RUNWAY,
  STARTING_ROWS,
  DEFAULT_DIFFICULTY,
  COLUMNS,
  getLevelConfig,
  type CubeKind,
  type Difficulty,
  type Mode,
  type RowPattern,
} from "./config";
import { generateRow } from "./generator";
import { bestHintForRow, isValidWord } from "./words";

export type Phase = "menu" | "playing" | "paused" | "over";
export type MessageKind = "info" | "good" | "bad";
export type FlashKind = "good" | "bad" | "perfect" | null;
export type CoachKind = "advantage" | "keep" | null;

export interface Row {
  id: number;
  letters: string[]; // cubes stay close together: no gaps inside this list
  kinds: CubeKind[];
  used: string[]; // words already played on this row
  steps: number; // steps this row has taken since it spawned
  advantageReady: boolean;
  pattern: RowPattern;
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
  difficulty: Difficulty;
  level: number;
  score: number;
  combo: number; // consecutive valid words
  integrity: number; // platform segments left
  runway: number; // current board length
  clearedRows: number; // cleared rows in the current level
  board: (Row | null)[]; // index 0 = platform edge, last = back
  timer: number; // seconds left in the current step
  stepTime: number; // base seconds per step for this level, mode, and difficulty
  stepSlowBonus: number; // slow seconds already added to this step
  selection: Selection | null;
  hintsLeft: number;
  hint: Hint | null;
  message: string | null;
  messageKind: MessageKind;
  flash: FlashKind;
  lastWord: string | null;
  wordCount: number; // increments on each valid word (for read-aloud)
  nextRowId: number;
  seenAdvantage: boolean;
  seenKeep: boolean;
  coach: CoachKind;
  columns: number;
  wordsSpelled: string[];
  keepAvoided: number;
  totalCleared: number;
  perfectClears: number;
  bestCombo: number;
  rand: () => number;
}

function isActive(state: GameState): boolean {
  return state.phase === "playing" && !state.coach;
}

function emptyBoard(runway: number = START_RUNWAY): (Row | null)[] {
  return new Array<Row | null>(runway).fill(null);
}

function normalKinds(count: number): CubeKind[] {
  return Array.from({ length: count }, () => "normal");
}

export function makeRow(
  id: number,
  letters: string[],
  extras: Partial<Row> = {}
): Row {
  return {
    id,
    letters,
    kinds: extras.kinds ?? normalKinds(letters.length),
    used: extras.used ?? [],
    steps: extras.steps ?? 0,
    advantageReady: extras.advantageReady ?? false,
    pattern: extras.pattern ?? "plain",
  };
}

function spawnRow(
  state: GameState,
  id: number
): {
  row: Row;
  seenAdvantage: boolean;
  seenKeep: boolean;
  note: string | null;
  coach: CoachKind;
} {
  const generated = generateRow(state.level, state.mode, state.rand, state.columns);
  const row = makeRow(id, generated.letters, {
    kinds: generated.kinds,
    pattern: generated.pattern,
  });

  let seenAdvantage = state.seenAdvantage;
  let seenKeep = state.seenKeep;
  let note: string | null = null;
  let coach: CoachKind = state.coach;

  if (state.mode === "learn") {
    if (!seenAdvantage && row.kinds.includes("advantage")) {
      seenAdvantage = true;
      coach = "advantage";
      note = "Green Advantage cube: use it in a word, then trigger Advantage.";
    } else if (!seenKeep && row.kinds.includes("keep")) {
      seenKeep = true;
      coach = "keep";
      note = "Dark Keep cube: leave it on the row. Using it costs a shield.";
    }
  }

  return { row, seenAdvantage, seenKeep, note, coach };
}

function keepCount(row: Row): number {
  return row.kinds.filter((kind) => kind === "keep").length;
}

export function createMenuState(
  mode: Mode = "arcade",
  difficulty: Difficulty = DEFAULT_DIFFICULTY,
  rand: () => number = Math.random,
  columns: number = COLUMNS
): GameState {
  const cfg = getLevelConfig(1, mode, difficulty, columns);
  return {
    phase: "menu",
    mode,
    difficulty,
    level: 1,
    score: 0,
    combo: 0,
    integrity: START_INTEGRITY,
    runway: START_RUNWAY,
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
    flash: null,
    lastWord: null,
    wordCount: 0,
    nextRowId: 1,
    seenAdvantage: false,
    seenKeep: false,
    coach: null,
    columns,
    wordsSpelled: [],
    keepAvoided: 0,
    totalCleared: 0,
    perfectClears: 0,
    bestCombo: 0,
    rand,
  };
}

export function startGame(
  mode: Mode,
  difficulty: Difficulty = DEFAULT_DIFFICULTY,
  rand: () => number = Math.random,
  columns: number = COLUMNS
): GameState {
  const base = createMenuState(mode, difficulty, rand, columns);
  const cfg = getLevelConfig(1, mode, difficulty, columns);
  const board = emptyBoard(START_RUNWAY);
  let nextRowId = 1;
  let seenAdvantage = false;
  let seenKeep = false;
  let note: string | null = null;
  let coach: CoachKind = null;

  const firstIndex = Math.max(0, START_RUNWAY - STARTING_ROWS);
  for (let i = START_RUNWAY - 1; i >= firstIndex; i--) {
    const spawned = spawnRow(
      { ...base, seenAdvantage, seenKeep, coach },
      nextRowId
    );
    board[i] = spawned.row;
    seenAdvantage = spawned.seenAdvantage;
    seenKeep = spawned.seenKeep;
    coach = spawned.coach;
    if (spawned.note) note = spawned.note;
    nextRowId += 1;
  }

  return {
    ...base,
    phase: "playing",
    board,
    timer: cfg.stepTime,
    stepTime: cfg.stepTime,
    nextRowId,
    seenAdvantage,
    seenKeep,
    coach,
    message: note,
    messageKind: note ? "info" : "info",
  };
}

export function backToMenu(state: GameState): GameState {
  return createMenuState(state.mode, state.difficulty, state.rand, state.columns);
}

export function pauseGame(state: GameState): GameState {
  return state.phase === "playing" && !state.coach ? { ...state, phase: "paused" } : state;
}

export function dismissCoach(state: GameState): GameState {
  if (!state.coach) return state;
  return { ...state, coach: null };
}

export function resumeGame(state: GameState): GameState {
  return state.phase === "paused" ? { ...state, phase: "playing" } : state;
}

export function clearFlash(state: GameState): GameState {
  if (!state.flash) return state;
  return { ...state, flash: null };
}

export function playableCount(row: Row): number {
  return row.kinds.filter((kind) => kind !== "keep").length;
}

export function canDumpRow(row: Row): boolean {
  const playable = playableCount(row);
  return playable > 0 && playable <= DUMP_MAX_LEFTOVERS;
}

export function dumpableRow(state: GameState): Row | null {
  if (state.selection) {
    const selected = state.board.find((r) => r !== null && r.id === state.selection!.rowId);
    if (selected && canDumpRow(selected)) return selected;
  }
  for (const row of state.board) {
    if (row && canDumpRow(row)) return row;
  }
  return null;
}

export function advantageRow(state: GameState): Row | null {
  for (const row of state.board) {
    if (row?.advantageReady) return row;
  }
  return null;
}

export function frontRow(state: GameState): { row: Row; index: number } | null {
  for (let i = 0; i < state.board.length; i++) {
    const row = state.board[i];
    if (row) return { row, index: i };
  }
  return null;
}

function onlyKeepLeft(row: Row): boolean {
  return row.letters.length > 0 && row.kinds.every((kind) => kind === "keep");
}

function isCleanClear(rowIndex: number): boolean {
  return rowIndex > 0;
}

function growRunway(state: GameState): { board: (Row | null)[]; runway: number } {
  if (state.runway >= MAX_RUNWAY) {
    return { board: state.board, runway: state.runway };
  }
  return { board: [...state.board, null], runway: state.runway + 1 };
}

function applyMistake(state: GameState): {
  runway: number;
  integrity: number;
  over: boolean;
  shrunk: boolean;
  parts: string[];
} {
  if (state.runway > START_RUNWAY) {
    return {
      runway: state.runway - 1,
      integrity: state.integrity,
      over: false,
      shrunk: true,
      parts: ["Runway -1"],
    };
  }

  const integrity = state.integrity - 1;
  return {
    runway: state.runway,
    integrity,
    over: integrity <= 0,
    shrunk: false,
    parts: ["-1 shield"],
  };
}

function shrinkBoard(board: (Row | null)[], runway: number): (Row | null)[] {
  return board.slice(0, runway);
}

function applySlow(state: GameState, slowAdd: number): {
  timer: number;
  stepSlowBonus: number;
} {
  const allowed = Math.max(0, SLOW_CAP_PER_STEP_SECONDS - state.stepSlowBonus);
  const add = Math.min(slowAdd, allowed);
  return {
    timer: state.timer + add,
    stepSlowBonus: state.stepSlowBonus + add,
  };
}

function finishClear(
  state: GameState,
  board: (Row | null)[],
  rowIndex: number,
  perfect: boolean,
  extraParts: string[],
  grow: boolean
): GameState {
  let nextBoard = board.slice();
  nextBoard[rowIndex] = null;
  let clearedRows = state.clearedRows + 1;
  let integrity = state.integrity;
  let score = state.score;
  let runway = state.runway;
  const parts = [...extraParts];
  const clean = isCleanClear(rowIndex);

  if (perfect) {
    integrity = Math.min(MAX_INTEGRITY, integrity + 1);
    parts.push("Perfect clear!", "+1 shield");
  } else {
    parts.push("Row cleared");
  }

  if (clean) {
    const bonus = perfect ? CLEAN_PERFECT_BONUS : CLEAN_CLEAR_BONUS;
    score += bonus;
    parts.push(`Clean +${bonus}`);
  }

  if (grow || perfect) {
    const grown = growRunway({ ...state, board: nextBoard, runway });
    nextBoard = grown.board;
    runway = grown.runway;
    if (grown.runway > state.runway) parts.push("Runway +1");
  }

  const levelBefore = getLevelConfig(state.level, state.mode, state.difficulty, state.columns);
  let level = state.level;
  let stepTime = state.stepTime;
  let timer = state.timer;
  let stepSlowBonus = state.stepSlowBonus;
  let hintsLeft = state.hintsLeft;
  let slowAdd = SLOW_PER_WORD_SECONDS;
  if (perfect) slowAdd += SLOW_PER_PERFECT_CLEAR_SECONDS;

  if (clearedRows >= levelBefore.rowsToPass) {
    level += 1;
    clearedRows = 0;
    const cfg = getLevelConfig(level, state.mode, state.difficulty, state.columns);
    stepTime = cfg.stepTime;
    timer = cfg.stepTime;
    stepSlowBonus = 0;
    hintsLeft = HINTS_PER_LEVEL;
    parts.push(`Level ${level}!`);
  } else {
    const slowed = applySlow({ ...state, timer, stepSlowBonus }, slowAdd);
    timer = slowed.timer;
    stepSlowBonus = slowed.stepSlowBonus;
  }

  return {
    ...state,
    score,
    integrity,
    runway,
    clearedRows,
    board: nextBoard,
    level,
    stepTime,
    timer,
    stepSlowBonus,
    hintsLeft,
    selection: null,
    hint: null,
    totalCleared: state.totalCleared + 1,
    perfectClears: state.perfectClears + (perfect ? 1 : 0),
    bestCombo: Math.max(state.bestCombo, state.combo),
    message: parts.join(" · "),
    messageKind: "good",
    flash: perfect ? "perfect" : "good",
  };
}

// Advance the step timer by dt seconds. When the timer ends, move all rows one step.
export function tick(state: GameState, dtSeconds: number): GameState {
  if (!isActive(state)) return state;
  const dt = Math.max(0, dtSeconds);
  if (state.timer - dt > 0) {
    return { ...state, timer: state.timer - dt };
  }
  return advanceStep(state);
}

// One step: every row moves toward the edge. The front row leaves the board.
export function advanceStep(state: GameState): GameState {
  let next: GameState = { ...state, flash: null };
  const front = state.board[0];
  const missedPlayable = Boolean(front && playableCount(front) > 0);
  let shrunk = false;

  let keepAvoided = next.keepAvoided;
  if (front && playableCount(front) === 0) keepAvoided += keepCount(front);

  if (missedPlayable) {
    const mistake = applyMistake(next);
    shrunk = mistake.shrunk;
    next = {
      ...next,
      runway: mistake.runway,
      integrity: mistake.integrity,
      combo: 0,
      message: `A row reached the edge! ${mistake.parts.join(" · ")}`,
      messageKind: "bad",
      flash: "bad",
    };
    if (mistake.over) {
      return {
        ...next,
        integrity: 0,
        combo: 0,
        phase: "over",
        selection: null,
        hint: null,
        timer: 0,
        message: "The platform is lost. Game over.",
        messageKind: "bad",
        flash: "bad",
      };
    }
  } else if (front && playableCount(front) === 0) {
    next = {
      ...next,
      message: "Keep cubes left the platform.",
      messageKind: "info",
    };
  }

  const runway = next.runway;
  const board: (Row | null)[] = [];
  for (let i = 1; i < state.board.length; i++) {
    const row = next.board[i] ?? null;
    board.push(row ? { ...row, steps: row.steps + 1 } : null);
  }

  let spawnedNote: string | null = null;
  let seenAdvantage = next.seenAdvantage;
  let seenKeep = next.seenKeep;
  let nextRowId = next.nextRowId;
  let coach = next.coach;

  if (shrunk) {
    // The extra back slot is the lost runway. Keep the rows that shifted forward.
    while (board.length > runway) board.pop();
  } else {
    const spawned = spawnRow(next, next.nextRowId);
    board.push(spawned.row);
    spawnedNote = spawned.note;
    seenAdvantage = spawned.seenAdvantage;
    seenKeep = spawned.seenKeep;
    coach = spawned.coach;
    nextRowId = next.nextRowId + 1;
  }

  const selection =
    next.selection && board.some((r) => r !== null && r.id === next.selection!.rowId)
      ? next.selection
      : null;

  return {
    ...next,
    board,
    runway,
    nextRowId,
    timer: next.stepTime,
    stepSlowBonus: 0,
    selection,
    hint: null,
    seenAdvantage,
    seenKeep,
    coach,
    keepAvoided,
    message: spawnedNote ?? next.message,
    messageKind: spawnedNote ? "info" : next.messageKind,
  };
}

// Tap or click one cube.
export function selectLetter(state: GameState, rowId: number, index: number): GameState {
  if (!isActive(state)) return state;

  const row = state.board.find((r) => r !== null && r.id === rowId);
  if (!row) return state;
  if (index < 0 || index >= row.letters.length) return state;

  if (state.selection) {
    if (state.selection.rowId !== rowId) return state; // one row per word

    if (state.selection.indices.includes(index)) {
      const indices = state.selection.indices.filter((i) => i !== index);
      return {
        ...state,
        selection: indices.length > 0 ? { rowId, indices } : null,
        hint: null,
      };
    }

    if (state.selection.indices.length >= state.columns) return state;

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
  if (!isActive(state)) return state;
  const ch = char.toLowerCase();
  if (!/^[a-z]$/.test(ch)) return state;

  if (state.selection) {
    if (state.selection.indices.length >= state.columns) return state;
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
  if (!isActive(state) || !state.selection) return state;
  return { ...state, selection: null };
}

export function backspaceSelection(state: GameState): GameState {
  if (!isActive(state) || !state.selection) return state;
  const indices = state.selection.indices.slice(0, -1);
  return {
    ...state,
    selection: indices.length > 0 ? { rowId: state.selection.rowId, indices } : null,
  };
}

export function submitWord(state: GameState): GameState {
  if (!isActive(state) || !state.selection) return state;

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
      flash: "bad",
    };
  }

  const usedKeep = indices.some((i) => row.kinds[i] === "keep");
  const usedAdvantage = indices.some((i) => row.kinds[i] === "advantage");

  const nextCombo = usedKeep ? 1 : state.combo + 1;
  const multiplier = Math.min(Math.max(nextCombo, 1), MAX_COMBO_MULTIPLIER);
  const points = POINTS_PER_LETTER * word.length * multiplier;

  const remainingLetters: string[] = [];
  const remainingKinds: CubeKind[] = [];
  row.letters.forEach((letter, i) => {
    if (!indices.includes(i)) {
      remainingLetters.push(letter);
      remainingKinds.push(row.kinds[i] ?? "normal");
    }
  });

  const board = [...state.board];
  const leftoverRow = makeRow(row.id, remainingLetters, {
    kinds: remainingKinds,
    used: [...row.used, word],
    steps: row.steps,
    advantageReady: usedAdvantage && remainingLetters.length > 0,
    pattern: row.pattern,
  });

  const parts = [`${word.toUpperCase()} +${points}`];
  let scored: GameState = {
    ...state,
    score: state.score + points,
    combo: nextCombo,
    lastWord: word,
    wordCount: state.wordCount + 1,
    wordsSpelled: [...state.wordsSpelled, word],
    bestCombo: Math.max(state.bestCombo, nextCombo),
    selection: null,
    hint: null,
  };

  if (remainingLetters.length === 0) {
    scored = finishClear(scored, board, rowIndex, true, parts, usedAdvantage);
  } else if (onlyKeepLeft(leftoverRow)) {
    scored = finishClear(
      { ...scored, keepAvoided: scored.keepAvoided + keepCount(leftoverRow) },
      board,
      rowIndex,
      false,
      [...parts, "Keep cubes left"],
      false
    );
  } else {
    board[rowIndex] = leftoverRow;
    const slowed = applySlow(scored, SLOW_PER_WORD_SECONDS);
    if (leftoverRow.advantageReady) parts.push("Advantage ready");
    else if (canDumpRow(leftoverRow)) parts.push("Dump leftovers or keep spelling");
    else parts.push("Row still in play");
    scored = {
      ...scored,
      board,
      timer: slowed.timer,
      stepSlowBonus: slowed.stepSlowBonus,
      message: parts.join(" · "),
      messageKind: "good",
      flash: "good",
    };
  }

  if (!usedKeep) return scored;

  const mistake = applyMistake(scored);
  const boardAfterMistake = mistake.shrunk
    ? shrinkBoard(scored.board, mistake.runway)
    : scored.board;
  if (mistake.over) {
    return {
      ...scored,
      board: boardAfterMistake,
      runway: mistake.runway,
      integrity: 0,
      combo: 0,
      phase: "over",
      selection: null,
      hint: null,
      timer: 0,
      message: "Keep cube used. The platform is lost. Game over.",
      messageKind: "bad",
      flash: "bad",
    };
  }

  return {
    ...scored,
    board: boardAfterMistake,
    runway: mistake.runway,
    integrity: mistake.integrity,
    combo: 0,
    message: `${scored.message} · Keep cube used · ${mistake.parts.join(" · ")}`,
    messageKind: "bad",
    flash: "bad",
  };
}

export function dumpLeftovers(state: GameState, rowId?: number): GameState {
  if (!isActive(state)) return state;
  const target = rowId
    ? state.board.find((r) => r !== null && r.id === rowId) ?? null
    : dumpableRow(state);
  if (!target || !canDumpRow(target)) return state;

  const rowIndex = state.board.findIndex((r) => r !== null && r.id === target.id);
  if (rowIndex < 0) return state;

  const remainingLetters: string[] = [];
  const remainingKinds: CubeKind[] = [];
  target.letters.forEach((letter, i) => {
    if (target.kinds[i] === "keep") {
      remainingLetters.push(letter);
      remainingKinds.push("keep");
    }
  });

  const board = [...state.board];
  if (remainingLetters.length === 0) {
    return finishClear(state, board, rowIndex, false, ["Dumped leftovers"], false);
  }

  const leftover = makeRow(target.id, remainingLetters, {
    kinds: remainingKinds,
    used: target.used,
    steps: target.steps,
    advantageReady: false,
    pattern: target.pattern,
  });

  if (onlyKeepLeft(leftover)) {
    return finishClear(
      { ...state, keepAvoided: state.keepAvoided + keepCount(leftover) },
      board,
      rowIndex,
      false,
      ["Dumped leftovers", "Keep cubes left"],
      false
    );
  }

  board[rowIndex] = leftover;
  return {
    ...state,
    board,
    selection: null,
    hint: null,
    message: "Dumped leftover cubes",
    messageKind: "good",
    flash: "good",
  };
}

export function triggerAdvantage(state: GameState, rowId?: number): GameState {
  if (!isActive(state)) return state;
  const target = rowId
    ? state.board.find((r) => r !== null && r.id === rowId) ?? null
    : advantageRow(state);
  if (!target?.advantageReady) return state;

  const rowIndex = state.board.findIndex((r) => r !== null && r.id === target.id);
  if (rowIndex < 0) return state;

  return finishClear(
    { ...state, keepAvoided: state.keepAvoided + keepCount(target) },
    [...state.board],
    rowIndex,
    true,
    ["Advantage used"],
    true
  );
}

// Learn mode only: show one valid word for the front-most row that has one.
export function requestHint(state: GameState): GameState {
  if (!isActive(state) || state.mode !== "learn" || state.hintsLeft <= 0) {
    return state;
  }

  for (let i = 0; i < state.board.length; i++) {
    const row = state.board[i];
    if (!row) continue;
    const found = bestHintForRow(row.letters, row.used, row.kinds);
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
