import React, { useMemo, useState } from 'react';
import { ChevronDown, Search, Settings, X } from 'lucide-react';
import drugsData from '../data/drugs.json';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type { EgyptianDrugItem, LocalizedString } from '../types/clinical';
import { resolveText } from '../utils/arabicNormalize';
import { formatApproxPrice, sortTradeNamesByPrice } from '../utils/drugPricing';
import { buildSearchIndex, searchIndexedItems } from '../utils/smartSearch';

const DRUG_ITEMS = drugsData as EgyptianDrugItem[];

const DRUG_SEARCH_INDEX = buildSearchIndex(DRUG_ITEMS, (drug) => [
  { text: resolveText(drug.genericName, 'en'), weight: 1.5 },
  { text: resolveText(drug.genericName, 'ar'), weight: 1.5 },
  ...drug.tradeNames.map((brand) => ({ text: brand, weight: 1.5 })),
  ...(drug.keywords ?? []).map((kw) => ({ text: kw, weight: 1.3 })),
  { text: resolveText(drug.category, 'en'), weight: 1.15 },
  { text: resolveText(drug.category, 'ar'), weight: 1.15 },
  { text: resolveText(drug.forms, 'en'), weight: 1.0 },
  { text: resolveText(drug.forms, 'ar'), weight: 1.0 },
  { text: resolveText(drug.notes, 'en'), weight: 0.85 },
  { text: resolveText(drug.notes, 'ar'), weight: 0.85 },
]);

interface DrugsScreenProps {
  onOpenSettings: () => void;
}

