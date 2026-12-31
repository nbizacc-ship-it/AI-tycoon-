import React, { useEffect, useState } from 'react';
import {
  ArenaDuelResult,
  CompetitorCompany,
  GauntletStrategyId,
  GameDate,
  TrainedModel,
} from '../simulation/types';
import { evaluateArenaDuel } from '../simulation/rules';
import { GAUNTLET_STRATEGIES } from '../simulation/features';
import arenaStage from '../../assets/images/arena_gauntlet_stage_1798358824319.jpg';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface ArenaDuelModalProps {
  playerModel: TrainedModel;
  rival: CompetitorCompany;
  currentDate: GameDate;
  cash?: number;
  infiniteCash?: boolean;
  claimedMatchKeys?: string[];
  onComplete: (result: ArenaDuelResult) => void;
  onClose: () => void;
}

const STRATEGY_IDS: GauntletStrategyId[] = [
  'deep_think',
  'fast_decode',
  'tool_mastery',
  'safety_first',
  'parallel_swarm',
];

export const ArenaDuelModal: React.FC<ArenaDuelModalProps> = ({
  playerModel,
  rival,
  currentDate,
  cash = 0,
  infiniteCash = false,
  claimedMatchKeys = [],
  onComplete,
  onClose,
}) => {
  const [phase, setPhase] = useState<'loadout' | 'running' | 'result'>('loadout');
  const [mode, setMode] = useState<'ranked' | 'exhibition'>('ranked');
  const [strategyId, setStrategyId] = useState<GauntletStrategyId>('tool_mastery');
  const [result, setResult] = useState<ArenaDuelResult | null>(null);
  const [revealedCount, setRevealedCount] = useState<number>(0);

  const matchKey = `${playerModel.id}:${rival.id}:${currentDate.year}-${currentDate.month}`;
  const isRepeatMatch = claimedMatchKeys.includes(matchKey);
  const chosenStrategy = GAUNTLET_STRATEGIES[strategyId];
  const canAfford = mode === 'exhibition' || infiniteCash || cash >= chosenStrategy.computeCost;

  useEffect(() => {
    if (phase !== 'running' || !result) return;
    if (revealedCount >= result.rounds.length) {
      setPhase('result');
      if (result.overallWinner === 'player') {
        soundManager.playSuccess();
        triggerHaptic('heavy');
      } else {
        soundManager.playWarning();
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setRevealedCount((c) => c + 1);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [phase, revealedCount, result]);

  const handleStartDuel = () => {
    if (!canAfford) return;
    soundManager.playClick();
    triggerHaptic('medium');
    const duel = evaluateArenaDuel(playerModel, rival, currentDate, strategyId, {
      mode,
      isRepeatMatch,
    });
    setResult(duel);
    setRevealedCount(1);
    setPhase('running');
  };

  return (
    <div
      className="fixed inset-0 z-[114] bg-[#06070c]/96 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Model Arena Blind Gauntlet vs ${rival.name}`}
    >
      <div className="w-full max-w-4xl obsidian-shell rounded-2xl overflow-hidden border border-indigo-400/25 my-auto max-h-[94dvh] flex flex-col">
        {/* 16:9 Arena Stage Header */}
        <div className="relative h-28 sm:h-36 shrink-0 overflow-hidden border-b border-white/[0.08]">
          <img
            src={arenaStage}
            alt="Model Arena duel stage"
            className="w-full h-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/65 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-indigo-300">
                Blind Gauntlet · 5-Round Head-to-Head
              </div>
              <h2 className="text-lg sm:text-2xl font-bold text-white">
                {playerModel.name} <span className="text-slate-500 font-normal">vs</span> {rival.latestModelName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Arena"
              className="w-9 h-9 rounded-lg bg-[#090d16]/80 border border-white/[0.12] text-slate-300 hover:text-white cursor-pointer font-bold shrink-0"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {phase === 'loadout' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('ranked')}
                    className={`min-h-[36px] px-3.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                      mode === 'ranked'
                        ? 'bg-indigo-500/20 border-indigo-400/55 text-white'
                        : 'bg-white/[0.02] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    Ranked Match
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('exhibition')}
                    className={`min-h-[36px] px-3.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                      mode === 'exhibition'
                        ? 'bg-cyan-500/20 border-cyan-400/55 text-white'
                        : 'bg-white/[0.02] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    Exhibition (Free · 0 Elo)
                  </button>
                </div>
                {mode === 'ranked' && isRepeatMatch && (
                  <span className="text-[11px] font-mono text-amber-300">
                    Repeat opponent this month: reduced Elo &amp; 0 Rep
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {STRATEGY_IDS.map((id) => {
                  const s = GAUNTLET_STRATEGIES[id];
                  const active = strategyId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setStrategyId(id);
                      }}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-indigo-500/15 border-indigo-400/60'
                          : 'bg-white/[0.02] border-white/[0.08] hover:border-white/[0.2]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{s.name}</div>
                        <div className="text-[10px] font-mono text-emerald-300 mt-1">
                          {s.advantage}
                        </div>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 pt-1.5 border-t border-white/[0.06]">
                        {mode === 'exhibition' ? 'Free practice' : s.tradeoff}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                <div className="text-xs font-mono text-slate-300">
                  Strategy: <span className="text-white font-bold">{chosenStrategy.name}</span> ·{' '}
                  {mode === 'exhibition'
                    ? 'No compute fee'
                    : `Compute Cost: $${chosenStrategy.computeCost.toLocaleString()}`}
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={handleStartDuel}
                  className={`min-h-[42px] px-6 rounded-xl text-xs font-bold ${
                    canAfford
                      ? 'bg-white hover:bg-slate-200 text-[#08090d] cursor-pointer'
                      : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Start 5-Round Gauntlet
                </button>
              </div>
            </>
          )}

          {result && (phase === 'running' || phase === 'result') && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {result.rounds.map((r, idx) => {
                  const shown = idx < revealedCount;
                  const maxVal = Math.max(100, r.playerValue, r.rivalValue);
                  return (
                    <div
                      key={r.id}
                      className={`rounded-xl p-3 border transition-opacity ${
                        !shown
                          ? 'opacity-30 border-white/[0.06] bg-white/[0.01]'
                          : r.winner === 'player'
                          ? 'border-emerald-400/45 bg-emerald-500/[0.07]'
                          : r.winner === 'rival'
                          ? 'border-rose-400/40 bg-rose-500/[0.06]'
                          : 'border-white/[0.12] bg-white/[0.03]'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-white">{r.label}</div>
                      {shown ? (
                        <div className="mt-2 space-y-2 text-[10px] font-mono tabular-nums">
                          <div>
                            <div className="flex justify-between text-emerald-200">
                              <span>You</span>
                              <span>{r.playerValue}{r.unit}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.07] mt-0.5 overflow-hidden">
                              <div
                                className="h-full bg-emerald-400 transition-all duration-500"
                                style={{ width: `${Math.min(100, (r.playerValue / maxVal) * 100)}%` }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-rose-200">
                              <span>Rival</span>
                              <span>{r.rivalValue}{r.unit}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.07] mt-0.5 overflow-hidden">
                              <div
                                className="h-full bg-rose-400 transition-all duration-500"
                                style={{ width: `${Math.min(100, (r.rivalValue / maxVal) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 text-[10px] font-mono text-slate-600">Scoring…</div>
                      )}
                    </div>
                  );
                })}
              </div>

              {phase === 'result' && (
                <div className="obsidian-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div
                      className={`text-[11px] font-mono uppercase tracking-[0.2em] ${
                        result.overallWinner === 'player'
                          ? 'text-emerald-300'
                          : result.overallWinner === 'draw'
                          ? 'text-amber-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {result.overallWinner === 'player'
                        ? 'Gauntlet Victory'
                        : result.overallWinner === 'draw'
                        ? 'Draw'
                        : 'Gauntlet Defeat'}
                    </div>
                    <div className="text-lg font-bold text-white">
                      Final Score: {result.playerWins} – {result.rivalWins}
                    </div>
                    <div className="text-xs font-mono text-slate-300">
                      Elo {result.eloDelta >= 0 ? '+' : ''}
                      {result.eloDelta} · Rep {result.reputationDelta >= 0 ? '+' : ''}
                      {result.reputationDelta}% · Strategy: {chosenStrategy.name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onComplete(result);
                      onClose();
                    }}
                    className="min-h-[42px] px-5 rounded-xl bg-white hover:bg-slate-200 text-[#08090d] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Save Match Result
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
