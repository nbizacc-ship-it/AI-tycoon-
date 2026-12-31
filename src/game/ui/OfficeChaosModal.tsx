import React from 'react';
import { OfficeChaosChoice, OfficeChaosEvent } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import officeChaosArt from '../../assets/images/office_chaos_vignette_1798363729586.jpg';

interface OfficeChaosModalProps {
  event: OfficeChaosEvent;
  onResolve: (choice: OfficeChaosChoice) => void;
  onRecordToCrabCam?: (event: OfficeChaosEvent) => void;
}

export const OfficeChaosModal: React.FC<OfficeChaosModalProps> = ({
  event,
  onResolve,
  onRecordToCrabCam,
}) => {
  return (
    <div
      className="fixed inset-0 z-[114] bg-black/82 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Office Moment: ${event.title}`}
    >
      <div className="w-full max-w-2xl obsidian-shell rounded-2xl overflow-hidden border border-amber-400/30 my-auto">
        <div className="relative overflow-hidden border-b border-white/[0.08]">
          <img
            src={officeChaosArt}
            alt="Warm late-night startup desk with a mystery parcel and espresso cup"
            referrerPolicy="no-referrer"
            className="w-full h-36 sm:h-40 object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/65 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-amber-300 drop-shadow">
                Office Chaos · Contextual Moment
              </span>
              <span className="text-[10px] font-mono text-slate-200 drop-shadow">
                {event.date.month}/{event.date.day}/{event.date.year}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white drop-shadow">{event.title}</h2>
          </div>
        </div>
        <div className="px-4 sm:px-5 pt-3 pb-1 space-y-2">
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{event.summary}</p>
          <div className="rounded-lg bg-[#070a12]/90 border border-white/[0.08] px-3 py-2 text-[11px] font-mono text-cyan-200">
            {event.castLine}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5">
          {event.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onResolve(choice);
              }}
              className="w-full p-3.5 rounded-xl bg-[#090d16] hover:bg-white/[0.06] border border-white/[0.1] hover:border-amber-400/50 text-left transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white">{choice.label}</span>
                  {choice.isCosmeticOnly && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-200 border border-emerald-400/25">
                      No Cost
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{choice.description}</p>
              </div>
              <span className="text-[10px] font-mono text-amber-200 shrink-0 whitespace-nowrap">
                {choice.effectLabel}
              </span>
            </button>
          ))}

          {onRecordToCrabCam && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onRecordToCrabCam(event);
                }}
                className="min-h-[32px] px-3 rounded-lg bg-violet-500/15 border border-violet-400/35 text-violet-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Bookmark Moment to CrabCam
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
