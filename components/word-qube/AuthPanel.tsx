"use client";

import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

interface AuthPanelProps {
  user: SessionUser | null;
  signupOpen: boolean;
  onAuthChange: () => Promise<void> | void;
}

export default function AuthPanel({ user, signupOpen, onAuthChange }: AuthPanelProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"sign-in" | "sign-up">(signupOpen ? "sign-up" : "sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSignOut = async () => {
    setPending(true);
    setError(null);
    try {
      await authClient.signOut();
      await onAuthChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign out.");
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (mode === "sign-up") {
        if (!signupOpen) {
          setError("Sign-ups are closed.");
          return;
        }
        await authClient.signUp.email({
          name: name.trim() || email.split("@")[0] || "Player",
          email: email.trim(),
          password,
        });
      } else {
        await authClient.signIn.email({
          email: email.trim(),
          password,
        });
      }
      setPassword("");
      setOpen(false);
      await onAuthChange();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not sign in.";
      setError(/closed/i.test(message) ? "Sign-ups are closed." : message);
    } finally {
      setPending(false);
    }
  };

  if (user) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/60 bg-slate-900/60 px-3 py-2 text-left">
        <p className="text-xs text-slate-300">
          Signed in as <strong className="text-slate-100">{user.name}</strong>
        </p>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={pending}
          className="rounded-lg border border-slate-600 px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          Sign out
        </button>
        {error ? <p className="w-full text-xs text-rose-300">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-3 text-left">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-300">Play as a guest, or sign in to post scores.</p>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="rounded-lg bg-cyan-400/15 px-2 py-1 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/50"
        >
          {open ? "Close" : "Sign in"}
        </button>
      </div>

      {open ? (
        <form onSubmit={handleSubmit} className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("sign-in")}
              className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${
                mode === "sign-in" ? "bg-cyan-400/15 text-cyan-200" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setMode("sign-up")}
              className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${
                mode === "sign-up" ? "bg-cyan-400/15 text-cyan-200" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Sign up
            </button>
          </div>

          {mode === "sign-up" && !signupOpen ? (
            <p className="text-xs text-amber-200">Sign-ups are closed.</p>
          ) : null}

          {mode === "sign-up" ? (
            <label className="block text-xs text-slate-400">
              Display name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={24}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                autoComplete="nickname"
              />
            </label>
          ) : null}

          <label className="block text-xs text-slate-400">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
              autoComplete="email"
            />
          </label>

          <label className="block text-xs text-slate-400">
            Password
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
              autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            />
          </label>

          {error ? <p className="text-xs text-rose-300">{error}</p> : null}

          <button
            type="submit"
            disabled={pending || (mode === "sign-up" && !signupOpen)}
            className="w-full rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 disabled:opacity-50"
          >
            {pending ? "Please wait…" : mode === "sign-up" ? "Create account" : "Sign in"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
