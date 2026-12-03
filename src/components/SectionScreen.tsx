import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, ChevronLeft, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { toggleBookmark } from '../db/db';
import type { BranchSection, ClinicalCase, LocalizedText } from '../types/clinical';
import { resolveText } from '../utils/arabicNormalize';
import { BranchLogo } from './BranchLogo';

interface SectionScreenProps {
  section: BranchSection;
  conditions: ClinicalCase[];
  bookmarkedIds: Set<string>;
  onBack: () => void;
  onOpenCondition: (caseId: string) => void;
  onOpenSettings: () => void;
}

interface SubcategoryGroup {
  key: string;
  label: LocalizedText;
  items: ClinicalCase[];
}

export const SectionScreen: React.FC<SectionScreenProps> = ({
  section,
  conditions,
  bookmarkedIds,
  onBack,
  onOpenCondition,
  onOpenSettings,
}) => {
  const { lang, t, showToast } = useApp();
  const [selectedSubcategoryKey, setSelectedSubcategoryKey] = useState<string>('all');

  useEffect(() => {
    setSelectedSubcategoryKey('all');
  }, [section.id]);

  const sectionName = lang === 'ar' ? section.nameAr || section.name : section.name;

  const hasSubcategories = useMemo(
    () => conditions.some((c) => Boolean(c.subcategory)),
    [conditions]
  );

  const subcategoryGroups = useMemo<SubcategoryGroup[]>(() => {
    if (!hasSubcategories) return [];

    const map = new Map<string, SubcategoryGroup>();
    const fallbackItems: ClinicalCase[] = [];

    conditions.forEach((condition) => {
      if (condition.subcategory) {
        const key = resolveText(condition.subcategory, 'en');
        const existing = map.get(key);
        if (existing) {
          existing.items.push(condition);
        } else {
          map.set(key, {
            key,
            label: condition.subcategory,
            items: [condition],
          });
        }
      } else {
        fallbackItems.push(condition);
      }
    });

    const groups = Array.from(map.values());
    if (fallbackItems.length > 0) {
      groups.push({
        key: '__other__',
        label: UI_STRINGS.section.otherSubcategory,
        items: fallbackItems,
      });
    }
    return groups;
  }, [conditions, hasSubcategories]);

  const activeSubcategoryKey = useMemo(() => {
    if (selectedSubcategoryKey === 'all') return 'all';
    return subcategoryGroups.some((g) => g.key === selectedSubcategoryKey)
      ? selectedSubcategoryKey
      : 'all';
  }, [selectedSubcategoryKey, subcategoryGroups]);

  const visibleGroups = useMemo(() => {
    if (activeSubcategoryKey === 'all') return subcategoryGroups;
    return subcategoryGroups.filter((g) => g.key === activeSubcategoryKey);
  }, [activeSubcategoryKey, subcategoryGroups]);

  const handleBookmarkToggle = async (caseId: string) => {
    const saved = await toggleBookmark(caseId);
    showToast(saved ? UI_STRINGS.toasts.savedOffline : UI_STRINGS.toasts.removedOffline);
  };

  const renderConditionRow = (condition: ClinicalCase) => {
    const isSaved = bookmarkedIds.has(condition.id);

    return (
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
  };

  return (
    <div>
      {/* Teal Section Header with Top-End Settings Gear */}
      <header className="bg-[var(--teal)] text-white px-4 py-4">
        <div className="max-w-xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] pe-3 inline-flex items-center gap-1 text-sm font-medium text-white hover:underline focus-visible:outline-white"
            >
              <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
              <span>{t(UI_STRINGS.section.back)}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-white hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-white"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <BranchLogo section={section} size={34} />
            <h1 className="text-[22px] font-semibold leading-tight break-words">
              {sectionName}
            </h1>
          </div>
        </div>
      </header>

      {/* Conditions Body */}
      <div className="max-w-xl mx-auto px-4 pb-6">
        {conditions.length === 0 ? (
          <p className="py-6 text-base text-[var(--muted)] leading-relaxed">
            {t(UI_STRINGS.section.emptySectionMessage)}
          </p>
        ) : hasSubcategories ? (
          <div>
            {/* Top Horizontal Subcategory Filter Pills */}
            <div
              role="tablist"
              aria-label="Subcategory filters"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-4 pb-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeSubcategoryKey === 'all'}
                onClick={() => setSelectedSubcategoryKey('all')}
                className={`min-h-[44px] px-3.5 py-2 rounded-full text-sm whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition duration-150 active:scale-[0.98] ${
                  activeSubcategoryKey === 'all'
                    ? 'bg-[var(--teal)] text-white font-semibold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                <span>{t(UI_STRINGS.section.allFilter)}</span>
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full ${
                    activeSubcategoryKey === 'all'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--teal-tint)] text-[var(--teal-deep)] font-semibold'
                  }`}
                >
                  {conditions.length}
                </span>
              </button>

              {subcategoryGroups.map((group) => {
                const isSelected = group.key === activeSubcategoryKey;
                return (
                  <button
                    key={group.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedSubcategoryKey(group.key)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-full text-sm whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition duration-150 active:scale-[0.98] ${
                      isSelected
                        ? 'bg-[var(--teal)] text-white font-semibold'
                        : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                    }`}
                  >
                    <span>{t(group.label)}</span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--teal-tint)] text-[var(--teal-deep)] font-semibold'
                      }`}
                    >
                      {group.items.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Grouped Subsections (when "All" is selected) or Single Filtered List */}
            <div key={activeSubcategoryKey} className="animate-view-fade">
              {activeSubcategoryKey === 'all' ? (
                <div className="space-y-4">
                  {visibleGroups.map((group, idx) => (
                    <section key={group.key} aria-labelledby={`subcat-heading-${idx}`}>
                      <h2
                        id={`subcat-heading-${idx}`}
                        className="text-sm font-semibold text-[var(--teal-deep)] bg-[var(--teal-tint-soft)] border border-[#0F766E]/20 dark:border-[#7FE3D9]/20 px-3 py-1.5 rounded-lg mb-2 mt-4 flex items-center justify-between gap-2"
                      >
                        <span className="break-words">{t(group.label)}</span>
                        <span className="text-xs font-medium opacity-85 shrink-0">
                          ({group.items.length})
                        </span>
                      </h2>

                      <ul className="border-t border-[var(--line)]">
                        {group.items.map(renderConditionRow)}
                      </ul>
                    </section>
                  ))}
                </div>
              ) : (
                <ul className="border-t border-[var(--line)] mt-1">
                  {visibleGroups[0]?.items.map(renderConditionRow)}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <ul className="border-t border-[var(--line)] mt-2">
            {conditions.map(renderConditionRow)}
          </ul>
        )}
      </div>
    </div>
  );
};
