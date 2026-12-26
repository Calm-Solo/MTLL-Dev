# Word Qube - v1 Spec (for review)

Status: Approved for v1. Built as a standalone prototype in C:\DEV\MTLL-Dev. The main folder is untouched.
Source: `Research Intelligent Qube.pdf`
Decisions from owner: single-row words, rows move as full rows, no gaps between cubes,
v1 = core loop only (no power-ups, no special word events), new common word list,
educational mode included, game location to be confirmed.

Note: "full rolls" is read as "full rows" (all cubes in a row move together).

---

## 1. Goal

An arcade word game on a 2.5D platform. Letter rows move toward the platform edge.
The player makes a word from the letters in one row to clear them.
Spelling is a defense: a cleared row slows the platform and protects the platform.
A missed row costs one platform segment. Zero segments = game over.

## 2. Locked decisions for v1

| Item | Decision |
|---|---|
| Word boundary | One row only. A word uses letters from one row. |
| Row movement | A row moves as one full row. All cubes move together. |
| Gaps | None. When letters are removed, the cubes slide together to close the gap. |
| Power-ups | None in v1. |
| Special word events | None in v1. |
| Combo | Yes. This is part of the core loop. |
| Platform health | Yes. This is part of the core loop. |
| Dictionary | New common English word list. Separate from the game engine. |
| Educational mode | Yes. One toggle on the start screen. |
| Modes | "Arcade" and "Learn" (educational). Both use the same engine. |

## 3. Board

- 5 columns.
- 4 rows from the platform edge (row 0, the edge) to the back (row 3).
- At most 3 rows are on the board at one time. A new row appears at the back (row 3)
  after each step.
- Platform integrity: 4 segments maximum, start with 3. (Room to show a restore.)
- Rows advance in steps. One step = all rows move one row toward the edge, with a smooth
  slide animation. The time between steps depends on the level.
- A row at row 0 that takes the next step leaves the platform = a missed row.

## 4. Core loop

1. A row of 5 letters appears at the back. It contains at least one valid word.
2. The player taps letters from one row, in order, into the word buffer.
3. The player submits. The game checks the word against the dictionary.
4. If the word is valid and all its letters are in the same row:
   - Remove those cubes.
   - Close the gap (cubes slide together, same row).
   - Score = 20 x word length x combo multiplier.
   - Combo +1 (multiplier, capped at x5).
   - Add 1.2 s to the current step timer (the "slow" effect). Cap: +2.4 s per step.
   - If fewer than 3 cubes remain, the row is cleared too. With 5 columns, any
     valid word clears the row. (Rule change made during the build: a 3- or
     4-letter word leaves 1-2 cubes that can never make another word, so the
     row would be a guaranteed loss. See section 14.)
   - If the word used all 5 cubes (perfect clear): restore 1 segment (up to 4)
     and add another +0.8 s to the current step timer.
5. If the word is not in the dictionary:
   - Remove nothing. Show a short message.
   - Arcade mode: break the combo. Learn mode: keep the combo.
6. If a row steps off the platform with letters left:
   - Lose 1 segment. Break the combo. Remove the row.
   - At 0 segments: game over.
7. Every row cleared by a word counts toward the level. Clear the set number of
   rows to pass the level. The next level is faster.

Combo multiplier = number of consecutive valid words in the current streak, capped at x5.
First valid word: x1. Second: x2. Third: x3. And so on up to x5.
A 5-letter word at x1 = 100 points. This matches the PDF example.

## 5. Word rule details

- A word must use letters from exactly one row.
- Letters can be selected in any order (not only left to right).
- Each cube can be used once in one word.
- Duplicate letters in the row are separate cubes.
- Minimum word length: 3 letters.
- A word already used on the same row is rejected ("Already used").
- A word used on an earlier row is allowed again.
- Case is ignored. Lowercase letters only on screen and in the list.

## 6. Row generator and dictionary

- The dictionary is data, not code. The engine reads it through one interface.
  This keeps the door open for other levels and other languages later.
