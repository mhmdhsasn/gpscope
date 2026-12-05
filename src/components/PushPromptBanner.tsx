import React from 'react';
import { Bell, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type { UsePush } from '../push/push';

interface Props {
  push: UsePush;
  /** Hide while the install banner occupies the same spot. */
  hidden?: boolean;
}

export const PushPromptBanner: React.FC<Props> = ({ push, hidden }) => {
  const { t } = useApp();
  const { status, prefs, busy, enable, dismissBanner } = push;
  if (hidden || status !== 'default' || !prefs.enabled || prefs.bannerDismissed) return null;

  return (
    <aside
      aria-label={t(UI_STRINGS.push.bannerTitle)}
      className="fixed bottom-[68px] inset-x-0 z-30 px-4 pointer-events-none"
    >
      <div className="pointer-events-auto w-full max-w-xl mx-auto bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-xl p-3 shadow-[0_8px_24px_rgba(22,32,42,0.14)] flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-[10px] bg-[#0F766E] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold leading-snug">{t(UI_STRINGS.push.bannerTitle)}</div>
            <p className="text-xs text-[var(--muted)] leading-relaxed mt-0.5">
              {t(UI_STRINGS.push.bannerBody)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => void enable()}
            className="min-h-[40px] px-3.5 py-2 rounded-[8px] bg-[#0F766E] text-white text-xs sm:text-sm font-semibold disabled:opacity-60"
          >
            {t(UI_STRINGS.push.enableBtn)}
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label={t(UI_STRINGS.push.bannerDismiss)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
