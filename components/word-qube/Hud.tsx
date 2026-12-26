"use client";

import {
  MAX_COMBO_MULTIPLIER,
  MAX_INTEGRITY,
  MAX_RUNWAY,
  SLOW_CAP_PER_STEP_SECONDS,
  type Difficulty,
  type Mode,
} from "@/lib/word-qube/config";

interface HudProps {
  mode: Mode;
  difficulty: Difficulty;
  level: number;
  score: number;
  best: number;
  combo: number;
  integrity: number;
  runway: number;
  timer: number;
  stepTime: number;
  parLabel: string;
  rowsLeft: number;
  onPause: () => void;
}

export default function Hud({
  mode,
  difficulty,
  level,
  score,
  best,
  combo,
  integrity,
  runway,
  timer,
  stepTime,
  parLabel,
  rowsLeft,
  onPause,
}: HudProps) {
  const multiplier = Math.min(Math.max(combo, 1), MAX_COMBO_MULTIPLIER);
  const maxTimer = stepTime + SLOW_CAP_PER_STEP_SECONDS;
  const speedPct = Math.max(0, Math.min(100, (timer / maxTimer) * 100));
  const lowTime = timer < stepTime * 0.35;

  return (
    <div className="mb-2 w-full">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          {mode === "learn" ? "Learn" : "Arcade"} · {difficulty}
        </span>
        <button
          type="button"
          onClick={onPause}
          className="rounded-lg border border-slate-600/70 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
        >
          Pause
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Score" value={score.toString()} />
        <Stat label="Best" value={best.toString()} />
        <Stat label="Combo" value={`x${multiplier}`} highlight={multiplier > 1} />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-700/60 bg-slate-900/60 px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Level {level}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {rowsLeft} left
        </span>

        <div
          className="flex items-center gap-1"
          aria-label={`Platform shields: ${integrity} of ${MAX_INTEGRITY}`}
          title="Platform shields"
        >
          {Array.from({ length: MAX_INTEGRITY }, (_, i) => (
            <span
              key={i}
              className={`h-2.5 w-4 rounded-sm ${
                i < integrity ? "bg-emerald-400" : "bg-slate-700"
              }`}
            />
          ))}
        </div>

        <div
          className="flex items-center gap-1"
          aria-label={`Runway: ${runway} of ${MAX_RUNWAY}`}
          title="Runway"
        >
          <span className="text-[10px] uppercase tracking-wider text-slate-500">Runway</span>
          {Array.from({ length: MAX_RUNWAY }, (_, i) => (
            <span
              key={i}
              className={`h-2.5 w-2.5 rounded-sm sm:w-3 ${
                i < runway ? "bg-sky-400" : "bg-slate-700"
              }`}
            />
          ))}
        </div>

        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {parLabel}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-900/60 px-3 py-2">
        <span className="text-[10px] uppercase tracking-wider text-slate-500">Speed</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-[background-color] ${
              lowTime ? "bg-rose-400" : "bg-cyan-400"
            }`}
            style={{ width: `${speedPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 px-2 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div
        className={`font-display text-xl font-bold ${
          highlight ? "text-cyan-300" : "text-white"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
