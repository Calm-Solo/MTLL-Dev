"use client";

import type { Difficulty, Mode } from "@/lib/word-qube/config";

interface GameOverScreenProps {
  mode: Mode;
  difficulty: Difficulty;
  score: number;
  level: number;
  best: number;
  isNewBest: boolean;
  onPlayAgain: () => void;
  onMenu: () => void;
}

export default function GameOverScreen({
  mode,
  difficulty,
  score,
  level,
  best,
  isNewBest,
  onPlayAgain,
  onMenu,
}: GameOverScreenProps) {
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Game over"
    >
      <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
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
        </div>

        {isNewBest ? (
          <p className="mt-2 text-sm font-semibold text-emerald-300">New best score!</p>
        ) : null}

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-300"
          >
            Play again
          </button>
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
