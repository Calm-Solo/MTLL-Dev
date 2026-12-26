// Logic checks for the Word Qube engine. Run with: npm run check:engine
// Plain assertions, no test framework.

import assert from "node:assert/strict";
import {
  advanceStep,
  backspaceSelection,
  clearSelection,
  createMenuState,
  pauseGame,
  requestHint,
  resumeGame,
  selectLetter,
  selectLetterByChar,
  startGame,
  submitWord,
  tick,
  type GameState,
} from "../lib/word-qube/engine";
import {
  BOARD_ROWS,
  COLUMNS,
  MAX_INTEGRITY,
  MIN_WORD_LENGTH,
  POINTS_PER_LETTER,
  SLOW_PER_WORD_SECONDS,
  START_INTEGRITY,
  getLevelConfig,
} from "../lib/word-qube/config";
import { generateRowLetters } from "../lib/word-qube/generator";
import { findWordsInRow, isValidWord, wordData } from "../lib/word-qube/words";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log("ok -", name);
}

// Build a playing state with a custom board.
function withBoard(
  letters: string[][],
  overrides: Partial<GameState> = {}
): GameState {
  const base = startGame("arcade", mulberry32(7));
  const board = Array.from({ length: BOARD_ROWS }, () => null) as GameState["board"];
  letters.forEach((row, i) => {
    board[i] = { id: 100 + i, letters: row, used: [] };
  });
  return {
    ...base,
    phase: "playing",
    board,
    timer: base.stepTime,
    ...overrides,
  };
}

// Select a word from row 100 by letter order (picks first free cube per letter).
function pickWord(state: GameState, rowId: number, word: string): GameState {
  let s = state;
  for (const ch of word) {
    const row = s.board.find((r) => r !== null && r.id === rowId);
    assert.ok(row, `row ${rowId} must exist`);
    const used = s.selection && s.selection.rowId === rowId ? s.selection.indices : [];
    const idx = row.letters.findIndex((l, i) => l === ch && !used.includes(i));
    assert.ok(idx >= 0, `letter ${ch} must be free in row`);
    s = selectLetter(s, rowId, idx);
  }
  return s;
}

// --- Word data -------------------------------------------------------------

check("word data has common and accept lists", () => {
  assert.ok(wordData.common.length >= 500, "common list should be large");
  assert.ok(wordData.accept.length >= 5000, "accept list should be large");
  const accept = new Set(wordData.accept);
  for (const w of wordData.common) {
    assert.match(w, /^[a-z]{3,5}$/);
    assert.ok(accept.has(w), `${w} must be accepted`);
  }
  for (const w of wordData.accept) {
    assert.match(w, /^[a-z]{3,5}$/);
  }
});

check("word data has no blocked words", () => {
  const accept = new Set(wordData.accept);
  for (const bad of ["fuck", "shit", "bitch", "cunt", "nigger", "piss", "dick", "slut"]) {
    assert.equal(accept.has(bad), false, `${bad} must not be in the list`);
  }
});

check("every generated row has a valid word in the level range", () => {
  for (const mode of ["arcade", "learn"] as const) {
    const rand = mulberry32(42);
    for (let level = 1; level <= 6; level++) {
      const cfg = getLevelConfig(level, mode);
      for (let i = 0; i < 150; i++) {
        const row = generateRowLetters(level, mode, rand);
        assert.equal(row.length, COLUMNS);
        for (const ch of row) assert.match(ch, /^[a-z]$/);
        const words = findWordsInRow(row);
        assert.ok(words.length > 0, `row ${row.join("")} must have a word`);
        assert.ok(
          words.some(
            (w) => w.word.length >= cfg.minWordLength && w.word.length <= cfg.maxWordLength
          ),
          `row ${row.join("")} needs a word in range for level ${level}`
        );
      }
    }
  }
});

// --- Menu, start, pause ----------------------------------------------------

check("menu -> start -> playing", () => {
  const menu = createMenuState("arcade");
  assert.equal(menu.phase, "menu");
  const s = startGame("arcade", mulberry32(1));
  assert.equal(s.phase, "playing");
  assert.equal(s.level, 1);
  assert.equal(s.score, 0);
  assert.equal(s.integrity, START_INTEGRITY);
  assert.equal(s.hintsLeft, 3);
  assert.equal(s.board[BOARD_ROWS - 1] !== null, true, "first row starts at the back");
  assert.equal(s.timer, getLevelConfig(1, "arcade").stepTime);
});

