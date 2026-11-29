import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { BranchSection } from '../types/clinical';
import { getSectionInitials } from '../utils/arabicNormalize';

interface BranchLogoProps {
  section?: BranchSection | null;
  size?: number;
  className?: string;
}

export const BranchLogo: React.FC<BranchLogoProps> = ({
  section,
  size = 40,
  className = '',
}) => {
  const { lang } = useApp();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [section?.logo]);

  const displayName =
    lang === 'ar'
      ? section?.nameAr || section?.name || 'GP Scope'
      : section?.name || 'GP Scope';

  const initials = getSectionInitials(section?.name || 'GP');

  if (section?.logo && !failed) {
    return (
      <img
        src={section.logo}
        alt={displayName}
        width={size}
        height={size}
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 object-contain rounded-[8px] ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-[8px] bg-[#E3F2EF] border border-[#0F766E] text-[#0B5A53] font-bold text-sm inline-flex items-center justify-center select-none ${className}`}
    >
      {initials}
    </div>
  );
};
