"use client";

import { BOARD_ROWS } from "@/lib/word-qube/config";
import type { Hint, Row, Selection } from "@/lib/word-qube/engine";

interface BoardProps {
  board: (Row | null)[];
  selection: Selection | null;
  hint: Hint | null;
  disabled?: boolean;
  onSelect: (rowId: number, index: number) => void;
}

export default function Board({
  board,
  selection,
  hint,
  disabled = false,
  onSelect,
}: BoardProps) {
  return (
    <div className="wq-stage py-3">
      <div className="wq-board">
        {board.map((row, rowIndex) => {
          if (!row) return null;

          const active = selection === null || selection.rowId === row.id;
          const selectedIndices =
            selection !== null && selection.rowId === row.id ? selection.indices : [];
          const translateY = `translateY(calc(${BOARD_ROWS - 1 - rowIndex} * (var(--wq-cell) + var(--wq-gap))))`;

          return (
            <div
              key={row.id}
              className={`wq-row ${active ? "" : "opacity-50"}`}
              style={{ transform: translateY }}
            >
              {row.letters.map((letter, index) => {
                const isSelected = selectedIndices.includes(index);
                const isHint =
                  hint !== null && hint.rowId === row.id && hint.indices.includes(index);
                const look = isSelected
                  ? "border-cyan-200 bg-cyan-400 text-slate-950 shadow-[0_6px_0_rgba(8,145,178,0.85)]"
                  : "border-slate-500/40 bg-slate-800/95 text-slate-100 shadow-[0_6px_0_rgba(2,6,23,0.85)] hover:bg-slate-700";

                return (
                  <button
                    key={`${row.id}-${index}-${letter}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelect(row.id, index)}
                    aria-label={`Letter ${letter.toUpperCase()}${isSelected ? ", selected" : ""}`}
                    aria-pressed={isSelected}
                    className={`wq-cube border ${look} ${
                      isHint ? "ring-4 ring-amber-300/80" : ""
                    } active:translate-y-[2px] disabled:cursor-default`}
                  >
                    {letter.toUpperCase()}
                  </button>
                );
              })}
            </div>
          );
        })}
        <span className="wq-edge" aria-hidden="true" />
      </div>
    </div>
  );
}
