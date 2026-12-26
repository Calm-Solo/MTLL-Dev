"use client";

import { useEffect, useState } from "react";
import {
  COLUMNS,
  DIFFICULTIES,
  WIDE_COLUMNS,
  type Difficulty,
  type Mode,
} from "@/lib/word-qube/config";
import { boardLabel, DEFAULT_BOARD } from "@/lib/leaderboard/boards";

interface LeaderboardEntry {
  rank: number;
  displayName: string;
  score: number;
  level: number;
}

interface LeaderboardPanelProps {
  initialMode?: Mode;
  initialDifficulty?: Difficulty;
  initialColumns?: number;
  compact?: boolean;
  spacious?: boolean;
  refreshKey?: string | null;
}

export default function LeaderboardPanel({
  initialMode = DEFAULT_BOARD.mode,
  initialDifficulty = DEFAULT_BOARD.difficulty,
  initialColumns = DEFAULT_BOARD.columns,
  compact = false,
  spacious = false,
  refreshKey = null,
}: LeaderboardPanelProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [columns, setColumns] = useState(initialColumns);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setDifficulty(initialDifficulty);
    setColumns(initialColumns);
  }, [initialMode, initialDifficulty, initialColumns]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      mode,
      difficulty,
      columns: String(columns),
    });
    fetch(`/api/leaderboard?${params.toString()}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the leaderboard.");
        return response.json() as Promise<{ entries: LeaderboardEntry[] }>;
      })
      .then((data) => {
        if (!cancelled) setEntries(data.entries);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the leaderboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, difficulty, columns, refreshKey]);

  return (
    <div className={`rounded-2xl border border-slate-700/60 bg-slate-900/60 text-left ${compact ? "p-2.5" : "p-3"}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-cyan-200">
          Leaderboard
        </h3>
        <p className="text-[10px] uppercase tracking-wider text-slate-500">
          {boardLabel(mode, difficulty, columns)}
        </p>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1">
        <select
          value={mode}
          onChange={(event) => setMode(event.target.value as Mode)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
          aria-label="Leaderboard mode"
        >
          <option value="arcade">Arcade</option>
          <option value="learn">Learn</option>
        </select>
        <select
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value as Difficulty)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
          aria-label="Leaderboard difficulty"
        >
          {DIFFICULTIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          value={columns}
          onChange={(event) => setColumns(Number(event.target.value))}
          className="rounded-lg border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
          aria-label="Leaderboard board"
        >
          <option value={COLUMNS}>Classic 5</option>
          <option value={WIDE_COLUMNS}>Wide 6</option>
        </select>
      </div>

      {loading ? <p className="mt-2 text-xs text-slate-400">Loading scores…</p> : null}
      {error ? <p className="mt-2 text-xs text-rose-300">{error}</p> : null}
      {!loading && !error && entries.length === 0 ? (
        <p className="mt-2 text-xs text-slate-400">No scores yet. Sign in and play to take the first spot.</p>
      ) : null}

      {entries.length > 0 ? (
        <ol
          className={`mt-2 space-y-1 overflow-y-auto text-xs ${
            spacious ? "max-h-[min(28rem,60vh)]" : "max-h-40"
          }`}
        >
          {entries.map((entry) => (
            <li
              key={`${entry.rank}-${entry.displayName}-${entry.score}`}
              className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-2 rounded-lg bg-slate-950/50 px-2 py-1"
            >
              <span className="text-slate-500">{entry.rank}</span>
              <span className="truncate text-slate-100">{entry.displayName}</span>
              <span className="text-right text-slate-300">
                {entry.score}
                <span className="ml-1 text-[10px] text-slate-500">L{entry.level}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
