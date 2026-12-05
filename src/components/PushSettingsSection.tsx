import React from 'react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type { UsePush } from '../push/push';

const Toggle: React.FC<{
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 rounded-[8px] bg-[var(--surface)] border border-[var(--line)]">
    <span className="text-base text-[var(--ink)]">{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-5 h-5 accent-[var(--teal)]"
    />
  </label>
);

export const PushSettingsSection: React.FC<{ push: UsePush }> = ({ push }) => {
  const { t } = useApp();
  const { status, prefs, busy, error, enable, disable, setCategory } = push;
  const on = status === 'granted' && prefs.enabled;

  return (
    <section
      aria-labelledby="push-settings-heading"
      className="space-y-3 pt-4 border-t border-[var(--line)]"
    >
      <div>
        <h2 id="push-settings-heading" className="text-lg font-semibold text-[var(--ink)]">
          {t(UI_STRINGS.push.heading)}
        </h2>
        <p className="text-sm text-[var(--muted)] mt-0.5 leading-relaxed">
          {t(UI_STRINGS.push.help)}
        </p>
      </div>

      {status === 'unsupported' && (
        <p className="text-sm text-[var(--muted)]">{t(UI_STRINGS.push.unsupportedHelp)}</p>
      )}
      {status === 'ios-install-needed' && (
        <p className="text-sm text-[var(--muted)] leading-relaxed">{t(UI_STRINGS.push.iosHelp)}</p>
      )}
      {status === 'denied' && (
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          {t(UI_STRINGS.push.deniedHelp)}
        </p>
      )}

      {(status === 'default' || (status === 'granted' && !prefs.enabled)) && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void enable()}
          className="min-h-[48px] px-4 py-2.5 rounded-[8px] bg-[var(--teal)] text-white text-base font-bold disabled:opacity-60"
        >
          {t(UI_STRINGS.push.enableBtn)}
        </button>
      )}

      {on && (
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-[var(--teal)]">{t(UI_STRINGS.push.activeLabel)}</p>
          <Toggle
            label={t(UI_STRINGS.push.dailyLabel)}
            checked={prefs.daily}
            onChange={(v) => void setCategory('daily', v)}
          />
          <Toggle
            label={t(UI_STRINGS.push.updatesLabel)}
            checked={prefs.updates}
            onChange={(v) => void setCategory('updates', v)}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void disable()}
            className="min-h-[44px] px-4 py-2 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] disabled:opacity-60"
          >
            {t(UI_STRINGS.push.disableBtn)}
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{t(UI_STRINGS.push.error)}</p>}
    </section>
  );
};
