import React, { useEffect, useMemo } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import casesData from '../data/cases.json';
import { useShiftTrapProgress } from '../data/shiftTraps';
import type { ClinicalCase } from '../types/clinical';
import { GPScopeLogoMark } from './GPScopeLogoMark';

interface DailyShiftTrapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCondition?: (caseId: string) => void;
}

const CLINICAL_CASES = casesData as ClinicalCase[];
const OPTION_LETTERS = ['A', 'B', 'C'] as const;

export const DailyShiftTrapModal: React.FC<DailyShiftTrapModalProps> = ({
  isOpen,
  onClose,
  onOpenCondition,
}) => {
  const {
    todayKey,
    todayTrap,
    todayAttempt,
    isAnsweredToday,
    streak,
    weekCells,
    submitTodayAnswer,
  } = useShiftTrapProgress();

  const validCaseIds = useMemo(
    () => new Set(CLINICAL_CASES.map((c) => c.id)),
    []
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasValidRelatedCase = Boolean(
    todayTrap.relatedCaseId &&
      validCaseIds.has(todayTrap.relatedCaseId) &&
      onOpenCondition
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-shift-trap-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        dir="ltr"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88dvh] bg-[var(--bg)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl border border-[var(--line)] shadow-md flex flex-col overflow-hidden text-left"
      >
        {/* 1. Solid #0F766E Teal Header + Shift Streak Counter */}
        <header className="h-14 px-4 bg-[#0F766E] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <GPScopeLogoMark className="w-6 h-6" />
            <h2
              id="daily-shift-trap-title"
              className="font-display text-base sm:text-[17px] font-bold tracking-tight text-white leading-none truncate"
            >
              Daily Shift Trap
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#0B5A53] border border-white/20 text-xs font-semibold text-white whitespace-nowrap">
              Shift Streak: {streak}d
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Daily Shift Trap"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] text-white hover:bg-white/10 focus-visible:outline-white transition-colors duration-150"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* 2. 7-Day Weekly Progress Strip (Sat–Fri with Day Numbers) */}
        <section
          aria-label="7-day shift progress"
          className="px-3.5 py-3 bg-[var(--surface)] border-b border-[var(--line)] shrink-0"
        >
          <div className="grid grid-cols-7 gap-1.5">
            {weekCells.map((cell) => {
              const isCompleted = cell.status === 'completed';
              const isTodayPending = cell.status === 'today-pending';
              const isUpcoming = cell.status === 'upcoming';

              return (
                <div
                  key={cell.dateKey}
                  className={`py-1.5 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-colors ${
                    isTodayPending
                      ? 'bg-[var(--bg)] border-[#0F766E] ring-1 ring-[#0F766E]'
                      : isCompleted && cell.isToday
                        ? 'bg-teal-50/70 dark:bg-teal-950/35 border-[#0F766E]/60'
                        : 'bg-[var(--bg)] border-[var(--line)]'
                  } ${isUpcoming ? 'opacity-65' : ''}`}
                >
                  <span
                    className={`text-[10px] font-semibold leading-none ${
                      cell.isToday
                        ? 'text-[#0F766E] dark:text-[#7FE3D9]'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    {cell.dayShort}
                  </span>

                  <span
                    className={`text-xs font-bold leading-none ${
                      cell.isToday
                        ? 'text-[var(--ink)]'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {/* Status Circle: Filled #0F766E Check | Active Ring Today | Muted Outline */}
                  {isCompleted ? (
                    <span
                      aria-label={`${cell.dayShort} ${cell.dayNumber}: Completed`}
                      className="w-5 h-5 rounded-full bg-[#0F766E] text-white inline-flex items-center justify-center"
                    >
                      <Check className="w-3 h-3 stroke-[2.75]" aria-hidden="true" />
                    </span>
                  ) : isTodayPending ? (
                    <span
                      aria-label={`${cell.dayShort} ${cell.dayNumber}: Today pending`}
                      className="w-5 h-5 rounded-full border-2 border-[#0F766E] bg-teal-50 dark:bg-teal-950/50 inline-flex items-center justify-center"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E]" />
                    </span>
                  ) : (
                    <span
                      aria-label={`${cell.dayShort} ${cell.dayNumber}: ${cell.status}`}
                      className="w-5 h-5 rounded-full border border-slate-300 dark:border-[var(--line)]"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Scrollable Vignette, 1-Tap Options & Clinical Pearl */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Specialty Pill + Date */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[var(--teal-tint)] text-[var(--teal-deep)] text-xs font-semibold">
              {todayTrap.specialty}
            </span>
            <time
              dateTime={todayKey}
              className="text-xs font-medium text-[var(--muted)]"
            >
              {todayKey}
            </time>
          </div>

          {/* Clinical Vignette */}
          <p className="font-sans text-[15px] font-medium text-[var(--ink)] leading-relaxed break-words">
            {todayTrap.vignette}
          </p>

          {/* 3 Interactive Choices */}
          <div className="space-y-2.5" role="group" aria-label="Answer options">
            {todayTrap.options.map((optText, idx) => {
              const isCorrectOption = idx === todayTrap.correctIndex;
              const isSelectedWrong =
                isAnsweredToday &&
                todayAttempt?.selectedIndex === idx &&
                !isCorrectOption;
              const isRevealedCorrect = isAnsweredToday && isCorrectOption;
              const isUnselectedMuted =
                isAnsweredToday && !isCorrectOption && !isSelectedWrong;

              let cardClasses =
                'border-[#D9E0E5] dark:border-[var(--line)] bg-white dark:bg-[var(--surface)] hover:border-[#0F766E] hover:bg-teal-50/30 dark:hover:bg-teal-950/25 text-[var(--ink)]';
              let badgeClasses =
                'border border-[#D9E0E5] dark:border-[var(--line)] bg-[var(--surface)] dark:bg-[var(--bg)] text-[var(--muted)]';

              if (isRevealedCorrect) {
                cardClasses =
                  'border-[#0F766E] bg-[#E3F2EF]/80 dark:bg-teal-950/45 text-[#0B5A53] dark:text-[#7FE3D9] font-semibold';
                badgeClasses = 'bg-[#0F766E] text-white border border-[#0F766E]';
              } else if (isSelectedWrong) {
                cardClasses =
                  'border-rose-300 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/35 text-rose-900 dark:text-rose-200 font-medium';
                badgeClasses =
                  'bg-rose-600 text-white border border-rose-600';
              } else if (isUnselectedMuted) {
                cardClasses =
                  'border-[var(--line)] bg-[var(--surface)]/50 text-[var(--muted)] opacity-70';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnsweredToday}
                  onClick={() => submitTodayAnswer(idx)}
                  className={`w-full min-h-[48px] p-3 rounded-xl border text-left flex items-start gap-3 transition-colors duration-150 ${cardClasses}`}
                >
                  <span
                    className={`w-6 h-6 mt-0.5 rounded-md text-xs font-bold inline-flex items-center justify-center shrink-0 ${badgeClasses}`}
                  >
                    {isRevealedCorrect ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
                    ) : isSelectedWrong ? (
                      <X className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      OPTION_LETTERS[idx]
                    )}
                  </span>

                  <span className="text-sm leading-snug break-words pt-0.5">
                    {optText}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Clinical Pearl + Open Protocol Link (Revealed Immediately After Answering) */}
          {isAnsweredToday && (
            <section
              aria-label="Clinical pearl"
              className="rounded-xl p-3.5 bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/60 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#0F766E] dark:text-[#7FE3D9]">
                  Clinical Pearl
                </h3>
                <span
                  className={`text-xs font-semibold ${
                    todayAttempt?.isCorrect
                      ? 'text-[#0F766E] dark:text-[#7FE3D9]'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {todayAttempt?.isCorrect
                    ? 'Trap avoided ✓'
                    : 'Key shift takeaway'}
                </span>
              </div>

              <p className="font-sans text-sm text-slate-800 dark:text-[var(--ink)] leading-relaxed break-words">
                {todayTrap.pearl}
              </p>

              {hasValidRelatedCase && todayTrap.relatedCaseId && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCondition?.(todayTrap.relatedCaseId as string);
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0B5A53] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150"
                  >
                    <span>Open Protocol</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
