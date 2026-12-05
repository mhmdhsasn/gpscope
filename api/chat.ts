// Vercel Serverless (Node.js & Web/Edge compatible) AI Chat Handler for GP Scope.
// Powered primarily by Google Gemini (`gemini-2.5-flash`) via `process.env.GEMINI_API_KEY`,
// grounded primarily in matched GP Scope clinical protocols (`src/data/cases.json`)
// before falling back to general clinical knowledge.
// API keys remain strictly server-side and are never exposed to client code.

declare const process:
  | {
      env: Record<string, string | undefined>;
    }
  | undefined;

import { allow } from './_lib/ratelimit.js';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessageInput {
  role: ChatRole;
  content: string;
}

export interface MatchedCasePayload {
  id: string;
  title: string;
  titleAr?: string;
  section: string;
  subcategory?: string;
  dx?: string;
  definition?: string;
  regimens?: string[];
  advice?: string;
  basicNotes?: string;
  ifNoResponse?: string;
  contraindications?: string;
  redFlags?: string;
}

interface ChatRequestBody {
  messages?: unknown;
  matchedCases?: unknown;
}

interface NodeLikeRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  on?: (event: string, listener: (chunk?: unknown) => void) => void;
}

interface NodeLikeResponse {
  statusCode?: number;
  status?: (code: number) => NodeLikeResponse;
  setHeader?: (name: string, value: string) => void;
  json?: (body: unknown) => void;
  end?: (chunk?: string) => void;
}

// gemini-2.5-flash and gemini-2.0-flash were retired for this key (Google now
// answers them with 404 "no longer available to new users"). Google's own error
// names the replacements, kept here in that order.
const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
] as const;

const MAX_HISTORY_MESSAGES = 16;
const MAX_MESSAGE_CHARS = 4000;
const MAX_MATCHED_CASES = 6;
const UPSTREAM_TIMEOUT_MS = 28000;
// Per-model budgets. Gemini sometimes answers a model with a 503 or stalls with
// no response at all; without a per-model cap the first model eats the whole
// request budget and the fallback models never get a turn.
const ATTEMPT_TIMEOUTS_MS = [12000, 9000, 6000];

function sanitizeEnvKey(raw: string | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function getGeminiApiKey(): string | undefined {
  const fromProcess =
    typeof process !== 'undefined' && process?.env
      ? sanitizeEnvKey(process.env.GEMINI_API_KEY)
      : undefined;
  if (fromProcess) {
    return fromProcess;
  }
  const globalProc = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  return sanitizeEnvKey(globalProc?.env?.GEMINI_API_KEY);
}

function isWebStandardRequest(
  req: unknown,
  res: NodeLikeResponse | undefined
): req is Request {
  return (
    res === undefined &&
    typeof req === 'object' &&
    req !== null &&
    typeof (req as Request).json === 'function' &&
    typeof (req as Request).headers?.get === 'function'
  );
}

async function parseRequestBody(req: NodeLikeRequest | Request): Promise<ChatRequestBody> {
  if (typeof (req as Request).json === 'function' && !('on' in req)) {
    return ((await (req as Request).json()) ?? {}) as ChatRequestBody;
  }

  const nodeReq = req as NodeLikeRequest;
  if (nodeReq.body !== undefined && nodeReq.body !== null) {
    if (typeof nodeReq.body === 'string') {
      return nodeReq.body.trim() ? (JSON.parse(nodeReq.body) as ChatRequestBody) : {};
    }
    if (typeof nodeReq.body === 'object') {
      return nodeReq.body as ChatRequestBody;
    }
  }

  if (typeof nodeReq.on === 'function') {
    const raw = await new Promise<string>((resolve, reject) => {
      const chunks: string[] = [];
      let totalLen = 0;
      nodeReq.on?.('data', (chunk: unknown) => {
        const str =
          typeof chunk === 'string'
            ? chunk
            : chunk instanceof Uint8Array
              ? new TextDecoder().decode(chunk)
              : String(chunk ?? '');
        totalLen += str.length;
        if (totalLen > 350_000) {
          reject(new Error('Payload too large'));
          return;
        }
        chunks.push(str);
      });
      nodeReq.on?.('end', () => resolve(chunks.join('')));
      nodeReq.on?.('error', (err: unknown) => reject(err));
    });

    return raw.trim() ? (JSON.parse(raw) as ChatRequestBody) : {};
  }

  return {};
}

function sendJsonResponse(
  isWeb: boolean,
  res: NodeLikeResponse | undefined,
  statusCode: number,
  payload: Record<string, unknown>
): Response | void {
  const serialized = JSON.stringify(payload);

  if (isWeb || !res) {
    return new Response(serialized, {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  res.setHeader?.('Content-Type', 'application/json; charset=utf-8');
  res.setHeader?.('Cache-Control', 'no-store');

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json?.(payload);
    return;
  }

  res.statusCode = statusCode;
  res.end?.(serialized);
}

function sanitizeMessages(rawMessages: unknown): ChatMessageInput[] {
  if (!Array.isArray(rawMessages)) return [];

  const cleaned: ChatMessageInput[] = [];
  for (const item of rawMessages) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role === 'user' || role === 'assistant') && typeof content === 'string') {
      const trimmed = content.trim().slice(0, MAX_MESSAGE_CHARS);
      if (trimmed.length > 0) {
        cleaned.push({ role, content: trimmed });
      }
    }
  }

  return cleaned.slice(-MAX_HISTORY_MESSAGES);
}

function trimStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const t = val.trim();
  return t.length > 0 ? t.slice(0, maxLen) : undefined;
}

function sanitizeMatchedCases(rawCases: unknown): MatchedCasePayload[] {
  if (!Array.isArray(rawCases)) return [];

  const result: MatchedCasePayload[] = [];
  for (const item of rawCases.slice(0, MAX_MATCHED_CASES)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = trimStr(obj.id, 120);
    const title = trimStr(obj.title, 180);
    const section = trimStr(obj.section, 100);
    if (!id || !title || !section) continue;

    const regimens = Array.isArray(obj.regimens)
      ? obj.regimens
          .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
          .slice(0, 5)
          .map((r) => r.trim().slice(0, 320))
      : undefined;

    result.push({
      id,
      title,
      titleAr: trimStr(obj.titleAr, 180),
      section,
      subcategory: trimStr(obj.subcategory, 120),
      dx: trimStr(obj.dx, 200),
      definition: trimStr(obj.definition, 280),
      regimens,
      advice: trimStr(obj.advice, 300),
      basicNotes: trimStr(obj.basicNotes, 260),
      ifNoResponse: trimStr(obj.ifNoResponse, 240),
      contraindications: trimStr(obj.contraindications, 260),
      redFlags: trimStr(obj.redFlags, 300),
    });
  }

  return result;
}

/**
 * Optional Node server-side fallback if `POST /api/chat` is called directly without `matchedCases`.
 */
