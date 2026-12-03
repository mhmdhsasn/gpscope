import React, { useMemo, useState } from 'react';
import {
  Baby,
  Bookmark,
  ChevronRight,
  Ear,
  Eye,
  HeartHandshake,
  Scissors,
  Siren,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { recordMedicalSearch, toggleBookmark } from '../db/db';
import type {
  BookmarkedProtocol,
  BranchSection,
  ClinicalCase,
  RecentMedicalSearch,
  SpecialtyIconName,
} from '../types/clinical';
import { normalizeSearchText, resolveList, resolveText } from '../utils/arabicNormalize';
import {
  buildSearchIndex,
  searchIndexedItems,
  type WeightedFieldInput,
} from '../utils/smartSearch';
import { TopHeader } from './TopHeader';

const SPECIALTY_ICON_MAP: Record<
  SpecialtyIconName,
  React.ComponentType<{ className?: string }>
> = {
  Siren,
  Stethoscope,
  Baby,
  Scissors,
  HeartHandshake,
  Eye,
  Ear,
  Sparkles,
};

const SECTION_ID_FALLBACK_ICON: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  emergency: Siren,
  'internal-medicine': Stethoscope,
  pediatrics: Baby,
  surgery: Scissors,
  obgyn: HeartHandshake,
  ophthalmology: Eye,
  ent: Ear,
  dermatology: Sparkles,
};

