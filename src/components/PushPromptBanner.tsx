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
      className="fixed top-[140px] inset-x-0 z-40 px-3 pointer-events-none"
    >
      <div className="pointer-events-auto relative w-full max-w-xl mx-auto bg-[#0F766E] text-white border border-white/15 rounded-xl p-3 shadow-[0_12px_30px_rgba(15,118,110,0.45)]">
        <button
          type="button"
          onClick={dismissBanner}
          aria-label={t(UI_STRINGS.push.bannerDismiss)}
          className="absolute top-1.5 end-1.5 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-white/70 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-start gap-3 pe-10">
          <div className="w-10 h-10 rounded-[10px] bg-white/15 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 text-sm font-semibold leading-snug text-white">
            {t(UI_STRINGS.push.bannerTitle)}
          </div>
        </div>
        <p className="text-xs text-white/85 leading-relaxed mt-1.5">
          {t(UI_STRINGS.push.bannerBody)}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() => void enable()}
          className="mt-3 w-full min-h-[40px] px-3.5 py-2 rounded-[8px] bg-white text-[#0F766E] text-sm font-bold disabled:opacity-70"
        >
          {t(UI_STRINGS.push.enableBtn)}
        </button>
      </div>
    </aside>
  );
};
