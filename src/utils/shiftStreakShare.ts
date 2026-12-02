export interface WeeklyAchievementShareInput {
  streakDays: number;
  solvedCount: number;
  correctCount: number;
  accuracyPct: number;
  cycleStartKey: string;
}

const GP_SCOPE_URL = 'https://gpscope.vercel.app';

export function buildWeeklyAchievementText(
  input: WeeklyAchievementShareInput
): string {
  return [
    `GP Scope — 7-Day Shift Streak Completed`,
    `Streak: ${input.streakDays} Days Straight`,
    `Weekly Score: ${input.correctCount}/${input.solvedCount} Cases (${input.accuracyPct}% Accuracy)`,
    `Train daily on clinical ER & primary care traps: ${GP_SCOPE_URL}`,
  ].join('\n');
}

/**
 * Shares the 7-day achievement via Web Share API (`navigator.share`),
 * falling back cleanly to copying the formatted summary to clipboard.
 */
export async function shareWeeklyAchievement(
  input: WeeklyAchievementShareInput
): Promise<'shared' | 'copied' | 'failed'> {
  const text = buildWeeklyAchievementText(input);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'GP Scope — 7-Day Shift Streak',
        text,
        url: GP_SCOPE_URL,
      });
      return 'shared';
    } catch (err) {
      // If user cancelled native share sheet, don't overwrite clipboard
      if (err instanceof Error && err.name === 'AbortError') {
        return 'failed';
      }
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'failed';
}

/**
 * Generates and downloads a clean, flat clinical PNG summary card via HTML5 Canvas.
 */
export function downloadWeeklyStreakCard(
  input: WeeklyAchievementShareInput
): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Crisp flat clinical white canvas + 1px border
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#D9E0E5';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  // Solid #0F766E clinical header band
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(24, 24, canvas.width - 48, 96);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillText('GP Scope · Daily Shift Trap', 60, 82);

  ctx.font = '600 20px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#CCFBF1';
  ctx.fillText('7-DAY MILESTONE', 715, 79);

  // Title
  ctx.fillStyle = '#16202A';
  ctx.font = '700 40px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillText('7-Day Shift Streak Completed', 60, 196);

  // Subtitle
  ctx.fillStyle = '#566573';
  ctx.font = '500 22px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${input.streakDays} Days Straight · Cycle started ${input.cycleStartKey}`,
    60,
    240
  );

  // Stat boxes
  const drawStatBox = (x: number, label: string, value: string) => {
    ctx.fillStyle = '#F0FDFA';
    ctx.fillRect(x, 286, 404, 132);
    ctx.strokeStyle = '#99F6E4';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 286, 404, 132);

    ctx.fillStyle = '#0F766E';
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    ctx.fillText(label, x + 28, 330);

    ctx.fillStyle = '#16202A';
    ctx.font = '700 36px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText(value, x + 28, 384);
  };

  drawStatBox(60, 'CONSECUTIVE STREAK', `${input.streakDays} Days`);
  drawStatBox(
    496,
    'WEEKLY SCORE',
    `${input.correctCount}/${input.solvedCount} (${input.accuracyPct}%)`
  );

  // Footer
  ctx.fillStyle = '#566573';
  ctx.font = '500 20px Inter, system-ui, sans-serif';
  ctx.fillText(GP_SCOPE_URL, 60, 480);

  const link = document.createElement('a');
  link.download = `gp-scope-shift-streak-${input.streakDays}d.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}