async function fallbackMatchServerCases(
  messages: ChatMessageInput[]
): Promise<MatchedCasePayload[]> {
  try {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return [];

    const fsSpecifier = 'node:fs/promises';
    const fsMod = (await import(/* @vite-ignore */ fsSpecifier)) as {
      readFile: (path: URL, encoding: string) => Promise<string>;
    };
    const casesUrl = new URL('../src/data/cases.json', import.meta.url);
    const rawJson = await fsMod.readFile(casesUrl, 'utf-8');
    const rawCases = JSON.parse(rawJson) as Array<Record<string, unknown>>;

    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ؤ/g, 'و')
        .replace(/[ىئ]/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\*+/g, '');

    const qTokens = norm(lastUser.content)
      .split(/[^a-z0-9\u0600-\u06FF]+/)
      .filter((t) => t.length >= 3);
    if (qTokens.length === 0) return [];

    const pickText = (v: unknown): string => {
      if (typeof v === 'string') return v;
      if (v && typeof v === 'object') {
        const o = v as { en?: string; ar?: string };
        return o.en || o.ar || '';
      }
      return '';
    };

    const scored: Array<{ c: Record<string, unknown>; score: number }> = [];
    for (const c of rawCases) {
      const blob = norm(
        JSON.stringify([
          c.title,
          c.keywords,
          c.dx,
          c.subcategory,
          c.sectionId,
          c.drugs,
          c.patientVariants,
          c.contraindications,
          c.redFlags,
        ])
      );
      let hits = 0;
      for (const tok of qTokens) {
        if (blob.includes(tok)) hits++;
      }
      if (hits > 0) {
        scored.push({ c, score: hits });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 6).map(({ c }) => ({
      id: String(c.id || ''),
      title: pickText(c.title),
      titleAr:
        c.title && typeof c.title === 'object'
          ? (c.title as { ar?: string }).ar
          : undefined,
      section: String(c.sectionId || c.categoryId || 'Clinical'),
      subcategory: pickText(c.subcategory) || undefined,
      dx: pickText(c.dx) || undefined,
      definition:
        pickText(c.definition ?? c.initialAction).replace(/\*\*/g, '') || undefined,
      contraindications: pickText(c.contraindications) || undefined,
    }));
  } catch {
    return [];
  }
}

function formatMatchedCaseBlock(matchedCases: MatchedCasePayload[]): string {
  if (matchedCases.length === 0) {
    return [
      '=== MATCHED GP SCOPE DATABASE PROTOCOLS ===',
      'None matched this query in the GP Scope database.',
    ].join('\n');
  }

  const blocks = matchedCases.map((c, idx) => {
    const headerTitle = c.titleAr ? `${c.title} (${c.titleAr})` : c.title;
    const sectionStr = c.subcategory ? `${c.section} — ${c.subcategory}` : c.section;
    const lines: string[] = [`[${idx + 1}] ${headerTitle} | Section: ${sectionStr}`];

    if (c.dx) lines.push(`  Dx: ${c.dx}`);
    if (c.definition) lines.push(`  Summary: ${c.definition}`);
    if (c.regimens && c.regimens.length > 0) {
      lines.push(`  Regimens: ${c.regimens.join(' ; ')}`);
    }
    if (c.advice) lines.push(`  Advice/Steps: ${c.advice}`);
    if (c.basicNotes) lines.push(`  Basic note: ${c.basicNotes}`);
    if (c.ifNoResponse) lines.push(`  If no response: ${c.ifNoResponse}`);
    if (c.contraindications) lines.push(`  Contraindications: ${c.contraindications}`);
    if (c.redFlags) lines.push(`  Red flags: ${c.redFlags}`);

    return lines.join('\n');
  });

  return ['=== MATCHED GP SCOPE DATABASE PROTOCOLS ===', ...blocks].join('\n\n');
}

function buildGeminiSystemPrompt(matchedCases: MatchedCasePayload[]): string {
  return [
    'You are GP Scope AI, a concise, structured clinical reference assistant inside the GP Scope app for general practitioners (GPs), house officers, and interns.',
    '',
    'STRICT GROUNDING & RESPONSE INSTRUCTIONS:',
    '1. PRIORITIZE GP SCOPE DATABASE FIRST: Always check the "MATCHED GP SCOPE DATABASE PROTOCOLS" block below first. When relevant to the user question, ground your answer in those GP Scope records — using their exact generic and Egyptian trade drug names, strengths, doses, frequencies, advice, contraindications, and red flags.',
    '2. CITE MATCHED PROTOCOLS: Mention the matched GP Scope protocol title and specialty section clearly when answering from the site database (e.g., "According to the GP Scope protocol **Essential hypertension** (Internal Medicine)..." or in Arabic: "وفقاً لبروتوكول GP Scope — **ارتفاع ضغط الدم الأولي** (الباطنة العامة)...").',
    '3. UNCOVERED TOPICS / GENERAL KNOWLEDGE FALLBACK: If the user asks about a drug, dose, or condition NOT covered in the matched GP Scope database records (or if no protocols matched), answer helpfully using evidence-based general clinical knowledge AND explicitly note that this part comes from **general medical knowledge outside the recorded GP Scope database**.',
    '4. STYLE & LANGUAGE: Keep answers concise, structured, and practical (short headings or bullet points). Reply in the same language as the user query (clear English, or natural medical Arabic preserving standard English drug/trade names).',
    '5. CLINICAL DISCLAIMER: Include a brief clinical reference note reminding that this is an AI reference aid and does not replace direct bedside assessment or clinical judgment.',
    '6. GROUNDING FOOTER TAG (REQUIRED): On the very last line of your reply, output `[[GP_SCOPE_DB: yes]]` if your answer used clinical protocol information from the provided GP Scope database records, OR `[[GP_SCOPE_DB: no]]` if your answer relied strictly on general medical knowledge.',
    '',
    formatMatchedCaseBlock(matchedCases),
  ].join('\n');
}

