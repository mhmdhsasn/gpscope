import React, { useEffect, useState } from 'react';

export const HOW_TO_LAST_OPENED_KEY = 'gp_scope_howto_last_opened';
const HOW_TO_OPENED_EVENT = 'gp-scope-howto-opened';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const THREE_DAYS_MS = 3 * ONE_DAY_MS;

export type HowToMood = 'happy' | 'curious' | 'sleepy';

export interface HowToMascotIconProps {
  sizeClassName?: string;
  showCornerBadge?: boolean;
  isWinking?: boolean;
  isTalking?: boolean;
}

export function getHowToMood(now: number = Date.now()): HowToMood {
  try {
    const raw = localStorage.getItem(HOW_TO_LAST_OPENED_KEY);
    if (!raw) return 'curious';

    const lastOpened = Number(raw);
    if (!Number.isFinite(lastOpened) || lastOpened <= 0) {
      return 'curious';
    }

    const elapsed = Math.max(0, now - lastOpened);
    if (elapsed <= ONE_DAY_MS) {
      return 'happy';
    }
    if (elapsed <= THREE_DAYS_MS) {
      return 'curious';
    }
    return 'sleepy';
  } catch {
    return 'curious';
  }
}

export function recordHowToOpened(): void {
  try {
    localStorage.setItem(HOW_TO_LAST_OPENED_KEY, String(Date.now()));
    window.dispatchEvent(new Event(HOW_TO_OPENED_EVENT));
  } catch {
    // Ignore storage restrictions
  }
}

/**
 * Duolingo-inspired reactive clinical guidebook SVG mascot for "How To?".
 * Scales cleanly from the 32×32px HomeScreen card & header badge up to the
 * 128×128px interactive mascot on SectionScreen, supporting playful wink & talk states.
 */
