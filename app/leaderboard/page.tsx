import SiteHeader from "@/components/word-qube/SiteHeader";
import LeaderboardPanel from "@/components/word-qube/LeaderboardPanel";
import { parseBoardParams } from "@/lib/leaderboard/boards";

export default function LeaderboardPage({
  searchParams,
}: {
  searchParams: { mode?: string; difficulty?: string; columns?: string };
}) {
  const params = new URLSearchParams();
  if (searchParams.mode) params.set("mode", searchParams.mode);
  if (searchParams.difficulty) params.set("difficulty", searchParams.difficulty);
  if (searchParams.columns) params.set("columns", searchParams.columns);
  const board = parseBoardParams(params);

  return (
    <main className="relative min-h-screen overflow-hidden text-slate-100">
      <div className="tech-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center px-3 py-3 sm:px-4 sm:py-6">
        <p className="mb-2 text-xs uppercase tracking-[0.25em] text-slate-500">
          McBride Tech Learning Lab · Prototype
        </p>
        <SiteHeader />
        <section className="w-full max-w-xl rounded-3xl border border-slate-700/70 bg-slate-900/75 p-3 shadow-2xl backdrop-blur sm:p-5">
          <h1 className="text-center font-display text-2xl font-bold tracking-[0.1em] text-white sm:text-3xl">
            Leaderboard
          </h1>
          <p className="mx-auto mt-2 max-w-md text-center text-xs text-slate-300 sm:text-sm">
            Top scores for each board. Sign in and play to post yours.
          </p>
          <div className="mt-4">
            <LeaderboardPanel
              spacious
              initialMode={board.mode}
              initialDifficulty={board.difficulty}
              initialColumns={board.columns}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
