import React, { useState } from 'react';
import { GameState, RivalShowdownEncounter, RivalShowdownRecord, ShowdownChoice } from '../simulation/types';
import { resolveRivalShowdownChoice } from '../simulation/extendedFeatures';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import showdownStageArt from '../../assets/images/rival_showdown_stage_1798363719545.jpg';

interface RivalShowdownModalProps {
  gameState: GameState;
  encounter: RivalShowdownEncounter;
  onComplete: (record: RivalShowdownRecord) => void;
}

export const RivalShowdownModal: React.FC<RivalShowdownModalProps> = ({
  gameState,
  encounter,
  onComplete,
}) => {
  const [result, setResult] = useState<RivalShowdownRecord | null>(null);

  const handlePick = (choice: ShowdownChoice) => {
    triggerHaptic('medium');
    soundManager.playClick();
    const rec = resolveRivalShowdownChoice(gameState, encounter, choice);
    setResult(rec);
  };

  return (
    <div
      className="fixed inset-0 z-[115] bg-black/86 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Rival Showdown: ${encounter.venue}`}
    >
      <div className="w-full max-w-2xl obsidian-shell rounded-2xl overflow-hidden border border-cyan-400/30 my-auto">
        <div className="relative overflow-hidden border-b border-white/[0.08]">
          <img
            src={showdownStageArt}
            alt="Broadcast interview stage with two armchairs under spotlights"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/78 to-[#080b12]/40" />
          <div className="relative p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.2em]">
              <span className="text-cyan-300 drop-shadow">Rival Showdown · {encounter.venue}</span>
              <span className="text-slate-200 drop-shadow">{encounter.rivalName} ({encounter.rivalLeader})</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white leading-snug drop-shadow">{encounter.question}</h2>
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#070a12]/90 border border-white/[0.15] px-3 py-1.5 text-[11px] font-mono">
              <span className="text-slate-300">{encounter.contextMetricLabel}:</span>
              <span className="text-emerald-300 font-bold">{encounter.contextMetricValue}</span>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {!result ? (
            encounter.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handlePick(c)}
                className="w-full p-3.5 rounded-xl bg-[#090d16] hover:bg-white/[0.06] border border-white/[0.1] hover:border-cyan-400/50 text-left transition-all cursor-pointer space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{c.label}</span>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">
                    {c.strategy.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">{c.claimText}</p>
                <div className="text-[10px] font-mono text-cyan-300">Fact-check: {c.factCheckRule}</div>
              </button>
            ))
          ) : (
            <div className="space-y-4">
              <div
                className={`rounded-xl p-4 border space-y-1.5 ${
                  result.factCheckPassed
                    ? 'bg-emerald-500/10 border-emerald-400/40'
                    : 'bg-rose-500/10 border-rose-400/40'
                }`}
              >
                <div className={`text-[11px] font-mono font-bold uppercase ${result.factCheckPassed ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {result.factCheckPassed ? 'Live Fact-Check Passed' : 'Live Fact-Check Flagged Overclaim'}
                </div>
                <p className="text-xs text-white">{result.factCheckDetail}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="rounded-lg bg-[#090d16] border border-white/[0.06] py-2">
                  <div className="text-[9px] uppercase text-slate-500">Reputation</div>
                  <div className={`text-sm font-bold ${result.reputationDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {result.reputationDelta >= 0 ? `+${result.reputationDelta}` : result.reputationDelta}%
                  </div>
                </div>
                <div className="rounded-lg bg-[#090d16] border border-white/[0.06] py-2">
                  <div className="text-[9px] uppercase text-slate-500">Brand</div>
                  <div className={`text-sm font-bold ${result.brandDelta >= 0 ? 'text-cyan-300' : 'text-rose-300'}`}>
                    {result.brandDelta >= 0 ? `+${result.brandDelta}` : result.brandDelta}%
                  </div>
                </div>
                <div className="rounded-lg bg-[#090d16] border border-white/[0.06] py-2">
                  <div className="text-[9px] uppercase text-slate-500">Qualified Leads</div>
                  <div className="text-sm font-bold text-amber-300">+{result.leadsDelta}</div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onComplete(result);
                  }}
                  className="min-h-[38px] px-5 rounded-xl bg-white hover:bg-slate-200 text-[#08090d] text-xs font-bold cursor-pointer"
                >
                  Apply Outcome &amp; Resume
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
