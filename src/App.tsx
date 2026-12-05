import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import casesData from './data/cases.json';
import { AppProvider, useApp } from './context/AppContext';
import { UI_STRINGS } from './data/uiStrings';
import { db } from './db/db';
import type { BranchSection, ClinicalCase, NavTabId } from './types/clinical';
import { BottomNav } from './components/BottomNav';
import { HomeScreen } from './components/HomeScreen';
import { SectionScreen } from './components/SectionScreen';
import { PrescriptionScreen } from './components/PrescriptionScreen';
import { FavoritesScreen } from './components/FavoritesScreen';
import { CalculatorsScreen } from './components/CalculatorsScreen';
import { DrugsScreen } from './components/DrugsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { InstallPromptBanner } from './components/InstallPromptBanner';
import { AiChatWidget } from './components/AiChatWidget';
import { usePush } from './push/push';
import { PushPromptBanner } from './components/PushPromptBanner';
import { DailyShiftTrapModal } from './components/DailyShiftTrapModal';

const CLINICAL_CASES = casesData as ClinicalCase[];

const DEFAULT_BRANCHES: BranchSection[] = [
  {
    id: 'emergency',
    name: 'Emergency',
    nameAr: 'الطوارئ',
    icon: 'Siren',
    logo: '/branches/emergency.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'internal-medicine',
    name: 'Internal Medicine',
    nameAr: 'الباطنة العامة',
    icon: 'Stethoscope',
    logo: '/branches/internal-medicine.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'pediatrics',
    name: 'Pediatrics',
    nameAr: 'الأطفال',
    icon: 'Baby',
    logo: '/branches/pediatrics.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'surgery',
    name: 'Surgery Clinic',
    nameAr: 'عيادة الجراحة',
    icon: 'Scissors',
    logo: '/branches/surgery.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'obgyn',
    name: 'Obstetrics & Gynecology',
    nameAr: 'النساء والتوليد',
    icon: 'HeartHandshake',
    logo: '/branches/obgyn.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'ophthalmology',
    name: 'Ophthalmology',
    nameAr: 'الرمد والعيون',
    icon: 'Eye',
    logo: '/branches/ophthalmology.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'ent',
    name: 'ENT',
    nameAr: 'الأنف والأذن والحنجرة',
    icon: 'Ear',
    logo: '/branches/ent.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'dermatology',
    name: 'Dermatology',
    nameAr: 'الجلدية',
    icon: 'Sparkles',
    logo: '/branches/dermatology.svg',
    accentColor: '#0F766E',
  },
  {
    id: 'how-to',
    name: 'How To?',
    nameAr: 'دليل المهارات',
    icon: 'BookOpen',
    logo: '/branches/how-to.svg',
    accentColor: '#0F766E',
  },
];

const SPLASH_SESSION_KEY = 'gp-scope-splash-shown';
const RECENTLY_VIEWED_KEY = 'gp-scope-recently-viewed';
const MAX_RECENTLY_VIEWED = 5;

const BrandSplashScreen: React.FC = () => {
  const { t } = useApp();

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-dvh flex flex-col items-center justify-center px-6 bg-[var(--bg)] text-[var(--ink)] transition-colors duration-200"
    >
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="w-24 h-24 rounded-[22px] bg-[#F1F4F6] border border-[var(--line)] p-1.5 flex items-center justify-center dark:brightness-95">
          <img
            src="/logo.png"
            alt="GP Scope"
            className="w-full h-full object-cover rounded-[18px]"
          />
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-[var(--ink)]">
            {t(UI_STRINGS.appTitle)}
          </h1>
          <p className="text-sm text-[var(--muted)]">
            {t(UI_STRINGS.splashSubtitle)}
          </p>
        </div>
      </div>
    </div>
  );
};

interface GPScopeNavSnapshot {
  __gpScope: true;
  depth: number;
  activeTab: NavTabId;
  activeSectionId: string | null;
  activeConditionId: string | null;
  isSettingsOpen: boolean;
  isNotificationsOpen: boolean;
  isAiChatOpen: boolean;
  isShiftTrapOpen: boolean;
}

