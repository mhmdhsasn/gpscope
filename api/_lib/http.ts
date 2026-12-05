// Small shared helpers for the push API routes (files starting with "_" are not routes on Vercel).
declare const process: { env: Record<string, string | undefined> } | undefined;

export interface Req {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}
export interface Res {
  status: (code: number) => Res;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
  end: (chunk?: string) => void;
}

export function env(name: string): string {
  return (process?.env?.[name] ?? '').trim();
}

export function header(req: Req, name: string): string {
  const v = req.headers?.[name.toLowerCase()];
  return (Array.isArray(v) ? v[0] : v) ?? '';
}

export function readJson<T>(req: Req): T | null {
  const b = req.body;
  if (b && typeof b === 'object') return b as T;
  if (typeof b === 'string') {
    try {
      return JSON.parse(b) as T;
    } catch {
      return null;
    }
  }
  return null;
}

export function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function bearer(req: Req): string {
  const h = header(req, 'authorization');
  return h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : '';
}

export function send(res: Res, code: number, body: unknown): void {
  res.status(code);
  res.setHeader('Cache-Control', 'no-store');
  res.json(body);
}
