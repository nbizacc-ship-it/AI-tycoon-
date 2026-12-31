import React from 'react';
import { IndustryEvent, IndustryEventChoice } from '../simulation/types';
import eventsScene from '../../assets/images/industry_events_scene_1798358826119.jpg';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface IndustryEventModalProps {
  event: IndustryEvent;
  cash: number;
  infiniteCash?: boolean;
  onChoose: (choice: IndustryEventChoice) => void;
}

export const IndustryEventModal: React.FC<IndustryEventModalProps> = ({
  event,
  cash,
  infiniteCash,
  onChoose,
}) => {
  const accent =
    event.severity === 'critical'
      ? 'text-rose-300 border-rose-500/40'
      : event.severity === 'elevated'
      ? 'text-amber-300 border-amber-400/35'
      : 'text-cyan-300 border-cyan-400/30';

  return (
    <div
      className="fixed inset-0 z-[121] bg-[#05070c]/92 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-label={event.title}
    >
      <div className="w-full max-w-2xl obsidian-shell rounded-2xl overflow-hidden border border-white/[0.14] my-auto">
        <div className="relative h-32 sm:h-40 overflow-hidden border-b border-white/[0.08]">
          <img
            src={eventsScene}
            alt="Global AI industry briefing skyline"
            className="w-full h-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/72 to-[#080b12]/25" />
          <div className="absolute inset-x-4 bottom-3">
            <div className={`inline-block text-[10px] font-mono font-semibold uppercase tracking-[0.2em] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${accent.split(' ')[0]}`}>
              Dynamic Industry Event · {event.title} · Single Resolution
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white leading-tight mt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              {event.headline}
            </h2>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="space-y-2">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{event.context}</p>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
              <span>Affected Systems:</span>
              {event.affectedSystems.map((sys) => (
                <span
                  key={sys}
                  className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-slate-200"
                >
                  {sys}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {event.choices.map((choice) => {
              const cannotAfford = !infiniteCash && choice.cashCost > 0 && cash < choice.cashCost;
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
                  className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-2 ${
                    cannotAfford
                      ? 'bg-white/[0.02] border-white/[0.06] opacity-55 cursor-not-allowed'
                      : 'bg-[#0b0e15] border-white/[0.12] hover:border-white/[0.28] hover:bg-white/[0.05] cursor-pointer'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-white">{choice.label}</div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      {choice.description}
                    </p>
                  </div>
                  <div className="text-[11px] font-mono text-cyan-300 pt-2 border-t border-white/[0.06]">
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