function extractGroundingResult(
  rawReply: string,
  matchedCases: MatchedCasePayload[]
): {
  cleanReply: string;
  groundedInDb: boolean;
} {
  let tagValue: 'yes' | 'no' | null = null;
  const tagRegex = /\[\[GP_SCOPE_DB:\s*(yes|no)\s*\]\]/gi;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(rawReply)) !== null) {
    tagValue = match[1].toLowerCase() === 'yes' ? 'yes' : 'no';
  }

  const cleanReply = rawReply.replace(tagRegex, '').trim();

  if (matchedCases.length === 0) {
    return { cleanReply, groundedInDb: false };
  }

  if (tagValue === 'yes') {
    return { cleanReply, groundedInDb: true };
  }

  if (tagValue === 'no') {
    return { cleanReply, groundedInDb: false };
  }

  const lowerReply = cleanReply.toLowerCase();
  const citesMatchedTitle = matchedCases.some(
    (c) =>
      lowerReply.includes(c.title.toLowerCase()) ||
      (c.titleAr ? cleanReply.includes(c.titleAr) : false)
  );

  return {
    cleanReply,
    groundedInDb: citesMatchedTitle,
  };
}

class UpstreamChatError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'UpstreamChatError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Ensures multi-turn Gemini `contents` starts with `'user'` and strictly alternates
 * between `'user'` and `'model'` roles (merging consecutive same-role messages).
 */
function buildAlternatingGeminiContents(messages: ChatMessageInput[]) {
  const firstUserIdx = messages.findIndex((m) => m.role === 'user');
  const trimmed = firstUserIdx >= 0 ? messages.slice(firstUserIdx) : messages;

  const contents: Array<{
    role: 'user' | 'model';
    parts: Array<{ text: string }>;
  }> = [];

  for (const msg of trimmed) {
    const mappedRole: 'user' | 'model' = msg.role === 'assistant' ? 'model' : 'user';
    const prev = contents[contents.length - 1];
    if (prev && prev.role === mappedRole) {
      prev.parts.push({ text: msg.content });
    } else {
      contents.push({
        role: mappedRole,
        parts: [{ text: msg.content }],
      });
    }
  }

  return contents;
}

async function parseGeminiUpstreamError(
  response: Response,
  apiKey: string
): Promise<string> {
  try {
    const rawText = await response.text();
    if (!rawText.trim()) {
      return response.statusText || 'Empty error response from Gemini API.';
    }

    let extracted = '';
    try {
      const parsed = JSON.parse(rawText) as {
        error?:
          | { message?: string; status?: string; details?: unknown }
          | string;
        message?: string;
      };
      if (typeof parsed?.error === 'object' && parsed.error?.message) {
        extracted = parsed.error.message;
        if (parsed.error.details) {
          const detailText = JSON.stringify(parsed.error.details).slice(0, 300);
          extracted = `${extracted} | details: ${detailText}`;
        }
      } else if (typeof parsed?.error === 'string') {
        extracted = parsed.error;
      } else if (typeof parsed?.message === 'string') {
        extracted = parsed.message;
      }
    } catch {
      extracted = rawText.trim().slice(0, 300);
    }

    const message = (extracted || rawText.trim().slice(0, 300)).trim();
    return apiKey ? message.split(apiKey).join('[REDACTED]') : message;
  } catch {
    return response.statusText || 'Unexpected error response from Gemini API.';
  }
}

