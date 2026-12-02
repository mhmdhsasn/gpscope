import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Download,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import casesData from '../data/cases.json';
import { useShiftTrapProgress } from '../data/shiftTraps';
import type { ClinicalCase } from '../types/clinical';
import {
  downloadWeeklyStreakCard,
  shareWeeklyAchievement,
} from '../utils/shiftStreakShare';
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
    cycleSummary,
    submitTodayAnswer,
    advanceToNextCycle,
  } = useShiftTrapProgress();

  const [shareStatus, setShareStatus] = useState<'idle' | 'shared' | 'copied'>(
    'idle'
  );

  const validCaseIds = useMemo(
    () => new Set(CLINICAL_CASES.map((c) => c.id)),
    []
  );

  useEffect(() => {
    if (!isOpen) {
      setShareStatus('idle');
      return;
    }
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

  const handleShareAchievement = async () => {
    const result = await shareWeeklyAchievement({
      streakDays: streak,
      solvedCount: cycleSummary.solvedCount,
      correctCount: cycleSummary.correctCount,
      accuracyPct: cycleSummary.accuracyPct,
      cycleStartKey: cycleSummary.cycleStartKey,
    });
    if (result === 'shared' || result === 'copied') {
      setShareStatus(result);
      window.setTimeout(() => setShareStatus('idle'), 2400);
    }
  };

  const handleDownloadCard = () => {
    downloadWeeklyStreakCard({
      streakDays: streak,
      solvedCount: cycleSummary.solvedCount,
      correctCount: cycleSummary.correctCount,
      accuracyPct: cycleSummary.accuracyPct,
      cycleStartKey: cycleSummary.cycleStartKey,
    });
  };

  const nextCycleStartDay = cycleSummary.cycleNumber * 7 + 1;
  const nextCycleEndDay = nextCycleStartDay + 6;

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
        className="w-full sm:max-w-lg max-h-[90dvh] bg-[var(--bg)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl border border-[var(--line)] flex flex-col overflow-hidden text-left"
      >
        {/* 1. Solid #0F766E Teal Header + Synced Shift Streak Counter */}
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
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#0B5A53] border border-white/20 text-xs font-semibold text-white whitespace-nowrap tabular-nums">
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

        {/* 2. Dynamic 7-Day Streak Cycle Strip (Flat Clinical UI) */}
        <section
          aria-label="7-day streak cycle progress"
          className="px-3.5 py-3 bg-[var(--surface)] border-b border-[var(--line)] shrink-0 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--muted)]">
            <span>
              7-Day Cycle ·{' '}
              <span className="text-[var(--ink)] tabular-nums">
                {cycleSummary.solvedCount}/7 Solved
              </span>
            </span>
            {cycleSummary.solvedCount > 0 && (
              <span className="tabular-nums text-[#0F766E] dark:text-[#7FE3D9]">
                Score: {cycleSummary.correctCount}/{cycleSummary.solvedCount} (
                {cycleSummary.accuracyPct}%)
              </span>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekCells.map((cell) => {
              const isCompleted = cell.status === 'completed';
              const isTodayPending = cell.status === 'today-pending';
              const isMissed = cell.status === 'missed';

              let cellBoxClass =
                'bg-white dark:bg-[var(--bg)] border-[#E2E8F0] dark:border-[var(--line)] text-slate-500 dark:text-[var(--muted)]';
              let dayStepClass = 'text-slate-400 dark:text-[var(--muted)]';
              let dateTextClass = 'text-slate-600 dark:text-[var(--muted)]';

              if (isCompleted) {
                cellBoxClass =
                  'bg-[#0F766E] border-[#0F766E] text-white';
                dayStepClass = 'text-teal-100';
                dateTextClass = 'text-white';
              } else if (isTodayPending) {
                cellBoxClass =
                  'bg-[#F0FDFA] dark:bg-teal-950/40 border-[#0F766E] text-[#0B5A53] dark:text-[#7FE3D9]';
                dayStepClass = 'text-[#0F766E] dark:text-[#7FE3D9]';
                dateTextClass = 'text-[#0B5A53] dark:text-white';
              } else if (isMissed) {
                cellBoxClass =
                  'bg-slate-100/80 dark:bg-[var(--bg)] border-slate-200 dark:border-[var(--line)] text-slate-400 dark:text-[var(--muted)] opacity-75';
                dayStepClass = 'text-slate-400 dark:text-[var(--muted)]';
                dateTextClass = 'text-slate-400 dark:text-[var(--muted)] line-through';
              }

              return (
                <div
                  key={cell.dateKey}
                  className={`py-1.5 px-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-colors ${cellBoxClass}`}
                >
                  <span
                    className={`text-[9.5px] font-semibold leading-none tabular-nums ${dayStepClass}`}
                  >
                    Day {cell.cycleDayNumber}
                  </span>

                  <span
                    className={`text-[11px] font-bold leading-tight whitespace-nowrap tabular-nums ${dateTextClass}`}
                  >
                    {cell.dayShort} {cell.dayNumber}
                  </span>

                  {/* Status Indicator */}
                  <div className="pt-0.5 flex items-center justify-center">
                    {isCompleted ? (
                      <span
                        aria-label={`Day ${cell.cycleDayNumber} (${cell.dayShort} ${cell.dayNumber}): Completed`}
                        className="w-4 h-4 rounded-full bg-white/20 text-white inline-flex items-center justify-center"
                      >
                        <Check className="w-3 h-3 stroke-[2.75]" aria-hidden="true" />
                      </span>
                    ) : isTodayPending ? (
                      <span
                        aria-label={`Day ${cell.cycleDayNumber} (${cell.dayShort} ${cell.dayNumber}): Today active`}
                        className="w-4 h-4 rounded-full border-2 border-[#0F766E] bg-white dark:bg-teal-950 inline-flex items-center justify-center"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E]" />
                      </span>
                    ) : isMissed ? (
                      <span
                        aria-label={`Day ${cell.cycleDayNumber} (${cell.dayShort} ${cell.dayNumber}): Missed`}
                        className="w-4 h-4 rounded-full border border-slate-300 dark:border-[var(--line)] inline-flex items-center justify-center text-[9px] font-bold"
                      >
                        –
                      </span>
                    ) : (
                      <span
                        aria-label={`Day ${cell.cycleDayNumber} (${cell.dayShort} ${cell.dayNumber}): Upcoming`}
                        className="w-4 h-4 rounded-full border border-[#E2E8F0] dark:border-[var(--line)]"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {cycleSummary.hasBrokenStreak && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-[var(--muted)] pt-0.5">
              <RotateCcw className="w-3 h-3 text-[#0F766E] shrink-0" aria-hidden="true" />
              <span>
                Previous streak missed — solving today starts a fresh Day 1 run.
              </span>
            </div>
          )}
        </section>

        {/* 3. Scrollable Milestone Banner + Vignette + Options + Clinical Pearl */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* 7-Day Milestone Completion & Weekly Score Share Card */}
          {cycleSummary.isCycleComplete && (
            <section
              aria-label="7-Day Shift Streak Completed"
              className="rounded-xl p-3.5 bg-[#F0FDFA] dark:bg-teal-950/35 border border-[#0F766E] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#0F766E] text-white inline-flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-[#0B5A53] dark:text-[#7FE3D9] leading-snug">
                      7-Day Shift Streak Completed
                    </h3>
                    <p className="text-xs font-medium text-slate-700 dark:text-[var(--ink)] mt-0.5 tabular-nums">
                      {streak} Days Straight · Score: {cycleSummary.correctCount}/
                      {cycleSummary.solvedCount} Cases ({cycleSummary.accuracyPct}%
                      Accuracy)
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleShareAchievement}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0B5A53] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {shareStatus === 'copied'
                      ? 'Summary Copied ✓'
                      : shareStatus === 'shared'
                        ? 'Shared ✓'
                        : 'Share Weekly Achievement'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[var(--surface)] border border-[#0F766E]/40 text-[#0F766E] dark:text-[#7FE3D9] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#0F766E] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Card</span>
                </button>

                <button
                  type="button"
                  onClick={advanceToNextCycle}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--line)] bg-white dark:bg-[var(--bg)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1 hover:border-[#0F766E]/50 transition-colors ms-auto"
                >
                  <span>
                    Day {nextCycleStartDay}–{nextCycleEndDay}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>
          )}

          {/* Specialty Pill + Date */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[var(--teal-tint)] text-[var(--teal-deep)] text-xs font-semibold">
              {todayTrap.specialty}
            </span>
            <time
              dateTime={todayKey}
              className="text-xs font-medium text-[var(--muted)] tabular-nums"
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
                badgeClasses = 'bg-rose-600 text-white border border-rose-600';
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
                  {todayAttempt?.isCorrect ? 'Trap avoided ✓' : 'Key shift takeaway'}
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
