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
import { GPScopeLogoMark } from './GPScopeLogoMark';
import { NotificationsModal } from './NotificationsModal';
import { useShiftTrapProgress } from '../data/shiftTraps';

interface TopHeaderProps {
  query: string;
  recentSearches: RecentMedicalSearch[];
  onQueryChange: (value: string) => void;
  onOpenSettings: () => void;
  onOpenShiftTrap?: () => void;
  isNotificationsOpen?: boolean;
  onOpenNotifications?: () => void;
  onCloseNotifications?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  query,
  recentSearches,
  onQueryChange,
  onOpenSettings,
  onOpenShiftTrap,
  isNotificationsOpen: controlledNotificationsOpen,
  onOpenNotifications,
  onCloseNotifications,
}) => {
  const { t } = useApp();
  const { isAnsweredToday } = useShiftTrapProgress();

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [localNotificationsOpen, setLocalNotificationsOpen] = useState(false);
  const isNotificationsOpen = controlledNotificationsOpen ?? localNotificationsOpen;

  const handleOpenNotifications = () => {
    if (onOpenNotifications) {
      onOpenNotifications();
    } else {
      setLocalNotificationsOpen(true);
    }
  };

  const handleCloseNotifications = () => {
    if (onCloseNotifications) {
      onCloseNotifications();
    } else {
      setLocalNotificationsOpen(false);
    }
  };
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
    <>
      {/* 1. Single-Row 64px Solid Teal Header */}
      <header className="sticky top-0 z-40 h-16 bg-[#0F766E] text-white px-4 flex items-center">
        <div className="w-full max-w-xl mx-auto flex items-center justify-between gap-3">
          {/* Left: Clickable Brand Logo + GP Scope Wordmark (Opens Daily Shift Trap) */}
          <button
            type="button"
            onClick={onOpenShiftTrap}
            aria-label="Open Daily Shift Trap"
            className="min-h-[44px] py-1 pe-2 rounded-[10px] inline-flex items-center gap-2.5 min-w-0 text-start hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-white transition-colors duration-150"
          >
            <span className="relative inline-flex items-center justify-center shrink-0">
              <GPScopeLogoMark
                className={`w-[42px] h-[42px] ${
                  !isAnsweredToday ? 'animate-scope-wiggle' : ''
                }`}
              />
              {!isAnsweredToday && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 end-0.5 w-2 h-2 rounded-full bg-amber-300 ring-2 ring-[#0F766E]"
                />
              )}
            </span>

            <h1
              dir="ltr"
              className="font-display text-[22px] font-extrabold leading-none tracking-tight text-white select-none"
            >
              {t(UI_STRINGS.appTitle)}
            </h1>
          </button>

          {/* Right: Clean borderless/backgroundless 44px icon buttons (subtle tint on hover/focus) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleOpenNotifications}
              aria-label="Notifications"
              className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-white hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-white shrink-0 transition-colors duration-150"
            >
              <Bell className="w-5 h-5" />
              {hasUnreadAnnouncements && (
                <span
                  aria-hidden="true"
                  className="absolute top-2.5 end-2.5 w-2 h-2 rounded-full bg-[#EF4444] ring-2 ring-[#0F766E]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-white hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-white shrink-0 transition-colors duration-150"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Sticky Full-Width 48px Search Bar First Beneath Header (16px top & bottom spacing) */}
      <div className="sticky top-16 z-30 bg-[var(--bg)] px-4 py-4">
        <div ref={searchWrapperRef} className="max-w-xl mx-auto relative">
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="w-5 h-5 text-[#566573] dark:text-[var(--muted)] absolute start-3.5 pointer-events-none"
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
              className="w-full h-12 min-h-[48px] bg-white dark:bg-[var(--surface)] text-[#16202A] dark:text-[var(--ink)] placeholder:text-[#566573] dark:placeholder:text-[var(--muted)] rounded-[10px] ps-11 pe-11 py-2.5 text-base border border-[#D9E0E5] dark:border-[var(--line)] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#7FE3D9] focus:border-[#0F766E] transition-shadow duration-150"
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
                className="min-h-[44px] min-w-[44px] absolute end-1 inline-flex items-center justify-center text-[#566573] dark:text-[var(--muted)] hover:text-[#16202A] dark:hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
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
                <span className="text-xs font-semibold text-[var(--muted)]">
                  {t(UI_STRINGS.home.recentSearchesHeading)}
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => clearAllRecentSearches()}
                  className="min-h-[32px] px-2 text-xs font-semibold text-[var(--teal)] dark:text-[var(--teal-deep)] hover:underline"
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
        onClose={handleCloseNotifications}
        onMarkAllRead={handleMarkAllRead}
        onMarkOneRead={handleMarkOneRead}
      />
    </>
  );
};
