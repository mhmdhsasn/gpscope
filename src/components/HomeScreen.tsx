import React, { useMemo, useState } from 'react';
import {
  Baby,
  Bookmark,
  BookOpen,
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
import { HowToMascotIcon, recordHowToOpened } from './HowToMascotIcon';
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
  BookOpen,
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
  'how-to': BookOpen,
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
  /** Optional card rendered at the top of the home content, under the header. */
  topBanner?: React.ReactNode;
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
  topBanner,
}) => {
  const { lang, t, showToast } = useApp();
  const [query, setQuery] = useState('');

  // Display all 9 clinical sections
  const specialtyBranches = useMemo(
    () => branches.filter((b) => b.id !== 'drugs'),
    [branches]
  );

  const emergencyBranch = useMemo(
    () => specialtyBranches.find((b) => b.id === 'emergency'),
    [specialtyBranches]
  );

  const clinicBranches = useMemo(
    () => specialtyBranches.filter((b) => b.id !== 'emergency'),
    [specialtyBranches]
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

  const getBranchName = (branch: BranchSection) => {
    if (lang === 'ar') return branch.nameAr || branch.name;
    if (branch.id === 'obgyn') return 'OB/GYN';
    return branch.name;
  };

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
      <div className="max-w-xl mx-auto px-4 pt-3 pb-24">
        {topBanner}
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
          <div className="space-y-4">
            {/* 1. Recently Viewed: Subtle Editorial Chips */}
            {recentlyViewedCases.length > 0 && (
              <section aria-labelledby="recently-viewed-heading">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2
                    id="recently-viewed-heading"
                    className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]"
                  >
                    {t(UI_STRINGS.home.recentlyViewedHeading)}
                  </h2>

                  {onClearRecentlyViewed && (
                    <button
                      type="button"
                      onClick={onClearRecentlyViewed}
                      aria-label={t(UI_STRINGS.home.clearRecentlyViewedAria)}
                      className="px-1.5 py-0.5 -me-1 rounded text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors duration-150"
                    >
                      {t(UI_STRINGS.home.clearRecentlyViewed)}
                    </button>
                  )}
                </div>

                <ul className="flex items-center overflow-x-auto no-scrollbar gap-1.5 pb-0.5">
                  {recentlyViewedCases.map((recentItem) => {
                    const itemTitle = t(recentItem.title);
                    return (
                      <li key={recentItem.id} className="shrink-0">
                        <button
                          type="button"
                          title={itemTitle}
                          onClick={() => onOpenCondition(recentItem.id)}
                          className="max-w-[240px] py-1.5 px-2.5 rounded-md bg-[var(--surface)] hover:bg-[var(--line)]/50 inline-flex items-center text-start transition-colors duration-150 active:scale-[0.98]"
                        >
                          <span className="truncate text-xs font-normal text-[var(--muted)] hover:text-[var(--ink)] leading-snug">
                            {itemTitle}
                          </span>
                          </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* 2. Clinical Sections: Priority Emergency + 2-Column Specialty Grid */}
            <section aria-labelledby="sections-heading" className="space-y-2.5">
              <h2
                id="sections-heading"
                className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]"
              >
                {t(UI_STRINGS.home.sectionsHeading)}
              </h2>

              {emergencyBranch && (
                <button
                  type="button"
                  onClick={() => onOpenSection(emergencyBranch.id)}
                  className="w-full p-3.5 rounded-xl bg-white dark:bg-[var(--surface)] border border-[var(--line)] border-s-4 border-s-red-600 dark:border-s-red-500 flex items-center justify-between gap-3 text-start hover:border-red-300 dark:hover:border-red-500/50 transition-colors duration-150 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                      <Siren aria-hidden="true" className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-bold text-[var(--ink)] leading-snug">
                        {getBranchName(emergencyBranch)}
                      </div>
                      <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                        {lang === 'ar'
                          ? 'بروتوكولات الاستقبال والإنعاش والسموم'
                          : 'ER protocols, resuscitation & toxicology'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    aria-hidden="true"
                    className="w-4 h-4 text-[var(--muted)] shrink-0 rtl:rotate-180"
                  />
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {clinicBranches.map((section) => {
                  const isHowTo = section.id === 'how-to';
                  const Icon =
                    (section.icon ? SPECIALTY_ICON_MAP[section.icon] : undefined) ??
                    SECTION_ID_FALLBACK_ICON[section.id] ??
                    Stethoscope;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => {
                        if (isHowTo) {
                          recordHowToOpened();
                        }
                        onOpenSection(section.id);
                      }}
                      className="min-h-[88px] p-3.5 rounded-xl bg-white dark:bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--teal)]/45 flex flex-col justify-between items-start gap-2.5 text-start transition-colors duration-150 active:scale-[0.98]"
                    >
                      <div
                        className={
                          isHowTo
                            ? 'relative w-9 h-9 -my-0.5 rounded-xl bg-[var(--teal-tint)] text-[var(--teal-deep)] flex items-center justify-center shrink-0'
                            : 'w-8 h-8 rounded-lg bg-[var(--teal-tint)] text-[var(--teal-deep)] flex items-center justify-center shrink-0'
                        }
                      >
                        {isHowTo ? (
                          <HowToMascotIcon />
                        ) : (
                          <Icon aria-hidden="true" className="w-4 h-4" />
                        )}
                      </div>
                      <span className="text-sm font-semibold text-[var(--ink)] leading-snug break-words">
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
