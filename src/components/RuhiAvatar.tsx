import React from 'react';

export const RuhiAvatar: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ size = 'md', className = '' }) => {
  const dim =
    size === 'sm'
      ? 'w-9 h-9'
      : size === 'lg'
      ? 'w-16 h-16'
      : 'w-12 h-12';

  return (
    <div
      className={`${dim} rounded-full bg-gradient-to-br from-[#dcd6ff] via-[#ede9fe] to-[#c7d2fe] border-2 border-white shadow-md overflow-hidden flex items-center justify-center shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full"
        role="img"
        aria-label="Ruhi AI Avatar"
      >
        <defs>
          <radialGradient id="ruhiBg" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#f3e8ff" />
            <stop offset="100%" stopColor="#cfc5ff" />
          </radialGradient>
          <linearGradient id="ruhiHair" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
          <linearGradient id="ruhiShirt" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#2874f0" />
          </linearGradient>
        </defs>

        <circle cx="50" cy="50" r="50" fill="url(#ruhiBg)" />

        {/* Back hair */}
        <path
          d="M22 50 C20 22, 36 12, 50 12 C64 12, 80 22, 78 50 C79 65, 74 78, 69 83 L31 83 C26 78, 21 65, 22 50 Z"
          fill="url(#ruhiHair)"
        />

        {/* Shoulders / Top */}
        <path
          d="M21 96 C23 76, 35 71, 50 71 C65 71, 77 76, 79 96 Z"
          fill="url(#ruhiShirt)"
        />
        <path d="M41 72 L50 82 L59 72" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Neck */}
        <rect x="43" y="61" width="14" height="14" rx="6" fill="#f7cbb0" />

        {/* Ears */}
        <circle cx="29" cy="48" r="4.5" fill="#f7cbb0" />
        <circle cx="71" cy="48" r="4.5" fill="#f7cbb0" />
        {/* Tiny gold ear studs */}
        <circle cx="29" cy="50.5" r="1.3" fill="#fbbf24" />
        <circle cx="71" cy="50.5" r="1.3" fill="#fbbf24" />

        {/* Face */}
        <path
          d="M31 44 C31 28, 69 28, 69 44 C69 58, 60 66, 50 66 C40 66, 31 58, 31 44 Z"
          fill="#fde0cc"
        />

        {/* Soft cheeks blush */}
        <ellipse cx="38" cy="52" rx="4.2" ry="2.2" fill="#fda4af" opacity="0.55" />
        <ellipse cx="62" cy="52" rx="4.2" ry="2.2" fill="#fda4af" opacity="0.55" />

        {/* Front bangs / hair swoop */}
        <path
          d="M27 41 C28 22, 42 15, 52 16 C65 16, 73 26, 73 41 C66 32, 57 26, 48 26 C40 26, 33 32, 27 41 Z"
          fill="url(#ruhiHair)"
        />
        {/* Cute tiny hair clip */}
        <rect x="61" y="25" width="7" height="2.6" rx="1.3" transform="rotate(24 64 26)" fill="#ffe500" />

        {/* Eyebrows */}
        <path d="M36 39 Q41 37 45 39" fill="none" stroke="#1e1b4b" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M55 39 Q59 37 64 39" fill="none" stroke="#1e1b4b" strokeWidth="1.9" strokeLinecap="round" />

        {/* Round stylish glasses matching screenshot buddy aesthetic */}
        <circle cx="40.5" cy="45" r="7.5" fill="#ffffff" fillOpacity="0.22" stroke="#312e81" strokeWidth="1.9" />
        <circle cx="59.5" cy="45" r="7.5" fill="#ffffff" fillOpacity="0.22" stroke="#312e81" strokeWidth="1.9" />
        <path d="M48 45 Q50 43.8 52 45" fill="none" stroke="#312e81" strokeWidth="1.8" />
        <line x1="30" y1="44" x2="33" y2="45" stroke="#312e81" strokeWidth="1.6" />
        <line x1="67" y1="45" x2="70" y2="44" stroke="#312e81" strokeWidth="1.6" />

        {/* Eyes */}
        <circle cx="40.5" cy="45.2" r="2.6" fill="#1e1b4b" />
        <circle cx="59.5" cy="45.2" r="2.6" fill="#1e1b4b" />
        <circle cx="41.4" cy="44.2" r="0.9" fill="#ffffff" />
        <circle cx="60.4" cy="44.2" r="0.9" fill="#ffffff" />

        {/* Nose */}
        <path d="M49.5 47.5 Q51.2 50.5 49 51.8" fill="none" stroke="#d99b7e" strokeWidth="1.6" strokeLinecap="round" />

        {/* Sweet warm smile */}
        <path d="M44 55.5 Q50 61 56 55.5" fill="none" stroke="#be123c" strokeWidth="2.1" strokeLinecap="round" />

        {/* Tiny cute bindi */}
        <circle cx="50" cy="36.2" r="1.2" fill="#e11d48" />
      </svg>
    </div>
  );
};
