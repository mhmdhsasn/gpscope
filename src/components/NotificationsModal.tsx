import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Download, Pin, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type { AnnouncementItem } from '../types/clinical';
import { stripDoctorTitlePrefix } from '../utils/arabicNormalize';
import { usePwaInstall } from '../utils/pwaInstall';

interface NotificationsModalProps {
  isOpen: boolean;
  announcements: AnnouncementItem[];
  readIds: Set<string>;
  onClose: () => void;
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
}

const DOCTOR_NAME_STORAGE_KEY = 'quick-rx-doctor-name';

/**
 * Renders a single line of text with clickable external links (`https://t.me/...`,
 * general `https://...` URLs, or Markdown `[label](https://...)` links) for generic announcements.
 */
function renderLinkedLine(line: string): React.ReactNode {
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
        className="inline-block font-semibold text-[#0F766E] dark:text-[#7FE3D9] underline hover:opacity-85"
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

function readSavedDoctorName(contextDoctorName: string): string {
  if (contextDoctorName.trim()) {
    return stripDoctorTitlePrefix(contextDoctorName);
  }
  try {
    const stored = localStorage.getItem(DOCTOR_NAME_STORAGE_KEY) ?? '';
    return stripDoctorTitlePrefix(stored);
  } catch {
    return '';
  }
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  announcements,
  readIds,
  onClose,
  onMarkAllRead,
  onMarkOneRead,
}) => {
  const { lang, doctorName, t } = useApp();
  const { isInstalled, isIOSSafari, promptInstall } = usePwaInstall();
  const [showManualInstallHint, setShowManualInstallHint] = useState(false);

  const cleanDocName = readSavedDoctorName(doctorName);
  const modalGreeting = cleanDocName
    ? `أهلاً يا دكتور ${cleanDocName}`
    : 'أهلاً يا دكتور';

  const welcomeCardTitle =
    lang === 'en'
      ? cleanDocName
        ? `Welcome to GP Scope, Dr. ${cleanDocName}`
        : 'Welcome to GP Scope, Doctor'
      : cleanDocName
        ? `أهلاً بيك في GP Scope يا دكتور ${cleanDocName}`
        : 'أهلاً بيك في GP Scope يا دكتور';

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

  const visibleAnnouncements = announcements.filter(
    (a) => a.id !== 'install-pwa-guide-v1'
  );
  const unreadCount = visibleAnnouncements.filter((a) => !readIds.has(a.id)).length;

  const handleWelcomeInstallClick = async (
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    const outcome = await promptInstall();
    if (outcome === 'unavailable') {
      setShowManualInstallHint(true);
    } else if (outcome === 'accepted') {
      setShowManualInstallHint(false);
    }
  };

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
            <Bell
              className="w-5 h-5 text-[var(--teal-deep)] shrink-0"
              aria-hidden="true"
            />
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
          {visibleAnnouncements.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted)]">
              {t(UI_STRINGS.notifications.emptyState)}
            </p>
          ) : (
            visibleAnnouncements.map((item) => {
              const isUnread = !readIds.has(item.id);
              const typeBadgeText = t(item.type).trim();
              const isWelcomeGuide = item.id === 'welcome-guide-v1';

              return (
                <article
                  key={item.id}
                  onClick={() => {
                    if (isUnread) onMarkOneRead(item.id);
                  }}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    isUnread
                      ? 'bg-[var(--teal-tint-soft)] border-[var(--teal)] cursor-pointer'
                      : 'bg-[var(--surface)] border-[var(--line)]'
                  }`}
                >
                  {/* Top Metadata Row: Pinned Badge, Type Badge, Date, Unread Dot */}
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

                  {isWelcomeGuide ? (
                    <>
                      {/* Personalized Welcome Header */}
                      <h3
                        dir={lang === 'en' ? 'ltr' : 'rtl'}
                        className="text-base font-bold text-[var(--ink)] leading-snug break-words"
                      >
                        {welcomeCardTitle}
                      </h3>

                      {/* Prominent One-Click PWA Install Section (hidden when already installed) */}
                      {!isInstalled && (
                        <div
                          dir="rtl"
                          className="rounded-xl bg-[var(--bg)] border border-[var(--line)] p-3 space-y-2.5 text-right"
                        >
                          <p className="text-sm text-[var(--ink)] leading-relaxed">
                            تقدر تثبت التطبيق من هنا عشان توصله بسهولة وتستخدمه أوفلاين من غير نت:
                          </p>

                          <div className="space-y-2">
                            <button
                              type="button"
                              onClick={handleWelcomeInstallClick}
                              className="w-full sm:w-auto bg-[#0F766E] hover:bg-[#0B5A53] text-white font-semibold rounded-lg px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 transition-colors duration-150"
                            >
                              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>تثبيت التطبيق (Install App)</span>
                            </button>

                            {isIOSSafari && (
                              <p className="text-xs font-medium text-[#0F766E] dark:text-[#7FE3D9] leading-relaxed">
                                اضغط Share ثم Add to Home Screen
                              </p>
                            )}

                            {!isIOSSafari && showManualInstallHint && (
                              <p className="text-xs text-[var(--muted)] leading-relaxed">
                                من قائمة المتصفح (⋮) اختر Install app أو Add to Home screen.
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Updated Arabic Clinical Overview Body (RTL) */}
                      <div
                        dir="rtl"
                        className="text-sm text-[var(--ink)] leading-relaxed space-y-1.5 text-right"
                      >
                        <p className="font-semibold">التطبيق عبارة عن:</p>
                        <p className="break-words">
                          • أقسام إكلينيكية: روشتات وبروتوكولات جاهزة بالأسماء الموجودة في السوق المصري، مع التحاليل المهمة وعلامات الخطورة.
                        </p>
                        <p className="break-words">
                          • بحث ذكي وسريع: ابحث باسم الدواء العلمي أو التجاري أو بالعرض أو حتى باختصار زي MI و DKA.
                        </p>
                        <p className="break-words">
                          • دليل الأدوية والحاسبات: دليل للأدوية والبدائل بالسعر التقريبي لكل دواء، وحاسبات لأشهر جرعات الأطفال بالوزن وحاجات تانية.
                        </p>
                      </div>

                      {/* Official Telegram Channel & Personal Contact Links */}
                      <div
                        dir="rtl"
                        className="pt-2 border-t border-[var(--line)] text-sm text-[var(--ink)] leading-relaxed space-y-2 text-right"
                      >
                        <div className="space-y-0.5">
                          <p>تابع قناة التطبيق الرسمية على تليجرام للتحديثات والإعلانات:</p>
                          <a
                            href="https://t.me/gpscope"
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-block font-semibold text-[#0F766E] dark:text-[#7FE3D9] underline hover:opacity-85"
                          >
                            https://t.me/gpscope (@gpscope)
                          </a>
                        </div>
                        <div className="space-y-0.5">
                          <p>لو عندك أي اقتراح أو قابلك أي مشكلة أو خطأ، ابعتلي على تليجرام:</p>
                          <a
                            href="https://t.me/mhmddhasan"
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-block font-semibold text-[#0F766E] dark:text-[#7FE3D9] underline hover:opacity-85"
                          >
                            https://t.me/mhmddhasan (@mhmddhasan)
                          </a>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Generic Announcement Title */}
                      <h3
                        dir="auto"
                        className="text-base font-bold text-[var(--ink)] leading-snug break-words"
                      >
                        {t(item.title)}
                      </h3>

                      {/* Generic Announcement Body */}
                      <div className="text-sm text-[var(--ink)] space-y-1">
                        {renderAnnouncementMessage(t(item.message))}
                      </div>
                    </>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
