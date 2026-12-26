"use client";

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export default function PauseOverlay({ onResume, onRestart, onMenu }: PauseOverlayProps) {
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Game paused"
    >
      <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
        <h2 className="font-display text-xl font-bold uppercase tracking-widest text-white">
          Paused
        </h2>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-300"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
          >
            Restart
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
