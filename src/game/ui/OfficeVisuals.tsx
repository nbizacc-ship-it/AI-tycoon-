import React from 'react';
import { OfficeTier } from '../simulation/types';
import { ENVIRONMENT_ASSETS } from '../world/assets';

interface OfficeVisualProps {
  tier: OfficeTier;
  className?: string;
  isExpanded?: boolean;
}

export const OfficeIsometricVisual: React.FC<OfficeVisualProps> = ({
  tier,
  className = 'w-full h-44',
  isExpanded = false,
}) => {
  const officeImage = ENVIRONMENT_ASSETS.offices[tier] || ENVIRONMENT_ASSETS.offices[1];

  const tierMetadata = {
    1: { name: 'Tier 1 · Suburban Garage Startup', specs: '1 Desk · 15kW Residential Grid' },
    2: { name: 'Tier 2 · Shared Tech Incubator', specs: '4 Desks · 50kW Commercial Service' },
    3: { name: 'Tier 3 · Converted Industrial Loft', specs: '10 Desks · 200kW Datacenter Cage' },
    4: { name: 'Tier 4 · Downtown Skyscraper Floor', specs: '25 Desks · 1.2MW High-Density Pod' },
    5: { name: 'Tier 5 · Silicon Valley Hyper-Campus', specs: '100+ Desks · 10MW Dedicated Substation' },
  }[tier] || { name: `Tier ${tier}`, specs: 'Frontier AI Facility' };

  return (
    <div
      className={`relative rounded-xl overflow-hidden shadow-2xl border border-slate-700/80 bg-slate-950 group ${className}`}
    >
      <img
        src={officeImage}
        alt={tierMetadata.name}
        className={`w-full h-full object-cover object-center transition-transform duration-500 ${
          isExpanded ? 'scale-100' : 'group-hover:scale-105'
        }`}
      />
      {/* Cinematic vignette & information footer */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/30 pointer-events-none" />

      <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-xs pointer-events-none">
        <div>
          <span className="font-bold text-white tracking-wide block drop-shadow-md">
            {tierMetadata.name}
          </span>
          <span className="text-[10px] text-cyan-300 font-mono drop-shadow">
            {tierMetadata.specs}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded bg-black/60 border border-slate-700 text-slate-300 text-[10px] font-mono">
          ISO 2.5D
        </span>
      </div>
    </div>
  );
};
