import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { usePwaInstall } from '../utils/pwaInstall';
import { GPScopeLogoMark } from './GPScopeLogoMark';

const DISMISS_SESSION_KEY = 'gp-scope-install-banner-dismissed';

interface InstallPromptBannerProps {
  onVisibilityChange?: (visible: boolean) => void;
}

export const InstallPromptBanner: React.FC<InstallPromptBannerProps> = ({
  onVisibilityChange,
}) => {
  const { t } = useApp();
  const { canPromptInstall, isStandalone, isIOSSafari, promptInstall } =
    usePwaInstall();

  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleInstallClick = async () => {
    await promptInstall();
    setIsDismissed(true);
  };

  const showNativeInstall = canPromptInstall;
  const showIOSHint = !showNativeInstall && isIOSSafari;
  const isVisible =
    !isStandalone && !isDismissed && (showNativeInstall || showIOSHint);

  useEffect(() => {
    onVisibilityChange?.(isVisible);
  }, [isVisible, onVisibilityChange]);

  if (!isVisible) {
    return null;
  }

  return (
    <aside
      aria-label={t(UI_STRINGS.installBanner.title)}
      className="fixed bottom-[68px] inset-x-0 z-30 px-4 pointer-events-none"
    >
      <div className="pointer-events-auto w-full max-w-xl mx-auto bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-xl p-3 shadow-[0_8px_24px_rgba(22,32,42,0.14)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)] flex items-center justify-between gap-2.5">
        {/* App Badge + Title & Subtitle */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-[10px] bg-[#0F766E] flex items-center justify-center shrink-0">
            <GPScopeLogoMark className="w-7 h-7" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[var(--ink)] leading-snug break-words">
              {t(UI_STRINGS.installBanner.title)}
            </div>
            <p className="text-xs text-[var(--muted)] leading-relaxed mt-0.5 break-words">
              {showNativeInstall ? (
                t(UI_STRINGS.installBanner.subtitlePrompt)
              ) : (
                <span className="inline-flex flex-wrap items-center gap-1">
                  <Share
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-[var(--teal)] dark:text-[var(--teal-deep)] shrink-0 inline"
                  />
                  <span>{t(UI_STRINGS.installBanner.subtitleIOS)}</span>
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Actions: Primary Install Button (when supported) + Dismiss (×) */}
        <div className="flex items-center gap-1 shrink-0">
          {showNativeInstall && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[40px] px-3.5 py-2 rounded-[8px] bg-[#0F766E] hover:opacity-95 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-opacity duration-150"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(UI_STRINGS.installBanner.installBtn)}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t(UI_STRINGS.installBanner.dismissAriaLabel)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] shrink-0 transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
