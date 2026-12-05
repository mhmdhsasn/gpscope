// Fixed-window rate limit. Uses Upstash Redis when configured (shared across instances),
// otherwise falls back to per-instance memory (best effort).
import { env } from './http.js';

const mem = new Map<string, { n: number; reset: number }>();

async function redisIncr(key: string, windowSec: number): Promise<number | null> {
  const url = (env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL')).replace(/\/$/, '');
  const token = env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) return null;
  try {
    const r = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', key],
        ['EXPIRE', key, windowSec, 'NX'],
      ]),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as Array<{ result?: number }>;
    return typeof j[0]?.result === 'number' ? j[0].result : null;
  } catch {
    return null;
  }
}

/** Returns true when the call is allowed. */
export async function allow(key: string, limit: number, windowSec: number): Promise<boolean> {
  const bucket = Math.floor(Date.now() / (windowSec * 1000));
  const k = `gpscope:rl:${key}:${bucket}`;
  const n = await redisIncr(k, windowSec);
  if (n !== null) return n <= limit;

  const now = Date.now();
  const cur = mem.get(k);
  if (!cur || cur.reset < now) {
    if (mem.size > 5000) mem.clear();
    mem.set(k, { n: 1, reset: now + windowSec * 1000 });
    return true;
  }
  cur.n++;
  return cur.n <= limit;
}