check("pause stops the timer; resume restarts it", () => {
  const s = startGame("arcade", mulberry32(2));
  const before = s.timer;
  const paused = pauseGame(s);
  assert.equal(paused.phase, "paused");
  const afterPauseTick = tick(paused, 10);
  assert.equal(afterPauseTick.timer, before);
  const resumed = resumeGame(paused);
  assert.equal(resumed.phase, "playing");
  const afterTick = tick(resumed, 0.5);
  assert.ok(Math.abs(afterTick.timer - (before - 0.5)) < 1e-9);
});

// --- Selection and word rules ---------------------------------------------

check("one row per word; tap again removes a cube", () => {
  let s = withBoard([
    ["c", "a", "t", "s", "u"],
    ["d", "o", "g", "s", "x"],
  ]);
  s = selectLetter(s, 100, 0); // c
  assert.deepEqual(s.selection, { rowId: 100, indices: [0] });
  s = selectLetter(s, 101, 0); // d from another row is ignored
  assert.deepEqual(s.selection, { rowId: 100, indices: [0] });
  s = selectLetter(s, 100, 0); // tap c again
  assert.equal(s.selection, null);
  s = selectLetter(s, 101, 0);
  assert.deepEqual(s.selection, { rowId: 101, indices: [0] });
  s = clearSelection(s);
  assert.equal(s.selection, null);
});

check("keyboard picks front-most row and keeps the row lock", () => {
  let s = withBoard([
    ["c", "a", "t", "s", "u"],
    ["d", "o", "g", "s", "x"],
  ]);
  s = selectLetterByChar(s, "d");
  assert.deepEqual(s.selection, { rowId: 101, indices: [0] });
  s = selectLetterByChar(s, "c"); // c is only in row 100: ignored
  assert.deepEqual(s.selection, { rowId: 101, indices: [0] });
  s = selectLetterByChar(s, "o");
  s = selectLetterByChar(s, "g");
  assert.deepEqual(s.selection, { rowId: 101, indices: [0, 1, 2] });
  s = backspaceSelection(s);
  assert.deepEqual(s.selection, { rowId: 101, indices: [0, 1] });
});

check("short word is rejected, keeps letters", () => {
  let s = withBoard([["a", "t", "x", "s", "u"]]);
  s = pickWord(s, 100, "at");
  const next = submitWord(s);
  assert.match(next.message ?? "", /at least 3/);
  assert.deepEqual(next.board[0]?.letters, ["a", "t", "x", "s", "u"]);
});

check("valid word clears its row, scores, combos, and slows the timer", () => {
  let s = withBoard([["c", "a", "t", "s", "u"]], { timer: 2.0 });
  s = pickWord(s, 100, "cat");
  const next = submitWord(s);
  assert.equal(next.board[0], null, "row is cleared");
  assert.equal(next.score, POINTS_PER_LETTER * 3 * 1);
  assert.equal(next.combo, 1);
  assert.equal(next.clearedRows, 1);
  assert.equal(next.integrity, START_INTEGRITY, "no shield for a 3-letter clear");
  assert.ok(Math.abs(next.timer - (2.0 + SLOW_PER_WORD_SECONDS)) < 1e-9);
  assert.equal(next.stepSlowBonus, SLOW_PER_WORD_SECONDS);
  assert.equal(next.selection, null);
  assert.equal(next.lastWord, "cat");
});

check("5-letter word is a perfect clear: +1 shield and extra slow", () => {
  let s = withBoard([["h", "o", "u", "s", "e"]], {
    integrity: 3,
    timer: 2.0,
    combo: 0,
  });
  s = pickWord(s, 100, "house");
  const next = submitWord(s);
  assert.equal(next.board[0], null);
  assert.equal(next.integrity, 4);
  assert.equal(next.score, POINTS_PER_LETTER * 5 * 1);
  assert.equal(next.clearedRows, 1);
  assert.ok(Math.abs(next.timer - (2.0 + SLOW_PER_WORD_SECONDS + 0.8)) < 1e-9);
});

check("shield restore caps at MAX_INTEGRITY", () => {
  let s = withBoard([["h", "o", "u", "s", "e"]], { integrity: MAX_INTEGRITY });
  s = pickWord(s, 100, "house");
  assert.equal(submitWord(s).integrity, MAX_INTEGRITY);
});

check("combo multiplier rises and caps at x5", () => {
  let s = withBoard([]);
  const rows = [
    ["c", "a", "t", "s", "u"],
    ["d", "o", "g", "s", "u"],
    ["s", "u", "n", "a", "b"],
    ["r", "u", "n", "a", "b"],
    ["h", "a", "t", "s", "u"],
    ["c", "a", "t", "s", "u"],
  ];
  for (let i = 0; i < rows.length; i++) {
    s = {
      ...s,
      board: [
        { id: 200 + i, letters: rows[i], used: [] },
        null,
        null,
      ],
    };
    const word = rows[i].slice(0, 3).join("");
    s = pickWord(s, 200 + i, word);
    s = submitWord(s);
  }
  // 6 words, 3 letters each, multipliers 1..5 then 5
  const expected =
    POINTS_PER_LETTER * 3 * (1 + 2 + 3 + 4 + 5 + 5);
  assert.equal(s.score, expected);
  assert.equal(s.combo, 6);
});

