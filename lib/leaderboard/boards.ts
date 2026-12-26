import {
  COLUMNS,
  DIFFICULTIES,
  WIDE_COLUMNS,
  type Difficulty,
  type Mode,
} from "@/lib/word-qube/config";

export const BOARD_MODES: Mode[] = ["arcade", "learn"];
export const BOARD_COLUMNS = [COLUMNS, WIDE_COLUMNS] as const;
export const LEADERBOARD_LIMIT = 25;
export const DEFAULT_BOARD = {
  mode: "arcade" as Mode,
  difficulty: "normal" as Difficulty,
  columns: COLUMNS,
};

export function isMode(value: string | null): value is Mode {
  return value === "arcade" || value === "learn";
}

export function isDifficulty(value: string | null): value is Difficulty {
  return DIFFICULTIES.includes(value as Difficulty);
}

export function isBoardColumns(value: number): boolean {
  return value === COLUMNS || value === WIDE_COLUMNS;
}

export function parseBoardParams(searchParams: URLSearchParams) {
  const modeParam = searchParams.get("mode");
  const difficultyParam = searchParams.get("difficulty");
  const columnsParam = Number(searchParams.get("columns") ?? DEFAULT_BOARD.columns);

  return {
    mode: isMode(modeParam) ? modeParam : DEFAULT_BOARD.mode,
    difficulty: isDifficulty(difficultyParam) ? difficultyParam : DEFAULT_BOARD.difficulty,
    columns: isBoardColumns(columnsParam) ? columnsParam : DEFAULT_BOARD.columns,
  };
}

export function boardLabel(mode: Mode, difficulty: Difficulty, columns: number) {
  const modeLabel = mode === "learn" ? "Learn" : "Arcade";
  const difficultyLabel = difficulty[0].toUpperCase() + difficulty.slice(1);
  const boardLabelText = columns === WIDE_COLUMNS ? "Wide 6" : "Classic 5";
  return `${modeLabel} · ${difficultyLabel} · ${boardLabelText}`;
}

export function leaderboardHref(mode: Mode, difficulty: Difficulty, columns: number) {
  const params = new URLSearchParams({
    mode,
    difficulty,
    columns: String(columns),
  });
  return `/leaderboard?${params.toString()}`;
}
