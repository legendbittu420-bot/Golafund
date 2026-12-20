import React, { useId } from 'react';

interface FinanceImportLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FinanceImportLogoProps['size']>, { outer: string; inner: string }> = {
  xs: { outer: 'w-8 h-8', inner: 'w-6 h-6' },
  sm: { outer: 'w-10 h-10', inner: 'w-8 h-8' },
  md: { outer: 'w-16 h-16', inner: 'w-12 h-12' },
  lg: { outer: 'w-24 h-24', inner: 'w-20 h-20' },
};

export const FinanceImportLogo: React.FC<FinanceImportLogoProps> = ({
  size = 'sm',
  showWordmark = false,
  showTagline = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const grad1Id = `fiGrad1_${uid}`;
  const grad2Id = `fiGrad2_${uid}`;
  const dims = SIZE_CLASSES[size];

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div className={`fi-logo-ring ${dims.outer} shrink-0`} aria-hidden="true">
        <div className={`fi-logo-symbol ${dims.inner}`}>
          <svg className="w-[76%] h-[76%]" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id={grad1Id} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
              <linearGradient id={grad2Id} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>

            {/* Rising bars (growth) */}
            <rect x="35" y="130" width="18" height="40" rx="3" fill={`url(#${grad1Id})`} opacity="0.95" />
            <rect x="65" y="110" width="18" height="60" rx="3" fill={`url(#${grad1Id})`} opacity="0.95" />
            <rect x="95" y="85" width="18" height="85" rx="3" fill={`url(#${grad1Id})`} opacity="0.95" />
            <rect x="125" y="55" width="18" height="115" rx="3" fill={`url(#${grad1Id})`} opacity="0.95" />

            {/* Upward growth arrow */}
            <path d="M45 110 Q 90 90 135 40" stroke={`url(#${grad2Id})`} strokeWidth="8" fill="none" strokeLinecap="round" />
            <polygon points="135,40 130,60 152,55" fill={`url(#${grad2Id})`} />

            {/* Rupee coin circle */}
            <circle cx="160" cy="150" r="22" fill="none" stroke={`url(#${grad2Id})`} strokeWidth="5" />
            <text
              x="160"
              y="159"
              fontFamily="Outfit, sans-serif"
              fontWeight="900"
              fontSize="26"
              fill={`url(#${grad2Id})`}
              textAnchor="middle"
            >
              ₹
            </text>
          </svg>
        </div>
      </div>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <div className="fi-brand-wordmark font-display font-extrabold tracking-wider text-sm sm:text-base whitespace-nowrap">
            <span>FINANCE </span>
            <span className="fi-brand-gold">IMPORT</span>
          </div>
          {showTagline && (
            <div className="text-xs font-semibold tracking-wider uppercase text-theme-muted">
              Importing Financial Wisdom
            </div>
          )}
        </div>
      )}
    </div>
  );
};