const ROOT_NAV_SNAPSHOT: GPScopeNavSnapshot = {
  __gpScope: true,
  depth: 0,
  activeTab: 'home',
  activeSectionId: null,
  activeConditionId: null,
  isSettingsOpen: false,
  isNotificationsOpen: false,
  isAiChatOpen: false,
  isShiftTrapOpen: false,
};

function isValidNavTab(val: unknown): val is NavTabId {
  return (
    val === 'home' ||
    val === 'favorites' ||
    val === 'calculators' ||
    val === 'drugs'
  );
}

function parseHistorySnapshot(raw: unknown): GPScopeNavSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.__gpScope !== true) return null;

  const depth =
    typeof obj.depth === 'number' && Number.isFinite(obj.depth) && obj.depth >= 0
      ? Math.floor(obj.depth)
      : 0;

  return {
    __gpScope: true,
    depth,
    activeTab: isValidNavTab(obj.activeTab) ? obj.activeTab : 'home',
    activeSectionId:
      typeof obj.activeSectionId === 'string' ? obj.activeSectionId : null,
    activeConditionId:
      typeof obj.activeConditionId === 'string' ? obj.activeConditionId : null,
    isSettingsOpen: Boolean(obj.isSettingsOpen),
    isNotificationsOpen: Boolean(obj.isNotificationsOpen),
    isAiChatOpen: Boolean(obj.isAiChatOpen),
    isShiftTrapOpen: Boolean(obj.isShiftTrapOpen),
  };
}

function didPrimaryViewChange(
  prev: GPScopeNavSnapshot,
  next: GPScopeNavSnapshot
): boolean {
  return (
    prev.activeTab !== next.activeTab ||
    prev.activeSectionId !== next.activeSectionId ||
    prev.activeConditionId !== next.activeConditionId ||
    prev.isSettingsOpen !== next.isSettingsOpen
  );
}

type NavDirection = 'forward' | 'back' | 'tab';

function getPrimaryViewRank(snap: GPScopeNavSnapshot): number {
  if (snap.isSettingsOpen) return 3;
  if (snap.activeConditionId) return 2;
  if (snap.activeTab === 'home' && snap.activeSectionId) return 1;
  return 0;
}

function resolveNavDirection(
  prev: GPScopeNavSnapshot,
  next: GPScopeNavSnapshot
): NavDirection {
  const prevRank = getPrimaryViewRank(prev);
  const nextRank = getPrimaryViewRank(next);
  if (nextRank === 0 && prev.activeTab !== next.activeTab) return 'tab';
  if (nextRank > prevRank) return 'forward';
  if (nextRank < prevRank) return 'back';
  if (nextRank === 0) return 'tab';
  return next.depth < prev.depth ? 'back' : 'forward';
}

function isSameNavView(
  a: Omit<GPScopeNavSnapshot, '__gpScope' | 'depth'>,
  b: Omit<GPScopeNavSnapshot, '__gpScope' | 'depth'>
): boolean {
  return (
    a.activeTab === b.activeTab &&
    a.activeSectionId === b.activeSectionId &&
    a.activeConditionId === b.activeConditionId &&
    a.isSettingsOpen === b.isSettingsOpen &&
    a.isNotificationsOpen === b.isNotificationsOpen &&
    a.isAiChatOpen === b.isAiChatOpen &&
    a.isShiftTrapOpen === b.isShiftTrapOpen
  );
}