interface HomeScreenProps {
  branches: BranchSection[];
  cases: ClinicalCase[];
  bookmarks: BookmarkedProtocol[];
  recentConditionIds: string[];
  recentSearches: RecentMedicalSearch[];
  onOpenSection: (sectionId: string) => void;
  onOpenCondition: (caseId: string) => void;
  onClearRecentlyViewed?: () => void;
  onOpenSettings: () => void;
  onOpenShiftTrap?: () => void;
  isNotificationsOpen?: boolean;
  onOpenNotifications?: () => void;
  onCloseNotifications?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  branches,
  cases,
  bookmarks,
  recentConditionIds,
  recentSearches,
  onOpenSection,
  onOpenCondition,
  onClearRecentlyViewed,
  onOpenSettings,
  onOpenShiftTrap,
  isNotificationsOpen,
  onOpenNotifications,
  onCloseNotifications,
}) => {
  const { lang, t, showToast } = useApp();
  const [query, setQuery] = useState('');

  // Display all 8 clinical specialties
  const specialtyBranches = useMemo(
    () => branches.filter((b) => b.id !== 'drugs'),
    [branches]
  );

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.caseId)),
    [bookmarks]
  );

  const recentlyViewedCases = useMemo(() => {
    const map = new Map(cases.map((c) => [c.id, c]));
    return recentConditionIds
      .slice(0, 5)
      .map((id) => map.get(id))
      .filter((c): c is ClinicalCase => c !== undefined);
  }, [cases, recentConditionIds]);

  const normalizedQuery = useMemo(() => normalizeSearchText(query), [query]);

  const caseSearchIndex = useMemo(() => {
    const branchMap = new Map(branches.map((b) => [b.id, b]));

    return buildSearchIndex(cases, (c) => {
      const section = branchMap.get(c.sectionId ?? c.categoryId ?? '');
      const fields: WeightedFieldInput[] = [
        { text: resolveText(c.title, 'en'), weight: 1.5 },
        { text: resolveText(c.title, 'ar'), weight: 1.5 },
        ...(c.keywords ?? []).map((kw) => ({ text: kw, weight: 1.35 })),
        { text: resolveText(c.dx, 'en'), weight: 1.15 },
        { text: resolveText(c.dx, 'ar'), weight: 1.15 },
        { text: resolveText(c.subcategory, 'en'), weight: 1.15 },
        { text: resolveText(c.subcategory, 'ar'), weight: 1.15 },
        { text: section?.name, weight: 1.15 },
        { text: section?.nameAr, weight: 1.15 },
        { text: resolveText(c.initialAction ?? c.definition, 'en'), weight: 1.0 },
        { text: resolveText(c.initialAction ?? c.definition, 'ar'), weight: 1.0 },
        ...resolveList(c.smartIntro?.presentation, 'en').map((text) => ({ text, weight: 1.0 })),
        ...resolveList(c.smartIntro?.presentation, 'ar').map((text) => ({ text, weight: 1.0 })),
        ...resolveList(c.smartIntro?.takeCare, 'en').map((text) => ({ text, weight: 1.0 })),
        ...resolveList(c.smartIntro?.takeCare, 'ar').map((text) => ({ text, weight: 1.0 })),
      ];

      (c.drugs ?? []).forEach((d) => {
        fields.push(
          { text: resolveText(d.tradeName, 'en'), weight: 1.3 },
          { text: resolveText(d.tradeName, 'ar'), weight: 1.3 },
          { text: resolveText(d.name, 'en'), weight: 1.3 },
          { text: resolveText(d.name, 'ar'), weight: 1.3 },
          ...(d.altBrands ?? []).map((alt) => ({ text: alt, weight: 1.3 }))
        );
      });

      (c.patientVariants ?? []).forEach((v) => {
        v.drugs.forEach((d) => {
          fields.push(
            { text: resolveText(d.tradeName, 'en'), weight: 1.3 },
            { text: resolveText(d.tradeName, 'ar'), weight: 1.3 },
            { text: resolveText(d.name, 'en'), weight: 1.3 },
            { text: resolveText(d.name, 'ar'), weight: 1.3 },
            ...(d.altBrands ?? []).map((alt) => ({ text: alt, weight: 1.3 }))
          );
        });
      });

      return fields;
    });
  }, [cases, branches]);

  const matchingCases = useMemo(() => {
    if (!normalizedQuery) return [];
    return searchIndexedItems(caseSearchIndex, query);
  }, [caseSearchIndex, normalizedQuery, query]);

  const handleSelectSearchResult = async (condition: ClinicalCase) => {
    if (query.trim()) {
      await recordMedicalSearch(query.trim(), 'local');
    }
    onOpenCondition(condition.id);
  };

  const handleBookmarkToggle = async (caseId: string) => {
    const saved = await toggleBookmark(caseId);
    showToast(saved ? UI_STRINGS.toasts.savedOffline : UI_STRINGS.toasts.removedOffline);
  };

  const getBranchName = (branch: BranchSection) =>
    lang === 'ar' ? branch.nameAr || branch.name : branch.name;

  return (
    <div>
      <TopHeader
        query={query}
        recentSearches={recentSearches}
        onQueryChange={setQuery}
        onOpenSettings={onOpenSettings}
        onOpenShiftTrap={onOpenShiftTrap}
        isNotificationsOpen={isNotificationsOpen}
        onOpenNotifications={onOpenNotifications}
        onCloseNotifications={onCloseNotifications}
      />

      {/* Body */}
      <div className="max-w-xl mx-auto px-4 pt-2.5 pb-6">
        {normalizedQuery ? (
          /* Live Search Results */
          <section aria-label={t(UI_STRINGS.home.searchResultsHeading)} className="space-y-2">
            <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-[var(--ink)]">
              {t(UI_STRINGS.home.searchResultsHeading)}
            </h2>

            {matchingCases.length === 0 ? (
              <p className="py-4 text-base text-[var(--muted)]">
                {t(UI_STRINGS.home.noSearchResults)}
              </p>
            ) : (
              <ul className="border-t border-[var(--line)]">
                {matchingCases.map((condition) => {
                  const isSaved = bookmarkedIds.has(condition.id);
                  return (
                    <li
                      key={condition.id}
                      className="border-b border-[var(--line)] flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSearchResult(condition)}
                        className="flex-1 min-h-[44px] py-3.5 text-start flex items-center transition-transform duration-150 active:scale-[0.98]"
                      >
                        <span className="text-base font-semibold text-[var(--ink)] leading-snug break-words">
                          {t(condition.title)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleBookmarkToggle(condition.id)}
                        aria-label={
                          isSaved
                            ? t(UI_STRINGS.section.unsaveCondition)
                            : t(UI_STRINGS.section.saveCondition)
                        }
                        aria-pressed={isSaved}
                        className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[8px] shrink-0 ${
                          isSaved
                            ? 'text-[var(--teal)] dark:text-[var(--teal-deep)]'
                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <div className="space-y-3.5">
            {/* 1. Recently Viewed: Sleek Single-Line Horizontal Chips Above Specialties */}
            {recentlyViewedCases.length > 0 && (
              <section aria-labelledby="recently-viewed-heading">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2
                    id="recently-viewed-heading"
                    className="text-[13px] font-semibold text-slate-800 dark:text-[var(--ink)] leading-snug"
                  >
                    {t(UI_STRINGS.home.recentlyViewedHeading)}
                  </h2>

                  {onClearRecentlyViewed && (
                    <button
                      type="button"
                      onClick={onClearRecentlyViewed}
                      aria-label={t(UI_STRINGS.home.clearRecentlyViewedAria)}
                      className="px-2 py-1 -me-1.5 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-[var(--muted)] dark:hover:text-[var(--ink)] hover:bg-[var(--surface)] leading-snug transition-colors duration-150"
                    >
                      {t(UI_STRINGS.home.clearRecentlyViewed)}
                    </button>
                  )}
                </div>

                <ul className="flex items-center overflow-x-auto no-scrollbar gap-2 pb-0.5">
                  {recentlyViewedCases.map((recentItem) => {
                    const itemTitle = t(recentItem.title);
                    return (
                      <li key={recentItem.id} className="shrink-0">
                        <button
                          type="button"
                          title={itemTitle}
                          onClick={() => onOpenCondition(recentItem.id)}
                          className="max-w-[220px] py-2 px-3 rounded-xl bg-white dark:bg-[var(--surface)] border border-slate-200/90 dark:border-[var(--line)] shadow-xs hover:bg-slate-50/90 dark:hover:bg-slate-800/60 hover:border-[#0F766E]/35 dark:hover:border-[#7FE3D9]/35 inline-flex items-center gap-1.5 text-start transition duration-150 active:scale-[0.98]"
                        >
                          <span className="truncate text-[13px] font-medium text-slate-900 dark:text-[var(--ink)] leading-tight">
                            {itemTitle}
                          </span>

                          <ChevronRight
                            aria-hidden="true"
                            className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--muted)] shrink-0 rtl:rotate-180"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* 2. Sections: Clean Single-Column Vertical List (No Chevrons) */}
            <section aria-labelledby="sections-heading" className="space-y-2.5">
              <h2
                id="sections-heading"
                className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-[var(--ink)]"
              >
                {t(UI_STRINGS.home.sectionsHeading)}
              </h2>

              <div className="flex flex-col gap-2.5">
                {specialtyBranches.map((section) => {
                  const Icon =
                    (section.icon ? SPECIALTY_ICON_MAP[section.icon] : undefined) ??
                    SECTION_ID_FALLBACK_ICON[section.id] ??
                    Stethoscope;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => onOpenSection(section.id)}
                      className="w-full min-h-[52px] px-4 py-3 rounded-[10px] bg-[var(--teal-tint)] text-[var(--teal-deep)] flex items-center gap-3 text-start transition-transform duration-150 active:scale-[0.98]"
                    >
                      <Icon
                        aria-hidden="true"
                        className="w-5 h-5 text-[var(--teal-deep)] shrink-0"
                      />
                      <span className="text-base font-semibold leading-snug break-words">
                        {getBranchName(section)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
