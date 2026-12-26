import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { players, scores } from "@/lib/db/schema";
import { LEADERBOARD_LIMIT, parseBoardParams } from "@/lib/leaderboard/boards";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const board = parseBoardParams(new URL(request.url).searchParams);

  const rows = await db
    .select({
      displayName: players.displayName,
      score: scores.bestScore,
      level: scores.level,
      updatedAt: scores.updatedAt,
    })
    .from(scores)
    .innerJoin(players, eq(scores.playerId, players.id))
    .where(
      and(
        eq(scores.mode, board.mode),
        eq(scores.difficulty, board.difficulty),
        eq(scores.columns, board.columns)
      )
    )
    .orderBy(desc(scores.bestScore), scores.updatedAt)
    .limit(LEADERBOARD_LIMIT);

  return Response.json({
    board,
    entries: rows.map((row, index) => ({
      rank: index + 1,
      displayName: row.displayName,
      score: row.score,
      level: row.level,
    })),
  });
}
