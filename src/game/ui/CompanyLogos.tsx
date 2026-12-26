import React from 'react';

interface CompanyLogoProps {
  name?: 'openai' | 'anthropic' | 'deepmind' | 'meta' | 'mistral' | 'nvidia' | 'amd' | 'intel' | 'tsmc' | 'google_tpu' | string;
  company?: string;
  size?: number;
  className?: string;
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  name,
  company,
  size = 28,
  className = '',
}) => {
  const logoKey = company || name || 'openai';
  switch (logoKey) {
    case 'openai':
      // Authentic rosette flower spiral
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <circle cx="50" cy="50" r="48" fill="#10a37f" fillOpacity="0.15" />
          <path
            d="M 86 58 C 84 72 72 82 58 82 L 58 68 C 65 68 70 63 71 56 Z
               M 72 86 C 58 88 47 80 43 67 L 55 60 C 58 66 64 70 71 68 Z
               M 42 86 C 30 80 25 66 28 53 L 41 58 C 39 65 42 72 49 74 Z
               M 14 58 C 16 44 28 34 42 34 L 42 48 C 35 48 30 53 29 60 Z
               M 28 14 C 42 12 53 20 57 33 L 45 40 C 42 34 36 30 29 32 Z
               M 58 14 C 70 20 75 34 72 47 L 59 42 C 61 35 58 28 51 26 Z"
            fill="#10a37f"
          />
          <circle cx="50" cy="50" r="8" fill="#10a37f" />
        </svg>
      );

    case 'anthropic':
      // Authentic double-A geometric serif / minimalist monogram
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#d97757" fillOpacity="0.15" />
          <path
            d="M 28 78 L 48 22 L 56 22 L 76 78 L 65 78 L 59 60 L 45 60 L 39 78 Z M 48 51 L 56 51 L 52 38 Z"
            fill="#d97757"
          />
        </svg>
      );

    case 'deepmind':
      // Geometric crystalline star
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#4285f4" fillOpacity="0.15" />
          <path
            d="M 50 14 L 62 38 L 86 50 L 62 62 L 50 86 L 38 62 L 14 50 L 38 38 Z"
            fill="#4285f4"
          />
          <circle cx="50" cy="50" r="10" fill="#1e3a8a" />
        </svg>
      );

    case 'meta':
      // Continuous infinity loop
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#0081fb" fillOpacity="0.15" />
          <path
            d="M 32 36 C 22 36 15 44 15 52 C 15 60 22 68 32 68 C 42 68 49 57 50 54 C 51 57 58 68 68 68 C 78 68 85 60 85 52 C 85 44 78 36 68 36 C 58 36 51 47 50 50 C 49 47 42 36 32 36 Z M 32 44 C 38 44 43 50 45 52 C 43 54 38 60 32 60 C 26 60 23 56 23 52 C 23 48 26 44 32 44 Z M 68 44 C 74 44 77 48 77 52 C 77 56 74 60 68 60 C 62 60 57 54 55 52 C 57 50 62 44 68 44 Z"
            fill="#0081fb"
          />
        </svg>
      );

    case 'mistral':
      // 5-layered retro-tech orange/yellow stripes
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#f97316" fillOpacity="0.15" />
          <rect x="22" y="24" width="56" height="8" rx="2" fill="#ef4444" />
          <rect x="22" y="36" width="56" height="8" rx="2" fill="#f97316" />
          <rect x="22" y="48" width="56" height="8" rx="2" fill="#f59e0b" />
          <rect x="22" y="60" width="56" height="8" rx="2" fill="#eab308" />
          <rect x="22" y="72" width="56" height="8" rx="2" fill="#84cc16" />
        </svg>
      );

    case 'nvidia':
      // Nvidia green eye / spiral
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#76b900" fillOpacity="0.15" />
          <path
            d="M 50 20 C 32 20 18 34 18 50 C 18 66 32 80 50 80 C 62 80 72 73 78 63 L 68 57 C 64 64 57 69 50 69 C 39 69 30 60 30 50 C 30 40 39 31 50 31 C 60 31 68 38 70 47 L 82 45 C 79 31 66 20 50 20 Z"
            fill="#76b900"
          />
          <circle cx="50" cy="50" r="8" fill="#76b900" />
        </svg>
      );

    case 'amd':
      // AMD bold red chevron arrow
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#ed1c24" fillOpacity="0.15" />
          <path d="M 22 25 L 52 25 L 36 41 L 22 41 Z" fill="#ed1c24" />
          <path d="M 56 25 L 78 25 L 78 47 L 62 31 L 62 62 L 78 62 L 78 78 L 56 78 Z" fill="#ed1c24" />
          <path d="M 22 45 L 36 45 L 52 61 L 22 61 Z" fill="#ed1c24" />
        </svg>
      );

    case 'intel':
      // Intel lowercase modern loop
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#0068b5" fillOpacity="0.15" />
          <circle cx="50" cy="50" r="30" stroke="#0068b5" strokeWidth="8" fill="none" strokeDasharray="140, 50" />
          <text x="32" y="58" fill="#0068b5" fontSize="26" fontWeight="bold" fontFamily="sans-serif">i</text>
        </svg>
      );

    case 'tsmc':
      // TSMC silicon wafer red lattice
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#dc2626" fillOpacity="0.15" />
          <circle cx="50" cy="50" r="32" fill="#991b1b" stroke="#ef4444" strokeWidth="2" />
          <line x1="28" y1="50" x2="72" y2="50" stroke="#fca5a5" strokeWidth="1.5" />
          <line x1="50" y1="28" x2="50" y2="72" stroke="#fca5a5" strokeWidth="1.5" />
          <rect x="42" y="42" width="16" height="16" fill="#fef2f2" />
        </svg>
      );

    case 'google_tpu':
      // Google 4-color AI tensor quadrant
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#4285f4" fillOpacity="0.15" />
          <rect x="24" y="24" width="22" height="22" rx="4" fill="#4285F4" />
          <rect x="54" y="24" width="22" height="22" rx="4" fill="#EA4335" />
          <rect x="24" y="54" width="22" height="22" rx="4" fill="#FBBC05" />
          <rect x="54" y="54" width="22" height="22" rx="4" fill="#34A853" />
        </svg>
      );

    case 'deepseek':
      // DeepSeek sleek cobalt neural wave / whale-crest motif
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#4d6bfe" fillOpacity="0.18" />
          <path
            d="M 22 60 C 24 38 40 24 58 26 C 72 28 80 38 78 52 C 76 66 64 74 48 74 C 36 74 28 68 22 60 Z"
            fill="#4d6bfe"
          />
          <path
            d="M 42 42 C 50 38 60 40 65 48 C 58 46 50 48 44 54 C 39 50 38 45 42 42 Z"
            fill="#e0e7ff"
          />
          <circle cx="62" cy="56" r="5" fill="#0f172a" />
        </svg>
      );

    case 'xai':
      // Minimalist diagonal slash monochrome badge
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
          <rect width="100" height="100" rx="20" fill="#e2e8f0" fillOpacity="0.12" />
          <path d="M 24 22 L 38 22 L 76 78 L 62 78 Z" fill="#f8fafc" />
          <path d="M 64 22 L 76 22 L 36 78 L 24 78 Z" fill="#94a3b8" />
        </svg>
      );

    default:
      return null;
  }
};
