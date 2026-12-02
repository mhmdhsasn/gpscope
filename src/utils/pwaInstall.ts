import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const PWA_INSTALLED_STORAGE_KEY = 'gp_scope_pwa_installed';

function readPersistedInstalledFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PWA_INSTALLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function persistInstalledFlag(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PWA_INSTALLED_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage restrictions
  }
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const displayStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return displayStandalone || iosStandalone;
}

export function isPwaInstalled(): boolean {
  return isRunningStandalone() || readPersistedInstalledFlag();
}

export function detectIOSSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' &&
      window.navigator.maxTouchPoints > 1);
  if (!isIOS) return false;
  return /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
}

interface PwaInstallSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
  isInstalled: boolean;
  isIOSSafari: boolean;
}

let currentSnapshot: PwaInstallSnapshot = {
  deferredPrompt: null,
  isStandalone: isRunningStandalone(),
  isInstalled: isPwaInstalled(),
  isIOSSafari: detectIOSSafari(),
};

const subscribers = new Set<() => void>();
let listenersInitialized = false;

function notifySubscribers(): void {
  subscribers.forEach((listener) => listener());
}

export function initPwaInstallListeners(): void {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  const standalone = isRunningStandalone();
  if (standalone) {
    persistInstalledFlag();
  }

  currentSnapshot = {
    ...currentSnapshot,
    isStandalone: standalone,
    isInstalled: standalone || readPersistedInstalledFlag(),
    isIOSSafari: detectIOSSafari(),
  };

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    currentSnapshot = {
      ...currentSnapshot,
      deferredPrompt: e as BeforeInstallPromptEvent,
    };
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    persistInstalledFlag();
    currentSnapshot = {
      ...currentSnapshot,
      deferredPrompt: null,
      isStandalone: true,
      isInstalled: true,
    };
    notifySubscribers();
  });

  const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
  mediaQuery?.addEventListener?.('change', (e: MediaQueryListEvent) => {
    if (e.matches) {
      persistInstalledFlag();
      currentSnapshot = {
        ...currentSnapshot,
        deferredPrompt: null,
        isStandalone: true,
        isInstalled: true,
      };
      notifySubscribers();
    }
  });
}

// Attach listeners immediately at module load so early `beforeinstallprompt` events are captured
initPwaInstallListeners();

export function usePwaInstall() {
  const [snapshot, setSnapshot] = useState<PwaInstallSnapshot>(() => {
    initPwaInstallListeners();
    return currentSnapshot;
  });

  useEffect(() => {
    initPwaInstallListeners();
    const handleChange = () => setSnapshot(currentSnapshot);
    subscribers.add(handleChange);
    handleChange();
    return () => {
      subscribers.delete(handleChange);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > => {
    const promptEvent = currentSnapshot.deferredPrompt;
    if (!promptEvent) {
      return 'unavailable';
    }
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      const accepted = choice.outcome === 'accepted';
      if (accepted) {
        persistInstalledFlag();
      }
      currentSnapshot = {
        ...currentSnapshot,
        deferredPrompt: null,
        isStandalone: accepted ? true : currentSnapshot.isStandalone,
        isInstalled: accepted ? true : currentSnapshot.isInstalled,
      };
      notifySubscribers();
      return choice.outcome;
    } catch {
      currentSnapshot = {
        ...currentSnapshot,
        deferredPrompt: null,
      };
      notifySubscribers();
      return 'dismissed';
    }
  }, []);

  return {
    deferredPrompt: snapshot.deferredPrompt,
    canPromptInstall: snapshot.deferredPrompt !== null,
    isStandalone: snapshot.isStandalone,
    isInstalled: snapshot.isInstalled,
    isIOSSafari: snapshot.isIOSSafari,
    promptInstall,
  };
}
