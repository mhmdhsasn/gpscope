// Subscription store on Upstash Redis (Vercel Marketplace), via its REST API. No extra dependency.
import { env } from './http.js';

export interface PushPrefs {
  daily: boolean;
  updates: boolean;
}

export interface StoredSub {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  prefs: PushPrefs;
  createdAt: number;
  updatedAt: number;
}

const HASH = 'gpscope:push:subs';

function conn(): { url: string; token: string } | null {
  const url = env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL');
  const token = env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export function storeConfigured(): boolean {
  return conn() !== null;
}

async function cmd(args: Array<string | number>): Promise<unknown> {
  const c = conn();
  if (!c) throw new Error('STORE_NOT_CONFIGURED');
  const r = await fetch(c.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const j = (await r.json()) as { result?: unknown; error?: string };
  if (!r.ok || j.error) throw new Error(`STORE_ERROR ${j.error ?? r.status}`);
  return j.result;
}

export async function keyFor(endpoint: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function saveSub(sub: StoredSub): Promise<void> {
  const key = await keyFor(sub.subscription.endpoint);
  const old = (await cmd(['HGET', HASH, key])) as string | null;
  if (old) {
    try {
      sub.createdAt = (JSON.parse(old) as StoredSub).createdAt || sub.createdAt;
    } catch {
      // keep new createdAt
    }
  }
  await cmd(['HSET', HASH, key, JSON.stringify(sub)]);
}

export async function removeSub(endpoint: string): Promise<void> {
  await cmd(['HDEL', HASH, await keyFor(endpoint)]);
}

export async function listSubs(): Promise<StoredSub[]> {
  const flat = (await cmd(['HGETALL', HASH])) as string[] | null;
  const out: StoredSub[] = [];
  if (!flat) return out;
  for (let i = 1; i < flat.length; i += 2) {
    try {
      out.push(JSON.parse(flat[i]) as StoredSub);
    } catch {
      // skip corrupt row
    }
  }
  return out;
}
