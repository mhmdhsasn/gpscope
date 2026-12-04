import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, ChevronLeft, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { toggleBookmark } from '../db/db';
import type { BranchSection, ClinicalCase, LocalizedText } from '../types/clinical';
import { resolveText } from '../utils/arabicNormalize';
import { BranchLogo } from './BranchLogo';
import { HowToMascotIcon, recordHowToOpened } from './HowToMascotIcon';

// Easy-to-edit dialogue lines for the interactive "How To?" mascot box
export const HOW_TO_MESSAGES: string[] = [
  'Coming soon... قريباً جداً',
];

const TYPEWRITER_SPEED_MS = 30;

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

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
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Interactive "How To?" mascot & retro typewriter state
  const [messageIndex, setMessageIndex] = useState<number>(0);
  const [typedCount, setTypedCount] = useState<number>(0);
  const [mascotTapKey, setMascotTapKey] = useState<number>(0);
  const [isMascotWinking, setIsMascotWinking] = useState<boolean>(false);
  const winkTimerRef = useRef<number | null>(null);

  const isHowToSection = section.id === 'how-to';

  const currentMessageChars = useMemo(
    () => Array.from(HOW_TO_MESSAGES[messageIndex] ?? ''),
    [messageIndex]
  );

  const isTyping = isHowToSection && typedCount < currentMessageChars.length;
  const displayedMessage = useMemo(
    () => currentMessageChars.slice(0, typedCount).join(''),
    [currentMessageChars, typedCount]
  );

  useEffect(() => {
    setSelectedSubcategoryKey('all');
    setSearchQuery('');
    if (section.id === 'how-to') {
      recordHowToOpened();
      setMessageIndex(0);
      setTypedCount(
        prefersReducedMotionNow()
          ? Array.from(HOW_TO_MESSAGES[0] ?? '').length
          : 0
      );
    }
  }, [section.id]);

  useEffect(() => {
    return () => {
      if (winkTimerRef.current !== null) {
        window.clearTimeout(winkTimerRef.current);
      }
    };
  }, []);

  // Typewriter character interval (~30ms/char, instant under prefers-reduced-motion)
  useEffect(() => {
    if (!isHowToSection) return;

    if (prefersReducedMotionNow()) {
      setTypedCount(currentMessageChars.length);
      return;
    }

    if (typedCount >= currentMessageChars.length) return;

    const timer = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= currentMessageChars.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, TYPEWRITER_SPEED_MS);

    return () => window.clearInterval(timer);
  }, [isHowToSection, currentMessageChars, typedCount]);

  const triggerMascotReaction = useCallback(() => {
    setMascotTapKey((prev) => prev + 1);
    setIsMascotWinking(true);
    if (winkTimerRef.current !== null) {
      window.clearTimeout(winkTimerRef.current);
    }
    winkTimerRef.current = window.setTimeout(() => {
      setIsMascotWinking(false);
    }, 520);
  }, []);

  const advanceToNextMessage = useCallback(() => {
    setMessageIndex((prev) => {
      const nextIdx = (prev + 1) % HOW_TO_MESSAGES.length;
      const nextLen = Array.from(HOW_TO_MESSAGES[nextIdx] ?? '').length;
      setTypedCount(prefersReducedMotionNow() ? nextLen : 0);
      return nextIdx;
    });
  }, []);

  const handleMascotTap = useCallback(() => {
    triggerMascotReaction();
    advanceToNextMessage();
  }, [triggerMascotReaction, advanceToNextMessage]);

  const handleDialogueBoxTap = useCallback(() => {
    if (typedCount < currentMessageChars.length) {
      setTypedCount(currentMessageChars.length);
      return;
    }
    triggerMascotReaction();
    advanceToNextMessage();
  }, [typedCount, currentMessageChars.length, triggerMascotReaction, advanceToNextMessage]);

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
    const base =
      activeSubcategoryKey === 'all'
        ? subcategoryGroups
        : subcategoryGroups.filter((g) => g.key === activeSubcategoryKey);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          const title = item.title;
          const en = (typeof title === 'string' ? title : title?.en || '').toLowerCase();
          const ar = (typeof title === 'string' ? '' : title?.ar || '').toLowerCase();
          return en.includes(q) || ar.includes(q);
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [activeSubcategoryKey, subcategoryGroups, searchQuery]);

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
            {isHowToSection ? (
              <div className="w-[34px] h-[34px] rounded-[9px] bg-[#E3F2EF] border border-white/40 flex items-center justify-center shrink-0">
                <HowToMascotIcon
                  sizeClassName="w-7 h-7"
                  showCornerBadge={false}
                  isWinking={isMascotWinking}
                />
              </div>
            ) : (
              <BranchLogo section={section} size={34} />
            )}
            <h1 className="text-[22px] font-semibold leading-tight break-words">
              {sectionName}
            </h1>
          </div>
        </div>
      </header>

      {/* Conditions Body */}
      <div className="max-w-xl mx-auto px-4 pb-24">
        {isHowToSection ? (
          <div className="pt-12 pb-8 px-2 flex flex-col items-center justify-center">
            {/* Large Interactive Mascot Button */}
            <button
              type="button"
              onClick={handleMascotTap}
              aria-label="Tap mascot to cycle message"
              className="relative p-4 rounded-3xl bg-[var(--teal-tint)]/55 border border-[var(--teal)]/20 cursor-pointer transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--teal)]"
            >
              <div
                key={mascotTapKey}
                className={mascotTapKey > 0 ? 'howto-anim-tap-pop' : undefined}
              >
                <HowToMascotIcon
                  sizeClassName="w-28 h-28 sm:w-32 sm:h-32"
                  showCornerBadge={false}
                  isWinking={isMascotWinking}
                  isTalking={isTyping}
                />
              </div>
            </button>

            {/* Retro RPG Speech Pointer + Typewriter Dialogue Box */}
            <div className="w-full max-w-sm mt-5 relative">
              <div
                aria-hidden="true"
                className="w-3 h-3 rotate-45 bg-[var(--bg)] dark:bg-[var(--surface)] border-t-2 border-l-2 border-[var(--teal)]/40 mx-auto -mb-[7px] relative z-10"
              />

              <button
                type="button"
                onClick={handleDialogueBoxTap}
                className="w-full rounded-lg bg-[var(--bg)] dark:bg-[var(--surface)] border-2 border-[var(--teal)]/40 shadow-[3px_3px_0px_rgba(15,118,110,0.2)] dark:shadow-[3px_3px_0px_rgba(127,227,217,0.16)] px-4 py-3.5 text-start cursor-pointer transition-transform duration-150 active:translate-x-[1px] active:translate-y-[1px]"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[var(--teal)]/15">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--teal)] dark:text-[var(--teal-deep)]">
                    GP GUIDE
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] text-[var(--muted)]"
                  >
                    {messageIndex + 1}/{HOW_TO_MESSAGES.length}
                  </span>
                </div>

                <p
                  dir="auto"
                  style={{
                    fontFamily:
                      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "IBM Plex Sans Arabic", monospace',
                  }}
                  className="font-mono text-sm font-medium text-[var(--ink)] leading-relaxed min-h-[44px] break-words"
                >
                  <span>{displayedMessage}</span>
                  <span
                    aria-hidden="true"
                    className="inline-block ms-0.5 text-[var(--teal)] dark:text-[var(--teal-deep)] howto-cursor-blink"
                  >
                    ▋
                  </span>
                </p>

                <div className="mt-1.5 flex items-center justify-end">
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] text-[var(--muted)]"
                  >
                  </span>
                </div>
              </button>
            </div>
          </div>
        ) : conditions.length === 0 ? (
          <p className="py-6 text-base text-[var(--muted)] leading-relaxed">
            {t(UI_STRINGS.section.emptySectionMessage)}
          </p>
        ) : hasSubcategories ? (
          <div>
            {/* Inline Section Search */}
            <div className="relative mt-3 mb-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'ar' ? `ابحث في ${sectionName}...` : `Search in ${sectionName}...`
                }
                className="w-full h-10 pl-3.5 pr-9 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--teal)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] text-base leading-none px-1"
                >
                  ×
                </button>
              )}
            </div>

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
                className={`min-h-[42px] px-3 py-2 border-b-2 text-sm whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors duration-150 ${
                  activeSubcategoryKey === 'all'
                    ? 'border-[var(--teal)] text-[var(--teal)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                <span>{t(UI_STRINGS.section.allFilter)}</span>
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
                    className={`min-h-[42px] px-3 py-2 border-b-2 text-sm whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors duration-150 ${
                      isSelected
                        ? 'border-[var(--teal)] text-[var(--teal)] font-semibold'
                        : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                    }`}
                  >
                    <span>{t(group.label)}</span>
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
                        className="text-xs font-bold uppercase tracking-wider text-[var(--teal-deep)] pt-3 pb-2 border-b border-[var(--line)] flex items-center justify-between"
                      >
                        <span className="break-words">{t(group.label)}</span>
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
