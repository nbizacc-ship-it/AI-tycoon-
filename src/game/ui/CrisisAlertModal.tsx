import React from 'react';
import { StudioCrisis, StudioCrisisChoice } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import blackoutScene from '../../assets/images/blackout_datacenter_scene_1798358824178.jpg';
import vcBoardroomArt from '../../assets/images/vc_boardroom_scene_1798363720647.jpg';

interface CrisisAlertModalProps {
  crisis: StudioCrisis;
  cash: number;
  infiniteCash?: boolean;
  onChoose: (choice: StudioCrisisChoice) => void;
}

export const CrisisAlertModal: React.FC<CrisisAlertModalProps> = ({
  crisis,
  cash,
  infiniteCash,
  onChoose,
}) => {
  const isCritical = crisis.severity === 'critical';
  const badgeText =
    crisis.kind === 'thermal_spike'
      ? 'THERM'
      : crisis.kind === 'power_brownout'
      ? 'POWER'
      : 'TALENT';

  return (
    <div
      className="fixed inset-0 z-[122] bg-black/88 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-label={crisis.title}
    >
      <div
        className={`w-full max-w-lg obsidian-shell rounded-2xl overflow-hidden border my-auto ${
          isCritical ? 'border-rose-500/45' : 'border-amber-400/40'
        }`}
        style={{ animation: 'crisisShake 360ms ease-in-out both' }}
      >
        <div className="relative h-28 sm:h-32 overflow-hidden border-b border-white/[0.08]">
          <img
            src={crisis.kind === 'talent_poach' ? vcBoardroomArt : blackoutScene}
            alt="Incident context scene"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080a10] via-[#080a10]/65 to-[#080a10]/25" />
          <div className="relative h-full p-4 sm:px-6 flex items-end gap-3">
            <div
              className={`px-2.5 py-1.5 rounded-lg flex items-center justify-center shrink-0 border text-[10px] font-mono font-bold tracking-wider ${
                isCritical
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
              }`}
            >
              {badgeText}
            </div>
            <div className="min-w-0">
              <div
                className={`text-[10px] font-mono uppercase tracking-[0.18em] drop-shadow ${
                  isCritical ? 'text-rose-300' : 'text-amber-300'
                }`}
              >
                {isCritical ? 'Critical Incident · Simulation Paused' : 'Operational Alert · Paused'}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white leading-tight drop-shadow truncate">{crisis.title}</h2>
            </div>
          </div>
        </div>
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {crisis.summary}
          </p>

          <div className="space-y-2.5">
            {crisis.choices.map((choice) => {
              const cannotAfford = !infiniteCash && choice.cost > 0 && cash < choice.cost;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={cannotAfford}
                  onClick={() => {
                    triggerHaptic('medium');
                    soundManager.playClick();
                    onChoose(choice);
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-colors ${
                    cannotAfford
                      ? 'bg-white/[0.02] border-white/[0.06] opacity-55 cursor-not-allowed'
                      : 'bg-[#0b0e15] border-white/[0.1] hover:border-white/[0.28] hover:bg-white/[0.05] cursor-pointer'
                  }`}
                >
                  <div className="text-sm font-semibold text-white">{choice.label}</div>
                  <p className="text-xs text-slate-400 mt-1">{choice.description}</p>
                  <div className="mt-2 text-[11px] font-mono text-indigo-300">
                    {choice.effectLabel}
                    {cannotAfford ? ' · Insufficient cash' : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