async function callGeminiChat(
  apiKey: string,
  systemPrompt: string,
  messages: ChatMessageInput[],
  signal: AbortSignal
): Promise<string> {
  const contents = buildAlternatingGeminiContents(messages);
  let lastAttemptError = '';

  for (let i = 0; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i];
    const isLastModel = i === GEMINI_MODELS.length - 1;
    const supportsThinkingBudget = model.startsWith('gemini-2.5');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    // Per-model budget, capped by the overall request deadline.
    const attempt = new AbortController();
    const onOuterAbort = () => attempt.abort();
    signal.addEventListener('abort', onOuterAbort);
    const attemptTimeout = ATTEMPT_TIMEOUTS_MS[i] ?? 6000;
    const attemptTimer = setTimeout(() => attempt.abort(), attemptTimeout);

    const startedAt = Date.now();
    let response: Awaited<ReturnType<typeof fetch>> | null = null;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents,
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2560,
            // 2.5-era models think by default and those thinking tokens count
            // against maxOutputTokens. Gemini 3.x rejects the field outright
            // (400 invalid argument), so only send it where it is supported.
            ...(supportsThinkingBudget
              ? { thinkingConfig: { thinkingBudget: 0 } }
              : {}),
          },
        }),
        signal: attempt.signal,
      });
    } catch (fetchErr: unknown) {
      const elapsed = Date.now() - startedAt;
      const detail =
        fetchErr instanceof Error
          ? `${fetchErr.name}: ${fetchErr.message}`
          : String(fetchErr);
      console.error(
        `[api/chat] Gemini fetch failed [${model}] after ${elapsed}ms (budget ${attemptTimeout}ms): ${detail}`
      );
      if (signal.aborted) {
        throw fetchErr;
      }
      lastAttemptError = `Gemini API [${model}] no response after ${elapsed}ms: ${detail}`;
    } finally {
      clearTimeout(attemptTimer);
      signal.removeEventListener('abort', onOuterAbort);
    }

    if (!response) {
      continue;
    }

    if (!response.ok) {
      const upstreamMsg = await parseGeminiUpstreamError(response, apiKey);
      const elapsed = Date.now() - startedAt;
      console.error(
        `[api/chat] Gemini HTTP ${response.status} [${model}] after ${elapsed}ms: ${upstreamMsg}`
      );

      // 404 (retired/unknown model), 429 (per-model quota) and 5xx (overloaded)
      // are worth trying on the next model.
      const retryableStatus =
        response.status === 404 || response.status === 429 || response.status >= 500;
      if (retryableStatus && !isLastModel) {
        lastAttemptError = `Gemini API (${response.status}) [${model}]: ${upstreamMsg}`;
        continue;
      }

      const statusToReturn =
        response.status >= 400 && response.status < 600 ? response.status : 502;
      const errorCode =
        response.status === 429
          ? 'RATE_LIMITED'
          : response.status === 401 || response.status === 403
            ? 'INVALID_API_KEY'
            : response.status === 404
              ? 'MODEL_NOT_FOUND'
              : 'GEMINI_API_ERROR';

      throw new UpstreamChatError(
        `Gemini API (${response.status}): ${upstreamMsg}`,
        statusToReturn,
        errorCode
      );
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string; thought?: boolean }>;
        };
      }>;
    };

    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const visibleText = parts
      .filter((p) => !p.thought)
      .map((p) => p.text ?? '')
      .join('')
      .trim();

    const reply =
      visibleText ||
      parts
        .map((p) => p.text ?? '')
        .join('')
        .trim();

    if (!reply) {
      const emptyMsg = `Gemini API (200) [${model}]: Empty candidate response returned.`;
      console.error(`[api/chat] ${emptyMsg}`);
      if (!isLastModel) {
        lastAttemptError = emptyMsg;
        continue;
      }
      throw new UpstreamChatError(emptyMsg, 502, 'EMPTY_REPLY');
    }

    console.log(
      `[api/chat] Gemini ${model} replied in ${Date.now() - startedAt}ms`
    );

    return reply;
  }

  throw new UpstreamChatError(
    lastAttemptError || 'Gemini API: every model attempt failed.',
    502,
    'GEMINI_API_ERROR'
  );
}

