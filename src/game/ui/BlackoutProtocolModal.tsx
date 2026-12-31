import React from 'react';
import { BlackoutIncident } from '../simulation/types';
import { BlackoutActionType } from '../simulation/features';
import blackoutScene from '../../assets/images/blackout_datacenter_scene_1798358824178.jpg';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface BlackoutProtocolModalProps {
  incident: BlackoutIncident;
  onAction: (action: BlackoutActionType) => void;
  onResolveClose: () => void;
}

export const BlackoutProtocolModal: React.FC<BlackoutProtocolModalProps> = ({
  incident,
  onAction,
  onResolveClose,
}) => {
  const isFinished = incident.status !== 'active';

  return (
    <div
      className="fixed inset-0 z-[124] bg-[#05070c]/95 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-label="Blackout Protocol Datacenter Emergency"
    >
      <div className="w-full max-w-5xl obsidian-shell rounded-2xl overflow-hidden border border-rose-500/35 my-auto max-h-[94dvh] flex flex-col">
        {/* Atmospheric 16:9 Scene Header */}
        <div className="relative h-32 sm:h-40 shrink-0 overflow-hidden border-b border-white/[0.08]">
          <img
            src={blackoutScene}
            alt="Emergency dark datacenter hall"
            className="w-full h-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/65 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-rose-300">
                Blackout Protocol · {incident.facilityName}
              </div>
              <h2 className="text-lg sm:text-2xl font-bold text-white leading-tight">
                {incident.title}
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <div className="px-2.5 py-1 rounded-lg bg-[#090d16]/85 border border-white/[0.1]">
                <span className="text-slate-400">SLA </span>
                <span className={incident.slaIntegrityPct >= 70 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                  {incident.slaIntegrityPct}%
                </span>
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-[#090d16]/85 border border-white/[0.1]">
                <span className="text-slate-400">Window </span>
                <span className="text-amber-300 font-bold">
                  {incident.ticksRemaining}/{incident.maxTicks}
                </span>
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-[#090d16]/85 border border-white/[0.1]">
                <span className="text-slate-400">Spare </span>
                <span className="text-cyan-300 font-bold">{incident.spareCapacityKw} kW</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {!isFinished ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-300 max-w-2xl">{incident.summary}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!incident.hasEmergencyCooling || incident.emergencyCoolingActive}
                    onClick={() => {
                      triggerHaptic('medium');
                      soundManager.playClick();
                      onAction({ type: 'emergency_cooling' });
                    }}
                    className={`min-h-[38px] px-3 rounded-lg text-[11px] font-mono font-bold border transition-colors whitespace-nowrap ${
                      !incident.hasEmergencyCooling || incident.emergencyCoolingActive
                        ? 'bg-white/[0.03] border-white/[0.06] text-slate-500 cursor-not-allowed'
                        : 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer'
                    }`}
                  >
                    {incident.emergencyCoolingActive ? 'Chillers Active' : 'Emergency Chiller ($12k)'}
                  </button>
                  <button
                    type="button"
                    disabled={incident.powerMode === 'eco'}
                    onClick={() => {
                      triggerHaptic('light');
                      soundManager.playClick();
                      onAction({ type: 'set_power_eco' });
                    }}
                    className={`min-h-[38px] px-3 rounded-lg text-[11px] font-mono font-bold border transition-colors whitespace-nowrap ${
                      incident.powerMode === 'eco'
                        ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-300 cursor-not-allowed'
                        : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer'
                    }`}
                  >
                    {incident.powerMode === 'eco' ? 'Eco Active' : 'Switch to Eco Power'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onAction({ type: 'advance_tick' });
                    }}
                    className="min-h-[38px] px-3 rounded-lg text-[11px] font-mono font-bold bg-white/[0.08] hover:bg-white/[0.16] text-white border border-white/[0.14] cursor-pointer whitespace-nowrap"
                  >
                    Hold &amp; Monitor (+1 Tick)
                  </button>
                </div>
              </div>

              {/* Rack Cards — Optimized for Landscape 3-column layout */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {incident.racks.map((rack) => {
                  const statusColor =
                    rack.status === 'critical'
                      ? 'border-rose-500/50 bg-rose-500/[0.06]'
                      : rack.status === 'warning'
                      ? 'border-amber-400/40 bg-amber-500/[0.05]'
                      : rack.status === 'shed'
                      ? 'border-white/[0.08] bg-white/[0.02] opacity-70'
                      : 'border-emerald-400/30 bg-emerald-500/[0.04]';
                  const tempText =
                    rack.tempC >= 86
                      ? 'text-rose-300'
                      : rack.tempC >= 78
                      ? 'text-amber-300'
                      : 'text-emerald-300';
                  const loadPct = Math.min(100, Math.round((rack.powerKw / Math.max(1, rack.capacityKw)) * 100));
                  const canMigrate =
                    rack.canMigrate &&
                    !rack.isMigrated &&
                    !rack.isShed &&
                    incident.spareCapacityKw >= Math.round(rack.powerKw * 0.6);
                  const canPauseTraining =
                    (rack.workloadType === 'training_job' || rack.workloadType === 'internal_eval') &&
                    !rack.isPaused &&
                    !rack.isShed;

                  return (
                    <div key={rack.id} className={`rounded-xl p-3.5 border space-y-2.5 ${statusColor}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white">{rack.label}</span>
                            <span className="text-[10px] font-mono uppercase text-slate-400">
                              {rack.priority}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 truncate mt-0.5">
                            {rack.workloadName}
                          </div>
                        </div>
                        <span className={`text-sm font-mono font-bold tabular-nums shrink-0 ${tempText}`}>
                          {rack.tempC}°C
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-mono text-slate-400">
                          <span>Power {rack.powerKw}/{rack.capacityKw} kW</span>
                          <span>Health {rack.healthPct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              loadPct >= 100 ? 'bg-rose-400' : loadPct >= 80 ? 'bg-amber-400' : 'bg-cyan-400'
                            }`}
                            style={{ width: `${rack.isShed ? 0 : loadPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={!canMigrate}
                          onClick={() => onAction({ type: 'migrate_rack', rackId: rack.id })}
                          className={`flex-1 min-h-[34px] px-2.5 rounded-lg text-[10px] font-mono font-semibold whitespace-nowrap border ${
                            canMigrate
                              ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-100 hover:bg-indigo-500/30 cursor-pointer'
                              : 'bg-white/[0.03] border-white/[0.06] text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {rack.isMigrated ? 'Migrated' : 'Migrate ($4.5k)'}
                        </button>
                        {canPauseTraining && (
                          <button
                            type="button"
                            onClick={() => onAction({ type: 'pause_training', rackId: rack.id })}
                            className="flex-1 min-h-[34px] px-2.5 rounded-lg text-[10px] font-mono font-semibold whitespace-nowrap bg-amber-500/20 border border-amber-400/40 text-amber-100 hover:bg-amber-500/30 cursor-pointer"
                          >
                            Pause Job
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={rack.isShed}
                          onClick={() => onAction({ type: 'shed_load', rackId: rack.id })}
                          className={`flex-1 min-h-[34px] px-2.5 rounded-lg text-[10px] font-mono font-semibold whitespace-nowrap border ${
                            rack.isShed
                              ? 'bg-white/[0.02] border-white/[0.06] text-slate-500 cursor-not-allowed'
                              : 'bg-rose-500/15 border-rose-400/35 text-rose-200 hover:bg-rose-500/25 cursor-pointer'
                          }`}
                        >
                          {rack.isShed ? 'Shed' : 'Shed Load'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Log */}
              <div className="obsidian-well rounded-xl p-3 space-y-1 max-h-28 overflow-y-auto">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  Operator Log · Cost Accrued: ${incident.emergencyCostAccrued.toLocaleString()}
                </div>
                {incident.actionLog.slice(0, 6).map((line, i) => (
                  <div key={i} className="text-[11px] font-mono text-slate-300">
                    &gt; {line}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="obsidian-well rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div
                    className={`text-[11px] font-mono uppercase tracking-[0.2em] ${
                      incident.status === 'stabilized' ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {incident.status === 'stabilized' ? 'Cluster Stabilized' : 'Emergency Breaker Tripped'}
                  </div>
                  <h3 className="text-xl font-bold text-white mt-1">
                    {incident.debrief?.summary}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    soundManager.playClick();
                    onResolveClose();
                  }}
                  className="min-h-[42px] px-5 rounded-xl bg-white hover:bg-slate-200 text-[#08090d] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Apply Outcome &amp; Resume
                </button>
              </div>
              {incident.debrief && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                    <div className="text-[10px] font-mono text-slate-400">SLA Integrity</div>
                    <div className="text-lg font-mono font-bold text-white tabular-nums">
                      {incident.debrief.slaIntegrityPct}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                    <div className="text-[10px] font-mono text-slate-400">Incident Cost</div>
                    <div className="text-lg font-mono font-bold text-rose-300 tabular-nums">
                      -${incident.debrief.cost.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                    <div className="text-[10px] font-mono text-slate-400">Reputation</div>
                    <div
                      className={`text-lg font-mono font-bold tabular-nums ${
                        incident.debrief.repDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {incident.debrief.repDelta >= 0 ? '+' : ''}
                      {incident.debrief.repDelta}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                    <div className="text-[10px] font-mono text-slate-400">Training Delay</div>
                    <div className="text-lg font-mono font-bold text-amber-300 tabular-nums">
                      {incident.debrief.trainingDelayDays}d
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
