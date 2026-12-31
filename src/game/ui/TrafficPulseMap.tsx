import React from 'react';
import { GameState } from '../simulation/types';
import { calculateTrafficPulseRegions } from '../simulation/rules';

interface TrafficPulseMapProps {
  gameState: GameState;
}

const MAP_HUB_LABELS: Record<string, string> = {
  sf: 'SF HQ',
  nyc: 'NYC',
  lon: 'London',
  fra: 'Frankfurt',
  sin: 'Singapore',
  tok: 'Tokyo',
};

const HUB_COORDS: Record<string, { left: string; top: string }> = {
  sf: { left: '16%', top: '38%' },
  nyc: { left: '29%', top: '35%' },
  lon: { left: '49%', top: '28%' },
  fra: { left: '54%', top: '31%' },
  sin: { left: '76%', top: '63%' },
  tok: { left: '86%', top: '37%' },
};

export const TrafficPulseMap: React.FC<TrafficPulseMapProps> = ({ gameState }) => {
  const hubs = calculateTrafficPulseRegions(gameState);
  const totalUsers = hubs.reduce((s, h) => s + h.activeUsers, 0);
  const totalTps = hubs.reduce((s, h) => s + h.tokensPerSec, 0);

  return (
    <div className="obsidian-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              totalUsers > 0 ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'
            }`}
          />
          <h3 className="text-sm font-semibold text-white">Live Global Inference Traffic</h3>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-emerald-300">{totalUsers.toLocaleString()} active users</span>
          <span className="text-indigo-300">{totalTps.toLocaleString()} tok/s</span>
        </div>
      </div>

      {/* Pure CSS + Generated World Backdrop Map (Zero SVG) */}
      <div
        className="obsidian-well rounded-xl overflow-hidden relative h-[180px] sm:h-[210px] border border-white/[0.08]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 42%, rgba(99,102,241,0.18), transparent 36%), radial-gradient(circle at 52% 30%, rgba(56,189,248,0.16), transparent 35%), radial-gradient(circle at 80% 48%, rgba(16,185,129,0.15), transparent 36%), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 100% 100%, 36px 36px, 36px 36px',
        }}
      >
        {/* Subtle Stylized Continent Blocks in pure CSS */}
        <div className="absolute left-[9%] top-[20%] w-[24%] h-[30%] rounded-[42%_58%_40%_60%] bg-slate-400/[0.09] border border-white/[0.06]" />
        <div className="absolute left-[22%] top-[54%] w-[12%] h-[32%] rounded-[45%_55%_60%_40%] bg-slate-400/[0.08] border border-white/[0.06]" />
        <div className="absolute left-[46%] top-[18%] w-[14%] h-[24%] rounded-[50%_40%_50%_50%] bg-slate-400/[0.09] border border-white/[0.06]" />
        <div className="absolute left-[47%] top-[44%] w-[14%] h-[34%] rounded-[45%_55%_55%_45%] bg-slate-400/[0.08] border border-white/[0.06]" />
        <div className="absolute left-[61%] top-[19%] w-[27%] h-[38%] rounded-[40%_60%_45%_55%] bg-slate-400/[0.09] border border-white/[0.06]" />
        <div className="absolute left-[76%] top-[67%] w-[13%] h-[19%] rounded-[55%_45%_50%_50%] bg-slate-400/[0.08] border border-white/[0.06]" />

        {/* Pulsing Hub Nodes */}
        {hubs.map((hub) => {
          const coord = HUB_COORDS[hub.id] || { left: '50%', top: '50%' };
          return (
            <div
              key={hub.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
              style={{ left: coord.left, top: coord.top }}
            >
              <div className="relative flex items-center justify-center">
                {totalUsers > 0 && (
                  <span
                    className="absolute w-6 h-6 rounded-full bg-cyan-400/25 motion-safe-anim animate-ping"
                    style={{ animationDuration: '2.6s' }}
                  />
                )}
                <span
                  className={`relative rounded-full ${
                    hub.id === 'sf' ? 'w-3.5 h-3.5 bg-indigo-400' : 'w-2.5 h-2.5 bg-cyan-400'
                  } ${totalUsers === 0 ? 'opacity-40 bg-slate-500' : 'shadow-[0_0_12px_rgba(56,189,248,0.8)]'}`}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-200 bg-[#070a12]/80 px-1.5 py-0.5 rounded border border-white/[0.08] whitespace-nowrap">
                {MAP_HUB_LABELS[hub.id] || hub.city}
              </span>
            </div>
          );
        })}

        {totalUsers === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#06080d]/60 px-4 text-center">
            <p className="text-xs text-slate-300 max-w-sm">
              Launch a product or publish an open-weights model to light up live global inference traffic across 6 regions.
            </p>
          </div>
        )}
      </div>

      {/* Hub Load Bars */}
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {hubs.map((h) => (
          <div key={h.id} className="px-2.5 py-2 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-200">
              <span className="truncate">{h.city}</span>
              <span className="font-mono text-[10px] text-slate-500 shrink-0">{h.latencyMs}ms</span>
            </div>
            <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                style={{ width: `${Math.min(100, Math.max(4, h.sharePct * 2.5))}%` }}
              />
            </div>
            <div className="text-[10px] font-mono text-cyan-300 tabular-nums">
              {h.tokensPerSec.toLocaleString()} t/s · {h.sharePct}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
