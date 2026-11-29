import React from 'react';

interface GPScopeLogoMarkProps {
  className?: string;
}

/**
 * Crisp solid-white stethoscope + 'G' + central scope reticle vector mark
 * rendered directly on the #0F766E teal header surface without any container.
 * Stethoscope binaurals and scope reticle are proportioned ~12-15% larger
 * with clean stroke geometry for sharp legibility at 40-44px.
 */
export const GPScopeLogoMark: React.FC<GPScopeLogoMarkProps> = ({
  className = 'w-[42px] h-[42px]',
}) => {
  return (
    <svg
      viewBox="8 2 50 59"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      {/* Outer 'G' arc + horizontal bar meeting the scope chestpiece */}
      <path
        d="M 18.2 26.8 A 18.5 18.5 0 1 0 50.8 39.2 L 41.8 39.2"
        stroke="#FFFFFF"
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Stethoscope binaural tubing (enlarged ~14% for small-size clarity) */}
      <path
        d="M 16.4 22.0 L 26.6 6.8 C 28.3 4.4 31.5 4.7 33.8 7.3"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 27.6 28.2 L 40.8 18.8 C 43.0 17.2 42.7 14.2 39.9 12.1"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Thickened lower stethoscope U-yoke joining the 'G' shoulder */}
      <path
        d="M 16.4 22.0 C 14.8 26.2 21.8 31.2 27.6 28.2"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Symmetrically angled stethoscope earpieces facing inward */}
      <ellipse
        cx="34.6"
        cy="8.3"
        rx="2.9"
        ry="2.1"
        transform="rotate(48 34.6 8.3)"
        fill="#FFFFFF"
      />
      <ellipse
        cx="38.9"
        cy="11.6"
        rx="2.9"
        ry="2.1"
        transform="rotate(-38 38.9 11.6)"
        fill="#FFFFFF"
      />

      {/* Enlarged central scope / crosshair chestpiece */}
      <circle
        cx="31.8"
        cy="39.2"
        r="9.8"
        stroke="#FFFFFF"
        strokeWidth="3.3"
      />
      <circle
        cx="31.8"
        cy="39.2"
        r="6.2"
        stroke="#FFFFFF"
        strokeWidth="1.35"
      />
      {/* 4 cardinal reticle ticks + fine crosshair */}
      <path
        d="M 31.8 29.8 L 31.8 34.6 M 31.8 43.8 L 31.8 48.6 M 22.4 39.2 L 27.2 39.2 M 36.4 39.2 L 41.2 39.2"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M 31.8 35.8 L 31.8 42.6 M 28.4 39.2 L 35.2 39.2"
        stroke="#FFFFFF"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
};
