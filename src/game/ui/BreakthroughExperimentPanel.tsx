import React, { useState } from 'react';
import {
  DatasetBlend,
  ExperimentDirectionId,
  GameState,
  ResearchExperiment,
} from '../simulation/types';
import {
  EXPERIMENT_DIRECTIONS,
  normalizeDatasetBlend,
  runBreakthroughExperiment,
} from '../simulation/features';
import researchScene from '../../assets/images/research_lab_scene_1798358824893.jpg';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface BreakthroughExperimentPanelProps {
  gameState: GameState;
  onRunExperiment: (exp: ResearchExperiment) => void;
  onKeepExperiment: (exp: ResearchExperiment) => void;
  onDiscardExperiment: () => void;
}

const DIRECTION_IDS: ExperimentDirectionId[] = [
  'dataset_cleaning',
  'reasoning_sft',
  'arch_modification',
  'longer_training',
];

export const BreakthroughExperimentPanel: React.FC<BreakthroughExperimentPanelProps> = ({
  gameState,
  onRunExperiment,
  onKeepExperiment,
  onDiscardExperiment,
}) => {
  const models = gameState.trainedModels || [];
  const [selectedModelId, setSelectedModelId] = useState<string>(models[models.length - 1]?.id || '');
  const [direction, setDirection] = useState<ExperimentDirectionId>('reasoning_sft');
  const [blend, setBlend] = useState<DatasetBlend>({
    webPct: 30,
    codePct: 25,
    mathPct: 20,
    arxivPct: 15,
    syntheticPct: 10,
  });

  const activeExp = gameState.activeExperiment || null;
  const targetModel = models.find((m) => m.id === selectedModelId) || models[0];
  const cfg = EXPERIMENT_DIRECTIONS[direction];
  const researcherCount = gameState.employees.filter(
    (e) =>
      e.role === 'scientist' ||
      e.role === 'engineer' ||
      e.role === 'ai_architect' ||
      e.role === 'finetune_expert'
  ).length;
  const blendSum = blend.webPct + blend.codePct + blend.mathPct + blend.arxivPct + blend.syntheticPct;
  const canAfford = gameState.infiniteCash || gameState.cash >= cfg.cost;

  const handleRun = () => {
    if (!targetModel || !canAfford) return;
    soundManager.playClick();
    triggerHaptic('medium');
    const exp = runBreakthroughExperiment(
      targetModel,
      direction,
      normalizeDatasetBlend(blend),
      researcherCount,
      gameState.unlockedResearchIds,
      gameState.currentDate
    );
    onRunExperiment(exp);
  };

  return (
    <div className="obsidian-card rounded-2xl overflow-hidden border border-cyan-400/20">
      <div className="relative h-28 sm:h-32 overflow-hidden border-b border-white/[0.08]">
        <img
          src={researchScene}
          alt="Research Lab breakthrough experiment bench"
          className="w-full h-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/75 to-[#080b12]/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080b12]/80 via-[#080b12]/35 to-transparent" />
        <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-cyan-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              Hands-On R&amp;D Lab
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">Breakthrough Experiments</h3>
          </div>
          <span className="text-[11px] font-mono text-slate-300 bg-[#090d16]/80 px-2 py-0.5 rounded border border-white/[0.1]">
            {researcherCount} Research Staff · {(gameState.experimentHistory || []).length} Saved Runs
          </span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {models.length === 0 ? (
          <div className="obsidian-well rounded-xl p-4 text-center text-xs text-slate-400">
            Train at least one model in Model Lab to run controlled breakthrough experiments against a baseline.
          </div>
        ) : activeExp ? (
          <div className="obsidian-well rounded-xl p-4 space-y-3 border border-emerald-400/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Experiment Complete · {activeExp.title}
                </div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {activeExp.baselineModelName} — {activeExp.problemStatement}
                </div>
              </div>
              <div className="flex items-center gap-2 font-mono text-sm">
                <span className="text-slate-400">{activeExp.baselineScore}</span>
                <span className="text-slate-500">→</span>
                <span className="text-emerald-300 font-bold">
                  {activeExp.newScore} (+{activeExp.delta})
                </span>
              </div>
            </div>
            <div className="text-[11px] font-mono text-slate-300">{activeExp.factorsSummary}</div>
            <div className="text-xs text-cyan-200">{activeExp.sideEffectLabel}</div>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onDiscardExperiment();
                }}
                className="min-h-[38px] px-4 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSuccess();
                  triggerHaptic('medium');
                  onKeepExperiment(activeExp);
                }}
                className="min-h-[38px] px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#08090d] text-xs font-bold cursor-pointer"
              >
                Keep &amp; Apply Result
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
              <div className="md:col-span-5 space-y-2">
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Baseline Model
                </label>
                <select
                  value={selectedModelId}
                  onChange={(e) => setSelectedModelId(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#0b0e15] border border-white/[0.12] text-xs text-white"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Score {m.benchmarks.overallScore})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {DIRECTION_IDS.map((id) => {
                    const d = EXPERIMENT_DIRECTIONS[id];
                    const active = direction === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setDirection(id);
                        }}
                        className={`text-left p-2.5 rounded-lg border cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400/55'
                            : 'bg-white/[0.02] border-white/[0.07] hover:border-white/[0.18]'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-white leading-tight">{d.title}</div>
                        <div className="text-[10px] font-mono text-cyan-300 mt-1">
                          ${(d.cost / 1000).toFixed(0)}k · {d.targetLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-7 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <span>Experiment Dataset Mix</span>
                  <div className="flex items-center gap-2">
                    {blendSum !== 100 && (
                      <button
                        type="button"
                        onClick={() => setBlend(normalizeDatasetBlend(blend))}
                        className="px-2 py-0.5 rounded bg-cyan-600 text-white font-bold cursor-pointer"
                      >
                        Normalize 100%
                      </button>
                    )}
                    <span className={blendSum === 100 ? 'text-emerald-300' : 'text-amber-300'}>
                      Sum {blendSum}%
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      ['webPct', 'Web'],
                      ['codePct', 'Code'],
                      ['mathPct', 'Math'],
                      ['arxivPct', 'arXiv'],
                      ['syntheticPct', 'Synth'],
                    ] as [keyof DatasetBlend, string][]
                  ).map(([key, label]) => (
                    <div key={key} className="rounded-lg bg-[#0b0e15] border border-white/[0.08] p-2 space-y-1">
                      <div className="flex justify-between text-[10px] font-mono">
                        <span className="text-slate-400">{label}</span>
                        <span className="text-white">{blend[key]}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={80}
                        value={blend[key]}
                        onChange={(e) => setBlend((b) => ({ ...b, [key]: +e.target.value }))}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-[11px] text-slate-400">{cfg.riskLabel}</div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={handleRun}
                    className={`min-h-[40px] px-5 rounded-xl text-xs font-bold ${
                      canAfford
                        ? 'bg-white hover:bg-slate-200 text-[#08090d] cursor-pointer'
                        : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Run Experiment (${cfg.cost.toLocaleString()})
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
