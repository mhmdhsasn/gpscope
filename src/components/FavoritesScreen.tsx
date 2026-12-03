import React, { useMemo } from 'react';
import { Bookmark, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { toggleBookmark } from '../db/db';
import type { BookmarkedProtocol, ClinicalCase } from '../types/clinical';

interface FavoritesScreenProps {
  cases: ClinicalCase[];
  bookmarks: BookmarkedProtocol[];
  onOpenCondition: (caseId: string) => void;
  onOpenSettings: () => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  cases,
  bookmarks,
  onOpenCondition,
  onOpenSettings,
}) => {
  const { t, showToast } = useApp();

  const savedCases = useMemo(() => {
    const map = new Map(cases.map((c) => [c.id, c]));
    return bookmarks
      .map((b) => map.get(b.caseId))
      .filter((c): c is ClinicalCase => c !== undefined);
  }, [cases, bookmarks]);

  const handleRemove = async (caseId: string) => {
    await toggleBookmark(caseId);
    showToast(UI_STRINGS.toasts.removedOffline);
  };

  return (
    <div>
      {/* Teal Header with Settings Gear Icon */}
      <header className="h-16 bg-[#0F766E] text-white px-4 flex items-center">
        <div className="w-full max-w-xl mx-auto flex items-center justify-between gap-3">
          <h1 className="text-[22px] font-semibold leading-tight">
            {t(UI_STRINGS.favorites.title)}
          </h1>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-white hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-white"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 py-4">
        {savedCases.length === 0 ? (
          <div className="py-10 px-4 flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-16 rounded-[14px] bg-[#F1F4F6] border border-[var(--line)] p-1 flex items-center justify-center dark:brightness-95 transition-all duration-200">
              <img
                src="/logo.png"
                alt="GP Scope"
                className="w-full h-full object-cover rounded-[10px]"
              />
            </div>
            <p className="max-w-xs text-base text-[var(--muted)] leading-relaxed">
              {t(UI_STRINGS.favorites.emptyMessage)}
            </p>
          </div>
        ) : (
          <ul className="border-t border-[var(--line)]">
            {savedCases.map((condition) => (
              <li
                key={condition.id}
                className="border-b border-[var(--line)] flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onOpenCondition(condition.id)}
                  className="flex-1 min-h-[44px] py-3.5 text-start flex items-center transition-transform duration-150 active:scale-[0.98]"
                >
                  <span className="text-base font-semibold text-[var(--ink)] leading-snug break-words">
                    {t(condition.title)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRemove(condition.id)}
                  aria-label={t(UI_STRINGS.section.unsaveCondition)}
                  aria-pressed={true}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[8px] text-[var(--teal)] dark:text-[var(--teal-deep)] shrink-0"
                >
                  <Bookmark className="w-5 h-5 fill-current" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