- Two word tiers in one data file:
  - `common`: words the generator can use to build a row.
  - `accept`: all words the player may submit (a bigger list, same length limits).
- Row build:
  1. Pick a target word from `common` for the level's letter range.
  2. Place its letters in random columns of the row.
  3. Fill empty cells with letters drawn from a common-letter set (E, T, A, O, I, N, S,
     R, H, L, D, C, M, U, P, B, G).
  4. Check that the row passes the dictionary check with at least one word before it
     appears. Re-generate if it fails (should be rare).
- Another valid word in the same row is fine. It is a bonus for the player.
- Letter range by level (v1):
  - Levels 1-2: rows are built from 3-4 letter words.
  - Levels 3-4: rows are built from 3-5 letter words.
  - Levels 5+: rows are built from 4-5 letter words.
- Because the board has 5 columns, v1 has no words longer than 5 letters.
  A wider board can come later.
- Word list source: common-frequency English word list, filtered to 3-5 letters, A-Z.
  I recommend the Top English words from `wordfreq` or a SCOWL-based list.
  I will confirm the source and license before I add it to the repo. (Review item.)

## 7. Levels and speed (starting values, easy to tune)

| Level | Step time | Rows to clear to pass | Word length range |
|---|---|---|---|
| 1 | 3.6 s | 6 | 3-4 |
| 2 | 3.2 s | 6 | 3-4 |
| 3 | 2.9 s | 8 | 3-5 |
| 4 | 2.6 s | 8 | 3-5 |
| 5+ | -0.2 s per level, min 1.6 s | 10 | 4-5 |

- Learn mode: step time is 1.4 times the Arcade step time.
- All numbers live in one config file. No magic numbers in components.

## 8. Educational mode ("Learn")

Same board and rules. The differences:
- Slower speed (see above).
- Hint button: shows one valid word for the front row, highlighted on the cubes, for 2 s.
  Limit: 3 hints per level.
- After a valid word: the game shows the word and speaks it aloud (browser speech).
  If speech is not available, it shows the word only.
- Invalid word does not break the combo.

## 9. Screens and HUD

Start screen: game title, mode toggle (Arcade / Learn), short "how to play" (4 lines),
Start button, Best score. A sound needs one tap first (browser rule), so the Start
button also unlocks audio.

Game screen HUD (around the board, not over it):
- Score, best score, combo (x1-x5)
- Platform integrity (4 segments)
- Level
- Step timer indicator ("platform speed")
- Selected letters / word buffer
- Buttons: Clear, Submit, Pause

Pause screen: Resume, Restart, Back to menu. The game also pauses when the tab or
browser loses focus.

Game over screen: final score, level reached, best score (new record notice),
Play again, Back to menu.

Mobile: board and word buffer stay visible without overlap. Tap targets at least 44 px.
Works at 360 px wide. No page scroll while playing.

## 10. Where the game lives - answer and recommendation

Question: is this too much for Next.js, Vercel, and the web platform?
Answer: no, if the game runs in the browser.
- The game loop is plain browser code (React client component). It runs on the player's
  device, not on Vercel. Vercel only sends the page and static files.
- The server does no per-frame work. Serverless functions on Vercel have short limits
  and no long-lived memory, so they are not suitable for a game loop. We do not need them.
- Dictionary + code will be about 100-200 KB before compression. This is small.
- Use CSS 3D for the platform look. No heavy 3D library in v1. This protects mobile
  performance.
- Browser notes: audio starts only after a tap; the loop pauses when the tab is hidden;
  speech uses the Web Speech API (no server cost).
- Cost note: Vercel Hobby is free but for non-commercial use only. When the store and
  checkout go live, the project needs Vercel Pro (about $20/month). This applies to the
  whole site, not only Word Qube.

Recommended home: a new page in the existing site (`/games/word-qube`), built in
`C:\DEV\MTLL-Dev` first and merged later.
- Reuses the Header, fonts, auth, sounds, and later the leaderboard and progress table.
- Same stack and deploy as Spelling Bee. One place to manage.
- The engine stays in `lib/word-qube/` as pure functions, so it is easy to test and
  easy to move later.

