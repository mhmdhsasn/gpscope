import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Clock, Search, Settings, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import {
  clearAllRecentSearches,
  deleteRecentSearch,
  recordMedicalSearch,
} from '../db/db';
import type { AnnouncementItem, RecentMedicalSearch } from '../types/clinical';
import {
  fetchAnnouncements,
  getInitialAnnouncements,
  getReadAnnouncementIds,
  saveReadAnnouncementIds,
} from '../utils/announcements';
import { stripDoctorTitlePrefix } from '../utils/arabicNormalize';
import { NotificationsModal } from './NotificationsModal';

interface TopHeaderProps {
  query: string;
  recentSearches: RecentMedicalSearch[];
  onQueryChange: (value: string) => void;
  onOpenSettings: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  query,
  recentSearches,
  onQueryChange,
  onOpenSettings,
}) => {
  const { lang, doctorName, t } = useApp();
  const cleanDocName = stripDoctorTitlePrefix(doctorName);
  const greetingText = cleanDocName
    ? lang === 'ar'
      ? `مرحباً، د. ${cleanDocName}`
      : `Hello, Dr. ${cleanDocName}`
    : t(UI_STRINGS.greeting);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() =>
    getInitialAnnouncements()
  );
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadAnnouncementIds());
  const searchWrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAnnouncements().then((items) => {
      if (!cancelled) {
        setAnnouncements(items);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const hasUnreadAnnouncements = useMemo(
    () => announcements.some((item) => !readIds.has(item.id)),
    [announcements, readIds]
  );

  const handleMarkAllRead = () => {
    const next = new Set(readIds);
    announcements.forEach((item) => next.add(item.id));
    setReadIds(next);
    saveReadAnnouncementIds(next);
  };

  const handleMarkOneRead = (id: string) => {
    if (readIds.has(id)) return;
    const next = new Set(readIds);
    next.add(id);
    setReadIds(next);
    saveReadAnnouncementIds(next);
  };

  // Dismiss dropdown when clicking outside the search wrapper
  useEffect(() => {
    const handleOutsideMouseDown = (e: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
  }, []);

  const handleInputKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsSearchFocused(false);
      inputRef.current?.blur();
      return;
    }
    if (e.key === 'Enter' && query.trim()) {
      await recordMedicalSearch(query.trim(), 'local');
      setIsSearchFocused(false);
    }
  };

  const showRecentDropdown =
    isSearchFocused && query.trim().length === 0 && recentSearches.length > 0;

  return (
    <header className="bg-[var(--teal)] text-white px-4 pt-4 pb-4 transition-colors duration-200">
      <div className="max-w-xl mx-auto space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="GP Scope"
              className="w-11 h-11 rounded-full object-contain bg-[#F2F5F7] p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-white/85 leading-snug break-words">
                {greetingText}
              </p>
              <h1 className="text-[22px] font-bold tracking-tight leading-tight text-white">
                {t(UI_STRINGS.appTitle)}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(true)}
              aria-label="Notifications"
              className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] bg-white/10 border border-white/20 text-white hover:bg-white/20 focus-visible:outline-white shrink-0 transition-colors duration-150"
            >
              <Bell className="w-5 h-5" />
              {hasUnreadAnnouncements && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 end-2 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-[var(--teal)]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] bg-white/10 border border-white/20 text-white hover:bg-white/20 focus-visible:outline-white shrink-0 transition-colors duration-150"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Field + Dynamic Focus Dropdown for Recent Searches */}
        <div ref={searchWrapperRef} className="relative">
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#42635F] absolute start-3.5 pointer-events-none"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => {
                window.setTimeout(() => {
                  if (
                    searchWrapperRef.current &&
                    !searchWrapperRef.current.contains(document.activeElement)
                  ) {
                    setIsSearchFocused(false);
                  }
                }, 120);
              }}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder={t(UI_STRINGS.home.searchPlaceholder)}
              aria-label={t(UI_STRINGS.home.searchPlaceholder)}
              aria-expanded={showRecentDropdown}
              className="w-full min-h-[46px] bg-[#E8F3F1] focus:bg-white text-[#132A28] placeholder:text-[#42635F] rounded-xl ps-10 pe-10 py-2 text-[15px] border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/60 transition-colors duration-150"
            />
            {query && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onQueryChange('');
                  inputRef.current?.focus();
                  setIsSearchFocused(true);
                }}
                aria-label={t(UI_STRINGS.home.clearSearch)}
                className="min-h-[44px] min-w-[44px] absolute end-1 inline-flex items-center justify-center text-[#42635F] hover:text-[#132A28]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Dynamic Recent Searches Dropdown (Shown ONLY on Focus When Query Is Empty) */}
          {showRecentDropdown && (
            <div
              role="listbox"
              aria-label={t(UI_STRINGS.home.recentSearchesHeading)}
              className="absolute inset-x-0 top-full mt-1.5 z-40 bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[10px] shadow-[0_6px_20px_rgba(22,32,42,0.14)] overflow-hidden"
            >
              <div className="px-3.5 py-2 bg-[var(--surface)] border-b border-[var(--line)] flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--muted)]">
                  {t(UI_STRINGS.home.recentSearchesHeading)}
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => clearAllRecentSearches()}
                  className="min-h-[32px] px-2 text-xs font-semibold text-[var(--teal)] hover:underline"
                >
                  {t(UI_STRINGS.home.clearAllRecent)}
                </button>
              </div>

              <ul className="divide-y divide-[var(--line)] max-h-64 overflow-y-auto">
                {recentSearches.slice(0, 6).map((item) => (
                  <li
                    key={item.id ?? item.query}
                    className="flex items-center justify-between gap-2 px-2 hover:bg-[var(--surface)]"
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onQueryChange(item.query);
                        setIsSearchFocused(false);
                      }}
                      className="flex-1 min-h-[44px] px-2 py-2 flex items-center gap-3 text-start"
                    >
                      <Clock
                        aria-hidden="true"
                        className="w-4 h-4 text-[var(--muted)] shrink-0"
                      />
                      <span className="text-sm font-medium text-[var(--ink)] break-words">
                        {item.query}
                      </span>
                    </button>

                    {item.id !== undefined && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => deleteRecentSearch(item.id as number)}
                        aria-label={t(UI_STRINGS.home.removeRecentItem)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--red-ink)] shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <NotificationsModal
        isOpen={isNotificationsOpen}
        announcements={announcements}
        readIds={readIds}
        onClose={() => setIsNotificationsOpen(false)}
        onMarkAllRead={handleMarkAllRead}
        onMarkOneRead={handleMarkOneRead}
      />
    </header>
  );
};
