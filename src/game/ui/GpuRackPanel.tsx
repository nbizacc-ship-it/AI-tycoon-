import React from 'react';
import { GameState, CoolingTier, PowerMode } from '../simulation/types';
import { calculateClusterThermals, COOLING_UPGRADES } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface GpuRackPanelProps {
  gameState: GameState;
  onSetPowerMode: (mode: PowerMode) => void;
  onUpgradeCooling: (tier: CoolingTier) => void;
  onTriggerBlackoutDrill?: () => void;
}

export const GpuRackPanel: React.FC<GpuRackPanelProps> = ({
  gameState,
  onSetPowerMode,
  onUpgradeCooling,
  onTriggerBlackoutDrill,
}) => {
  const currentCooling: CoolingTier = gameState.coolingTier || 'air';
  const currentPower: PowerMode = gameState.powerMode || 'standard';
  const isTraining = !!gameState.activeTrainingJob;

  const thermals = calculateClusterThermals(
    gameState.hardwareInventory,
    gameState.customAsics,
    isTraining,
    currentCooling,
    currentPower
  );

  const spinDurationSec = +(1.9 - (thermals.fanRpmPct / 100) * 1.55).toFixed(2);

  const thermalAccent =
    thermals.status === 'throttled'
      ? {
          text: 'text-rose-300',
          dot: 'bg-rose-400',
          blade: 'rgba(244,63,94,0.62)',
          glow: 'rgba(244,63,94,0.22)',
          ring: 'border-rose-500/40',
        }
      : thermals.status === 'hot'
      ? {
          text: 'text-amber-300',
          dot: 'bg-amber-400',
          blade: 'rgba(245,158,11,0.58)',
          glow: 'rgba(245,158,11,0.2)',
          ring: 'border-amber-500/35',
        }
      : thermals.status === 'warm'
      ? {
          text: 'text-indigo-200',
          dot: 'bg-indigo-400',
          blade: 'rgba(129,140,248,0.52)',
          glow: 'rgba(99,102,241,0.18)',
          ring: 'border-indigo-400/30',
        }
      : {
          text: 'text-emerald-300',
          dot: 'bg-emerald-400',
          blade: 'rgba(52,211,153,0.46)',
          glow: 'rgba(16,185,129,0.16)',
          ring: 'border-emerald-500/30',
        };

  const powerOptions: { id: PowerMode; label: string; sub: string }[] = [
    { id: 'eco', label: 'Eco', sub: '0.78× spd · -28% pwr' },
    { id: 'standard', label: 'Standard', sub: '1.00× spd · Balanced' },
    { id: 'overclock', label: 'Overclock', sub: '1.38× spd · +35% pwr' },
  ];

  const tiers: CoolingTier[] = ['air', 'airflow', 'liquid'];
  const tierRank: Record<CoolingTier, number> = { air: 0, airflow: 1, liquid: 2 };

  return (
    <div className="obsidian-card rounded-2xl p-4 sm:p-5 overflow-hidden relative">
      <div
        className="pointer-events-none absolute -top-12 right-0 w-72 h-48 rounded-full blur-3xl transition-colors duration-700"
        style={{ background: thermalAccent.glow }}
      />

      <div className="relative flex flex-col lg:flex-row lg:items-start gap-5">
        {/* Left: Pure CSS Dual-Fan Rack Blade Visualizer (Zero SVG) */}
        <div className="lg:w-[300px] shrink-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${thermalAccent.dot}`} />
              <h3 className="text-sm font-semibold text-white whitespace-nowrap">Thermal Rack</h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 ${thermalAccent.text}`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${thermalAccent.dot} ${
                  thermals.status === 'throttled' ? 'animate-ping' : ''
                }`}
              />
              {thermals.statusLabel}
            </span>
          </div>

          <div className="obsidian-well rounded-xl p-3.5 space-y-3">
            {/* Dual Fan Chassis rendered with pure CSS conic rotors */}
            <div className="grid grid-cols-2 gap-3">
              {[0, 1].map((fanIdx) => (
                <div
                  key={fanIdx}
                  className={`aspect-square max-h-[104px] mx-auto w-full rounded-xl bg-[#0a0d14] border ${thermalAccent.ring} flex items-center justify-center relative overflow-hidden`}
                >
                  <div
                    className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full border border-white/10 relative flex items-center justify-center motion-safe-anim"
                    style={{
                      animation: `fanSpin ${spinDurationSec}s linear infinite`,
                      background: `conic-gradient(from 0deg, ${thermalAccent.blade} 0deg 26deg, transparent 26deg 60deg, ${thermalAccent.blade} 60deg 86deg, transparent 86deg 120deg, ${thermalAccent.blade} 120deg 146deg, transparent 146deg 180deg, ${thermalAccent.blade} 180deg 206deg, transparent 206deg 240deg, ${thermalAccent.blade} 240deg 266deg, transparent 266deg 300deg, ${thermalAccent.blade} 300deg 326deg, transparent 326deg 360deg)`,
                    }}
                  >
                    <div className="w-5 h-5 rounded-full bg-[#131926] border border-white/25 shadow-inner" />
                  </div>
                  <div className="pointer-events-none absolute inset-1.5 rounded-full border border-white/[0.04]" />
                  <span className="absolute bottom-1.5 right-2 text-[9px] font-mono text-slate-500">
                    FAN {fanIdx + 1}
                  </span>
                </div>
              ))}
            </div>

            {/* Live Blade Telemetry */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-center">
              <div>
                <div className="text-[10px] font-mono text-slate-500 uppercase">Temp</div>
                <div className={`text-sm font-mono font-bold tabular-nums ${thermalAccent.text}`}>
                  {thermals.tempC}°C
                </div>
              </div>
              <div className="border-x border-white/[0.06]">
                <div className="text-[10px] font-mono text-slate-500 uppercase">Fan RPM</div>
                <div className="text-sm font-mono font-bold text-slate-100 tabular-nums">
                  {thermals.fanRpmPct}%
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 uppercase">Load</div>
                <div className="text-sm font-mono font-bold text-cyan-300 tabular-nums">
                  {thermals.loadPct}%
                </div>
              </div>
            </div>

            {onTriggerBlackoutDrill && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  soundManager.playWarning();
                  onTriggerBlackoutDrill();
                }}
                className="w-full min-h-[38px] rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 text-[11px] font-mono font-semibold uppercase tracking-wider cursor-pointer transition-colors"
              >
                {gameState.activeBlackout ? 'Resume Active Blackout' : 'Run Blackout Protocol Drill'}
              </button>
            )}
          </div>
        </div>

        {/* Right: Power Mode Selector + Cooling Upgrades */}
        <div className="flex-1 space-y-4 min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <span className="w-1.5 h-3.5 rounded-full bg-indigo-400" />
                <span>Power &amp; Clock Profile</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                Effective:{' '}
                <span
                  className={
                    thermals.speedMultiplier >= 1.2
                      ? 'text-emerald-300'
                      : thermals.speedMultiplier < 0.85
                      ? 'text-rose-300'
                      : 'text-slate-100'
                  }
                >
                  {thermals.speedMultiplier}×
                </span>{' '}
                speed · {thermals.powerMultiplier}× power
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {powerOptions.map((opt) => {
                const active = currentPower === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      soundManager.playClick();
                      onSetPowerMode(opt.id);
                    }}
                    className={`min-h-[48px] px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer border ${
                      active
                        ? opt.id === 'overclock'
                          ? 'bg-amber-500/15 border-amber-400/50 text-white'
                          : opt.id === 'eco'
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-white'
                          : 'bg-indigo-500/15 border-indigo-400/50 text-white'
                        : 'bg-white/[0.02] border-white/[0.07] text-slate-300 hover:border-white/[0.16]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold whitespace-nowrap">{opt.label}</span>
                      {opt.id === 'overclock' && (
                        <span className="text-[10px] font-mono font-bold text-amber-300">OC</span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">{opt.sub}</div>
                  </button>
                );
              })}
            </div>
            {thermals.status === 'throttled' && (
              <p className="mt-2 text-[11px] font-mono text-rose-300">
                Thermal throttling active (≥86°C). Upgrade cooling or switch off Overclock to restore full speed.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 mb-2">
              <span className="w-1.5 h-3.5 rounded-full bg-cyan-400" />
              <span>Cooling Architecture</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {tiers.map((tierId) => {
                const tpl = COOLING_UPGRADES[tierId];
                const isOwned = tierRank[currentCooling] >= tierRank[tierId];
                const isActive = currentCooling === tierId;
                const canAfford = gameState.infiniteCash || gameState.cash >= tpl.upgradeCost;

                return (
                  <div
                    key={tierId}
                    className={`rounded-xl p-3 border transition-colors flex flex-col justify-between gap-2 ${
                      isActive
                        ? 'bg-cyan-500/10 border-cyan-400/45'
                        : 'bg-white/[0.02] border-white/[0.07]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-white truncate">{tpl.name}</span>
                        {isActive && (
                          <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0">ACTIVE</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{tpl.desc}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06]">
                      <span className="text-[10px] font-mono text-emerald-300">
                        {tpl.tempReductionC > 0 ? `-${tpl.tempReductionC}°C` : 'Baseline'}
                      </span>
                      {isOwned ? (
                        <span className="text-[10px] font-mono text-slate-400">
                          {isActive ? 'Installed' : 'Owned'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            triggerHaptic('medium');
                            soundManager.playSuccess();
                            onUpgradeCooling(tierId);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            canAfford
                              ? 'bg-white hover:bg-slate-200 text-[#08090d]'
                              : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          ${Math.round(tpl.upgradeCost / 1000)}k
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
