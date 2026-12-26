"use client";

import Link from "next/link";
import AuthPanel, { type SessionUser } from "./AuthPanel";
import type { Difficulty, Mode } from "@/lib/word-qube/config";
import { leaderboardHref } from "@/lib/leaderboard/boards";

interface GameOverScreenProps {
  mode: Mode;
  difficulty: Difficulty;
  columns: number;
  score: number;
  level: number;
  best: number;
  isNewBest: boolean;
  rowsCleared: number;
  perfectClears: number;
  bestCombo: number;
  wordsSpelled: string[];
  keepAvoided: number;
  user: SessionUser | null;
  signupOpen: boolean;
  scoreStatus: string | null;
  onAuthChange: () => Promise<void> | void;
  onPlayAgain: () => void;
  onMenu: () => void;
}

export default function GameOverScreen({
  mode,
  difficulty,
  columns,
  score,
  level,
  best,
  isNewBest,
  rowsCleared,
  perfectClears,
  bestCombo,
  wordsSpelled,
  keepAvoided,
  user,
  signupOpen,
  scoreStatus,
  onAuthChange,
  onPlayAgain,
  onMenu,
}: GameOverScreenProps) {
  const uniqueWords = Array.from(new Set(wordsSpelled));
  const longest = wordsSpelled.reduce((bestWord, word) => (word.length > bestWord.length ? word : bestWord), "");

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Game over"
    >
      <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
        <h2 className="font-display text-xl font-bold uppercase tracking-widest text-white">
          Game over
        </h2>
        <p className="mt-1 text-xs uppercase tracking-wider text-slate-500">
          {mode === "learn" ? "Learn mode" : "Arcade mode"} · {difficulty}
        </p>

        <div className="mt-4 rounded-xl border border-slate-700/70 bg-slate-950/60 px-4 py-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Final score
          </div>
          <div className="font-display text-3xl font-bold text-cyan-300">{score}</div>
          <div className="mt-2 text-xs text-slate-400">
            Level reached: <strong className="text-slate-100">{level}</strong>
          </div>
          <div className="mt-0.5 text-xs text-slate-400">
            Best: <strong className="text-slate-100">{best}</strong>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] text-slate-400">
            <div>
              Rows
              <strong className="mt-0.5 block text-slate-100">{rowsCleared}</strong>
            </div>
            <div>
              Perfects
              <strong className="mt-0.5 block text-slate-100">{perfectClears}</strong>
            </div>
            <div>
              Best combo
              <strong className="mt-0.5 block text-slate-100">x{Math.max(bestCombo, 1)}</strong>
            </div>
          </div>
        </div>

        {mode === "learn" ? (
          <div className="mt-3 rounded-xl border border-slate-700/70 bg-slate-950/60 px-3 py-3 text-left text-xs text-slate-300">
            <p className="font-semibold uppercase tracking-wider text-slate-500">Learn recap</p>
            <p className="mt-1">
              Words spelled: <strong className="text-slate-100">{wordsSpelled.length}</strong>
              {" · "}
              Unique: <strong className="text-slate-100">{uniqueWords.length}</strong>
            </p>
            <p className="mt-0.5">
              Longest: <strong className="text-slate-100">{longest ? longest.toUpperCase() : "—"}</strong>
              {" · "}
              Keep cubes avoided: <strong className="text-slate-100">{keepAvoided}</strong>
            </p>
            {uniqueWords.length > 0 ? (
              <p className="mt-2 leading-relaxed text-slate-400">
                {uniqueWords.slice(0, 12).map((word) => word.toUpperCase()).join(" · ")}
                {uniqueWords.length > 12 ? " · …" : ""}
              </p>
            ) : null}
          </div>
        ) : null}

        {isNewBest ? (
          <p className="mt-2 text-sm font-semibold text-emerald-300">New best score!</p>
        ) : null}

        {scoreStatus ? (
          <p className="mt-2 text-xs text-slate-300">{scoreStatus}</p>
        ) : null}

        {!user ? (
          <p className="mt-2 text-xs text-slate-400">
            Sign in to post this score to the public leaderboard.
          </p>
        ) : null}

        <div className="mt-3 text-left">
          <AuthPanel user={user} signupOpen={signupOpen} onAuthChange={onAuthChange} />
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-300"
          >
            Play again
          </button>
          <Link
            href={leaderboardHref(mode, difficulty, columns)}
            className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            View leaderboard
          </Link>
          <button
            type="button"
            onClick={onMenu}
            className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}
