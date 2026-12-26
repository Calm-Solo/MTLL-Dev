"use client";

import { MAX_INTEGRITY, START_INTEGRITY, type Mode } from "@/lib/word-qube/config";

interface StartScreenProps {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  bests: Record<Mode, number>;
  onStart: () => void;
}

export default function StartScreen({
  mode,
  onModeChange,
  bests,
  onStart,
}: StartScreenProps) {
  return (
    <div className="w-full text-center">
      <p className="font-display text-4xl font-bold tracking-[0.1em] text-white sm:text-5xl">
        WORD<span className="text-cyan-400">QUBE</span>
      </p>
      <p className="mx-auto mt-3 max-w-md text-sm text-slate-300 sm:text-base">
        Make a word from one letter row. Clear rows before they reach the platform edge.
      </p>

      <div
        className="mt-6 grid grid-cols-2 gap-2 rounded-2xl border border-slate-700/60 bg-slate-900/60 p-1.5"
        role="group"
        aria-label="Game mode"
      >
        <ModeButton
          active={mode === "arcade"}
          title="Arcade"
          note="Full speed. A wrong word breaks the combo."
          onClick={() => onModeChange("arcade")}
        />
        <ModeButton
          active={mode === "learn"}
          title="Learn"
          note="Slower rows, 3 hints per level, words read aloud."
          onClick={() => onModeChange("learn")}
        />
      </div>

      <ul className="mx-auto mt-5 max-w-sm space-y-1.5 text-left text-sm text-slate-300">
        <li>• Tap letters from one row to make a word. 3 letters or more.</li>
        <li>• Letters can be used in any order. Each cube once.</li>
        <li>• A word clears the row and slows the rows down.</li>
        <li>• Use all 5 cubes for a perfect clear: +1 shield.</li>
        <li>
          • A missed row costs one shield ({START_INTEGRITY} to start, {MAX_INTEGRITY} max).
        </li>
      </ul>

      <div className="mt-5 flex items-center justify-center gap-6 text-sm text-slate-400">
        <span>
          Arcade best: <strong className="text-slate-100">{bests.arcade}</strong>
        </span>
        <span>
          Learn best: <strong className="text-slate-100">{bests.learn}</strong>
        </span>
      </div>

      <button
        type="button"
        onClick={onStart}
        className="mt-6 w-full max-w-xs rounded-xl bg-cyan-400 px-6 py-3 font-display text-base font-bold uppercase tracking-widest text-slate-950 shadow-[0_8px_0_rgba(8,145,178,0.9)] transition hover:bg-cyan-300 active:translate-y-[2px]"
      >
        Start game
      </button>

      <p className="mt-3 text-xs text-slate-500">
        Tip: you can also type letters. Enter submits. Backspace undoes.
      </p>
    </div>
  );
}

function ModeButton({
  active,
  title,
  note,
  onClick,
}: {
  active: boolean;
  title: string;
  note: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl px-3 py-2.5 text-left transition ${
        active
          ? "bg-cyan-400/15 ring-1 ring-cyan-400/70"
          : "hover:bg-slate-800/70"
      }`}
    >
      <span
        className={`block font-display text-sm font-bold uppercase tracking-wider ${
          active ? "text-cyan-300" : "text-slate-200"
        }`}
      >
        {title}
      </span>
      <span className="mt-0.5 block text-xs leading-snug text-slate-400">{note}</span>
    </button>
  );
}