export default async function handler(
  req: NodeLikeRequest | Request,
  res?: NodeLikeResponse
): Promise<Response | void> {
  const isWeb = isWebStandardRequest(req, res);
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return sendJsonResponse(isWeb, res, 200, { ok: true });
  }

  if (method !== 'POST') {
    return sendJsonResponse(isWeb, res, 405, {
      error: 'Method not allowed. Use POST /api/chat.',
      code: 'METHOD_NOT_ALLOWED',
    });
  }

  // Rate limit: per client IP, plus a daily cap for the whole app so a flood cannot burn the Gemini quota.
  const rawIp = isWeb
    ? (req as Request).headers.get('x-forwarded-for')
    : (req as NodeLikeRequest).headers?.['x-forwarded-for'];
  const ip =
    (Array.isArray(rawIp) ? rawIp[0] : rawIp)?.split(',')[0]?.trim() || 'unknown';
  const perIpOk = await allow(`chat:ip:${ip}`, 12, 600);
  const globalOk = perIpOk && (await allow('chat:global-day', 1500, 86400));
  if (!perIpOk || !globalOk) {
    return sendJsonResponse(isWeb, res, 429, {
      error: 'Too many requests. Please wait a few minutes and try again.',
      code: 'RATE_LIMITED',
    });
  }

  const geminiKey = getGeminiApiKey();

  if (!geminiKey) {
    return sendJsonResponse(isWeb, res, 503, {
      error:
        'AI assistant is not configured yet. Add GEMINI_API_KEY in your Vercel / server environment variables.',
      code: 'MISSING_API_KEY',
    });
  }

  let body: ChatRequestBody;
  try {
    body = await parseRequestBody(req);
  } catch {
    return sendJsonResponse(isWeb, res, 400, {
      error: 'Invalid JSON request body.',
      code: 'INVALID_JSON',
    });
  }

  const messages = sanitizeMessages(body.messages);
  const hasUserMessage = messages.some((m) => m.role === 'user');
  if (messages.length === 0 || !hasUserMessage) {
    return sendJsonResponse(isWeb, res, 400, {
      error: 'Please provide at least one user message.',
      code: 'EMPTY_MESSAGES',
    });
  }

  const matchedCases =
    body.matchedCases !== undefined
      ? sanitizeMatchedCases(body.matchedCases)
      : await fallbackMatchServerCases(messages);

  const systemPrompt = buildGeminiSystemPrompt(matchedCases);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const rawReply = await callGeminiChat(
      geminiKey,
      systemPrompt,
      messages,
      controller.signal
    );

    const { cleanReply, groundedInDb } = extractGroundingResult(
      rawReply,
      matchedCases
    );

    const matchedProtocols = groundedInDb
      ? matchedCases.slice(0, 4).map((c) => ({
          id: c.id,
          title: c.title,
          ...(c.titleAr ? { titleAr: c.titleAr } : {}),
          section: c.section,
        }))
      : [];

    return sendJsonResponse(isWeb, res, 200, {
      reply: cleanReply,
      groundedInDb,
      matchedProtocols,
    });
  } catch (err: unknown) {
    if (err instanceof UpstreamChatError) {
      return sendJsonResponse(isWeb, res, err.statusCode, {
        error: err.message,
        code: err.code,
      });
    }

    if (err instanceof Error && err.name === 'AbortError') {
      return sendJsonResponse(isWeb, res, 504, {
        error: 'Gemini API request timed out. Please check your connection and try again.',
        code: 'UPSTREAM_TIMEOUT',
      });
    }

    return sendJsonResponse(isWeb, res, 502, {
      error: 'Unable to reach Gemini API right now. Please check your network and try again.',
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
