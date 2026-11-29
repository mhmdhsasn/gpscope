import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const displayStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return displayStandalone || iosStandalone;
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
  isIOSSafari: boolean;
}

let currentSnapshot: PwaInstallSnapshot = {
  deferredPrompt: null,
  isStandalone: isRunningStandalone(),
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

  currentSnapshot = {
    ...currentSnapshot,
    isStandalone: isRunningStandalone(),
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
    currentSnapshot = {
      ...currentSnapshot,
      deferredPrompt: null,
      isStandalone: true,
    };
    notifySubscribers();
  });

  const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
  mediaQuery?.addEventListener?.('change', (e: MediaQueryListEvent) => {
    if (e.matches) {
      currentSnapshot = {
        ...currentSnapshot,
        deferredPrompt: null,
        isStandalone: true,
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
      currentSnapshot = {
        ...currentSnapshot,
        deferredPrompt: null,
        isStandalone:
          choice.outcome === 'accepted' ? true : currentSnapshot.isStandalone,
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
    isIOSSafari: snapshot.isIOSSafari,
    promptInstall,
  };
}
