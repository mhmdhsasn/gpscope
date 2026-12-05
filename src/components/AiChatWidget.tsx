import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Database,
  Info,
  Loader2,
  RotateCcw,
  Send,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { matchCasesForConversation } from '../utils/chatCaseMatcher';
import { GPScopeLogoMark } from './GPScopeLogoMark';

export interface GroundedProtocolRef {
  id: string;
  title: string;
  titleAr?: string;
  section: string;
}

export interface StoredChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  groundedInDb?: boolean;
  matchedProtocols?: GroundedProtocolRef[];
}

interface AiChatWidgetProps {
  liftAboveBanner?: boolean;
  onOpenCondition?: (caseId: string) => void;
  isOpen?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}

const CHAT_STORAGE_KEY = 'gp-scope-ai-chat-v1';

/** Arabic (or mixed Arabic-first) content is laid out RTL; Latin stays LTR. */
function directionFor(text: string): 'rtl' | 'ltr' {
  return /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
}
const MAX_STORED_MESSAGES = 30;

/** Floating window geometry, in CSS pixels. */
const WINDOW_EDGE_GAP = 8;
const WINDOW_MIN_HEIGHT = 240;
const WINDOW_MIN_HEIGHT_FLOOR = 120;
const WINDOW_TOP_RATIO = 0.14;

function loadStoredMessages(): StoredChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is StoredChatMessage =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

