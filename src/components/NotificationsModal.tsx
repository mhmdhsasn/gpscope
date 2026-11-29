import React, { useEffect } from 'react';
import { Bell, CheckCheck, Pin, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type { AnnouncementItem } from '../types/clinical';
import { stripDoctorTitlePrefix } from '../utils/arabicNormalize';

interface NotificationsModalProps {
  isOpen: boolean;
  announcements: AnnouncementItem[];
  readIds: Set<string>;
  onClose: () => void;
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
}

/**
 * Renders a single line of text with clickable external links (`https://t.me/...`,
 * general `https://...` URLs, or Markdown `[label](https://...)` links).
 */
function renderLinkedLine(line: string): React.ReactNode {
  // Normalize `[url](url)` or `[label](https://...)` and bare `https://...` URLs
  const tokenRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s)]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const label = match[1] ?? match[3];
    const href = match[2] ?? match[3];
    parts.push(
      <a
        key={`${match.index}-${href}`}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        dir="ltr"
        onClick={(e) => e.stopPropagation()}
        className="text-[var(--teal-deep)] underline font-semibold hover:opacity-85 break-all"
      >
        {label}
      </a>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}

/**
 * Renders multi-line announcement message bodies preserving `\n` line breaks
 * and empty paragraph spacing while auto-linking URLs.
 */
function renderAnnouncementMessage(message: string): React.ReactNode {
  const lines = message.split('\n');
  return lines.map((line, idx) => {
    if (!line.trim()) {
      return <div key={idx} className="h-2" aria-hidden="true" />;
    }
    return (
      <p key={idx} dir="auto" className="leading-relaxed break-words">
        {renderLinkedLine(line)}
      </p>
    );
  });
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  announcements,
  readIds,
  onClose,
  onMarkAllRead,
  onMarkOneRead,
}) => {
  const { doctorName, t } = useApp();
  const cleanDocName = stripDoctorTitlePrefix(doctorName);
  const modalGreeting = cleanDocName
    ? `أهلاً يا دكتور ${cleanDocName}`
    : 'أهلاً يا دكتور';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unreadCount = announcements.filter((a) => !readIds.has(a.id)).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[85dvh] bg-[var(--bg)] text-[var(--ink)] rounded-t-2xl sm:rounded-2xl border border-[var(--line)] shadow-[0_12px_36px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <header className="px-4 py-3.5 bg-[var(--surface)] border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-5 h-5 text-[var(--teal-deep)] shrink-0" aria-hidden="true" />
            <h2
              id="notifications-modal-title"
              dir="auto"
              className="font-display text-base sm:text-lg font-bold text-[var(--ink)] leading-snug break-words"
            >
              {modalGreeting}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className={`min-h-[40px] px-3 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                unreadCount > 0
                  ? 'bg-[var(--teal)] text-white hover:opacity-95'
                  : 'bg-[var(--bg)] text-[var(--muted)] border border-[var(--line)] cursor-default'
              }`}
            >
              <CheckCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {unreadCount > 0
                  ? t(UI_STRINGS.notifications.markAllRead)
                  : t(UI_STRINGS.notifications.allCaughtUp)}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t(UI_STRINGS.notifications.closeAriaLabel)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[8px] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--bg)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Announcements List */}
        <div className="p-4 overflow-y-auto space-y-3">
          {announcements.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted)]">
              {t(UI_STRINGS.notifications.emptyState)}
            </p>
          ) : (
            announcements.map((item) => {
              const isUnread = !readIds.has(item.id);
              const typeBadgeText = t(item.type).trim();

              return (
                <article
                  key={item.id}
                  onClick={() => {
                    if (isUnread) onMarkOneRead(item.id);
                  }}
                  className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                    isUnread
                      ? 'bg-[var(--teal-tint-soft)] border-[var(--teal)] cursor-pointer'
                      : 'bg-[var(--surface)] border-[var(--line)]'
                  }`}
                >
                  {/* Top Metadata Row: Type Badge, Pinned Badge, Date, Unread Dot */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--teal)] text-white">
                          <Pin className="w-3 h-3" aria-hidden="true" />
                          <span>{t(UI_STRINGS.notifications.pinnedLabel)}</span>
                        </span>
                      )}

                      {typeBadgeText && (
                        <span className="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--teal-tint)] text-[var(--teal-deep)]">
                          {typeBadgeText}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {item.date && (
                        <time
                          dateTime={item.date}
                          dir="ltr"
                          className="text-xs text-[var(--muted)]"
                        >
                          {item.date}
                        </time>
                      )}
                      {isUnread && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0"
                        />
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h3
                    dir="auto"
                    className="text-base font-bold text-[var(--ink)] leading-snug break-words"
                  >
                    {t(item.title)}
                  </h3>

                  {/* Message Body */}
                  <div className="text-sm text-[var(--ink)] space-y-1">
                    {renderAnnouncementMessage(t(item.message))}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
