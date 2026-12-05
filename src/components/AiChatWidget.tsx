import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Database,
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
const MAX_STORED_MESSAGES = 30;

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
function renderAssistantContent(content: string): React.ReactNode {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: Array<{ ordered: boolean; text: string }> = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? 'ol' : 'ul';
    elements.push(
      <ListTag
        key={`list-${keyPrefix}`}
        dir="auto"
        className={`${
          isOrdered ? 'list-decimal' : 'list-disc'
        } ps-5 space-y-1 text-sm leading-relaxed`}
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
          dir="auto"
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
      <p key={`p-${idx}`} dir="auto" className="text-sm leading-relaxed break-words text-start">
        {renderInlineSegments(trimmed)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-2">{elements}</div>;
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

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    saveStoredMessages(messages);
  }, [messages]);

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

  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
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

      {/* Clean Clinical Chat Modal / Sheet */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gp-scope-ai-chat-title"
          onClick={closeChat}
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-[480px] h-[78dvh] sm:h-[560px] sm:max-h-[82dvh] bg-[var(--bg)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl border border-[var(--line)] shadow-md flex flex-col overflow-hidden"
          >
            {/* Crisp Solid #0F766E Teal Header */}
            <header className="h-14 px-4 bg-[#0F766E] text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <GPScopeLogoMark className="w-6 h-6" />
                <h2
                  id="gp-scope-ai-chat-title"
                  dir="ltr"
                  className="font-display text-[17px] font-extrabold tracking-tight text-white leading-none select-none"
                >
                  {t(UI_STRINGS.aiChat.modalTitle)}
                </h2>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearChat}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-[8px] text-xs font-semibold text-white/95 hover:bg-white/10 inline-flex items-center gap-1.5 transition-colors duration-150 focus-visible:outline-white"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden min-[380px]:inline">
                      {t(UI_STRINGS.aiChat.clearChat)}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={closeChat}
                  aria-label={t(UI_STRINGS.aiChat.closeAriaLabel)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-white hover:bg-white/10 transition-colors duration-150 focus-visible:outline-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Subtle Clinical Reference Strip */}
            <div className="px-4 py-1.5 bg-[var(--surface)] border-b border-[var(--line)] text-[11px] text-[var(--muted)] leading-snug shrink-0">
              {t(UI_STRINGS.aiChat.disclaimer)}
            </div>

            {/* Offline Status Banner */}
            {!isOnline && (
              <div
                role="status"
                className="mx-4 mt-3 rounded-xl p-3 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs leading-relaxed flex items-start gap-2.5 shrink-0"
              >
                <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-words">{t(UI_STRINGS.aiChat.offlineBanner)}</span>
              </div>
            )}

            {/* Scrollable Messages & Starter Prompts Body */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3"
            >
              {messages.length === 0 ? (
                <div className="space-y-3.5 py-0.5">
                  <div className="space-y-1">
                    <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                      {t(UI_STRINGS.aiChat.emptyTitle)}
                    </h3>
                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                      {t(UI_STRINGS.aiChat.emptySubtitle)}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {starterPrompts.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleSendText(item.prompt)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[var(--surface)] border border-[#D9E0E5] dark:border-[var(--line)] hover:border-[#0F766E]/45 dark:hover:border-[#7FE3D9]/40 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 text-start space-y-1 transition-colors duration-150"
                      >
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--teal-tint)] text-[var(--teal-deep)] text-[11px] font-semibold">
                          {item.badge}
                        </span>
                        <p className="text-[13px] text-[var(--ink)] leading-snug break-words">
                          {item.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) =>
                  msg.role === 'user' ? (
                    <div key={msg.id} className="flex justify-end">
                      <div
                        dir="auto"
                        className="max-w-[85%] rounded-xl rounded-ee-sm px-3.5 py-2.5 bg-[#0F766E] text-white text-sm leading-relaxed break-words"
                      >
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-[92%] rounded-xl rounded-es-sm px-3.5 py-3 bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] space-y-2.5 text-start leading-7">
                        {/* Grounded in GP Scope Database Indicator Badge */}
                        {msg.groundedInDb && (
                          <div className="flex flex-wrap items-center gap-1.5 pb-1.5 border-b border-[var(--line)]">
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

                        {renderAssistantContent(msg.content)}
                      </div>
                    </div>
                  )
                )
              )}

              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="rounded-xl rounded-es-sm px-3.5 py-2.5 bg-[var(--surface)] border border-[var(--line)] text-xs font-medium text-[var(--muted)] inline-flex items-center gap-2">
                    <Loader2
                      className="w-4 h-4 animate-spin text-[#0F766E] dark:text-[#7FE3D9] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t(UI_STRINGS.aiChat.thinking)}</span>
                  </div>
                </div>
              )}

              {/* Error Feedback Card */}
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

            {/* Unified Rounded Chat Input Bar (`SCOPE ANYTHING`) */}
            <form
              onSubmit={handleFormSubmit}
              className="px-3.5 py-2.5 bg-[var(--bg)] border-t border-[var(--line)] pb-safe shrink-0"
            >
              <div className="rounded-xl border border-slate-200 dark:border-[var(--line)] bg-slate-50 dark:bg-[var(--surface)] focus-within:border-[#0F766E] dark:focus-within:border-[#7FE3D9] focus-within:bg-white dark:focus-within:bg-[var(--bg)] px-3 py-1.5 flex items-center gap-2 transition-colors duration-150">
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
                  className="flex-1 max-h-24 bg-transparent border-0 focus:outline-none focus:ring-0 resize-none py-1 font-sans text-sm leading-5 text-slate-800 dark:text-[var(--ink)] placeholder:text-slate-400 dark:placeholder:text-[var(--muted)] placeholder:font-medium"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  aria-label={t(UI_STRINGS.aiChat.sendAriaLabel)}
                  className="w-8 h-8 rounded-lg bg-[#0F766E] hover:bg-[#0B5A53] disabled:opacity-40 disabled:pointer-events-none text-white inline-flex items-center justify-center shrink-0 transition-colors duration-150"
                >
                  <Send className="w-4 h-4 rtl:-scale-x-100" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
