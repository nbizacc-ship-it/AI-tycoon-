import React from 'react';
import { ENVIRONMENT_ASSETS } from '../world/assets';

interface AvatarProps {
  seed: number | string;
  size?: number;
  className?: string;
  role?: string;
  showRoleBadge?: string;
  variant?: 'photorealistic' | 'employee';
}

export const AvatarGenerator: React.FC<AvatarProps> = ({
  seed,
  size = 48,
  className = '',
  role,
  showRoleBadge,
  variant = 'photorealistic',
}) => {
  const badge = role || showRoleBadge;

  // Check known contact portraits first
  let photoSrc: string | null = null;
  const seedStr = String(seed).toLowerCase();

  if (seed === 701 || seedStr.includes('wife') || seedStr.includes('elena')) {
    photoSrc = ENVIRONMENT_ASSETS.contacts.contact_wife;
  } else if (seed === 702 || seedStr.includes('investor') || seedStr.includes('marc')) {
    photoSrc = ENVIRONMENT_ASSETS.contacts.contact_investor;
  } else if (seed === 703 || seedStr.includes('alex_contact')) {
    photoSrc = ENVIRONMENT_ASSETS.contacts.contact_alex;
  } else if (seed === 704 || seedStr.includes('kara')) {
    photoSrc = ENVIRONMENT_ASSETS.contacts.contact_kara;
  }

  if (photoSrc) {
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-xl overflow-hidden shadow border border-slate-700/80 bg-slate-900 shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={photoSrc}
          alt="Avatar"
          className="w-full h-full object-cover object-center"
        />
        {badge && (
          <span className="absolute bottom-0 inset-x-0 bg-slate-950/85 text-[8px] font-mono text-center text-cyan-300 font-semibold py-0.2 uppercase border-t border-cyan-500/30">
            {badge.substring(0, 4)}
          </span>
        )}
      </div>
    );
  }

  // Deterministic numeric hash from seed
  const numericSeed =
    typeof seed === 'number'
      ? seed
      : seedStr
          .split('')
          .reduce((acc, char, i) => acc + char.charCodeAt(0) * (i + 17), 0);
  const s = Math.abs(Math.floor(numericSeed));

  if (variant === 'employee') {
    const positions = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
    const bgPos = positions[s % positions.length];
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-xl overflow-hidden shadow border border-slate-700/80 shrink-0 ${className}`}
        style={{
          width: size,
          height: size,
          backgroundImage: `url(${ENVIRONMENT_ASSETS.employeeAvatarsGrid})`,
          backgroundSize: '200% 200%',
          backgroundPosition: bgPos,
        }}
      >
        {badge && (
          <span className="absolute bottom-0 inset-x-0 bg-slate-950/85 text-[8px] font-mono text-center text-cyan-300 font-semibold py-0.2 uppercase border-t border-cyan-500/30">
            {badge.substring(0, 4)}
          </span>
        )}
      </div>
    );
  }

  // Default: 16 photorealistic studio headshots (4x4 clean sprite grid)
  const slot = s % 16;
  const col = slot % 4;
  const row = Math.floor(slot / 4);
  const posX = +(col * 33.3333).toFixed(4);
  const posY = +(row * 33.3333).toFixed(4);

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-xl overflow-hidden shadow border border-slate-700/80 bg-slate-900 shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${ENVIRONMENT_ASSETS.reviewerAvatarsGrid})`,
        backgroundSize: '400% 400%',
        backgroundPosition: `${posX}% ${posY}%`,
      }}
      role="img"
      aria-label="Photorealistic portrait avatar"
    >
      {badge && (
        <span className="absolute bottom-0 inset-x-0 bg-slate-950/85 text-[8px] font-mono text-center text-cyan-300 font-semibold py-0.2 uppercase border-t border-cyan-500/30">
          {badge.substring(0, 4)}
        </span>
      )}
    </div>
  );
};
