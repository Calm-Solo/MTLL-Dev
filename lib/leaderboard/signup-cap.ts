import { pool } from "@/lib/db";

const SIGNUP_LOCK_KEY = 872314;

export async function getSignupCap() {
  const result = await pool.query<{ value: string }>(
    "select value from settings where key = 'signup_cap'"
  );
  const cap = Number(result.rows[0]?.value ?? "100");
  return Number.isFinite(cap) && cap >= 0 ? Math.floor(cap) : 100;
}

export async function getAccountCount() {
  const result = await pool.query<{ n: string }>(
    'select count(*)::text as n from neon_auth."user"'
  );
  return Number(result.rows[0]?.n ?? "0");
}

export async function getSignupStatus() {
  const [cap, count] = await Promise.all([getSignupCap(), getAccountCount()]);
  return {
    cap,
    count,
    open: count < cap,
  };
}

export async function withSignupLock<T>(fn: () => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [SIGNUP_LOCK_KEY]);
    return await fn();
  } finally {
    try {
      await client.query("select pg_advisory_unlock($1)", [SIGNUP_LOCK_KEY]);
    } finally {
      client.release();
    }
  }
}
