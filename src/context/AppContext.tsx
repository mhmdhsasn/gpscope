import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  BilingualList,
  BilingualText,
  Language,
  LocalizedList,
  LocalizedString,
  ThemeMode,
} from '../types/clinical';
import { resolveList, resolveText } from '../utils/arabicNormalize';

interface AppContextValue {
  lang: Language;
  isRTL: boolean;
  theme: ThemeMode;
  doctorName: string;
  clinicName: string;
  toastMessage: string | null;
  toggleLang: () => void;
  setLang: (lang: Language) => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setDoctorName: (name: string) => void;
  setClinicName: (name: string) => void;
  t: (text: LocalizedString | undefined) => string;
  tList: (list: LocalizedList | undefined) => string[];
  showToast: (text: BilingualText) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const LANG_STORAGE_KEY = 'gp-scope-lang';
const THEME_STORAGE_KEY = 'gp-scope-theme';
const DOCTOR_NAME_KEY = 'quick-rx-doctor-name';
const CLINIC_NAME_KEY = 'quick-rx-clinic-name';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [doctorName, setDoctorNameState] = useState<string>(() => {
    try {
      return localStorage.getItem(DOCTOR_NAME_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const [clinicName, setClinicNameState] = useState<string>(() => {
    try {
      return localStorage.getItem(CLINIC_NAME_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    const metaTheme = document.getElementById('theme-color-meta');
    if (theme === 'dark') {
      root.classList.add('dark');
      if (metaTheme) metaTheme.setAttribute('content', '#0F171E');
    } else {
      root.classList.remove('dark');
      if (metaTheme) metaTheme.setAttribute('content', '#0F766E');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setDoctorName = useCallback((name: string) => {
    setDoctorNameState(name);
    try {
      localStorage.setItem(DOCTOR_NAME_KEY, name);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setClinicName = useCallback((name: string) => {
    setClinicNameState(name);
    try {
      localStorage.setItem(CLINIC_NAME_KEY, name);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const t = useCallback(
    (text: LocalizedString | undefined) => resolveText(text, lang),
    [lang]
  );

  const tList = useCallback(
    (list: LocalizedList | undefined) => resolveList(list as BilingualList | string[] | undefined, lang),
    [lang]
  );

  const showToast = useCallback(
    (text: BilingualText) => {
      setToastMessage(lang === 'ar' ? text.ar : text.en);
    },
    [lang]
  );

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      isRTL: lang === 'ar',
      theme,
      doctorName,
      clinicName,
      toastMessage,
      toggleLang,
      setLang,
      toggleTheme,
      setTheme,
      setDoctorName,
      setClinicName,
      t,
      tList,
      showToast,
    }),
    [
      lang,
      theme,
      doctorName,
      clinicName,
      toastMessage,
      toggleLang,
      setLang,
      toggleTheme,
      setTheme,
      setDoctorName,
      setClinicName,
      t,
      tList,
      showToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
