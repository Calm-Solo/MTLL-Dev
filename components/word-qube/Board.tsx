"use client";

import type { Hint, Row, Selection } from "@/lib/word-qube/engine";
import type { FlashKind } from "@/lib/word-qube/engine";

interface BoardProps {
  board: (Row | null)[];
  selection: Selection | null;
  hint: Hint | null;
  flash?: FlashKind;
  disabled?: boolean;
  columns?: number;
  onSelect: (rowId: number, index: number) => void;
}

export default function Board({
  board,
  selection,
  hint,
  flash = null,
  disabled = false,
  columns = 5,
  onSelect,
}: BoardProps) {
  const rows = Math.max(board.length, 1);

  return (
    <div className="wq-stage py-2">
      <div
        className={`wq-board ${flash ? `wq-flash-${flash}` : ""}`}
        style={{
          ["--wq-rows" as string]: String(rows),
          ["--wq-cols" as string]: String(columns),
        }}
      >
        {board.map((row, rowIndex) => {
          if (!row) return null;

          const active = selection === null || selection.rowId === row.id;
          const selectedIndices =
            selection !== null && selection.rowId === row.id ? selection.indices : [];
          const translateY = `translateY(calc(${rows - 1 - rowIndex} * (var(--wq-cell) + var(--wq-gap))))`;

          return (
            <div
              key={row.id}
              className={`wq-row ${active ? "" : "opacity-50"}`}
              style={{ transform: translateY }}
            >
              {row.letters.map((letter, index) => {
                const kind = row.kinds[index] ?? "normal";
                const isSelected = selectedIndices.includes(index);
                const isHint =
                  hint !== null && hint.rowId === row.id && hint.indices.includes(index);
                const look = cubeLook(kind, isSelected);

                return (
                  <button
                    key={`${row.id}-${index}-${letter}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelect(row.id, index)}
                    aria-label={`${kind === "normal" ? "Letter" : `${kind} cube`} ${letter.toUpperCase()}${
                      isSelected ? ", selected" : ""
                    }`}
                    aria-pressed={isSelected}
                    className={`wq-cube border ${look} ${
                      isHint ? "ring-4 ring-amber-300/80" : ""
                    } ${row.advantageReady ? "ring-2 ring-emerald-300/70" : ""} ${
                      flash === "perfect" ? "wq-cube-pop" : flash === "good" ? "wq-cube-clear" : ""
                    } active:translate-y-[2px] disabled:cursor-default`}
                  >
                    {letter.toUpperCase()}
                  </button>
                );
              })}
              {row.advantageReady ? (
                <span className="wq-adv-badge" aria-hidden="true">
                  ADV
                </span>
              ) : null}
            </div>
          );
        })}
        <span className="wq-edge" aria-hidden="true" />
      </div>
    </div>
  );
}

function cubeLook(kind: Row["kinds"][number], isSelected: boolean): string {
  if (isSelected) {
    return "border-cyan-200 bg-cyan-400 text-slate-950 shadow-[0_6px_0_rgba(8,145,178,0.85)]";
  }
  if (kind === "advantage") {
    return "border-emerald-300/70 bg-emerald-500 text-slate-950 shadow-[0_6px_0_rgba(6,95,70,0.9)] hover:bg-emerald-400";
  }
  if (kind === "keep") {
    return "border-amber-200/40 bg-slate-950 text-amber-100 shadow-[0_6px_0_rgba(0,0,0,0.9)] hover:bg-slate-900";
  }
  return "border-slate-500/40 bg-slate-800/95 text-slate-100 shadow-[0_6px_0_rgba(2,6,23,0.85)] hover:bg-slate-700";
}