export const DrugsScreen: React.FC<DrugsScreenProps> = ({ onOpenSettings }) => {
  const { lang, t } = useApp();
  const [query, setQuery] = useState('');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>('all');
  const [manualExpanded, setManualExpanded] = useState<Record<string, boolean>>({});

  // Dynamically derive unique category filter pills from drugs.json
  const categoryOptions = useMemo(() => {
    const map = new Map<string, LocalizedString>();
    DRUG_ITEMS.forEach((drug) => {
      const key = resolveText(drug.category, 'en');
      if (key && !map.has(key)) {
        map.set(key, drug.category);
      }
    });
    return Array.from(map.entries()).map(([key, label]) => ({
      key,
      label,
    }));
  }, []);

  const filteredDrugs = useMemo(() => {
    const categoryFiltered =
      selectedCategoryKey === 'all'
        ? DRUG_SEARCH_INDEX
        : DRUG_SEARCH_INDEX.filter(
            (entry) => resolveText(entry.item.category, 'en') === selectedCategoryKey
          );

    return searchIndexedItems(categoryFiltered, query);
  }, [query, selectedCategoryKey]);

  const autoExpandMatches = filteredDrugs.length > 0 && filteredDrugs.length <= 2;

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setManualExpanded({});
  };

  const handleCategoryChange = (nextCategory: string) => {
    setSelectedCategoryKey(nextCategory);
    setManualExpanded({});
  };

  const handleToggleDrug = (drugId: string, currentlyExpanded: boolean) => {
    setManualExpanded((prev) => ({
      ...prev,
      [drugId]: !currentlyExpanded,
    }));
  };

  return (
    <div>
      {/* Teal Header with Settings Gear Icon & Instant Search Bar */}
      <header className="bg-[#0F766E] text-white px-4 pt-3 pb-4">
        <div className="max-w-xl mx-auto space-y-3">
          <div className="h-10 flex items-center justify-between gap-3">
            <h1 className="text-[22px] font-semibold leading-tight">
              {t(UI_STRINGS.drugs.title)}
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

          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="w-5 h-5 text-[#566573] absolute start-3.5 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder={t(UI_STRINGS.drugs.searchPlaceholder)}
              aria-label={t(UI_STRINGS.drugs.searchPlaceholder)}
              className="w-full min-h-[48px] bg-white text-[#16202A] placeholder:text-[#566573] rounded-[10px] ps-11 pe-11 py-2.5 text-base border-0 focus:outline-none focus:ring-2 focus:ring-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQueryChange('')}
                aria-label={t(UI_STRINGS.home.clearSearch)}
                className="min-h-[44px] min-w-[44px] absolute end-1 inline-flex items-center justify-center text-[#566573] hover:text-[#16202A]"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 py-4 space-y-4">
        {/* Horizontal Scrollable Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Drug category filters"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategoryKey === 'all'}
            onClick={() => handleCategoryChange('all')}
            className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-sm whitespace-nowrap shrink-0 transition duration-150 active:scale-[0.98] ${
              selectedCategoryKey === 'all'
                ? 'bg-[var(--teal)] text-white font-bold'
                : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
            }`}
          >
            {t(UI_STRINGS.drugs.categories.all)}
          </button>

          {categoryOptions.map((cat) => {
            const isSelected = cat.key === selectedCategoryKey;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleCategoryChange(cat.key)}
                className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-sm whitespace-nowrap shrink-0 transition duration-150 active:scale-[0.98] ${
                  isSelected
                    ? 'bg-[var(--teal)] text-white font-bold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                {t(cat.label)}
              </button>
            );
          })}
        </div>

        {/* Spacious Drug Cards with Tap-to-Expand Dosing & Cautions */}
        {filteredDrugs.length === 0 ? (
          <p className="py-6 text-base text-[var(--muted)]">
            {t(UI_STRINGS.drugs.noMatches)}
          </p>
        ) : (
          <ul>
            {filteredDrugs.map((drug) => {
              const notesText = t(drug.notes).trim();
              const isExpanded = manualExpanded[drug.id] ?? autoExpandMatches;

              return (
                <li
                  key={drug.id}
                  className="bg-[var(--surface)] border border-[var(--line)] rounded-2xl p-4 mb-3 last:mb-0 shadow-xs"
                >
                  {/* Card Header (Always Visible) */}
                  <button
                    type="button"
                    onClick={() => handleToggleDrug(drug.id, isExpanded)}
                    aria-expanded={isExpanded}
                    className="w-full min-h-[44px] text-start rounded-xl transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]"
                  >
                    {/* Primary Title + Category Pill + Accordion Indicator */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex-1 min-w-0 flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
                        <h2 className="text-base font-bold text-[var(--ink)] leading-snug break-words">
                          {t(drug.genericName)}
                        </h2>

                        <span className="inline-flex items-center text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--teal-tint)] text-[var(--teal-deep)] leading-snug break-words">
                          {t(drug.category)}
                        </span>
                      </div>

                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 mt-1 text-[var(--muted)] shrink-0 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-[var(--teal-deep)]' : ''
                        }`}
                      />
                    </div>

                    {/* Trade Names Row (Sorted Cheapest-First When Priced in drugPrices.json) */}
                    {drug.tradeNames.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {sortTradeNamesByPrice(drug.tradeNames).map(
                          ({ brand, price }) =>
                            price !== null ? (
                              <span
                                key={brand}
                                className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md bg-teal-50/70 dark:bg-teal-950/35 text-slate-800 dark:text-slate-100 border border-[#0F766E]/30 dark:border-[#7FE3D9]/30 break-words"
                              >
                                <span dir="ltr">{brand}</span>
                                <span
                                  aria-hidden="true"
                                  className="text-[#0F766E]/70 dark:text-[#7FE3D9]/70"
                                >
                                  ·
                                </span>
                                <span className="font-semibold text-[#0F766E] dark:text-[#7FE3D9]">
                                  {formatApproxPrice(price, lang)}
                                </span>
                              </span>
                            ) : (
                              <span
                                key={brand}
                                dir="ltr"
                                className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 ring-1 ring-inset ring-slate-200/80 dark:ring-slate-700/70 break-words"
                              >
                                {brand}
                              </span>
                            )
                        )}
                      </div>
                    )}

                    {/* Forms Line */}
                    <div className="text-xs text-[var(--muted)] mt-2 leading-relaxed break-words">
                      {t(drug.forms)}
                    </div>
                  </button>

                  {/* Expanded Clinical Details: Adult Dose, Pediatric Dose, Notes & Cautions */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-[var(--line)] space-y-2.5">
                      {/* Adult Dose Box */}
                      <div className="rounded-xl bg-[var(--teal-tint-soft)] p-2.5">
                        <div className="text-xs font-bold text-[var(--teal-deep)] mb-0.5">
                          {t(UI_STRINGS.drugs.adultLabel)}
                        </div>
                        <p className="text-sm leading-relaxed text-[var(--ink)] break-words">
                          {t(drug.adultDose)}
                        </p>
                      </div>

                      {/* Pediatric Dose Box */}
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-0.5">
                          {t(UI_STRINGS.drugs.pedsLabel)}
                        </div>
                        <p className="text-sm leading-relaxed text-[var(--ink)] break-words">
                          {t(drug.pediatricDose)}
                        </p>
                      </div>

                      {/* Notes & Cautions Callout */}
                      {notesText && (
                        <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border-s-2 border-amber-500 p-2.5 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
                          <div className="font-bold mb-0.5">
                            {t(UI_STRINGS.drugs.notesLabel)}
                          </div>
                          <p className="break-words">{notesText}</p>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* Reference Pricing Disclaimer Footer */}
        <footer className="pt-2 pb-1 border-t border-[var(--line)]">
          <p className="text-xs text-[var(--muted)] leading-relaxed text-center">
            {t(UI_STRINGS.drugs.priceDisclaimer)}
          </p>
        </footer>
      </div>
    </div>
  );
};