function saveStoredMessages(messages: StoredChatMessage[]): void {
  try {
    if (messages.length === 0) {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    } else {
      localStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify(messages.slice(-MAX_STORED_MESSAGES))
      );
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/**
 * Safe inline formatter for `**bold**` and `` `code` `` segments inside assistant text.
 */
function renderInlineSegments(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (
      part.startsWith('*') &&
      part.endsWith('*') &&
      part.length > 2 &&
      !part.startsWith('**')
    ) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ink)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-[var(--bg)] border border-[var(--line)] text-[13px] font-medium"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

/**
 * Structured, XSS-safe clinical Markdown-lite renderer for assistant replies.
 */
/**
 * The model closes every reply with a clinical-reference note (and a rule above
 * it). The screen no longer shows that note, so drop a trailing rule plus a
 * trailing disclaimer paragraph before rendering. Nothing else is touched.
 */
function stripTrailingDisclaimer(content: string): string {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const isBlank = (line: string) => !line.trim();
  const isRule = (line: string) => /^([-*_])\s*\1\s*\1[-*_\s]*$/.test(line.trim());
  const dropTrailingBlanks = () => {
    while (lines.length > 0 && isBlank(lines[lines.length - 1])) lines.pop();
  };
  const dropTrailingParagraph = () => {
    while (lines.length > 0 && !isBlank(lines[lines.length - 1])) lines.pop();
  };
  const lastParagraph = () => {
    let start = lines.length;
    while (start > 0 && !isBlank(lines[start - 1])) start -= 1;
    return lines.slice(start).join(' ');
  };

  const disclaimerPattern =
    /(ملاحظة|تنبيه|إخلاء مسؤولية|هذا الرد|هذه المعلومات|هذا المحتوى|أداة مرجعية|أداة إرشادية|لا يغني|لا تُغني|لا يعوّض|لا يعوض|التقييم السريري|الفحص السريري)|(disclaimer|clinical judgment|reference aid|does not replace|not a substitute|always consult)/i;

  dropTrailingBlanks();
  if (lines.length > 0 && isRule(lines[lines.length - 1])) {
    lines.pop();
    dropTrailingBlanks();
  }
  if (lines.length > 0) {
    const paragraph = lastParagraph();
    if (paragraph.length <= 400 && disclaimerPattern.test(paragraph.replace(/[*_`]/g, ''))) {
      dropTrailingParagraph();
      dropTrailingBlanks();
      if (lines.length > 0 && isRule(lines[lines.length - 1])) {
        lines.pop();
        dropTrailingBlanks();
      }
    }
  }

  const stripped = lines.join('\n').trimEnd();
  return stripped || content;
}

function renderAssistantContent(
  content: string,
  dir: 'rtl' | 'ltr'
): React.ReactNode {
  const lines = stripTrailingDisclaimer(content).split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: Array<{ ordered: boolean; text: string }> = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? 'ol' : 'ul';
    elements.push(
      <ListTag
        key={`list-${keyPrefix}`}
        dir={dir}
        className={`${
          isOrdered ? 'list-decimal' : 'list-disc'
        } ps-5 space-y-1 text-sm leading-relaxed list-outside`}
      >
        {listItems.map((item, i) => (
          <li key={i} className="break-words">
            {renderInlineSegments(item.text)}
          </li>
        ))}
      </ListTag>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList(idx);
      return;
    }

    // Horizontal rule: ---, ***, ___ (Gemini puts these before its disclaimer)
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      flushList(idx);
      elements.push(
        <hr key={`hr-${idx}`} className="border-0 border-t border-[var(--line)] my-1" />
      );
      return;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushList(idx);
      elements.push(
        <h3
          key={`h-${idx}`}
          dir={dir}
          className="font-display text-sm font-bold text-[#0F766E] dark:text-[#7FE3D9] pt-1 break-words"
        >
          {renderInlineSegments(headingMatch[2].trim())}
        </h3>
      );
      return;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) {
        flushList(idx);
      }
      listItems.push({ ordered: false, text: bulletMatch[1].trim() });
      return;
    }

    const orderedMatch = /^\d+[.)]\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) {
        flushList(idx);
      }
      listItems.push({ ordered: true, text: orderedMatch[1].trim() });
      return;
    }

    flushList(idx);
    elements.push(
      <p key={`p-${idx}`} dir={dir} className="text-sm leading-relaxed break-words text-start">
        {renderInlineSegments(trimmed)}
      </p>
    );
  });

  flushList(lines.length);
  return (
    <div dir={dir} className="space-y-2">
      {elements}
    </div>
  );
}

export const AiChatWidget: React.FC<AiChatWidgetProps> = ({
  liftAboveBanner = false,
  onOpenCondition,
  isOpen: controlledIsOpen,
  onOpen,
  onClose,
}) => {
  const { lang, t } = useApp();
  const [localIsOpen, setLocalIsOpen] = useState(false);
  const isOpen = controlledIsOpen ?? localIsOpen;

  const openChat = useCallback(() => {
    if (onOpen) {
      onOpen();
    } else {
      setLocalIsOpen(true);
    }
  }, [onOpen]);

  const closeChat = useCallback(() => {
    if (onClose) {
      onClose();
    } else {
      setLocalIsOpen(false);
    }
  }, [onClose]);
  const [messages, setMessages] = useState<StoredChatMessage[]>(() =>
    loadStoredMessages()
  );
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedMessages, setLastFailedMessages] = useState<
    StoredChatMessage[] | null
  >(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const hasConversationRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    saveStoredMessages(messages);
  }, [messages]);

  useEffect(() => {
    hasConversationRef.current = messages.length > 0 || isLoading || Boolean(errorMessage);
  }, [messages, isLoading, errorMessage]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setErrorMessage((prev) =>
        prev === t(UI_STRINGS.aiChat.offlineSendError) ? null : prev
      );
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [t]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeChat();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeChat]);

  // Size the floating window from the visual viewport, which is what actually
  // shrinks when the on-screen keyboard opens. `bottom` is measured from the
  // layout viewport, which the keyboard does not resize, so the window's top and
  // height are computed in pixels from the visible area instead: the top edge
  // stays put and the bottom edge lands just above the keyboard.
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const vv = window.visualViewport;
    const root = document.documentElement;

    const sync = () => {
      const layoutHeight = window.innerHeight;
      const visibleHeight = vv ? vv.height : layoutHeight;
      const visibleTop = vv ? vv.offsetTop : 0;
      const topGap = Math.min(
        Math.max(WINDOW_EDGE_GAP, Math.round(layoutHeight * WINDOW_TOP_RATIO)),
        Math.max(WINDOW_EDGE_GAP, Math.round(visibleHeight - WINDOW_MIN_HEIGHT))
      );
      const height = Math.max(
        WINDOW_MIN_HEIGHT_FLOOR,
        Math.round(visibleHeight - topGap - WINDOW_EDGE_GAP)
      );
      root.style.setProperty('--gp-ai-top', `${Math.round(visibleTop + topGap)}px`);
      root.style.setProperty('--gp-ai-height', `${height}px`);
    };

    sync();
    vv?.addEventListener('resize', sync);
    vv?.addEventListener('scroll', sync);
    window.addEventListener('resize', sync);
    return () => {
      vv?.removeEventListener('resize', sync);
      vv?.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      root.style.removeProperty('--gp-ai-top');
      root.style.removeProperty('--gp-ai-height');
    };
  }, [isOpen]);

  // After the window resizes (keyboard opening or closing) keep the newest turn
  // sitting right above the composer.
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const vv = window.visualViewport;
    const stickToNewest = () => {
      if (!hasConversationRef.current) return;
      const container = scrollContainerRef.current;
      if (container) container.scrollTop = container.scrollHeight;
    };
    vv?.addEventListener('resize', stickToNewest);
    window.addEventListener('resize', stickToNewest);
    return () => {
      vv?.removeEventListener('resize', stickToNewest);
      window.removeEventListener('resize', stickToNewest);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    // The empty state reads top-down; only a conversation pins to the newest turn.
    if (messages.length === 0 && !isLoading && !errorMessage) {
      container.scrollTop = 0;
      return;
    }
    container.scrollTop = container.scrollHeight;
  }, [isOpen, messages, isLoading, errorMessage]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const starterPrompts = useMemo(
    () => [
      {
        id: 'differential',
        badge: t(UI_STRINGS.aiChat.starterDifferentialBadge),
        prompt: t(UI_STRINGS.aiChat.starterDifferentialPrompt),
      },
      {
        id: 'alternatives',
        badge: t(UI_STRINGS.aiChat.starterAlternativesBadge),
        prompt: t(UI_STRINGS.aiChat.starterAlternativesPrompt),
      },
      {
        id: 'cautions',
        badge: t(UI_STRINGS.aiChat.starterCautionsBadge),
        prompt: t(UI_STRINGS.aiChat.starterCautionsPrompt),
      },
      {
        id: 'red-flags',
        badge: t(UI_STRINGS.aiChat.starterRedFlagsBadge),
        prompt: t(UI_STRINGS.aiChat.starterRedFlagsPrompt),
      },
    ],
    [t]
  );

  const requestAssistantReply = async (conversation: StoredChatMessage[]) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setErrorMessage(t(UI_STRINGS.aiChat.offlineSendError));
      setLastFailedMessages(conversation);
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setErrorMessage(null);
    setLastFailedMessages(null);

    try {
      const apiMessages = conversation.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Retrieve top ~6 matching GP Scope clinical protocols from src/data/cases.json
      const matchedCases = matchCasesForConversation(apiMessages, 6);

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: apiMessages,
          matchedCases,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.toLowerCase().includes('application/json')) {
        setErrorMessage(t(UI_STRINGS.aiChat.endpointUnavailableError));
        setLastFailedMessages(conversation);
        return;
      }

      const payload = (await response.json()) as {
        reply?: string;
        groundedInDb?: boolean;
        matchedProtocols?: GroundedProtocolRef[];
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        if (payload.code === 'MISSING_API_KEY') {
          setErrorMessage(t(UI_STRINGS.aiChat.missingKeyError));
        } else if (payload.error) {
          setErrorMessage(payload.error);
        } else if (response.status === 429 || payload.code === 'RATE_LIMITED') {
          setErrorMessage(t(UI_STRINGS.aiChat.rateLimitError));
        } else {
          setErrorMessage(t(UI_STRINGS.aiChat.genericError));
        }
        setLastFailedMessages(conversation);
        return;
      }

      const replyText = payload.reply?.trim();
      if (!replyText) {
        setErrorMessage(t(UI_STRINGS.aiChat.genericError));
        setLastFailedMessages(conversation);
        return;
      }

      const isGrounded = Boolean(payload.groundedInDb);
      const protocolsUsed =
        isGrounded && Array.isArray(payload.matchedProtocols)
          ? payload.matchedProtocols
          : [];

      const assistantMsg: StoredChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        content: replyText,
        createdAt: Date.now(),
        groundedInDb: isGrounded,
        ...(protocolsUsed.length > 0 ? { matchedProtocols: protocolsUsed } : {}),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        setErrorMessage(t(UI_STRINGS.aiChat.offlineSendError));
      } else {
        setErrorMessage(t(UI_STRINGS.aiChat.genericError));
      }
      setLastFailedMessages(conversation);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendText = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: StoredChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      content: trimmed,
      createdAt: Date.now(),
    };

    const nextConversation = [...messages, userMsg];
    setMessages(nextConversation);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    void requestAssistantReply(nextConversation);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendText(input);
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendText(input);
    }
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
    setMessages([]);
    setErrorMessage(null);
    setLastFailedMessages(null);
    saveStoredMessages([]);
  };

  const handleRetry = () => {
    if (!lastFailedMessages || isLoading) return;
    void requestAssistantReply(lastFailedMessages);
  };

  const copyLabel = lang === 'ar' ? 'نسخ' : 'Copy';
  const copiedLabel = lang === 'ar' ? 'تم النسخ' : 'Copied';

  const handleCopy = async (msg: StoredChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(
        () => setCopiedId((cur) => (cur === msg.id ? null : cur)),
        1600
      );
    } catch {
      // Clipboard access can be blocked; leave the label unchanged.
    }
  };

  return (
    <>
      {/* Compact Mobile-First `AI SCOPE` Floating Action Button */}
      {!isOpen && (
        <div
          className={`fixed inset-x-0 z-30 pointer-events-none px-4 pb-safe transition-all duration-150 ${
            liftAboveBanner ? 'bottom-[144px]' : 'bottom-[68px]'
          }`}
        >
          <div className="max-w-xl mx-auto flex justify-end">
            <button
              type="button"
              onClick={openChat}
              aria-label={t(UI_STRINGS.aiChat.fabAriaLabel)}
              className="pointer-events-auto h-10 py-2 px-3.5 rounded-full bg-[#0F766E] hover:bg-[#0B5A53] text-white border border-[#0B5A53]/80 shadow-sm inline-flex items-center gap-1.5 font-display text-xs font-semibold tracking-wide transition-colors duration-150"
            >
              <GPScopeLogoMark className="w-4 h-4" />
              <span dir="ltr">{t(UI_STRINGS.aiChat.fabLabel)}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating AI SCOPE window over the dimmed home screen */}
      {isOpen && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-[#0B2B29]/45 backdrop-blur-[1.5px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gp-scope-ai-chat-title"
            className="fixed inset-x-2.5 z-50 flex flex-col overflow-hidden rounded-[26px] bg-[var(--bg)] text-[var(--ink)] shadow-[0_24px_64px_-12px_rgba(0,0,0,0.5)] ring-1 ring-black/10"
            style={{
              top: 'var(--gp-ai-top, 14vh)',
              height: 'var(--gp-ai-height, 86dvh)',
            }}
          >
          {/* Header */}
          <header className="px-4 py-2.5 bg-[#0F766E] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <GPScopeLogoMark className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2
                  id="gp-scope-ai-chat-title"
                  dir="ltr"
                  className="font-display text-base font-extrabold tracking-tight leading-tight text-white"
                >
                  {t(UI_STRINGS.aiChat.modalTitle)}
                </h2>
                <p className="text-[11px] text-white/80 leading-[1.25]">
                  {t(UI_STRINGS.aiChat.modalSubtitle)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowDisclaimer((v) => !v)}
                aria-label={t(UI_STRINGS.aiChat.disclaimer)}
                aria-expanded={showDisclaimer}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-white/80 hover:text-white hover:bg-white/10 transition-colors duration-150"
              >
                <Info className="w-5 h-5" aria-hidden="true" />
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  aria-label={t(UI_STRINGS.aiChat.clearChat)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-white/90 hover:bg-white/10 transition-colors duration-150"
                >
                  <Trash2 className="w-5 h-5" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={closeChat}
                aria-label={t(UI_STRINGS.aiChat.closeAriaLabel)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-white hover:bg-white/10 transition-colors duration-150"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </header>

          {showDisclaimer && (
            <div className="px-4 py-2 bg-[var(--surface)] border-b border-[var(--line)] text-[11px] text-[var(--muted)] leading-snug shrink-0">
              {t(UI_STRINGS.aiChat.disclaimer)}
            </div>
          )}

          {!isOnline && (
            <div
              role="status"
              className="mx-4 mt-3 rounded-xl p-3 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs leading-relaxed flex items-start gap-2.5 shrink-0"
            >
              <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">{t(UI_STRINGS.aiChat.offlineBanner)}</span>
            </div>
          )}

          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
          >
            {messages.length === 0 ? (
              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--teal-tint)] flex items-center justify-center">
                    <GPScopeLogoMark className="w-7 h-7" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--ink)] pt-1">
                    {t(UI_STRINGS.aiChat.emptyTitle)}
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    {t(UI_STRINGS.aiChat.emptySubtitle)}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                    {t(UI_STRINGS.aiChat.startersHeading)}
                  </p>
                  {starterPrompts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSendText(item.prompt)}
                      className="w-full text-start rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[#0F766E]/40 hover:bg-[var(--teal-tint)] px-3.5 py-3 transition-colors duration-150"
                    >
                      <span className="block text-[11px] font-semibold text-[#0F766E] dark:text-[#7FE3D9]">
                        {item.badge}
                      </span>
                      <span className="block text-[13px] text-[var(--ink)] leading-relaxed mt-0.5">
                        {item.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) =>
                msg.role === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div
                      dir={directionFor(msg.content)}
                      className="max-w-[82%] rounded-2xl rounded-ee-md px-3.5 py-2.5 bg-[#0F766E] text-white text-sm leading-7 break-words text-start"
                    >
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div
                    key={msg.id}
                    dir={directionFor(msg.content)}
                    className="flex items-start gap-2.5"
                  >
                    <div className="w-7 h-7 rounded-full bg-[var(--teal-tint)] border border-[#0F766E]/20 flex items-center justify-center shrink-0 mt-1">
                      <GPScopeLogoMark className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 max-w-[86%]">
                      <div
                        dir={directionFor(msg.content)}
                        className="rounded-2xl rounded-es-md px-3.5 py-3 bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] text-sm leading-7 break-words text-start"
                      >
                        {msg.groundedInDb && (
                          <div className="flex flex-wrap items-center gap-1.5 pb-2 mb-2 border-b border-[var(--line)]">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--teal-tint)] text-[var(--teal-deep)] border border-[#0F766E]/25 dark:border-[#7FE3D9]/25 text-[11px] font-semibold">
                              <Database className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{t(UI_STRINGS.aiChat.groundedBadge)}</span>
                            </span>

                            {msg.matchedProtocols?.slice(0, 2).map((p) => {
                              const pLabel =
                                lang === 'ar' ? p.titleAr || p.title : p.title;
                              return onOpenCondition ? (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    if (!onClose) {
                                      setLocalIsOpen(false);
                                    }
                                    onOpenCondition(p.id);
                                  }}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--bg)] hover:bg-[var(--teal-tint)] text-[var(--muted)] hover:text-[var(--teal-deep)] border border-[var(--line)] text-[11px] font-medium transition-colors duration-150 break-words"
                                >
                                  {pLabel}
                                </button>
                              ) : (
                                <span
                                  key={p.id}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--bg)] text-[var(--muted)] border border-[var(--line)] text-[11px] font-medium break-words"
                                >
                                  {pLabel}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {renderAssistantContent(
                          msg.content,
                          directionFor(msg.content)
                        )}
                      </div>

                      <button
                        type="button"
                        dir={directionFor(msg.content)}
                        onClick={() => void handleCopy(msg)}
                        className="mt-1 ms-1 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--teal-deep)] hover:bg-[var(--surface)] transition-colors duration-150"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copiedId === msg.id ? copiedLabel : copyLabel}
                        </span>
                      </button>
                    </div>
                  </div>
                )
              )
            )}

            {isLoading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[var(--teal-tint)] border border-[#0F766E]/20 flex items-center justify-center shrink-0 mt-1">
                  <GPScopeLogoMark className="w-4 h-4" />
                </div>
                <div className="rounded-2xl rounded-es-md px-3.5 py-3 bg-[var(--surface)] border border-[var(--line)] inline-flex items-center gap-2">
                  <Loader2
                    className="w-4 h-4 animate-spin text-[#0F766E] dark:text-[#7FE3D9] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-[var(--muted)]">
                    {t(UI_STRINGS.aiChat.thinking)}
                  </span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl p-3 bg-red-50/80 dark:bg-red-950/35 border border-red-200 dark:border-red-800/60 text-red-900 dark:text-red-200 text-xs leading-relaxed space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-300" />
                  <span className="break-words">{errorMessage}</span>
                </div>

                {lastFailedMessages && !isLoading && (
                  <div>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white dark:bg-[var(--bg)] border border-red-200 dark:border-red-800/60 text-red-800 dark:text-red-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors duration-150"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t(UI_STRINGS.aiChat.retryBtn)}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="px-3.5 pt-2.5 pb-3 bg-[var(--bg)] border-t border-[var(--line)] shrink-0"
          >
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] focus-within:border-[#0F766E] dark:focus-within:border-[#7FE3D9] px-3 py-1.5 flex items-end gap-2 transition-colors duration-150">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
                }}
                onKeyDown={handleTextareaKeyDown}
                placeholder={t(UI_STRINGS.aiChat.inputPlaceholder)}
                aria-label={t(UI_STRINGS.aiChat.inputPlaceholder)}
                disabled={isLoading}
                dir="auto"
                className="flex-1 max-h-24 bg-transparent border-0 focus:outline-none focus:ring-0 resize-none py-2 font-sans text-sm leading-6 text-[var(--ink)] placeholder:text-[var(--muted)] placeholder:font-medium"
              />

              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label={t(UI_STRINGS.aiChat.sendAriaLabel)}
                className="w-9 h-9 mb-0.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5A53] disabled:bg-[var(--line)] disabled:text-[var(--muted)] disabled:pointer-events-none text-white inline-flex items-center justify-center shrink-0 transition-colors duration-150"
              >
                <Send className="w-4 h-4 rtl:-scale-x-100" aria-hidden="true" />
              </button>
            </div>
          </form>
          </div>
        </>
      )}
    </>
  );
};
