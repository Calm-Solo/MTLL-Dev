# Word Qube Prototype - Handoff Notes

For the software engineering manager. Written December 24, 2026.

## What this is

A standalone Next.js prototype of the Word Qube v1 game, built from
`docs/word-qube-v1-spec.md` and `Research Intelligent Qube.pdf`.

- Location: `C:\DEV\MTLL-Dev` (repo root = app root).
- No changes to the main folder `C:\DEV\next_JS\mcbride-tech-learning-lab`.
- No API keys, no Clerk, no Neon, no external services. Nothing to pay for.
- Best scores use browser `localStorage` only.

## Run it

```bash
cd C:/DEV/MTLL-Dev
npm install       # already done
npm run dev       # http://localhost:3000
npm run build     # production build
npm run check:engine   # 19 engine logic checks (tsx)
```

## Verified so far

- `npm run check:engine`: 19 checks pass (word data, generator, rules, combo,
  shields, steps, game over, level up, hint).
- `npx tsc --noEmit`: pass.
- `npm run build`: pass. Route `/` is static, first load JS about 117 kB.
- A production server smoke check was run against `/` (see below).
- NOT verified: real browser play on desktop and mobile. The UI has not been
  clicked or viewed by me. Please check the game by hand.

## Files

```
app/page.tsx                      prototype page (renders WordQubeGame)
app/layout.tsx                    fonts Inter + Orbitron, metadata
app/globals.css                   theme + board CSS (--wq-cell, --wq-gap, .wq-*)
components/word-qube/
  WordQubeGame.tsx                client component: loop, input, speech, best scores
  Board.tsx                       3-row platform board, slide animation
  Hud.tsx                         score, best, combo, level, shields, speed bar, pause
  WordBuffer.tsx                  selected letters, Undo/Clear/Submit/Hint, message line
  StartScreen.tsx                 title, Arcade/Learn toggle, rules, best scores
  PauseOverlay.tsx                Resume / Restart / Main menu
  GameOverScreen.tsx              final score, level, best, play again
lib/word-qube/
  config.ts                       all tuning numbers (single source)
  engine.ts                       pure game logic (no React/DOM) + types
  generator.ts                    row generator (places a real word in every row)
  words.ts                        dictionary interface (swap the JSON to change words)
  speech.ts                       browser read-aloud with silent fallback
  data/words.json                 900 common + 7,546 accept words (3-5 letters)
scripts/check-engine.ts           engine logic checks
scripts/worddata/build_words.py   rebuilds words.json from source lists
docs/word-qube-v1-spec.md         approved spec + change notes
docs/WORD-DATA.md                 sources and licenses (notices required)
```

## Rules in the build (match the spec, with one change)

- Board: 5 columns, 3 rows (0 = platform edge, 2 = back). Rows move one step at
  a time with a slide animation. A new row appears at the back after each step.
- One row per word. Letters can be used in any order. Each cube once. Min 3
  letters. Row is locked once the first letter is picked. Tap a picked cube to
  take it out. Keyboard: letters, Enter = submit, Backspace = undo, Escape = pause.
- Valid word: 20 x length x multiplier (combo 1..5, capped at x5). Combo +1.
  Timer +1.2 s (slow), cap +2.4 s per step.
- **Rule change:** the row clears when fewer than 3 cubes remain. With 5 columns
  any valid word clears the row. Only a 5-letter word using all 5 cubes is a
  perfect clear: +1 shield (max 4) and +0.8 s. Reason: 1-2 leftover cubes can
  never make another word. Level progress counts every cleared row.
- Missed row (front row steps off): -1 shield, combo reset. 0 shields = game over.
- Levels: step time 3.6 / 3.2 / 2.9 / 2.6 s, then -0.2 s per level down to 1.6 s.
  Rows to pass: 6 / 6 / 8 / 8, then 10. Word range: 3-4, 3-4, 3-5, 3-5, then 4-5.
- Learn mode: step time x1.4, 3 hints per level (highlights one valid word on
  the front row for 2 s, consumes no shield), valid words read aloud with the
  browser speech API, a wrong word does not break the combo.
- Invalid word: nothing removed, message shown. Arcade breaks combo.
- Pause: Pause button, Escape, or tab hidden. Game over and pause are overlays.
- Best score: `localStorage` keys `word-qube-best-arcade` and `word-qube-best-learn`.
  New best score is saved when the game ends.

## Word data

- Source and license notices: `docs/WORD-DATA.md` (ESDB/SCOWL + FrequencyWords,
  both allow free use with notice; notices are in the doc).
- `common` (900) = generator targets, frequency-ranked everyday words.
- `accept` (7,546) = all words the game accepts.
- Filtered to lowercase 3-5 letters, minus a blocklist (offensive, rude, adult,
  violent, names, slang).
- Known limit: subtitle-derived frequency leaves some informal words in `common`
  (for example "sue", "chuck", "woke"). Edit the blocklist in
  `scripts/worddata/build_words.py` and rebuild if you want changes.

## Integration steps for the main project

1. Copy `lib/word-qube/` to the main project's `lib/`.
2. Copy `components/word-qube/` to `components/`.
3. Add a route `app/games/word-qube/page.tsx` (like the Spelling Bee page):
   `Header`, `Section`, heading "Word Qube", then `<WordQubeGame />`.
4. Merge the `.wq-*` rules and `--wq-cell` / `--wq-gap` vars from
   `app/globals.css` into the main `globals.css`.
5. Add Word Qube to the home page games list and the nav if wanted.
6. Later steps: save scores/progress in Neon (server actions like Spelling Bee),
   add a Word Qube leaderboard table, add MP3 sounds, review word list, add
   multi-row mode / power-ups / special events (v2).

No new npm dependencies are needed for the merge. `tsx` is only for the check
script.

## Notes and limits

- `npm install` reports 2 audit findings (1 high, 1 critical) in the Next.js 14
  dependency tree. Do not run `npm audit fix --force` (it can jump to a breaking
  major). Handle in a planned dependency update.
- The game loop re-renders React each animation frame to drive the speed bar.
  The build is small; if mobile FPS is poor, move the bar to a CSS transition
  or a ref. Not measured yet.
- No sound effects in v1. Browser speech only in Learn mode, and it needs a
  browser that supports Web Speech.
- No test for row animation or CSS. A browser check is still needed.
- The PDF source uses screenshots from Intelligent Qube (Steam) as visual
  reference only. No images were copied into the prototype.
