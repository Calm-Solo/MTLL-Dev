"use client";

import { type Mode } from "@/lib/word-qube/config";
import type { MessageKind } from "@/lib/word-qube/engine";

interface WordBufferProps {
  letters: string[];
  columns: number;
  mode: Mode;
  canSubmit: boolean;
  canDump: boolean;
  canAdvantage: boolean;
  hintsLeft: number;
  message: string | null;
  messageKind: MessageKind;
  onClear: () => void;
  onSubmit: () => void;
  onHint: () => void;
  onBackspace: () => void;
  onDump: () => void;
  onAdvantage: () => void;
}

const MESSAGE_COLORS: Record<MessageKind, string> = {
  good: "text-emerald-300",
  bad: "text-rose-300",
  info: "text-sky-300",
};

export default function WordBuffer({
  letters,
  columns,
  mode,
  canSubmit,
  canDump,
  canAdvantage,
  hintsLeft,
  message,
  messageKind,
  onClear,
  onSubmit,
  onHint,
  onBackspace,
  onDump,
  onAdvantage,
}: WordBufferProps) {
  const slots = Array.from({ length: columns }, (_, i) => letters[i] ?? "");
  const hasLetters = letters.length > 0;

  return (
    <div className="mt-3 w-full">
      <div className="flex items-center justify-center gap-1.5 sm:gap-2">
        {slots.map((ch, i) => (
          <div
            key={i}
            className={`flex h-11 items-center justify-center rounded-lg border text-lg font-bold sm:h-12 ${
              columns > 5 ? "w-8 sm:w-9" : "w-9 sm:w-10"
            } ${
              ch
                ? "border-cyan-400/70 bg-cyan-400/10 text-cyan-200"
                : "border-dashed border-slate-700 text-slate-600"
            }`}
          >
            {ch ? ch.toUpperCase() : ""}
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onBackspace}
          disabled={!hasLetters}
          className="rounded-lg border border-slate-600/70 bg-slate-800/80 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700 disabled:cursor-default disabled:opacity-40"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={!hasLetters}
          className="rounded-lg border border-slate-600/70 bg-slate-800/80 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700 disabled:cursor-default disabled:opacity-40"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className="rounded-lg bg-cyan-400 px-5 py-2 text-sm font-bold uppercase tracking-wider text-slate-950 shadow-[0_5px_0_rgba(8,145,178,0.9)] hover:bg-cyan-300 active:translate-y-[2px] disabled:cursor-default disabled:opacity-40"
        >
          Submit
        </button>
        <button
          type="button"
          onClick={onDump}
          disabled={!canDump}
          className="rounded-lg border border-slate-500/70 bg-slate-800/80 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700 disabled:cursor-default disabled:opacity-40"
        >
          Dump
        </button>
        <button
          type="button"
          onClick={onAdvantage}
          disabled={!canAdvantage}
          className="rounded-lg border border-emerald-400/50 bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-200 hover:bg-emerald-400/20 disabled:cursor-default disabled:opacity-40"
        >
          Advantage
        </button>
        {mode === "learn" ? (
          <button
            type="button"
            onClick={onHint}
            disabled={hintsLeft <= 0}
            className="rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-400/20 disabled:cursor-default disabled:opacity-40"
          >
            Hint ({hintsLeft})
          </button>
        ) : null}
      </div>

      <p
        className={`mt-2 min-h-[1.25rem] text-center text-sm font-medium ${
          messageKind ? MESSAGE_COLORS[messageKind] : "text-slate-400"
        }`}
        role="status"
        aria-live="polite"
      >
        {message ?? ""}
      </p>
    </div>
  );
}
