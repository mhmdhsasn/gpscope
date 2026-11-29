import React from 'react';
import { Bookmark, Calculator, Home, Pill } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type { NavTabId } from '../types/clinical';

interface BottomNavProps {
  activeTab: NavTabId | null;
  onSelectTab: (tab: NavTabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  const { t } = useApp();

  const items: Array<{
    id: NavTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: t(UI_STRINGS.nav.home), icon: Home },
    { id: 'favorites', label: t(UI_STRINGS.nav.favorites), icon: Bookmark },
    { id: 'calculators', label: t(UI_STRINGS.nav.calculators), icon: Calculator },
    { id: 'drugs', label: t(UI_STRINGS.nav.drugs), icon: Pill },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-30 bg-[var(--bg)] border-t border-[var(--line)] pb-safe"
    >
      <div className="max-w-xl mx-auto grid grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[56px] px-1 py-2 flex flex-col items-center justify-center gap-1 text-center ${
                isActive
                  ? 'text-[var(--teal)] dark:text-[var(--teal-deep)] font-semibold'
                  : 'text-[var(--muted)] font-normal hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-xs leading-tight break-words">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
