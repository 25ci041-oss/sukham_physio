import React from 'react';

interface SukhamLogoProps {
  compact?: boolean;
}

export const SukhamEmblemSvg: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
    {/* Clean white/mint emblem disc so green leaves & navy spine stay vivid in light & dark mode */}
    <circle cx="32" cy="32" r="30" fill="#FFFFFF" stroke="#CCFBF1" strokeWidth="2.5" />

    {/* Left cradling green leaf */}
    <path
      d="M31 54 C20 51 14 42 15 31 C21 38 25 46 31 54 Z"
      fill="url(#sukhamLeafLeft)"
    />

    {/* Right taller sweeping green leaf */}
    <path
      d="M32 54 C44 49 49 36 45 14 C41 28 38 41 32 54 Z"
      fill="url(#sukhamLeafRight)"
    />

    {/* Inner right lower leaf accent */}
    <path
      d="M32 54 C39 50 43 44 45 36 C40 42 36 48 32 54 Z"
      fill="#15803D"
      fillOpacity="0.45"
    />

    {/* Stylized dark-navy human figure (head + raised arm + sweeping torso) */}
    <circle cx="26" cy="19" r="3.7" fill="#1E3A5F" />
    <path
      d="M17.5 23.5 C21 23 25 25 29 27.5 C31.5 29 31.5 34 29.5 39 C28.2 42.5 29 46 31.2 49 C27 46.5 25.5 41.5 26.8 36.8 C27.8 33.2 26.8 30.2 24.2 28.6 C21.5 27 19 25.2 17.5 23.5 Z"
      fill="#1E3A5F"
    />
    {/* Upper reaching arm arc */}
    <path
      d="M30 27 C34.5 23 38.5 18 41 12.5 C39.5 19 36 25 31 29.5 Z"
      fill="#1E3A5F"
    />

    {/* Curved dotted spine vertebrae along the back */}
    <circle cx="34.5" cy="21" r="1.45" fill="#1E3A5F" />
    <circle cx="36.2" cy="24.6" r="1.55" fill="#1E3A5F" />
    <circle cx="36.8" cy="28.4" r="1.65" fill="#1E3A5F" />
    <circle cx="36.4" cy="32.3" r="1.55" fill="#1E3A5F" />
    <circle cx="35.1" cy="36.1" r="1.45" fill="#1E3A5F" />
    <circle cx="33.5" cy="39.8" r="1.3" fill="#1E3A5F" />

    <defs>
      <linearGradient id="sukhamLeafLeft" x1="15" y1="31" x2="31" y2="54" gradientUnits="userSpaceOnUse">
        <stop stopColor="#65A30D" />
        <stop offset="1" stopColor="#15803D" />
      </linearGradient>
      <linearGradient id="sukhamLeafRight" x1="45" y1="14" x2="32" y2="54" gradientUnits="userSpaceOnUse">
        <stop stopColor="#84CC16" />
        <stop offset="0.55" stopColor="#22C55E" />
        <stop offset="1" stopColor="#15803D" />
      </linearGradient>
    </defs>
  </svg>
);

export const SukhamLogo: React.FC<SukhamLogoProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-sm">
        <SukhamEmblemSvg className="h-11 w-11" />
      </div>
      <div className="leading-none">
        <div className="text-lg font-extrabold tracking-tight text-teal-800 dark:text-teal-200 sm:text-xl">
          SUKHAM
        </div>
        {!compact && (
          <div className="mt-0.5 text-[11px] font-medium tracking-wider text-teal-600/90 dark:text-teal-400">
            Physio Care
          </div>
        )}
      </div>
    </div>
  );
};
