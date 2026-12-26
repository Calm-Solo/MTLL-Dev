"use client";

import type { CoachKind } from "@/lib/word-qube/engine";

interface CoachOverlayProps {
  coach: Exclude<CoachKind, null>;
  onContinue: () => void;
}

const COPY: Record<Exclude<CoachKind, null>, { title: string; body: string }> = {
  advantage: {
    title: "Advantage cube",
    body: "Green cubes are Advantage cubes. Use one in a word, then press Advantage to clear the rest of that row.",
  },
  keep: {
    title: "Keep cube",
    body: "Dark cubes are Keep cubes. Leave them on the row. Using one costs a shield and breaks the combo.",
  },
};

export default function CoachOverlay({ coach, onContinue }: CoachOverlayProps) {
  const copy = COPY[coach];
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
        <h2 className="font-display text-xl font-bold uppercase tracking-widest text-white">
          {copy.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{copy.body}</p>
        <button
          type="button"
          onClick={onContinue}
          className="mt-4 w-full rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-300"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
