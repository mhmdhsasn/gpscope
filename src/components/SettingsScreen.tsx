import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { clearAllRecentSearches } from '../db/db';

interface SettingsScreenProps {
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const {
    lang,
    theme,
    doctorName,
    clinicName,
    setLang,
    setTheme,
    setDoctorName,
    setClinicName,
    t,
    showToast,
  } = useApp();

  const handleClearHistory = async () => {
    await clearAllRecentSearches();
    showToast(UI_STRINGS.settings.historyCleared);
  };

  return (
    <div>
      {/* Teal Header with Back Link */}
      <header className="bg-[var(--teal)] text-white px-4 py-4">
        <div className="max-w-xl mx-auto space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] pe-3 inline-flex items-center gap-1 text-sm font-medium text-white hover:underline focus-visible:outline-white"
          >
            <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
            <span>{t(UI_STRINGS.section.back)}</span>
          </button>

          <h1 className="text-[22px] font-semibold leading-tight">
            {t(UI_STRINGS.settings.title)}
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 py-5 space-y-6">
        {/* 1. Language Toggle + Dark Mode */}
        <section aria-labelledby="preferences-settings-heading" className="space-y-4">
          <h2
            id="preferences-settings-heading"
            className="text-lg font-semibold text-[var(--ink)]"
          >
            {t(UI_STRINGS.settings.preferencesHeading)}
          </h2>

          {/* AR / EN Language Toggle */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[var(--ink)]">
              {t(UI_STRINGS.settings.languageLabel)}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
                className={`min-h-[48px] px-4 py-2.5 rounded-[8px] text-base transition-colors duration-150 ${
                  lang === 'en'
                    ? 'bg-[var(--teal)] text-white font-bold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                {t(UI_STRINGS.settings.englishOption)}
              </button>

              <button
                type="button"
                aria-pressed={lang === 'ar'}
                onClick={() => setLang('ar')}
                className={`min-h-[48px] px-4 py-2.5 rounded-[8px] text-base transition-colors duration-150 ${
                  lang === 'ar'
                    ? 'bg-[var(--teal)] text-white font-bold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                {t(UI_STRINGS.settings.arabicOption)}
              </button>
            </div>
          </div>

          {/* Dark Mode Toggle */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[var(--ink)]">
              {t(UI_STRINGS.settings.themeLabel)}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => setTheme('light')}
                className={`min-h-[48px] px-4 py-2.5 rounded-[8px] text-base transition-colors duration-150 ${
                  theme === 'light'
                    ? 'bg-[var(--teal)] text-white font-bold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                {t(UI_STRINGS.settings.lightMode)}
              </button>

              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme('dark')}
                className={`min-h-[48px] px-4 py-2.5 rounded-[8px] text-base transition-colors duration-150 ${
                  theme === 'dark'
                    ? 'bg-[var(--teal)] text-white font-bold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                {t(UI_STRINGS.settings.darkMode)}
              </button>
            </div>
          </div>
        </section>

        {/* 2. Optional Doctor & Clinic Name for Prescription Sheet Letterhead */}
        <section
          aria-labelledby="letterhead-settings-heading"
          className="space-y-3 pt-4 border-t border-[var(--line)]"
        >
          <div>
            <h2
              id="letterhead-settings-heading"
              className="text-lg font-semibold text-[var(--ink)]"
            >
              {t(UI_STRINGS.settings.letterheadHeading)}
            </h2>
            <p className="text-sm text-[var(--muted)] mt-0.5 leading-relaxed">
              {t(UI_STRINGS.settings.letterheadHelp)}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="settings-doctor-name"
                className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
              >
                {t(UI_STRINGS.settings.doctorNameLabel)}
              </label>
              <input
                id="settings-doctor-name"
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder={t(UI_STRINGS.settings.doctorNamePlaceholder)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] text-base text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--teal)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="settings-clinic-name"
                className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
              >
                {t(UI_STRINGS.settings.clinicNameLabel)}
              </label>
              <input
                id="settings-clinic-name"
                type="text"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder={t(UI_STRINGS.settings.clinicNamePlaceholder)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] text-base text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--teal)] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* 3. Clear Local Search History */}
        <div className="pt-4 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={handleClearHistory}
            className="min-h-[44px] px-4 py-2 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
          >
            {t(UI_STRINGS.settings.clearHistoryBtn)}
          </button>
        </div>
      </div>
    </div>
  );
};
