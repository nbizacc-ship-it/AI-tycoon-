import React, { useState } from 'react';
import {
  GameState,
  ActiveTrainingJob,
  AgentHarnessType,
} from '../simulation/types';
import { soundManager } from '../sound/audio';
import datacenterArt from '../../assets/images/datacenter_iso_1794389326218.jpg';
import { LlmPipelineStudio, LlmPipelineInitialSeed } from './LlmPipelineStudio';
import { PipelineRunTracker } from './PipelineRunTracker';
import {
  X,
  Cpu,
  CheckCircle2,
  Activity,
  Sliders,
  Database,
  Terminal,
  Sparkles,
} from 'lucide-react';

export const InfoHelp: React.FC<{
  title: string;
  summary: string;
  impact: string;
  ruleOfThumb?: string;
}> = ({ title, summary, impact, ruleOfThumb }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="relative inline-block ml-1 group">
      <button
        type="button"
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        onClick={(e) => {
          e.preventDefault();
          setIsOpen(!isOpen);
        }}
        className="w-3.5 h-3.5 rounded-full bg-slate-800 hover:bg-indigo-900 border border-slate-700 hover:border-indigo-400 text-[9px] text-slate-400 hover:text-indigo-200 inline-flex items-center justify-center font-mono cursor-help transition-all"
        title="Click or hover for plain English info"
      >
        ?
      </button>
      {isOpen && (
        <div className="fixed inset-x-4 bottom-20 sm:absolute sm:inset-auto sm:bottom-full sm:left-1/2 sm:-translate-x-1/2 sm:mb-2 sm:w-72 p-3 bg-slate-950 border border-indigo-500/70 rounded-xl shadow-2xl text-left pointer-events-none z-[100]">
          <div className="text-[11px] font-bold text-indigo-300 mb-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>{title}</span>
          </div>
          <div className="text-[10px] text-slate-300 leading-relaxed mb-1.5">
            <strong className="text-white">In plain words:</strong> {summary}
          </div>
          <div className="text-[10px] text-cyan-300 leading-relaxed mb-1">
            <strong className="text-cyan-200">What it decides:</strong> {impact}
          </div>
          {ruleOfThumb && (
            <div className="text-[9px] font-mono text-amber-300/90 pt-1 border-t border-slate-800">
              {ruleOfThumb}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ModelEditorModalProps {
  gameState: GameState;
  onClose: () => void;
  onStartTraining: (job: ActiveTrainingJob) => void;
  onToggleOpenWeights?: (
    modelId: string,
    platform?: 'huggingface' | 'github' | 'both',
    license?: string
  ) => void;
  onDeployModelToServer?: (modelId: string) => void;
  onOpenSandbox?: (modelId: string) => void;
  onAttachAgentHarness?: (modelId: string, harnessType?: AgentHarnessType) => void;
  onFineTuneTrainedModel?: (
    modelId: string,
    method: 'sft' | 'dpo' | 'rlhf' | 'grpo',
    focus: 'general' | 'coding' | 'reasoning' | 'enterprise'
  ) => void;
  onResolvePipelineSpike?: (action: 'rollback_lr' | 'clip_continue') => void;
  onCancelTraining?: () => void;
}

export const ModelEditorModal: React.FC<ModelEditorModalProps> = ({
  gameState,
  onClose,
  onStartTraining,
  onToggleOpenWeights,
  onDeployModelToServer,
  onOpenSandbox,
  onAttachAgentHarness,
  onFineTuneTrainedModel,
  onResolvePipelineSpike,
  onCancelTraining,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'active' | 'models'>(
    gameState.activeTrainingJob ? 'active' : 'create'
  );
  const [nextGenSeed, setNextGenSeed] = useState<LlmPipelineInitialSeed | null>(null);

  // Vault inline Fine-Tune Studio drawer state
  const [fineTuneTargetId, setFineTuneTargetId] = useState<string | null>(null);
  const [vaultTuneMethod, setVaultTuneMethod] = useState<'sft' | 'dpo' | 'rlhf' | 'grpo'>('grpo');
  const [vaultTuneFocus, setVaultTuneFocus] = useState<'general' | 'coding' | 'reasoning' | 'enterprise'>('reasoning');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-1.5 sm:p-4">
      <div className="relative w-full max-w-6xl h-[94dvh] sm:h-[92vh] bg-[#070d17] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="relative px-3.5 sm:px-6 py-2.5 sm:py-0 sm:h-16 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 overflow-hidden shrink-0">
          <img
            src={datacenterArt}
            alt="Distributed GPU training supercluster hall"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050a12]/96 via-[#050a12]/88 to-[#050a12]/80" />
          <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-indigo-600/90 border border-indigo-400/50 flex items-center justify-center text-white shrink-0">
                <Cpu className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight truncate">
                  LLM Pipeline Studio
                </h2>
                <p className="text-[11px] text-slate-300/85 truncate hidden sm:block">
                  Data curation · Tokenization · Pretraining · SFT · RL alignment · Eval &amp; export
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Model Studio"
              className="sm:hidden p-2 rounded-lg bg-black/45 hover:bg-black/70 border border-white/15 text-slate-200 hover:text-white transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 p-1 bg-slate-950/90 rounded-lg border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setActiveTab('create');
                }}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === 'create'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Pipeline</span>
              </button>
              {gameState.activeTrainingJob && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setActiveTab('active');
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === 'active'
                      ? 'bg-amber-600 text-white'
                      : 'text-amber-300 hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Live Run</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setActiveTab('models');
                }}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === 'models'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Vault ({gameState.trainedModels.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Model Studio"
              className="hidden sm:flex p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TAB 1: REAL-LIFE 7-STAGE LLM PIPELINE STUDIO */}
        {activeTab === 'create' && (
          <LlmPipelineStudio
            key={nextGenSeed ? `${nextGenSeed.modelName}_${nextGenSeed.paramsBillion}` : 'default'}
            gameState={gameState}
            seed={nextGenSeed}
            onLaunch={(job) => {
              onStartTraining(job);
              setNextGenSeed(null);
              setActiveTab('active');
            }}
          />
        )}

        {/* TAB 2: LIVE MULTI-PHASE EXECUTION & TELEMETRY */}
        {activeTab === 'active' && gameState.activeTrainingJob && (
          <PipelineRunTracker
            job={gameState.activeTrainingJob}
            onResolveSpike={onResolvePipelineSpike}
            onCancel={
              onCancelTraining
                ? () => {
                    onCancelTraining();
                    setActiveTab('create');
                  }
                : undefined
            }
          />
        )}

        {/* TAB 3: MODEL VAULT & BENCHMARK SCORECARDS */}
        {activeTab === 'models' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-[#070d17]">
            {gameState.trainedModels.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 space-y-3">
                <Cpu className="w-10 h-10 text-slate-600" />
                <p className="text-sm font-semibold text-slate-300">No foundation models trained yet.</p>
                <p className="text-xs text-slate-400 max-w-sm text-center">
                  Configure the 7-stage LLM pipeline — data curation, tokenizer, pretraining, SFT, RL alignment, and eval — to ship your first model.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer hover:bg-indigo-500 transition-colors"
                >
                  Open Pipeline Studio
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gameState.trainedModels.map((model) => (
                  <div
                    key={model.id}
                    className="p-5 rounded-xl bg-[#0b1220] border border-white/[0.08] hover:border-indigo-400/40 transition-colors space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-base font-semibold text-white flex items-center gap-2 truncate">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="truncate">{model.name}</span>
                          <span className="text-xs font-mono text-slate-400 shrink-0">
                            v{model.version}
                          </span>
                        </h4>
                        <div className="text-xs text-slate-400 font-mono mt-0.5 flex flex-wrap items-center gap-1.5 tabular-nums">
                          <span className="text-cyan-300 font-semibold">{model.parametersBillion}B</span>
                          <span>·</span>
                          <span>
                            {model.architecture === 'transformer_dense'
                              ? 'Dense'
                              : model.architecture === 'moe'
                              ? 'MoE'
                              : model.architecture === 'reasoning_cot'
                              ? 'Reasoning CoT'
                              : model.architecture === 'mamba_hybrid'
                              ? 'Mamba Hybrid'
                              : model.architecture === 'multimodal_vlm'
                              ? 'Multimodal VLM'
                              : model.architecture === 'encoder_only'
                              ? 'Encoder Only'
                              : model.architecture}
                          </span>
                          <span>·</span>
                          <span>{model.layers}L / {model.hiddenDim}D</span>
                          <span>·</span>
                          <span>
                            {model.precision}
                            {model.pipelineLineage && model.pipelineLineage.quantLabel !== model.precision
                              ? ` → ${model.pipelineLineage.quantLabel}`
                              : ''}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-slate-400 font-mono">Arena Elo</div>
                        <div className="text-xl font-mono font-semibold text-amber-300 tabular-nums">
                          {model.benchmarks.arenaElo}
                        </div>
                      </div>
                    </div>

                    {/* Benchmarks */}
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 p-3 rounded-lg bg-[#050a12] border border-white/[0.06] text-xs font-mono tabular-nums">
                      <div>
                        <div className="text-[10px] text-slate-500">MMLU</div>
                        <div className="font-semibold text-slate-200">{model.benchmarks.mmlu}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">HumanEval</div>
                        <div className="font-semibold text-cyan-300">{model.benchmarks.coding}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Reasoning</div>
                        <div className="font-semibold text-indigo-300">{model.benchmarks.reasoning}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">GPQA</div>
                        <div className="font-semibold text-rose-300">{model.benchmarks.gpqaDiamond}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Writing</div>
                        <div className="font-semibold text-emerald-300">{model.benchmarks.writing}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Safety</div>
                        <div className="font-semibold text-amber-300">{model.benchmarks.safety}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Speed</div>
                        <div className="font-semibold text-cyan-300">{model.benchmarks.latencyTokensSec} t/s</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Overall</div>
                        <div className="font-semibold text-white">{model.benchmarks.overallScore}/100</div>
                      </div>
                    </div>

                    {/* Data Blend + Pipeline Lineage */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                        <span>{model.trainedTokensBillion}B tokens</span>
                        <span>Web {model.datasetBlend.webPct}% · Code {model.datasetBlend.codePct}% · Math {model.datasetBlend.mathPct}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-slate-800">
                        <div style={{ width: `${model.datasetBlend.webPct}%` }} className="bg-sky-500" />
                        <div style={{ width: `${model.datasetBlend.codePct}%` }} className="bg-emerald-500" />
                        <div style={{ width: `${model.datasetBlend.mathPct}%` }} className="bg-indigo-400" />
                        <div style={{ width: `${model.datasetBlend.arxivPct}%` }} className="bg-amber-400" />
                        <div style={{ width: `${model.datasetBlend.syntheticPct}%` }} className="bg-rose-400" />
                      </div>

                      {model.pipelineLineage && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-400 pt-1">
                          <span className="text-slate-200">{model.pipelineLineage.tokenizerLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>Clean {model.pipelineLineage.cleanlinessPct}%</span>
                          <span aria-hidden="true">·</span>
                          <span>{model.pipelineLineage.sftLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-cyan-300">{model.pipelineLineage.alignmentLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{model.pipelineLineage.quantLabel}</span>
                          {model.pipelineLineage.contaminationFlagged && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-rose-400 font-semibold">Contamination flagged</span>
                            </>
                          )}
                          {!model.pipelineLineage.redTeamPassed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-400 font-semibold">Red-team warning</span>
                            </>
                          )}
                        </div>
                      )}

                      <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06]">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                          <span className={model.isOpenWeights ? 'text-emerald-300' : 'text-slate-400'}>
                            {model.isOpenWeights
                              ? `${model.openSourcePlatform === 'huggingface' ? 'Hugging Face' : model.openSourcePlatform === 'github' ? 'GitHub OSS' : 'HF + GitHub'} (${model.openSourceLicense || 'Apache-2.0'})`
                              : 'Proprietary'}
                          </span>
                          {model.isOpenWeights && (model.openSourceDownloads || 0) > 0 && (
                            <span className="text-cyan-300 tabular-nums">
                              · {(model.openSourceDownloads || 0).toLocaleString()} pulls
                            </span>
                          )}
                          {model.hasAgentHarness && (
                            <span className="text-orange-300">
                              · Agent: {model.agentHarnessType?.replace(/_/g, ' ') || 'react'}
                            </span>
                          )}
                          {model.lastEscapeResult && (
                            <span className={model.lastEscapeResult.escaped ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                              · {model.lastEscapeResult.escaped ? 'Escaped' : 'Contained'}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {!model.isOpenWeights && onToggleOpenWeights && (
                            <>
                              <button
                                type="button"
                                onClick={() => onToggleOpenWeights(model.id, 'huggingface', 'Apache-2.0')}
                                className="px-2 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-200 text-[10px] font-mono cursor-pointer transition-colors"
                              >
                                Hugging Face
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleOpenWeights(model.id, 'github', 'MIT')}
                                className="px-2 py-1 rounded-md bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-200 text-[10px] font-mono cursor-pointer transition-colors"
                              >
                                GitHub OSS
                              </button>
                            </>
                          )}
                          {model.hasAgentHarness && onOpenSandbox && (
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playClick();
                                onOpenSandbox(model.id);
                              }}
                              className="px-2.5 py-1 rounded-md bg-orange-600/90 hover:bg-orange-500 text-white text-[11px] font-mono font-semibold cursor-pointer transition-colors flex items-center gap-1"
                            >
                              <Terminal className="w-3 h-3" />
                              <span>Sandbox</span>
                            </button>
                          )}
                          {!model.hasAgentHarness && onAttachAgentHarness && (
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playClick();
                                onAttachAgentHarness(model.id, 'planner_critic');
                              }}
                              className="px-2 py-1 rounded-md bg-orange-500/15 hover:bg-orange-500/25 border border-orange-400/30 text-orange-200 text-[10px] font-mono cursor-pointer transition-colors"
                            >
                              + Harness ($5k)
                            </button>
                          )}
                          {onFineTuneTrainedModel && (
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playClick();
                                setFineTuneTargetId(fineTuneTargetId === model.id ? null : model.id);
                              }}
                              className="px-2 py-1 rounded-md bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/30 text-indigo-200 text-[10px] font-mono cursor-pointer transition-colors"
                            >
                              Post-Train
                            </button>
                          )}
                          {onDeployModelToServer && (
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playSuccess();
                                onDeployModelToServer(model.id);
                              }}
                              className="px-2.5 py-1 rounded-md bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-400/40 text-cyan-200 text-[11px] font-mono cursor-pointer transition-colors"
                            >
                              Deploy
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playClick();
                              const nextParams = Math.min(2000, +(model.parametersBillion * 1.5).toFixed(1));
                              setNextGenSeed({
                                modelName: `${model.name}-Pro`,
                                architecture: model.architecture,
                                paramsBillion: nextParams,
                                tokensBillion: Math.min(10000, model.trainedTokensBillion + 60),
                                layers: model.layers,
                                hiddenDim: model.hiddenDim,
                                heads: model.heads,
                                kvHeads: model.kvHeads,
                                precision: model.precision,
                                datasetBlend: model.datasetBlend,
                              });
                              setActiveTab('create');
                            }}
                            className="px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/12 border border-white/10 text-slate-200 text-[11px] font-mono cursor-pointer transition-colors"
                          >
                            Next Gen
                          </button>
                        </div>
                      </div>

                      {/* Inline Model Vault Post-Training Drawer */}
                      {fineTuneTargetId === model.id && onFineTuneTrainedModel && (
                        <div className="mt-2 p-3 rounded-lg bg-[#050a12] border border-indigo-400/30 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-slate-200">
                              Post-training pass ($3,500 · Runs: {model.fineTuneRuns || 0})
                            </span>
                            <div className="flex items-center gap-1.5 font-mono text-[11px]">
                              <select
                                aria-label="Post-training algorithm"
                                value={vaultTuneMethod}
                                onChange={(e) => setVaultTuneMethod(e.target.value as 'sft' | 'dpo' | 'rlhf' | 'grpo')}
                                className="px-2 py-1 rounded bg-[#0d1526] border border-white/10 text-indigo-200"
                              >
                                <option value="sft">SFT</option>
                                <option value="dpo">DPO</option>
                                <option value="rlhf">RLHF</option>
                                <option value="grpo">GRPO</option>
                              </select>
                              <select
                                aria-label="Post-training focus"
                                value={vaultTuneFocus}
                                onChange={(e) => setVaultTuneFocus(e.target.value as 'general' | 'coding' | 'reasoning' | 'enterprise')}
                                className="px-2 py-1 rounded bg-[#0d1526] border border-white/10 text-cyan-200"
                              >
                                <option value="general">General</option>
                                <option value="coding">Coding</option>
                                <option value="reasoning">Reasoning</option>
                                <option value="enterprise">Enterprise</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  onFineTuneTrainedModel(model.id, vaultTuneMethod, vaultTuneFocus);
                                  setFineTuneTargetId(null);
                                }}
                                className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                              >
                                Apply
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
