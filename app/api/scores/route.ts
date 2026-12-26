import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { players, scores } from "@/lib/db/schema";
import { cleanDisplayName, ensurePlayer } from "@/lib/leaderboard/players";
import { parseScorePayload } from "@/lib/leaderboard/validate-score";

export const dynamic = "force-dynamic";

const MIN_POST_INTERVAL_MS = 5000;

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user?.id) {
    return Response.json({ error: "Sign in to post a score." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Score payload is required." }, { status: 400 });
  }

  const payload = parseScorePayload(body);
  if ("error" in payload) {
    return Response.json({ error: payload.error }, { status: 400 });
  }

  const displayName = cleanDisplayName(user.name, user.email?.split("@")[0] || "Player");
  await ensurePlayer(user.id, displayName);

  const player = await db.query.players.findFirst({
    where: eq(players.id, user.id),
  });
  const lastPosted = player?.lastScoreAt?.getTime() ?? 0;
  if (Date.now() - lastPosted < MIN_POST_INTERVAL_MS) {
    return Response.json({ error: "Please wait before posting another score." }, { status: 429 });
  }

  const existing = await db.query.scores.findFirst({
    where: and(
      eq(scores.playerId, user.id),
      eq(scores.mode, payload.mode),
      eq(scores.difficulty, payload.difficulty),
      eq(scores.columns, payload.columns)
    ),
  });

  const nextBest = Math.max(existing?.bestScore ?? 0, payload.score);
  const nextLevel =
    !existing || payload.score >= existing.bestScore ? payload.level : existing.level;

  if (existing) {
    await db
      .update(scores)
      .set({
        bestScore: nextBest,
        level: nextLevel,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(scores.playerId, user.id),
          eq(scores.mode, payload.mode),
          eq(scores.difficulty, payload.difficulty),
          eq(scores.columns, payload.columns)
        )
      );
  } else {
    await db.insert(scores).values({
      playerId: user.id,
      mode: payload.mode,
      difficulty: payload.difficulty,
      columns: payload.columns,
      bestScore: payload.score,
      level: payload.level,
    });
  }

  await db
    .update(players)
    .set({ lastScoreAt: new Date(), displayName })
    .where(eq(players.id, user.id));

  return Response.json({
    saved: payload.score >= (existing?.bestScore ?? 0),
    bestScore: nextBest,
    level: nextLevel,
  });
}
