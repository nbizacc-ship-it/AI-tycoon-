import React, { useState } from 'react';
import { GameState, OfficeTier } from '../simulation/types';
import { OFFICE_TIER_DATA } from '../simulation/constants';
import { soundManager } from '../sound/audio';
import { OfficeIsometricVisual } from './OfficeVisuals';
import {
  X,
  Building2,
  Users,
  CheckCircle2,
  ArrowUpRight,
  Maximize2,
  Zap,
  Cpu,
  Layers,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

interface HeadquartersModalProps {
  gameState: GameState;
  onClose: () => void;
  onUpgradeTier: (tier: OfficeTier, cost: number) => void;
}

export const HeadquartersModal: React.FC<HeadquartersModalProps> = ({
  gameState,
  onClose,
  onUpgradeTier,
}) => {
  const [fullscreenTier, setFullscreenTier] = useState<OfficeTier | null>(null);

  const inspectedTierData = fullscreenTier
    ? OFFICE_TIER_DATA.find((o) => o.tier === fullscreenTier) || OFFICE_TIER_DATA[0]
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="relative w-full max-w-5xl h-[94dvh] sm:h-[88vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-4 py-3 sm:h-16 sm:px-6 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/70 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-600/30 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight truncate">
                Headquarters & Facilities
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Inspect blueprints, expand capacity, and upgrade power grids
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {OFFICE_TIER_DATA.map((tierInfo) => {
              const isCurrent = gameState.officeTier === tierInfo.tier;
              const isPurchasedOrPast = gameState.officeTier >= tierInfo.tier;
              const canAfford = gameState.infiniteCash || gameState.cash >= tierInfo.upgradeCost;
              const isNext = gameState.officeTier + 1 === tierInfo.tier;

              return (
                <div
                  key={tierInfo.tier}
                  className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${
                    isCurrent
                      ? 'bg-cyan-950/40 border-cyan-500/60 ring-1 ring-cyan-500/30 shadow-lg shadow-cyan-950/50'
                      : isPurchasedOrPast
                      ? 'bg-slate-950/40 border-slate-800 opacity-80'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    {/* Header line */}
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                          Tier {tierInfo.tier}
                        </span>
                        <h4 className="text-base font-bold text-white mt-1">{tierInfo.name}</h4>
                      </div>
                      {isCurrent ? (
                        <span className="text-xs font-bold text-cyan-400 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Current HQ
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            soundManager.playClick();
                            setFullscreenTier(tierInfo.tier as OfficeTier);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5 text-cyan-400" /> Fullscreen View
                        </button>
                      )}
                    </div>

                    {/* Isometric Architectural Rendering */}
                    <div
                      className="relative my-2 cursor-pointer group"
                      onClick={() => {
                        soundManager.playClick();
                        setFullscreenTier(tierInfo.tier as OfficeTier);
                      }}
                    >
                      <OfficeIsometricVisual tier={tierInfo.tier as OfficeTier} className="w-full h-36" />
                      <div className="absolute inset-0 bg-cyan-950/0 group-hover:bg-cyan-950/20 transition-all rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <span className="px-3 py-1.5 rounded-lg bg-slate-950/90 border border-cyan-500/60 text-cyan-300 text-xs font-bold flex items-center gap-1.5 shadow-lg">
                          <Maximize2 className="w-3.5 h-3.5" /> Enlarge Blueprint
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      {tierInfo.description}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
                      <div>
                        <div className="text-[10px] text-slate-500">Max Seated Capacity</div>
                        <div className="font-bold text-cyan-300">{tierInfo.capacity} Desks</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Monthly Lease</div>
                        <div className="font-bold text-rose-300">
                          {tierInfo.monthlyRent > 0 ? `$${tierInfo.monthlyRent.toLocaleString()}/mo` : '$0 (Owned)'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    {isCurrent ? (
                      <div className="w-full py-2.5 rounded-xl bg-cyan-950 border border-cyan-700/50 text-cyan-300 font-bold text-xs text-center flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                        <span>Active Facility ({gameState.employees.length} / {tierInfo.capacity} Staff On-Site)</span>
                      </div>
                    ) : isPurchasedOrPast ? (
                      <div className="w-full py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs text-center">
                        Outgrown & Vacated
                      </div>
                    ) : (
                      <button
                        disabled={!isNext || !canAfford}
                        onClick={() => {
                          soundManager.playSuccess();
                          onUpgradeTier(tierInfo.tier as OfficeTier, tierInfo.upgradeCost);
                        }}
                        className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                          isNext && canAfford
                            ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-lg cursor-pointer ring-1 ring-cyan-400/40'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        }`}
                      >
                        <ArrowUpRight className="w-4 h-4" />
                        <span>
                          {isNext
                            ? `Upgrade to ${tierInfo.name} ($${tierInfo.upgradeCost.toLocaleString()})`
                            : 'Complete Earlier Tier First'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fullscreen Blueprint Inspection Modal */}
        {fullscreenTier && inspectedTierData && (
          <div className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-2 sm:p-6">
            <div className="relative w-full max-w-4xl max-h-[94dvh] overflow-y-auto bg-slate-900 border border-cyan-500/50 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-700/50 text-cyan-400 shrink-0">
                    <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-lg font-bold text-white truncate">
                      Tier {inspectedTierData.tier}: {inspectedTierData.name} Blueprint
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-400 truncate">Architectural Isometric Cutaway & Infrastructure Blueprint</p>
                  </div>
                </div>
                <button
                  onClick={() => setFullscreenTier(null)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* High-Res Isometric Graphic */}
              <div className="w-full h-48 sm:h-80 flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-2xl">
                <OfficeIsometricVisual tier={fullscreenTier} className="w-full h-full" isExpanded />
              </div>

              {/* Detailed Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Seated Desks</span>
                  <span className="text-sm font-bold text-cyan-300">{inspectedTierData.capacity} Engineers</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Power Supply</span>
                  <span className="text-sm font-bold text-emerald-400">
                    {fullscreenTier === 1
                      ? '15 kW Res.'
                      : fullscreenTier === 2
                      ? '50 kW Commercial'
                      : fullscreenTier === 3
                      ? '200 kW Industrial'
                      : fullscreenTier === 4
                      ? '1.2 MW Dual Feed'
                      : '10 MW On-Site Substation'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Monthly Overhead</span>
                  <span className="text-sm font-bold text-rose-300">
                    ${inspectedTierData.monthlyRent.toLocaleString()}/mo
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Purchase Capital</span>
                  <span className="text-sm font-bold text-amber-300">
                    ${inspectedTierData.upgradeCost.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                {inspectedTierData.description}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
