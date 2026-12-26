"use client";

interface CubeLegendProps {
  showAdvantage: boolean;
  showKeep: boolean;
}

export default function CubeLegend({ showAdvantage, showKeep }: CubeLegendProps) {
  if (!showAdvantage && !showKeep) return null;

  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
      {showAdvantage ? (
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
          Advantage
        </span>
      ) : null}
      {showKeep ? (
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-950 ring-1 ring-amber-200/40" aria-hidden="true" />
          Keep
        </span>
      ) : null}
    </div>
  );
}
