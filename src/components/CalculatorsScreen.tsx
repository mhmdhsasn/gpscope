import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type { BilingualText } from '../types/clinical';
import { ABGInterpreterTool } from './tools/ABGInterpreterTool';
import { PediatricDoseCalculatorTool } from './tools/PediatricDoseCalculatorTool';
import { PediatricIVFluidsTool } from './tools/PediatricIVFluidsTool';
import { RenalCalciumTool } from './tools/RenalCalciumTool';

interface CalculatorsScreenProps {
  onOpenSettings: () => void;
}

type CalculatorTabId = 'peds' | 'abg' | 'peds-fluids' | 'renal-ca';

const CALCULATOR_TABS: { id: CalculatorTabId; label: BilingualText }[] = [
  { id: 'peds', label: UI_STRINGS.calculators.pedsTab },
  { id: 'abg', label: UI_STRINGS.calculators.abgTab },
  { id: 'peds-fluids', label: UI_STRINGS.calculators.pedsFluidsTab },
  { id: 'renal-ca', label: UI_STRINGS.calculators.renalCaTab },
];

export const CalculatorsScreen: React.FC<CalculatorsScreenProps> = ({
  onOpenSettings,
}) => {
  const { t } = useApp();
  const [activeCalc, setActiveCalc] = useState<CalculatorTabId>('peds');

  return (
    <div>
      {/* Teal Header with Settings Gear Icon */}
      <header className="h-16 bg-[#0F766E] text-white px-4 flex items-center">
        <div className="w-full max-w-xl mx-auto flex items-center justify-between gap-3">
          <h1 className="text-[22px] font-semibold leading-tight">
            {t(UI_STRINGS.calculators.title)}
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

      <div className="max-w-xl mx-auto px-4 py-4 space-y-4">
        {/* Scrollable Top Calculator Tabs */}
        <div
          role="tablist"
          aria-label={t(UI_STRINGS.calculators.title)}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {CALCULATOR_TABS.map((tab) => {
            const isSelected = activeCalc === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveCalc(tab.id)}
                className={`min-h-[44px] px-4 py-2 rounded-[8px] text-sm whitespace-nowrap shrink-0 transition duration-150 active:scale-[0.98] ${
                  isSelected
                    ? 'bg-[var(--teal)] text-white font-bold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                {t(tab.label)}
              </button>
            );
          })}
        </div>

        <div key={activeCalc} className="animate-view-fade">
          {activeCalc === 'peds' && <PediatricDoseCalculatorTool />}
          {activeCalc === 'abg' && <ABGInterpreterTool />}
          {activeCalc === 'peds-fluids' && <PediatricIVFluidsTool />}
          {activeCalc === 'renal-ca' && <RenalCalciumTool />}
        </div>
      </div>
    </div>
  );
};