check("invalid word: Arcade breaks combo, Learn keeps combo", () => {
  const arcade = withBoard([["c", "a", "t", "x", "u"]], { combo: 3 });
  let s = pickWord(arcade, 100, "cxu");
  const afterArcade = submitWord(s);
  assert.match(afterArcade.message ?? "", /not in the word list/);
  assert.equal(afterArcade.combo, 0);
  assert.deepEqual(afterArcade.board[0]?.letters, ["c", "a", "t", "x", "u"]);
  assert.equal(afterArcade.score, 0);

  const learn = withBoard([["c", "a", "t", "x", "u"]], {
    combo: 3,
    mode: "learn",
  });
  s = pickWord(learn, 100, "cxu");
  const afterLearn = submitWord(s);
  assert.equal(afterLearn.combo, 3);
  assert.equal(afterLearn.score, 0);
});

// --- Steps, misses, game over --------------------------------------------

check("rows step to the edge; a missed row costs one shield", () => {
  let s = startGame("arcade", mulberry32(9));
  s = { ...s, board: [{ id: 50, letters: ["c", "a", "t", "s", "u"], used: [] }, null, null], timer: 0.05 };
  // front row at the edge: next step misses it
  const next = advanceStep(s);
  assert.equal(next.integrity, START_INTEGRITY - 1);
  assert.equal(next.combo, 0);
  assert.match(next.message ?? "", /edge/i);
  assert.equal(next.board[BOARD_ROWS - 1] !== null, true, "a new row spawns at the back");
});

check("losing the last shield ends the game", () => {
  let s = startGame("arcade", mulberry32(10));
  s = { ...s, integrity: 1, board: [{ id: 51, letters: ["c", "a", "t", "s", "u"], used: [] }, null, null], timer: 0.05 };
  const next = advanceStep(s);
  assert.equal(next.integrity, 0);
  assert.equal(next.phase, "over");
  assert.equal(tick(next, 1), next, "tick does nothing after game over");
});

check("a cleared front row does not cost a shield", () => {
  let s = withBoard([["c", "a", "t", "s", "u"], ["d", "o", "g", "s", "u"]], {
    integrity: 3,
  });
  s = pickWord(s, 100, "cat");
  s = submitWord(s);
  const next = advanceStep(s);
  assert.equal(next.integrity, 3, "no shield lost");
  assert.equal(next.board[0]?.id, 101, "next row moved to the edge");
});

check("level up after rowsToPass cleared rows; speed increases", () => {
  const cfg = getLevelConfig(1, "arcade");
  let s = withBoard([]);
  for (let i = 0; i < cfg.rowsToPass; i++) {
    s = {
      ...s,
      board: [{ id: 300 + i, letters: ["c", "a", "t", "s", "u"], used: [] }, null, null],
    };
    s = pickWord(s, 300 + i, "cat");
    s = submitWord(s);
  }
  assert.equal(s.level, 2);
  assert.equal(s.clearedRows, 0);
  assert.ok(
    s.stepTime < getLevelConfig(1, "arcade").stepTime,
    "level 2 must be faster than level 1"
  );
  assert.equal(s.timer, s.stepTime);
});

// --- Learn mode ------------------------------------------------------------

check("hint shows a valid word for the front row and uses one hint", () => {
  const s = withBoard([["h", "o", "u", "s", "e"]], { mode: "learn" });
  const next = requestHint(s);
  assert.ok(next.hint, "hint must be set");
  assert.equal(next.hintsLeft, 2);
  assert.equal(next.hint?.rowId, 100);
  const word = next.hint!.indices.map((i) => next.board[0]!.letters[i]).join("");
  assert.equal(isValidWord(word), true);
  assert.equal(word, next.hint!.word);
});

check("hint does nothing in Arcade mode or at zero hints", () => {
  const arcade = withBoard([["h", "o", "u", "s", "e"]]);
  assert.equal(requestHint(arcade), arcade);
  const noHints = withBoard([["h", "o", "u", "s", "e"]], {
    mode: "learn",
    hintsLeft: 0,
  });
  assert.equal(requestHint(noHints), noHints);
});

console.log(`\n${passed} checks passed.`);
