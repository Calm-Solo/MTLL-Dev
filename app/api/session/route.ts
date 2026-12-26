import { auth } from "@/lib/auth/server";
import { cleanDisplayName, ensurePlayer } from "@/lib/leaderboard/players";
import { getSignupStatus } from "@/lib/leaderboard/signup-cap";

export const dynamic = "force-dynamic";

export async function GET() {
  const [{ data: session }, signup] = await Promise.all([
    auth.getSession(),
    getSignupStatus(),
  ]);

  const user = session?.user;
  if (user?.id) {
    await ensurePlayer(
      user.id,
      cleanDisplayName(user.name, user.email?.split("@")[0] || "Player")
    );
  }

  return Response.json({
    user: user
      ? {
          id: user.id,
          name: cleanDisplayName(user.name, user.email?.split("@")[0] || "Player"),
          email: user.email,
        }
      : null,
    signupOpen: signup.open,
    signupCap: signup.cap,
  });
}
