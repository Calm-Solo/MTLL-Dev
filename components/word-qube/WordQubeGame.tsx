"use client";

import { useEffect, useRef, useState } from "react";
import Board from "./Board";
import GameOverScreen from "./GameOverScreen";
import Hud from "./Hud";
import PauseOverlay from "./PauseOverlay";
import StartScreen from "./StartScreen";
import WordBuffer from "./WordBuffer";
import { FLASH_DURATION_MS, HINT_DURATION_MS, type Mode } from "@/lib/word-qube/config";
import {
  advantageRow,
  backToMenu,
  backspaceSelection,
  clearFlash,
  clearHint,
  clearSelection,
  createMenuState,
  dumpLeftovers,
  dumpableRow,
  frontRow,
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
} from "@/lib/word-qube/engine";
import { speakWord, stopSpeaking } from "@/lib/word-qube/speech";

const bestKey = (mode: Mode) => `word-qube-best-${mode}`;

export default function WordQubeGame() {
  const [state, setState] = useState<GameState>(() => createMenuState("arcade"));
  const [menuMode, setMenuMode] = useState<Mode>("arcade");
  const [bests, setBests] = useState<Record<Mode, number>>({ arcade: 0, learn: 0 });
  const bestAtStart = useRef(0);

  // Load best scores from this browser.
  useEffect(() => {
    try {
      const read = (mode: Mode) => {
        const value = Number(window.localStorage.getItem(bestKey(mode)) ?? "0");
        return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
      };
      setBests({ arcade: read("arcade"), learn: read("learn") });
    } catch {
      // Storage can be blocked. Keep zeros.
    }
  }, []);

  // Game loop: runs only while playing.
  useEffect(() => {
    if (state.phase !== "playing") return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      setState((s) => (s.phase === "playing" ? tick(s, dt) : s));
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [state.phase]);

  // Pause when the tab is hidden.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        setState((s) => (s.phase === "playing" ? pauseGame(s) : s));
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Keyboard controls: letters, Enter, Backspace, Escape.
  useEffect(() => {
    if (state.phase === "menu" || state.phase === "over") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === "Escape") {
        setState((s) =>
          s.phase === "playing" ? pauseGame(s) : s.phase === "paused" ? resumeGame(s) : s
        );
        return;
      }

      if (state.phase !== "playing") return;

      if (event.key === "Enter") {
        event.preventDefault();
        setState(submitWord);
        return;
      }
      if (event.key === "Backspace") {
        event.preventDefault();
        setState(backspaceSelection);
        return;
      }
      if (/^[a-zA-Z]$/.test(event.key)) {
        const ch = event.key.toLowerCase();
        setState((s) => selectLetterByChar(s, ch));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.phase]);

  // Clear the hint highlight after a short time.
  useEffect(() => {
    if (!state.hint) return;
    const timer = window.setTimeout(() => setState((s) => clearHint(s)), HINT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [state.hint]);

  // Clear the board flash after a short time.
  useEffect(() => {
    if (!state.flash) return;
    const timer = window.setTimeout(() => setState((s) => clearFlash(s)), FLASH_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [state.flash]);

  // Learn mode: read each valid word aloud.
  useEffect(() => {
    if (state.wordCount === 0) return;
    if (state.mode === "learn" && state.lastWord) {
      speakWord(state.lastWord);
    }
    return () => stopSpeaking();
  }, [state.wordCount]);

  // Save a new best score when the game ends.
  useEffect(() => {
    if (state.phase !== "over") return;
    const mode = state.mode;
    const finalScore = state.score;
    setBests((prev) => {
      if (finalScore <= (prev[mode] ?? 0)) return prev;
      const next = { ...prev, [mode]: finalScore };
      try {
        window.localStorage.setItem(bestKey(mode), String(finalScore));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, [state.phase, state.mode, state.score]);

  const handleStart = () => {
    bestAtStart.current = bests[menuMode] ?? 0;
    setState(startGame(menuMode));
  };

  const handleSelect = (rowId: number, index: number) => {
    setState((s) => selectLetter(s, rowId, index));
  };
  const handleClear = () => setState((s) => clearSelection(s));
  const handleBackspace = () => setState((s) => backspaceSelection(s));
  const handleSubmit = () => setState((s) => submitWord(s));
  const handleHint = () => setState((s) => requestHint(s));
  const handleDump = () => setState((s) => dumpLeftovers(s));
  const handleAdvantage = () => setState((s) => triggerAdvantage(s));
  const handlePause = () => setState((s) => pauseGame(s));
  const handleResume = () => setState((s) => resumeGame(s));
  const handleRestart = () => {
    stopSpeaking();
    const mode = state.mode;
    bestAtStart.current = bests[mode] ?? 0;
    setState((s) => startGame(s.mode));
  };
  const handleMenu = () => {
    stopSpeaking();
    setState((s) => backToMenu(s));
  };

  const activeRow = state.selection
    ? state.board.find((r) => r !== null && r.id === state.selection!.rowId) ?? null
    : null;
  const selectionLetters =
    activeRow && state.selection
      ? state.selection.indices
          .map((i) => activeRow.letters[i])
          .filter((ch): ch is string => Boolean(ch))
      : [];
  const bestForMode = bests[state.mode] ?? 0;
  const front = frontRow(state);
  const parLabel = !front
    ? "Par: —"
    : front.index > 0
      ? "Par: Clean open"
      : "Par: at edge";

  return (
    <section className="relative w-full max-w-xl rounded-3xl border border-slate-700/70 bg-slate-900/75 p-3 shadow-2xl backdrop-blur sm:p-5">
      {state.phase === "menu" ? (
        <StartScreen
          mode={menuMode}
          onModeChange={setMenuMode}
          bests={bests}
          onStart={handleStart}
        />
      ) : (
        <>
          <Hud
            mode={state.mode}
            level={state.level}
            score={state.score}
            best={bestForMode}
            combo={state.combo}
            integrity={state.integrity}
            runway={state.runway}
            timer={state.timer}
            stepTime={state.stepTime}
            parLabel={parLabel}
            onPause={handlePause}
          />

          <Board
            board={state.board}
            selection={state.selection}
            hint={state.hint}
            flash={state.flash}
            disabled={state.phase !== "playing"}
            onSelect={handleSelect}
          />

          <WordBuffer
            letters={selectionLetters}
            mode={state.mode}
            canSubmit={selectionLetters.length > 0}
            canDump={dumpableRow(state) !== null}
            canAdvantage={advantageRow(state) !== null}
            hintsLeft={state.hintsLeft}
            message={state.message}
            messageKind={state.messageKind}
            onClear={handleClear}
            onSubmit={handleSubmit}
            onHint={handleHint}
            onBackspace={handleBackspace}
            onDump={handleDump}
            onAdvantage={handleAdvantage}
          />

          {state.phase === "paused" ? (
            <PauseOverlay onResume={handleResume} onRestart={handleRestart} onMenu={handleMenu} />
          ) : null}

          {state.phase === "over" ? (
            <GameOverScreen
              mode={state.mode}
              score={state.score}
              level={state.level}
              best={bestForMode}
              isNewBest={state.score > bestAtStart.current && state.score > 0}
              onPlayAgain={handleRestart}
              onMenu={handleMenu}
            />
          ) : null}
        </>
      )}
    </section>
  );
}
