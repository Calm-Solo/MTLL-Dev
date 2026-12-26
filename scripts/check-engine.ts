// Logic checks for the Word Qube engine. Run with: npm run check:engine
// Plain assertions, no test framework.

import assert from "node:assert/strict";
import {
  advanceStep,
  backspaceSelection,
  clearSelection,
  createMenuState,
  dismissCoach,
  dumpLeftovers,
  makeRow,
  pauseGame,
  requestHint,
  resumeGame,
  selectLetter,
  selectLetterByChar,
  startGame,
  submitWord,
  tick,
  triggerAdvantage,
  type GameState,
} from "../lib/word-qube/engine";
import {
  BOARD_ROWS,
  COLUMNS,
  MAX_INTEGRITY,
  MAX_RUNWAY,
  MIN_WORD_LENGTH,
  POINTS_PER_LETTER,
  SLOW_PER_WORD_SECONDS,
  START_INTEGRITY,
  START_RUNWAY,
  STARTING_ROWS,
  WIDE_COLUMNS,
  getLevelConfig,
  type CubeKind,
  type Difficulty,
} from "../lib/word-qube/config";
import { generateRow, generateRowLetters } from "../lib/word-qube/generator";
import { findWordsInRow, hasKeepSafeWord, isValidWord, wordData } from "../lib/word-qube/words";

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

function padBoard(rows: Array<GameState["board"][number]>, runway = START_RUNWAY): GameState["board"] {
  const board = Array.from({ length: runway }, () => null) as GameState["board"];
  rows.forEach((row, i) => {
    board[i] = row;
  });
  return board;
}

function withBoard(
  letters: string[][],
  overrides: Partial<GameState> = {},
  kinds?: CubeKind[][]
): GameState {
  const base = startGame("arcade", "normal", mulberry32(7));
  const board = padBoard(
    letters.map((row, i) => makeRow(100 + i, row, { kinds: kinds?.[i] }))
  );
  return {
    ...base,
    phase: "playing",
    board,
    runway: BOARD_ROWS,
    timer: base.stepTime,
    ...overrides,
  };
}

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

check("word data has common and accept lists", () => {
  assert.ok(wordData.common.length >= 500, "common list should be large");
  assert.ok(wordData.accept.length >= 5000, "accept list should be large");
  const accept = new Set(wordData.accept);
  for (const w of wordData.common) {
    assert.match(w, /^[a-z]{3,7}$/);
    assert.ok(accept.has(w), `${w} must be accepted`);
  }
  for (const w of wordData.accept) {
    assert.match(w, /^[a-z]{3,7}$/);
  }
  assert.ok(
    wordData.common.some((w) => w.length >= 6),
    "common list needs 6-7 letter words for the wide board"
  );
});

check("word data has no blocked words", () => {
  const accept = new Set(wordData.accept);
  for (const bad of ["fuck", "shit", "bitch", "cunt", "nigger", "piss", "dick", "slut", "asshole"]) {
    assert.equal(accept.has(bad), false, `${bad} must not be in the list`);
  }
});

check("every generated row has a valid word in the level range", () => {
  for (const mode of ["arcade", "learn"] as const) {
    const rand = mulberry32(42);
    for (let level = 1; level <= 6; level++) {
      const cfg = getLevelConfig(level, mode);
      for (let i = 0; i < 150; i++) {
        const generated = generateRow(level, mode, rand);
        const row = generated.letters;
        assert.equal(row.length, COLUMNS);
        assert.equal(generated.kinds.length, COLUMNS);
        for (const ch of row) assert.match(ch, /^[a-z]$/);
        const words = findWordsInRow(row);
        assert.ok(words.length > 0, `row ${row.join("")} must have a word`);
        assert.ok(
          words.some(
            (w) => w.word.length >= cfg.minWordLength && w.word.length <= cfg.maxWordLength
          ),
          `row ${row.join("")} needs a word in range for level ${level}`
        );
        if (generated.pattern === "keep") {
          assert.ok(hasKeepSafeWord(row, generated.kinds), "keep rows need a keep-safe word");
        }
        if (mode === "learn" && level <= 2) {
          assert.equal(generated.kinds.includes("keep"), false);
        }
      }
    }
  }
});