export const HowToMascotIcon: React.FC<HowToMascotIconProps> = ({
  sizeClassName = 'w-8 h-8',
  showCornerBadge = true,
  isWinking = false,
  isTalking = false,
}) => {
  const [mood, setMood] = useState<HowToMood>(() => getHowToMood());

  useEffect(() => {
    const syncMood = () => setMood(getHowToMood());
    syncMood();

    window.addEventListener(HOW_TO_OPENED_EVENT, syncMood);
    window.addEventListener('storage', syncMood);
    return () => {
      window.removeEventListener(HOW_TO_OPENED_EVENT, syncMood);
      window.removeEventListener('storage', syncMood);
    };
  }, []);

  const effectiveMood: HowToMood = isWinking ? 'happy' : mood;

  const animClass =
    effectiveMood === 'happy'
      ? 'howto-anim-happy'
      : effectiveMood === 'curious'
        ? 'howto-anim-curious'
        : 'howto-anim-sleepy';

  const coverFill = effectiveMood === 'sleepy' ? '#58827E' : '#0F766E';
  const spineFill = effectiveMood === 'sleepy' ? '#416360' : '#0B5A53';

  return (
    <>
      <svg
        viewBox="2 1.4 24 24.4"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${sizeClassName} overflow-visible shrink-0 ${animClass}`}
      >
        {/* Top bookmark ribbon */}
        <path
          d="M18.2 1.6H21.6V5.6L19.9 4.5L18.2 5.6V1.6Z"
          fill={effectiveMood === 'sleepy' ? '#7CA09C' : '#14B8A6'}
        />

        {/* Guidebook main cover filling the viewBox */}
        <rect
          x="2.8"
          y="3.1"
          width="22.4"
          height="21.8"
          rx="5.4"
          fill={coverFill}
        />

        {/* Subtle left binding spine */}
        <path
          d="M2.8 8.5C2.8 5.52 5.22 3.1 8.2 3.1H8.4V24.9H8.2C5.22 24.9 2.8 22.48 2.8 19.5V8.5Z"
          fill={spineFill}
          opacity="0.52"
        />

        {/* Crisp bottom page-edge strip */}
        <path
          d="M6.8 22H21.8"
          stroke="#CCFBF1"
          strokeWidth="1.85"
          strokeLinecap="round"
          opacity={effectiveMood === 'sleepy' ? 0.65 : 0.92}
        />

        {/* Facial Expressions */}
        {isWinking ? (
          <g>
            {/* Bright cheerful open left eye */}
            <circle cx="10.8" cy="12.5" r="3.05" fill="#FFFFFF" />
            <circle cx="11.1" cy="12.6" r="1.5" fill="#052E2B" />
            <circle cx="11.7" cy="11.9" r="0.58" fill="#FFFFFF" />

            {/* Playful cheeky right-eye wink */}
            <path
              d="M16.1 11.7L19.7 12.95L16.1 14.2"
              stroke="#FFFFFF"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Big happy grin */}
            <path
              className={isTalking ? 'howto-anim-talk' : undefined}
              d="M12.2 16.3C13.3 18.2 15.9 18.2 17 16.3"
              stroke="#FFFFFF"
              strokeWidth="2.05"
              strokeLinecap="round"
            />

            {/* Rosy mint cheeks + sparkle */}
            <circle cx="7.8" cy="15.3" r="1.2" fill="#99F6E4" opacity="0.78" />
            <circle cx="21.3" cy="15.3" r="1.2" fill="#99F6E4" opacity="0.78" />
            <path
              className="howto-anim-sparkle"
              d="M24.8 0.8L25.7 3.1L28 4L25.7 4.9L24.8 7.2L23.9 4.9L21.6 4L23.9 3.1L24.8 0.8Z"
              fill="#F59E0B"
            />
          </g>
        ) : effectiveMood === 'happy' ? (
          <g>
            {/* Bold smiling happy arc eyes */}
            <path
              d="M8.5 13.3C9.4 10.9 12.1 10.9 13 13.3"
              stroke="#FFFFFF"
              strokeWidth="2.35"
              strokeLinecap="round"
            />
            <path
              d="M16.2 13.3C17.1 10.9 19.8 10.9 20.7 13.3"
              stroke="#FFFFFF"
              strokeWidth="2.35"
              strokeLinecap="round"
            />
            {/* Crisp joyful smile (chatters gently while typing) */}
            <path
              className={isTalking ? 'howto-anim-talk' : undefined}
              d="M12.7 16.4C13.7 17.85 15.5 17.85 16.5 16.4"
              stroke="#FFFFFF"
              strokeWidth="1.95"
              strokeLinecap="round"
            />
            {/* Soft warm cheek accents */}
            <circle cx="7.9" cy="15.4" r="1.15" fill="#99F6E4" opacity="0.7" />
            <circle cx="21.3" cy="15.4" r="1.15" fill="#99F6E4" opacity="0.7" />

            {/* Top-right sparkle accent */}
            <path
              className="howto-anim-sparkle"
              d="M24.8 0.8L25.6 2.9L27.7 3.7L25.6 4.5L24.8 6.6L24 4.5L21.9 3.7L24 2.9L24.8 0.8Z"
              fill="#F59E0B"
            />
          </g>
        ) : effectiveMood === 'curious' ? (
          <g>
            {/* Large blinking expressive round eyes */}
            <g className="howto-anim-blink">
              <circle cx="10.8" cy="12.5" r="3.15" fill="#FFFFFF" />
              <circle cx="18.4" cy="12.5" r="3.15" fill="#FFFFFF" />

              {/* Glancing pupils + crisp catchlights */}
              <g className="howto-anim-glance">
                <circle cx="11.05" cy="12.65" r="1.58" fill="#052E2B" />
                <circle cx="18.65" cy="12.65" r="1.58" fill="#052E2B" />
                <circle cx="11.7" cy="11.95" r="0.58" fill="#FFFFFF" />
                <circle cx="19.3" cy="11.95" r="0.58" fill="#FFFFFF" />
              </g>
            </g>

            {/* Clear curious smile curve */}
            <path
              className={isTalking ? 'howto-anim-talk' : undefined}
              d="M13.2 17.1C14 17.9 15.2 17.9 16 17.1"
              stroke="#FFFFFF"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g>
            {/* Droopy half-closed sclera */}
            <path
              d="M8.1 12.9C8.1 14.6 9.35 15.8 10.9 15.8C12.45 15.8 13.7 14.6 13.7 12.9H8.1Z"
              fill="#E2E8F0"
            />
            <path
              d="M15.5 12.9C15.5 14.6 16.75 15.8 18.3 15.8C19.85 15.8 21.1 14.6 21.1 12.9H15.5Z"
              fill="#E2E8F0"
            />
            {/* Thickened sleepy upper eyelids */}
            <path
              d="M7.8 12.6L13.9 13.15"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M21.4 12.6L15.3 13.15"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            {/* Downturned sleepy mouth */}
            <path
              d="M12.9 18.1C13.8 17.05 15.4 17.05 16.3 18.1"
              stroke="#E2E8F0"
              strokeWidth="1.85"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>

      {/* Subtle corner invite dot when Curious / Waiting */}
      {showCornerBadge && effectiveMood === 'curious' && !isWinking && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] ring-2 ring-white dark:ring-[var(--surface)]"
        />
      )}
    </>
  );
};