Other options (not recommended for v1):
- Standalone Next.js app: extra deploy and extra auth wiring; no real gain for v1.
- Game engine library (Phaser, Three.js): extra dependency; not needed for a 5x4 board.

## 11. Proposed file layout (after the project is copied to MTLL-Dev)

- `app/games/word-qube/page.tsx` - route and page shell (server component)
- `components/word-qube/WordQubeGame.tsx` - client component, main loop and state
- `components/word-qube/Board.tsx` - grid, cubes, selection, row motion
- `components/word-qube/Hud.tsx` - score, combo, integrity, level, speed
- `components/word-qube/WordBuffer.tsx` - selected letters + Clear/Submit
- `components/word-qube/StartScreen.tsx`, `PauseOverlay.tsx`, `GameOverScreen.tsx`
- `lib/word-qube/config.ts` - all tuning numbers
- `lib/word-qube/engine.ts` - pure logic: step, submit, score, integrity, level
- `lib/word-qube/generator.ts` - row build and dictionary check
- `lib/word-qube/words.ts` - dictionary interface and loader
- `lib/word-qube/data/words.json` - word list (source and license noted in the file)
- `lib/word-qube/speech.ts` - speech wrapper with graceful fallback

No new npm packages are planned for v1.

## 12. Out of scope for v1 (later steps)

- Power-ups (Time Freeze, Word Multiplier, Qube Blast, Rewind)
- Special word events
- Multi-row words (advanced mode)
- More than 5 columns or words longer than 5 letters
- Leaderboard and saved progress in Neon
- Audio via MP3 files (we can reuse the Spelling Bee sounds later)
- Other languages
- 3D cubes with a 3D engine

## 13. Acceptance checks for v1

- Every generated row has at least one valid word.
- A valid word clears its row. A word that uses all 5 cubes gives +1 shield and
  extra slow time.
- A submitted word that spans two rows is rejected as invalid.
- Short word (under 3 letters): rejected, letters stay.
- Missed row: -1 segment, combo reset, row removed.
- 0 segments: game over with correct final score.
- Perfect clear: +1 segment up to 4 and extra slow time.
- Invalid word: no letters removed; Arcade breaks combo; Learn keeps combo.
- Score matches the formula (20 x length x multiplier, cap x5).
- Level-up happens after the set number of cleared rows, and speed increases.
- Pause works from the button and on tab hide.
- Learn mode: hint, read-aloud, slower speed.
- 360 px wide: no overlap between board and word buffer, no page scroll.

## 14. Resolved items and open decisions

Resolved before the build:

1. Game home: standalone prototype in `C:\DEV\MTLL-Dev` (Next.js + TypeScript +
   Tailwind). The engineering manager agent merges it into `/games/word-qube`
   in the main site. No copy of the main folder and no API keys in this prototype.
2. Starting numbers in sections 3, 4, and 7: approved as written.
3. Word list: new common list built from ESDB/SCOWL + FrequencyWords (safe
   licenses). Source and notices are in `docs/WORD-DATA.md`.
4. Start with 3 of 4 segments: approved.

Rule change made during the build (needs a yes/no from the owner):

- With 5 columns and a 3-letter minimum, a 3- or 4-letter word leaves 1-2 cubes.
  Those cubes can never make another word, so the row would always cost a shield.
  The engine now clears a row when fewer than 3 cubes remain. Any valid word
  clears the row. Only a word that uses all 5 cubes is a perfect clear (+1
  shield). Level progress counts every row cleared by a word.
- Option B if the owner wants gaps to matter: make rows 6 or 7 letters wide so
  two words can clear parts of one row. Not built in v1.

Remaining open items for the manager review:

1. Word data: `common` is frequency-ranked from subtitles. Review the blocklist
   or send changes. Rebuild with `scripts/worddata/build_words.py`.
2. Integration work: add Header/Section, link from the home page and games list,
   and later connect the leaderboard and saved progress.
3. Audio: v1 uses browser speech for Learn mode. MP3 prompts and sounds are not
   wired. Reuse the Spelling Bee sounds in a later step.