check("menu -> start -> playing", () => {
  const menu = createMenuState("arcade");
  assert.equal(menu.phase, "menu");
  const s = startGame("arcade", "normal", mulberry32(1));
  assert.equal(s.phase, "playing");
  assert.equal(s.level, 1);
  assert.equal(s.difficulty, "normal");
  assert.equal(s.score, 0);
  assert.equal(s.integrity, START_INTEGRITY);
  assert.equal(s.runway, START_RUNWAY);
  assert.equal(s.hintsLeft, 3);
  assert.equal(s.board.length, START_RUNWAY);
  assert.equal(s.board[BOARD_ROWS - 1] !== null, true, "first row starts at the back");
  for (let i = 0; i < STARTING_ROWS; i++) {
    assert.equal(
      s.board[BOARD_ROWS - 1 - i] !== null,
      true,
      `opening board shows ${STARTING_ROWS} rows`
    );
  }
  assert.equal(s.board[BOARD_ROWS - STARTING_ROWS - 1] ?? null, null);
  assert.equal(s.timer, getLevelConfig(1, "arcade").stepTime);
});

check("pause stops the timer; resume restarts it", () => {
  const s = startGame("arcade", "normal", mulberry32(2));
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

check("one row per word; tap again removes a cube", () => {
  let s = withBoard([
    ["c", "a", "t", "s", "u"],
    ["d", "o", "g", "s", "x"],
  ]);
  s = selectLetter(s, 100, 0);
  assert.deepEqual(s.selection, { rowId: 100, indices: [0] });
  s = selectLetter(s, 101, 0);
  assert.deepEqual(s.selection, { rowId: 100, indices: [0] });
  s = selectLetter(s, 100, 0);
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
  s = selectLetterByChar(s, "c");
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

check("valid word leaves leftovers; dump clears the row", () => {
  let s = withBoard([["c", "a", "t", "s", "u"]], { timer: 2.0 });
  s = pickWord(s, 100, "cat");
  const afterWord = submitWord(s);
  assert.deepEqual(afterWord.board[0]?.letters, ["s", "u"]);
  assert.equal(afterWord.score, POINTS_PER_LETTER * 3 * 1);
  assert.equal(afterWord.combo, 1);
  assert.equal(afterWord.clearedRows, 0);
  assert.ok(Math.abs(afterWord.timer - (2.0 + SLOW_PER_WORD_SECONDS)) < 1e-9);
  const dumped = dumpLeftovers(afterWord);
  assert.equal(dumped.board[0], null, "dump clears leftover cubes");
  assert.equal(dumped.clearedRows, 1);
  assert.equal(dumped.integrity, START_INTEGRITY, "dump is not a perfect clear");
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
  assert.equal(next.runway, Math.min(MAX_RUNWAY, START_RUNWAY + 1));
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
      board: padBoard([makeRow(200 + i, rows[i])]),
    };
    const word = rows[i].slice(0, 3).join("");
    s = pickWord(s, 200 + i, word);
    s = submitWord(s);
  }
  const expected = POINTS_PER_LETTER * 3 * (1 + 2 + 3 + 4 + 5 + 5);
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

check("rows step to the edge; a missed row costs one shield", () => {
  let s = startGame("arcade", "normal", mulberry32(9));
  s = {
    ...s,
    board: padBoard([makeRow(50, ["c", "a", "t", "s", "u"])]),
    timer: 0.05,
  };
  const next = advanceStep(s);
  assert.equal(next.integrity, START_INTEGRITY - 1);
  assert.equal(next.combo, 0);
  assert.match(next.message ?? "", /edge/i);
  assert.equal(next.board[BOARD_ROWS - 1] !== null, true, "a new row spawns at the back");
});

check("losing the last shield ends the game", () => {
  let s = startGame("arcade", "normal", mulberry32(10));
  s = {
    ...s,
    integrity: 1,
    board: padBoard([makeRow(51, ["c", "a", "t", "s", "u"])]),
    timer: 0.05,
  };
  const next = advanceStep(s);
  assert.equal(next.integrity, 0);
  assert.equal(next.phase, "over");
  assert.equal(tick(next, 1), next, "tick does nothing after game over");
});

check("a cleared front row does not cost a shield", () => {
  let s = withBoard(
    [
      ["c", "a", "t", "s", "u"],
      ["d", "o", "g", "s", "u"],
    ],
    { integrity: 3 }
  );
  s = pickWord(s, 100, "cat");
  s = submitWord(s);
  s = dumpLeftovers(s);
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
      board: padBoard([makeRow(300 + i, ["c", "a", "t", "s", "u"])]),
    };
    s = pickWord(s, 300 + i, "cat");
    s = submitWord(s);
    s = dumpLeftovers(s);
  }
  assert.equal(s.level, 2);
  assert.equal(s.clearedRows, 0);
  assert.ok(
    s.stepTime < getLevelConfig(1, "arcade").stepTime,
    "level 2 must be faster than level 1"
  );
  assert.equal(s.timer, s.stepTime);
});

check("advantage cube can clear the rest of its row as a perfect", () => {
  let s = withBoard(
    [["c", "a", "t", "s", "u"]],
    {},
    [["normal", "advantage", "normal", "normal", "normal"]]
  );
  s = pickWord(s, 100, "cat");
  s = submitWord(s);
  assert.equal(s.board[0]?.advantageReady, true);
  const next = triggerAdvantage(s);
  assert.equal(next.board[0], null);
  assert.equal(next.integrity, START_INTEGRITY + 1);
  assert.match(next.message ?? "", /Advantage used/);
});

check("using a keep cube costs a shield and breaks combo", () => {
  let s = withBoard(
    [["c", "a", "t", "s", "u"]],
    { combo: 3, integrity: 3 },
    [["keep", "normal", "normal", "normal", "normal"]]
  );
  s = pickWord(s, 100, "cat");
  const next = submitWord(s);
  assert.equal(next.integrity, 2);
  assert.equal(next.combo, 0);
  assert.match(next.message ?? "", /Keep cube used/);
});

check("a row clears when only keep cubes remain", () => {
  let s = withBoard(
    [["c", "a", "t", "s", "k"]],
    {},
    [["normal", "normal", "normal", "normal", "keep"]]
  );
  s = pickWord(s, 100, "cats");
  const next = submitWord(s);
  assert.equal(next.board[0], null);
  assert.equal(next.clearedRows, 1);
  assert.equal(next.integrity, START_INTEGRITY);
});

check("clean perfect clear awards a bonus", () => {
  let s = withBoard([]);
  s = {
    ...s,
    board: padBoard([null, makeRow(101, ["h", "o", "u", "s", "e"])]),
  };
  s = pickWord(s, 101, "house");
  const next = submitWord(s);
  assert.ok(next.score > POINTS_PER_LETTER * 5, "clean perfect should add a bonus");
  assert.match(next.message ?? "", /Clean/);
});

check("a miss shrinks extra runway before costing a shield", () => {
  let s = withBoard([["h", "o", "u", "s", "e"]]);
  s = pickWord(s, 100, "house");
  s = submitWord(s);
  assert.equal(s.runway, START_RUNWAY + 1);
  const kept = makeRow(81, ["d", "o", "g", "s", "x"]);
  s = {
    ...s,
    board: padBoard(
      [makeRow(80, ["c", "a", "t", "s", "u"]), kept, null, null, null, null, makeRow(82, ["r", "u", "n", "a", "b"])],
      START_RUNWAY + 1
    ),
    runway: START_RUNWAY + 1,
  };
  const next = advanceStep(s);
  assert.equal(next.runway, START_RUNWAY);
  assert.equal(next.board.length, START_RUNWAY);
  assert.equal(next.integrity, START_INTEGRITY + 1);
  assert.equal(next.board[0]?.id, 81, "shifted row stays after runway shrink");
  assert.equal(
    next.board[START_RUNWAY - 1]?.id,
    82,
    "back row stays when extra runway is removed"
  );
});

check("opening platform is longer than the old 3-row board", () => {
  assert.ok(START_RUNWAY >= 6, "start runway should give more thinking time");
  assert.ok(MAX_RUNWAY > START_RUNWAY, "perfect play can still grow the platform");
  const s = startGame("learn", "normal", mulberry32(11));
  assert.equal(s.board.filter((row) => row !== null).length, STARTING_ROWS);
});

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

check("difficulty sets opening speed and still speeds up by level", () => {
  const difficulties: Difficulty[] = ["easy", "normal", "hard"];
  const easy = getLevelConfig(1, "arcade", "easy").stepTime;
  const normal = getLevelConfig(1, "arcade", "normal").stepTime;
  const hard = getLevelConfig(1, "arcade", "hard").stepTime;
  assert.ok(easy > normal, "Easy starts slower than Normal");
  assert.ok(normal > hard, "Normal starts slower than Hard");

  for (const difficulty of difficulties) {
    const level1 = getLevelConfig(1, "arcade", difficulty).stepTime;
    const level2 = getLevelConfig(2, "arcade", difficulty).stepTime;
    assert.ok(level2 < level1, `${difficulty} level 2 must be faster than level 1`);
    assert.ok(
      getLevelConfig(1, "learn", difficulty).stepTime > level1,
      `Learn ${difficulty} must be slower than Arcade ${difficulty}`
    );
  }

  const easyGame = startGame("arcade", "easy", mulberry32(21));
  const hardGame = startGame("arcade", "hard", mulberry32(21));
  assert.equal(easyGame.difficulty, "easy");
  assert.equal(hardGame.difficulty, "hard");
  assert.equal(easyGame.stepTime, easy);
  assert.equal(hardGame.stepTime, hard);
});

check("generateRowLetters still returns five letters", () => {
  const row = generateRowLetters(1, "arcade", mulberry32(3));
  assert.equal(row.length, COLUMNS);
});

check("learn coach freezes play until Continue", () => {
  let s = startGame("learn", "normal", mulberry32(31));
  s = {
    ...s,
    coach: "advantage",
    timer: 0.05,
  };
  const frozen = tick(s, 1);
  assert.equal(frozen.timer, 0.05);
  assert.equal(frozen.coach, "advantage");
  assert.equal(pauseGame(s).phase, "playing");
  const resumed = dismissCoach(s);
  assert.equal(resumed.coach, null);
  const after = tick(resumed, 0.01);
  assert.ok(after.timer < 0.05);
});

check("valid words and keep-avoided counts are tracked", () => {
  let s = withBoard(
    [["c", "a", "t", "s", "k"]],
    { mode: "learn" },
    [["normal", "normal", "normal", "normal", "keep"]]
  );
  s = pickWord(s, 100, "cats");
  const next = submitWord(s);
  assert.deepEqual(next.wordsSpelled, ["cats"]);
  assert.equal(next.keepAvoided, 1);
  assert.equal(next.totalCleared, 1);
});

check("wide board generates six-letter rows", () => {
  const rand = mulberry32(77);
  for (let level = 1; level <= 6; level++) {
    const cfg = getLevelConfig(level, "arcade", "normal", WIDE_COLUMNS);
    assert.ok(cfg.maxWordLength <= WIDE_COLUMNS);
    for (let i = 0; i < 40; i++) {
      const generated = generateRow(level, "arcade", rand, WIDE_COLUMNS);
      assert.equal(generated.letters.length, WIDE_COLUMNS);
      assert.equal(generated.kinds.length, WIDE_COLUMNS);
      assert.ok(findWordsInRow(generated.letters).length > 0);
    }
  }
  const wide = startGame("arcade", "normal", mulberry32(8), WIDE_COLUMNS);
  assert.equal(wide.columns, WIDE_COLUMNS);
  assert.equal(wide.board.find((row) => row !== null)?.letters.length, WIDE_COLUMNS);
  const classic = startGame("arcade", "normal", mulberry32(8));
  assert.equal(classic.columns, COLUMNS);
});

console.log(`\n${passed} checks passed.`);
