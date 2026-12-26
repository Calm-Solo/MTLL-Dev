import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { players } from "@/lib/db/schema";

export function cleanDisplayName(name: string | null | undefined, fallback: string) {
  const trimmed = (name ?? "").replace(/\s+/g, " ").trim();
  const source = trimmed || fallback;
  return source.slice(0, 24);
}

export async function ensurePlayer(userId: string, displayName: string) {
  const existing = await db.query.players.findFirst({
    where: eq(players.id, userId),
  });
  if (existing) {
    if (displayName && existing.displayName !== displayName) {
      await db
        .update(players)
        .set({ displayName })
        .where(eq(players.id, userId));
    }
    return;
  }

  await db.insert(players).values({
    id: userId,
    displayName,
  });
}