const GPScopeShell: React.FC = () => {
  const { toastMessage } = useApp();
  const [branches, setBranches] = useState<BranchSection[]>(DEFAULT_BRANCHES);
  const [nav, setNav] = useState<GPScopeNavSnapshot>(() => {
    if (typeof window === 'undefined') return ROOT_NAV_SNAPSHOT;
    return parseHistorySnapshot(window.history.state) ?? ROOT_NAV_SNAPSHOT;
  });

  const [navDirection, setNavDirection] = useState<NavDirection>('tab');
  const navRef = useRef<GPScopeNavSnapshot>(nav);
  const isBackPendingRef = useRef<boolean>(false);
  const pendingTargetAfterGoRef = useRef<GPScopeNavSnapshot | null>(null);

  const {
    activeTab,
    activeSectionId,
    activeConditionId,
    isSettingsOpen,
    isNotificationsOpen,
    isAiChatOpen,
    isShiftTrapOpen,
  } = nav;

  const applyNav = useCallback((next: GPScopeNavSnapshot) => {
    const prev = navRef.current;
    navRef.current = next;
    if (didPrimaryViewChange(prev, next)) {
      setNavDirection(resolveNavDirection(prev, next));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
    setNav(next);
  }, []);

  // Stamp root history entry on initial mount and sync all mobile Back / swipe-back gestures via popstate
  useEffect(() => {
    const existing = parseHistorySnapshot(window.history.state);
    if (!existing) {
      window.history.replaceState(ROOT_NAV_SNAPSHOT, '');
      navRef.current = ROOT_NAV_SNAPSHOT;
    }

    const handlePopState = (event: PopStateEvent) => {
      isBackPendingRef.current = false;

      if (pendingTargetAfterGoRef.current) {
        const target = pendingTargetAfterGoRef.current;
        pendingTargetAfterGoRef.current = null;
        window.history.replaceState(target, '');
        applyNav(target);
        return;
      }

      const restored = parseHistorySnapshot(event.state);
      if (restored) {
        applyNav(restored);
      } else {
        window.history.replaceState(ROOT_NAV_SNAPSHOT, '');
        applyNav(ROOT_NAV_SNAPSHOT);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyNav]);

  const pushNav = useCallback(
    (
      buildNext: (
        curr: GPScopeNavSnapshot
      ) => Omit<GPScopeNavSnapshot, '__gpScope' | 'depth'>
    ) => {
      const curr = navRef.current;
      const targetFields = buildNext(curr);
      if (isSameNavView(curr, targetFields)) return;

      const next: GPScopeNavSnapshot = {
        __gpScope: true,
        depth: curr.depth + 1,
        ...targetFields,
      };
      isBackPendingRef.current = false;
      window.history.pushState(next, '');
      applyNav(next);
    },
    [applyNav]
  );

  const stepBack = useCallback(
    (fallback?: (curr: GPScopeNavSnapshot) => GPScopeNavSnapshot) => {
      const curr = navRef.current;
      if (curr.depth > 0) {
        if (isBackPendingRef.current) return;
        isBackPendingRef.current = true;
        window.history.back();
        window.setTimeout(() => {
          isBackPendingRef.current = false;
        }, 180);
        return;
      }

      const next = fallback ? fallback(curr) : ROOT_NAV_SNAPSHOT;
      window.history.replaceState(next, '');
      applyNav(next);
    },
    [applyNav]
  );

  const [recentConditionIds, setRecentConditionIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((id): id is string => typeof id === 'string')
          .slice(0, MAX_RECENTLY_VIEWED);
      }
    } catch {
      // Ignore storage restrictions
    }
    return [];
  });

  const handleClearRecentlyViewed = useCallback(() => {
    setRecentConditionIds([]);
    try {
      localStorage.removeItem(RECENTLY_VIEWED_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [isInstallBannerVisible, setIsInstallBannerVisible] = useState(false);
  const push = usePush();

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => {
      setShowSplash(false);
      try {
        sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      } catch {
        // Ignore storage restrictions
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  // Dynamically load /branches/branches.json
  useEffect(() => {
    let cancelled = false;
    fetch('/branches/branches.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BranchSection[] | null) => {
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setBranches(data);
        }
      })
      .catch(() => {
        // Offline fallback already covered by DEFAULT_BRANCHES
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const bookmarks = useLiveQuery(
    () => db.bookmarks.orderBy('savedAt').reverse().toArray(),
    []
  );

  const recentSearches =
    useLiveQuery(() => db.recentSearches.orderBy('searchedAt').reverse().toArray(), []) ?? [];

  const safeBookmarks = bookmarks ?? [];

  const bookmarkedIds = useMemo(
    () => new Set(safeBookmarks.map((b) => b.caseId)),
    [safeBookmarks]
  );

  const activeCondition = useMemo(
    () => CLINICAL_CASES.find((c) => c.id === activeConditionId) ?? null,
    [activeConditionId]
  );

  const activeSection = useMemo(() => {
    const targetId =
      activeCondition?.sectionId ||
      activeCondition?.categoryId ||
      activeSectionId;
    if (!targetId) return null;
    return (
      branches.find((b) => b.id === targetId) ?? {
        id: targetId,
        name: targetId,
      }
    );
  }, [activeCondition, activeSectionId, branches]);

  const sectionConditions = useMemo(() => {
    if (!activeSectionId) return [];
    return CLINICAL_CASES.filter(
      (c) => (c.sectionId || c.categoryId) === activeSectionId
    );
  }, [activeSectionId]);

  // A tapped "shift trap" notification opens the app at /?open=shift-trap.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('open') === 'shift-trap') {
      params.delete('open');
      const qs = params.toString();
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash
      );
      pushNav((curr) => ({
        ...curr,
        isShiftTrapOpen: true,
        isNotificationsOpen: false,
        isAiChatOpen: false,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render centered brand splash while offline IndexedDB hydrates or during initial splash sequence
  if (showSplash || bookmarks === undefined) {
    return <BrandSplashScreen />;
  }

  const handleSelectTab = (tab: NavTabId) => {
    const curr = navRef.current;

    if (tab === 'home') {
      if (curr.depth === 0 && isSameNavView(curr, ROOT_NAV_SNAPSHOT)) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        return;
      }
      if (curr.depth > 0) {
        pendingTargetAfterGoRef.current = ROOT_NAV_SNAPSHOT;
        window.history.go(-curr.depth);
        return;
      }
      window.history.replaceState(ROOT_NAV_SNAPSHOT, '');
      applyNav(ROOT_NAV_SNAPSHOT);
      return;
    }

    const tabTarget: GPScopeNavSnapshot = {
      __gpScope: true,
      depth: 1,
      activeTab: tab,
      activeSectionId: null,
      activeConditionId: null,
      isSettingsOpen: false,
      isNotificationsOpen: false,
      isAiChatOpen: false,
      isShiftTrapOpen: false,
    };

    if (curr.depth === 0) {
      window.history.pushState(tabTarget, '');
      applyNav(tabTarget);
    } else if (curr.depth === 1) {
      if (isSameNavView(curr, tabTarget)) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        return;
      }
      window.history.replaceState(tabTarget, '');
      applyNav(tabTarget);
    } else {
      pendingTargetAfterGoRef.current = tabTarget;
      window.history.go(-(curr.depth - 1));
    }
  };

  const handleOpenSection = (sectionId: string) => {
    pushNav((curr) => ({
      ...curr,
      activeTab: 'home',
      activeSectionId: sectionId,
      activeConditionId: null,
      isSettingsOpen: false,
      isNotificationsOpen: false,
      isAiChatOpen: false,
      isShiftTrapOpen: false,
    }));
  };

  const handleOpenCondition = (caseId: string) => {
    setRecentConditionIds((prev) => {
      const next = [caseId, ...prev.filter((id) => id !== caseId)].slice(
        0,
        MAX_RECENTLY_VIEWED
      );
      try {
        localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });

    pushNav((curr) => ({
      ...curr,
      activeConditionId: caseId,
      isSettingsOpen: false,
      isNotificationsOpen: false,
      isAiChatOpen: false,
      isShiftTrapOpen: false,
    }));
  };

  const handleBackFromCondition = () => {
    stepBack((curr) => ({
      ...curr,
      activeConditionId: null,
    }));
  };

  const handleBackFromSection = () => {
    stepBack((curr) => ({
      ...curr,
      activeSectionId: null,
    }));
  };

  const handleOpenSettings = () => {
    pushNav((curr) => ({
      ...curr,
      isSettingsOpen: true,
      isNotificationsOpen: false,
      isAiChatOpen: false,
      isShiftTrapOpen: false,
    }));
  };

  const handleCloseSettings = () => {
    stepBack((curr) => ({
      ...curr,
      isSettingsOpen: false,
    }));
  };

  const handleOpenNotifications = () => {
    pushNav((curr) => ({
      ...curr,
      isNotificationsOpen: true,
      isAiChatOpen: false,
      isShiftTrapOpen: false,
    }));
  };

  const handleCloseNotifications = () => {
    stepBack((curr) => ({
      ...curr,
      isNotificationsOpen: false,
    }));
  };

  const handleOpenAiChat = () => {
    pushNav((curr) => ({
      ...curr,
      isAiChatOpen: true,
      isNotificationsOpen: false,
      isShiftTrapOpen: false,
    }));
  };

  const handleCloseAiChat = () => {
    stepBack((curr) => ({
      ...curr,
      isAiChatOpen: false,
    }));
  };

  const handleOpenShiftTrap = () => {
    pushNav((curr) => ({
      ...curr,
      isShiftTrapOpen: true,
      isNotificationsOpen: false,
      isAiChatOpen: false,
    }));
  };

  const handleCloseShiftTrap = () => {
    stepBack((curr) => ({
      ...curr,
      isShiftTrapOpen: false,
    }));
  };

  const activeViewKey = isSettingsOpen
    ? 'view-settings'
    : activeCondition && activeSection
      ? `view-case-${activeCondition.id}`
      : activeTab === 'home' && activeSectionId && activeSection
        ? `view-section-${activeSection.id}`
        : `view-tab-${activeTab}`;

  const activeViewAnimClass =
    navDirection === 'forward'
      ? 'animate-nav-forward'
      : navDirection === 'back'
        ? 'animate-nav-back'
        : 'animate-nav-tab';

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <main className="flex-1 w-full pb-28 overflow-x-clip">
        <div key={activeViewKey} className={activeViewAnimClass}>
          {isSettingsOpen ? (
            <SettingsScreen onBack={handleCloseSettings} push={push} />
          ) : activeCondition && activeSection ? (
            <PrescriptionScreen
              condition={activeCondition}
              section={activeSection}
              isBookmarked={bookmarkedIds.has(activeCondition.id)}
              onBack={handleBackFromCondition}
              onOpenSettings={handleOpenSettings}
            />
          ) : activeTab === 'home' && activeSectionId && activeSection ? (
            <SectionScreen
              section={activeSection}
              conditions={sectionConditions}
              bookmarkedIds={bookmarkedIds}
              onBack={handleBackFromSection}
              onOpenCondition={handleOpenCondition}
              onOpenSettings={handleOpenSettings}
            />
          ) : activeTab === 'favorites' ? (
            <FavoritesScreen
              cases={CLINICAL_CASES}
              bookmarks={safeBookmarks}
              onOpenCondition={handleOpenCondition}
              onOpenSettings={handleOpenSettings}
            />
          ) : activeTab === 'calculators' ? (
            <CalculatorsScreen onOpenSettings={handleOpenSettings} />
          ) : activeTab === 'drugs' ? (
            <DrugsScreen onOpenSettings={handleOpenSettings} />
          ) : (
            <HomeScreen
              branches={branches}
              cases={CLINICAL_CASES}
              bookmarks={safeBookmarks}
              recentConditionIds={recentConditionIds}
              recentSearches={recentSearches}
              onOpenSection={handleOpenSection}
              onOpenCondition={handleOpenCondition}
              onClearRecentlyViewed={handleClearRecentlyViewed}
              onOpenSettings={handleOpenSettings}
              onOpenShiftTrap={handleOpenShiftTrap}
              isNotificationsOpen={isNotificationsOpen}
              onOpenNotifications={handleOpenNotifications}
              onCloseNotifications={handleCloseNotifications}
            />
          )}
        </div>
      </main>

      <DailyShiftTrapModal
        isOpen={isShiftTrapOpen}
        onClose={handleCloseShiftTrap}
        onOpenCondition={handleOpenCondition}
      />

      {/* Action Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 inset-x-0 z-40 pointer-events-none flex justify-center px-4"
        >
          <div className="bg-[var(--ink)] text-[var(--bg)] px-4 py-2.5 rounded-[8px] text-sm font-semibold">
            {toastMessage}
          </div>
        </div>
      )}

      <InstallPromptBanner onVisibilityChange={setIsInstallBannerVisible} />

      {activeTab === 'home' && !activeSectionId && !activeCondition && !isSettingsOpen && (
        <PushPromptBanner push={push} hidden={isInstallBannerVisible || isAiChatOpen} />
      )}

      <AiChatWidget
        liftAboveBanner={isInstallBannerVisible}
        onOpenCondition={handleOpenCondition}
        isOpen={isAiChatOpen}
        onOpen={handleOpenAiChat}
        onClose={handleCloseAiChat}
      />

      <BottomNav
        activeTab={isSettingsOpen ? null : activeTab}
        onSelectTab={handleSelectTab}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <GPScopeShell />
    </AppProvider>
  );
}
