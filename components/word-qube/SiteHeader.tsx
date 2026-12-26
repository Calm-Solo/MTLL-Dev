"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteHeader() {
  const pathname = usePathname();
  const onLeaderboard = pathname.startsWith("/leaderboard");

  return (
    <header className="mb-3 flex w-full max-w-xl items-center justify-between gap-3">
      <Link
        href="/"
        className="font-display text-sm font-bold tracking-[0.12em] text-white sm:text-base"
      >
        WORD<span className="text-cyan-400">QUBE</span>
      </Link>
      <nav className="flex items-center gap-2" aria-label="Site">
        <Link
          href="/"
          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wider ${
            onLeaderboard
              ? "text-slate-300 hover:bg-slate-800"
              : "bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-400/50"
          }`}
        >
          Play
        </Link>
        <Link
          href="/leaderboard"
          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wider ${
            onLeaderboard
              ? "bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-400/50"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          Leaderboard
        </Link>
      </nav>
    </header>
  );
}
