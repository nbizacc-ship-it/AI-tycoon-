import React, { useMemo, useState } from 'react';
import {
  ActiveTrainingJob,
  AgentEscapeObjective,
  AgentHarnessType,
  DatasetBlend,
  GameState,
  ModelArchitecture,
} from '../simulation/types';
import {
  AlignmentAlgorithm,
  applyPipelineModifiersToBenchmarks,
  calculateDataCurationMetrics,
  calculatePipelinePlan,
  calculateTokenizerMetrics,
  createDefaultPipelineConfig,
  createInitialPipelineState,
  DedupMethod,
  ExportQuantFormat,
  LlmPipelineConfig,
  normalizeTaskMix,
  PIPELINE_DESIGN_STAGES,
  PipelineDesignStageId,
  QualityFilterMethod,
  SftDatasetSource,
  syncLegacyHyperparamsFromPipeline,
  TokenizerAlgorithm,
} from '../simulation/llmPipeline';
import {
  calculateAvailableCompute,
  calculateBenchmarkScores,
  calculateTeamModifiers,
  estimateTrainingDays,
  getClusterAverageTFlops,
} from '../simulation/rules';
import { normalizeDatasetBlend, validateActiveParameters } from '../simulation/features';
import { soundManager } from '../sound/audio';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Database,
  Play,
  ShieldCheck,
  AlertTriangle,
  Cpu,
  Terminal,
  Sparkles,
} from 'lucide-react';

interface ArchitecturePreset {
  name: string;
  desc: string;
  arch: ModelArchitecture;
  params: number;
  activeParams?: number;
  layers: number;
  hiddenDim: number;
  heads: number;
  kvHeads: number;
  precision: 'BF16' | 'FP16' | 'FP8' | 'INT8';
  tokens: number;
  context: number;
  activation: 'SwiGLU' | 'GeLU' | 'SiLU';
  alignment?: AlignmentAlgorithm;
  vocabSize?: 32000 | 64000 | 100000 | 128000 | 256000;
  quant?: ExportQuantFormat;
  thinkingTags?: boolean;
}

const PIPELINE_PRESETS: ArchitecturePreset[] = [
  {
    name: 'Prototype 0.5B',
    desc: 'Compact local test run for rapid iteration.',
    arch: 'transformer_dense',
    params: 0.5,
    layers: 16,
    hiddenDim: 2048,
    heads: 16,
    kvHeads: 4,
    precision: 'BF16',
    tokens: 15,
    context: 4096,
    activation: 'SwiGLU',
    alignment: 'dpo',
    vocabSize: 64000,
    quant: 'bf16',
  },
  {
    name: 'Llama-Class 8B',
    desc: 'Balanced open-weight instruct model with GQA.',
    arch: 'transformer_dense',
    params: 8,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    tokens: 160,
    context: 8192,
    activation: 'SwiGLU',
    alignment: 'dpo',
    vocabSize: 128000,
    quant: 'fp8',
  },
  {
    name: 'Reasoning 671B MoE',
    desc: 'Sparse MoE + GRPO verifiable reasoning RL.',
    arch: 'moe',
    params: 671,
    activeParams: 37,
    layers: 64,
    hiddenDim: 8192,
    heads: 64,
    kvHeads: 8,
    precision: 'FP8',
    tokens: 2000,
    context: 131072,
    activation: 'SwiGLU',
    alignment: 'grpo',
    vocabSize: 128000,
    quant: 'fp8',
    thinkingTags: true,
  },
  {
    name: 'Enterprise 420B CoT',
    desc: 'Constitutional AI + deep agentic safety.',
    arch: 'reasoning_cot',
    params: 420,
    activeParams: 110,
    layers: 80,
    hiddenDim: 8192,
    heads: 64,
    kvHeads: 8,
    precision: 'FP8',
    tokens: 4000,
    context: 262144,
    activation: 'SwiGLU',
    alignment: 'constitutional',
    vocabSize: 128000,
    quant: 'fp8',
    thinkingTags: true,
  },
  {
    name: 'Frontier 1.8T MoE',
    desc: 'Massive multimodal frontier scale run.',
    arch: 'moe',
    params: 1800,
    activeParams: 180,
    layers: 80,
    hiddenDim: 8192,
    heads: 64,
    kvHeads: 8,
    precision: 'FP8',
    tokens: 8000,
    context: 1048576,
    activation: 'SwiGLU',
    alignment: 'grpo',
    vocabSize: 256000,
    quant: 'fp8',
    thinkingTags: true,
  },
];

export interface LlmPipelineInitialSeed {
  modelName?: string;
  architecture?: ModelArchitecture;
  paramsBillion?: number;
  tokensBillion?: number;
  layers?: number;
  hiddenDim?: number;
  heads?: number;
  kvHeads?: number;
  precision?: 'BF16' | 'FP16' | 'FP8' | 'INT8';
  datasetBlend?: DatasetBlend;
}

interface LlmPipelineStudioProps {
  gameState: GameState;
  seed?: LlmPipelineInitialSeed | null;
  onLaunch: (job: ActiveTrainingJob) => void;
}

export const LlmPipelineStudio: React.FC<LlmPipelineStudioProps> = ({
  gameState,
  seed,
  onLaunch,
}) => {
  const [stage, setStage] = useState<PipelineDesignStageId>('data');

  // Core model config
  const [modelName, setModelName] = useState<string>(seed?.modelName || 'Apex-Omni-7B');
  const [architecture, setArchitecture] = useState<ModelArchitecture>(seed?.architecture || 'transformer_dense');
  const [scaleBand, setScaleBand] = useState<'prototype' | 'midscale' | 'frontier'>(() => {
    const p = seed?.paramsBillion ?? 7;
    return p <= 15 ? 'prototype' : p <= 120 ? 'midscale' : 'frontier';
  });
  const [paramsBillion, setParamsBillion] = useState<number>(seed?.paramsBillion ?? 7);
  const [activeParamsB, setActiveParamsB] = useState<number>(seed?.paramsBillion ?? 7);
  const [contextTokens, setContextTokens] = useState<number>(8192);
  const [tokensBillion, setTokensBillion] = useState<number>(seed?.tokensBillion ?? 140);
  const [layers, setLayers] = useState<number>(seed?.layers ?? 32);
  const [hiddenDim, setHiddenDim] = useState<number>(seed?.hiddenDim ?? 4096);
  const [heads, setHeads] = useState<number>(seed?.heads ?? 32);
  const [kvHeads, setKvHeads] = useState<number>(seed?.kvHeads ?? 8);
  const [activation, setActivation] = useState<'SwiGLU' | 'GeLU' | 'SiLU'>('SwiGLU');
  const [precision, setPrecision] = useState<'BF16' | 'FP16' | 'FP8' | 'INT8'>(seed?.precision || 'BF16');
  const [ropeTheta, setRopeTheta] = useState<number>(50000);
  const [attentionType, setAttentionType] = useState<'mha' | 'gqa' | 'mla'>('gqa');
  const [ropeScaling, setRopeScaling] = useState<'standard' | 'ntk' | 'yarn'>('standard');

  // Dataset blend
  const [datasetBlend, setDatasetBlend] = useState<DatasetBlend>(
    seed?.datasetBlend || {
      webPct: 48,
      codePct: 22,
      mathPct: 15,
      arxivPct: 10,
      syntheticPct: 5,
    }
  );

  // Pretraining optimizer & compute
  const [optimizer, setOptimizer] = useState<'AdamW' | 'Lion' | 'Adafactor'>('AdamW');
  const [learningRate, setLearningRate] = useState<number>(0.0003);
  const [warmupSteps, setWarmupSteps] = useState<number>(2000);
  const [weightDecay] = useState<number>(0.1);
  const [globalBatchTokens, setGlobalBatchTokens] = useState<number>(2000000);
  const [lrSchedule, setLrSchedule] = useState<'cosine' | 'wsd' | 'linear'>('cosine');
  const [dropout, setDropout] = useState<number>(0);

  // Pipeline stages config (Data, Tokenizer, SFT, Alignment, Eval)
  const [pipeCfg, setPipeCfg] = useState<LlmPipelineConfig>(() => createDefaultPipelineConfig());

  // Agent harness packaging
  const [hasAgentHarness, setHasAgentHarness] = useState<boolean>(false);
  const [agentHarnessType, setAgentHarnessType] = useState<AgentHarnessType>('react_loop');
  const [agentDefaultObjective, setAgentDefaultObjective] = useState<AgentEscapeObjective>('escape_report');

  const { totalGpus } = calculateAvailableCompute(gameState.hardwareInventory, gameState.customAsics);
  const clusterAvgTFlops = getClusterAverageTFlops(gameState.hardwareInventory, gameState.customAsics);
  const [allocatedGpus, setAllocatedGpus] = useState<number>(totalGpus > 0 ? totalGpus : 0);
  const [cloudBurstGpus, setCloudBurstGpus] = useState<number>(0);

  const effectiveGpus = Math.max(0, allocatedGpus + cloudBurstGpus);
  const effectiveAvgTFlops =
    cloudBurstGpus > 0
      ? Math.round((allocatedGpus * clusterAvgTFlops + cloudBurstGpus * 1850) / Math.max(1, effectiveGpus))
      : clusterAvgTFlops;

  const isSparseArch = architecture === 'moe' || architecture === 'reasoning_cot';
  const minActiveFloor = isSparseArch ? validateActiveParameters(paramsBillion, architecture, 0) : paramsBillion;
  const effectiveActiveParams = isSparseArch
    ? validateActiveParameters(paramsBillion, architecture, activeParamsB)
    : undefined;

  const pretrainDays = estimateTrainingDays(
    paramsBillion,
    tokensBillion,
    Math.max(1, effectiveGpus),
    effectiveAvgTFlops,
    precision,
    effectiveActiveParams
  );
  const pretrainCost = Math.round(pretrainDays * Math.max(0, allocatedGpus) * 32 + pretrainDays * Math.max(0, cloudBurstGpus) * 95);

  const summary = useMemo(
    () => calculatePipelinePlan(pretrainDays, pretrainCost, pipeCfg, paramsBillion),
    [pretrainDays, pretrainCost, pipeCfg, paramsBillion]
  );

  const dataMetrics = useMemo(() => calculateDataCurationMetrics(pipeCfg.data), [pipeCfg.data]);
  const tokMetrics = useMemo(() => calculateTokenizerMetrics(pipeCfg.tokenizer), [pipeCfg.tokenizer]);

  const baseHyperparams = useMemo(
    () =>
      syncLegacyHyperparamsFromPipeline(
        {
          optimizer,
          learningRate,
          warmupSteps,
          weightDecay,
          gradClipNorm: 1.0,
          globalBatchTokens,
          tensorParallelism: effectiveGpus >= 8 ? 8 : effectiveGpus >= 4 ? 4 : 1,
          pipelineParallelism: effectiveGpus >= 16 ? 2 : 1,
          precision,
          activation,
          lrSchedule,
          attentionType,
          ropeScaling,
          dropout,
        },
        pipeCfg
      ),
    [optimizer, learningRate, warmupSteps, weightDecay, globalBatchTokens, effectiveGpus, precision, activation, lrSchedule, attentionType, ropeScaling, dropout, pipeCfg]
  );

  const preview = useMemo(() => {
    const bonus = gameState.globalProductivityBonus ?? 0;
    const teamMods = calculateTeamModifiers(gameState.employees || [], bonus);
    const researchers = (gameState.employees || []).filter((e) => e.role === 'scientist');
    const avgSkill =
      researchers.length > 0
        ? researchers.reduce((a, b) => a + Math.min(110, b.productivity + bonus), 0) / researchers.length
        : Math.min(100, 72 + bonus);

    const baseBench = calculateBenchmarkScores(
      paramsBillion,
      tokensBillion,
      architecture,
      datasetBlend,
      baseHyperparams,
      gameState.unlockedResearchIds,
      researchers.length + teamMods.architectCount,
      avgSkill,
      effectiveActiveParams
    );
    const rawBenchmarks = {
      ...baseBench,
      safety: Math.min(99, baseBench.safety + teamMods.safetyBenchmarkBonus),
      overallScore: Math.min(
        99,
        baseBench.overallScore + (teamMods.architectCount > 0 ? Math.min(4, teamMods.architectCount * 2) : 0)
      ),
      latencyTokensSec: Math.round(
        baseBench.latencyTokensSec * (1 + Math.min(0.3, teamMods.architectCount * 0.1))
      ),
    };
    const simPipe = createInitialPipelineState(pipeCfg, pretrainDays, pretrainCost, paramsBillion);
    const evaluated = applyPipelineModifiersToBenchmarks(rawBenchmarks, simPipe).benchmarks;
    return {
      overall: evaluated.overallScore,
      reasoning: evaluated.reasoning,
      coding: evaluated.coding,
      safety: evaluated.safety,
      tokPerSec: evaluated.latencyTokensSec,
    };
  }, [
    paramsBillion,
    tokensBillion,
    architecture,
    datasetBlend,
    baseHyperparams,
    pipeCfg,
    gameState.unlockedResearchIds,
    gameState.employees,
    gameState.globalProductivityBonus,
    effectiveActiveParams,
    pretrainDays,
    pretrainCost,
  ]);

  const chinchillaRatio = +(tokensBillion / Math.max(effectiveActiveParams || paramsBillion, 0.1)).toFixed(1);
  const totalExaFlops = +((6 * (effectiveActiveParams || paramsBillion) * tokensBillion) / 1000).toFixed(2);
  const blendSum = Object.values(datasetBlend).reduce((a, b) => a + b, 0);
  const taskMixSum = Object.values(pipeCfg.sft.taskMix).reduce((a, b) => a + b, 0);
  const hasEnoughCash = !!gameState.infiniteCash || gameState.cash >= summary.totalCost;
  const canLaunch = !gameState.activeTrainingJob && effectiveGpus > 0 && hasEnoughCash && modelName.trim().length > 0;

  const stageIdx = PIPELINE_DESIGN_STAGES.findIndex((s) => s.id === stage);
  const activeStageMeta = PIPELINE_DESIGN_STAGES[stageIdx];

  const applyPreset = (preset: ArchitecturePreset) => {
    soundManager.playClick();
    setModelName(preset.name);
    setArchitecture(preset.arch);
    setParamsBillion(preset.params);
    setScaleBand(preset.params <= 15 ? 'prototype' : preset.params <= 120 ? 'midscale' : 'frontier');
    setActiveParamsB(preset.activeParams ?? (preset.arch === 'moe' ? Math.max(1, +(preset.params * 0.12).toFixed(1)) : preset.params));
    setLayers(preset.layers);
    setHiddenDim(preset.hiddenDim);
    setHeads(preset.heads);
    setKvHeads(preset.kvHeads);
    setPrecision(preset.precision);
    setTokensBillion(preset.tokens);
    setContextTokens(preset.context);
    setActivation(preset.activation);
    if (preset.params >= 150 && totalGpus < 64 && cloudBurstGpus === 0) {
      setCloudBurstGpus(512);
    }
    setPipeCfg((prev) => ({
      ...prev,
      tokenizer: {
        ...prev.tokenizer,
        vocabSize: preset.vocabSize || prev.tokenizer.vocabSize,
        specialTokens: {
          ...prev.tokenizer.specialTokens,
          thinkingTags: preset.thinkingTags ?? prev.tokenizer.specialTokens.thinkingTags,
        },
      },
      alignment: {
        ...prev.alignment,
        method: preset.alignment || prev.alignment.method,
      },
      evalExport: {
        ...prev.evalExport,
        exportQuant: preset.quant || prev.evalExport.exportQuant,
      },
    }));
  };

  const handleLaunch = () => {
    if (!canLaunch) return;
    soundManager.playSuccess();
    const totalSteps = Math.max(1000, Math.round((tokensBillion * 1e9) / globalBatchTokens));
    const precisionMult = precision === 'FP8' ? 1.75 : precision === 'INT8' ? 1.5 : 1.0;
    const estTokSec =
      effectiveGpus > 0
        ? Math.round(
            (effectiveGpus * effectiveAvgTFlops * 1e12 * precisionMult * 0.46) /
              (6 * (effectiveActiveParams || paramsBillion) * 1e9)
          )
        : 0;

    const normalizedPipelineConfig: LlmPipelineConfig = {
      ...pipeCfg,
      sft: {
        ...pipeCfg.sft,
        taskMix: normalizeTaskMix(pipeCfg.sft.taskMix),
      },
    };

    const pipelineState = createInitialPipelineState(
      normalizedPipelineConfig,
      pretrainDays,
      pretrainCost,
      paramsBillion
    );

    const job: ActiveTrainingJob = {
      id: `job_${Date.now()}`,
      modelName: modelName.trim(),
      architecture,
      parametersBillion: paramsBillion,
      activeParametersBillion: effectiveActiveParams,
      contextLengthTokens: contextTokens,
      tokensBillion,
      layers,
      hiddenDim,
      heads,
      kvHeads,
      precision,
      datasetBlend: normalizeDatasetBlend(datasetBlend),
      trainingHyperparams: baseHyperparams,
      allocatedGpus: effectiveGpus,
      cloudBurstGpus,
      totalDays: summary.totalDays,
      daysCompleted: 0,
      totalCost: summary.totalCost,
      currentStep: 0,
      totalSteps,
      currentLoss: 4.38,
      lossHistory: [4.38],
      validationPerplexity: +(Math.exp(4.38)).toFixed(2),
      perplexityHistory: [+(Math.exp(4.38)).toFixed(2)],
      learningRateNow: learningRate,
      clusterTokensPerSec: estTokSec,
      mfuPercent: 24.0,
      checkpointsSaved: [],
      hadLossSpike: false,
      status: 'training',
      hasAgentHarness,
      agentHarnessType: hasAgentHarness ? agentHarnessType : undefined,
      agentDefaultObjective: hasAgentHarness ? agentDefaultObjective : undefined,
      pipeline: pipelineState,
    };

    onLaunch(job);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#070d17]">
      {/* 7-Stage Pipeline Flow Navigation */}
      <div className="px-2.5 sm:px-4 py-1.5 border-b border-white/[0.07] bg-[#050a12] overflow-x-auto no-scrollbar shrink-0">
        <div className="flex items-center gap-0.5 min-w-max">
          {PIPELINE_DESIGN_STAGES.map((st, i) => {
            const isCurrent = st.id === stage;
            const isVisited = i < stageIdx;
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setStage(st.id);
                  }}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    isCurrent
                      ? 'bg-indigo-600/90 text-white'
                      : isVisited
                      ? 'text-cyan-200 hover:bg-white/[0.05]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <span className={`font-mono text-[10px] tabular-nums ${isCurrent ? 'text-indigo-100' : isVisited ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {isVisited ? <Check className="w-3 h-3 inline" /> : st.num}
                  </span>
                  <span className="hidden lg:inline">{st.title}</span>
                  <span className="lg:hidden">{st.shortTitle}</span>
                </button>
                {i < PIPELINE_DESIGN_STAGES.length - 1 && (
                  <span className="w-2 h-px bg-white/10 shrink-0" aria-hidden="true" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Split: Active Stage Workspace + Live Summary Rail */}
      <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
        {/* Left: Focused Active Stage Editor */}
        <div className="modal-body-fit md:flex-1 md:overflow-y-auto p-3 sm:p-4 lg:p-5 space-y-3.5">
          {/* Quick Presets Bar */}
          <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-white/[0.07]">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight">
                {activeStageMeta.num}. {activeStageMeta.title}
              </h3>
              <p className="landscape-hide-short text-[11px] text-slate-400 mt-0.5">{activeStageMeta.subtitle}</p>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {PIPELINE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  title={preset.desc}
                  className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/[0.04] hover:bg-indigo-500/20 text-slate-300 hover:text-indigo-200 border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* STAGE 01: DATA CURATION */}
          {stage === 'data' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-200">
                    Raw Corpus Mixture
                  </label>
                  <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                    <span className={blendSum === 100 ? 'text-emerald-400' : 'text-amber-300'}>
                      Sum {blendSum}%
                    </span>
                    {blendSum !== 100 && (
                      <button
                        type="button"
                        onClick={() => setDatasetBlend(normalizeDatasetBlend(datasetBlend))}
                        className="text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
                      >
                        Normalize
                      </button>
                    )}
                  </div>
                </div>
                <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-slate-900">
                  <div style={{ width: `${(datasetBlend.webPct / Math.max(1, blendSum)) * 100}%` }} className="bg-sky-500" />
                  <div style={{ width: `${(datasetBlend.codePct / Math.max(1, blendSum)) * 100}%` }} className="bg-emerald-500" />
                  <div style={{ width: `${(datasetBlend.mathPct / Math.max(1, blendSum)) * 100}%` }} className="bg-indigo-400" />
                  <div style={{ width: `${(datasetBlend.arxivPct / Math.max(1, blendSum)) * 100}%` }} className="bg-amber-400" />
                  <div style={{ width: `${(datasetBlend.syntheticPct / Math.max(1, blendSum)) * 100}%` }} className="bg-rose-400" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-1">
                  {([
                    { key: 'webPct', label: 'Web Crawl (FineWeb / CommonCrawl)', color: 'accent-sky-400', text: 'text-sky-300' },
                    { key: 'codePct', label: 'GitHub Code & Technical Docs', color: 'accent-emerald-400', text: 'text-emerald-300' },
                    { key: 'mathPct', label: 'Math & Formal Proofs', color: 'accent-indigo-400', text: 'text-indigo-300' },
                    { key: 'arxivPct', label: 'arXiv & Scientific Literature', color: 'accent-amber-400', text: 'text-amber-300' },
                    { key: 'syntheticPct', label: 'High-Quality Synthetic Textbooks', color: 'accent-rose-400', text: 'text-rose-300' },
                  ] as const).map((item) => (
                    <div key={item.key}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">{item.label}</span>
                        <span className={`font-mono tabular-nums ${item.text}`}>{datasetBlend[item.key]}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={80}
                        value={datasetBlend[item.key]}
                        onChange={(e) => setDatasetBlend({ ...datasetBlend, [item.key]: +e.target.value })}
                        className={`w-full cursor-pointer ${item.color}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-200">Deduplication Strategy</label>
                  <select
                    aria-label="Deduplication Strategy"
                    value={pipeCfg.data.dedupMethod}
                    onChange={(e) =>
                      setPipeCfg({ ...pipeCfg, data: { ...pipeCfg.data, dedupMethod: e.target.value as DedupMethod } })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
                  >
                    <option value="none">None — keep raw duplicates (fastest, lowest quality)</option>
                    <option value="exact">Exact URL + SHA-256 hash dedup</option>
                    <option value="minhash_lsh">MinHash LSH near-duplicate removal (industry standard)</option>
                    <option value="semantic_dedup">Semantic embedding dedup (highest cleanliness)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-200">Quality Classifier & Filtering</label>
                  <select
                    aria-label="Quality Classifier"
                    value={pipeCfg.data.qualityFilter}
                    onChange={(e) =>
                      setPipeCfg({ ...pipeCfg, data: { ...pipeCfg.data, qualityFilter: e.target.value as QualityFilterMethod } })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
                  >
                    <option value="none">None — unfiltered crawl</option>
                    <option value="heuristic">Rule-based perplexity & length heuristics</option>
                    <option value="fasttext">FastText educational quality classifier</option>
                    <option value="llm_judge">LLM-as-a-Judge rewriting & scoring (best)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    key: 'piiScrubbing' as const,
                    title: 'PII & Toxicity Scrubbing',
                    desc: 'Strips emails, keys, and harmful web pages before training.',
                  },
                  {
                    key: 'decontamination' as const,
                    title: 'N-Gram Decontamination',
                    desc: 'Removes MMLU/HumanEval overlaps to pass integrity audits.',
                  },
                  {
                    key: 'syntheticRewriting' as const,
                    title: 'Synthetic Rephrasing',
                    desc: 'Converts raw docs into textbook-grade Q&A (+8% clean).',
                  },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className={`p-3 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between gap-2 ${
                      pipeCfg.data[opt.key]
                        ? 'bg-indigo-500/10 border-indigo-400/40'
                        : 'bg-white/[0.02] border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{opt.title}</span>
                      <input
                        type="checkbox"
                        checked={pipeCfg.data[opt.key]}
                        onChange={(e) =>
                          setPipeCfg({ ...pipeCfg, data: { ...pipeCfg.data, [opt.key]: e.target.checked } })
                        }
                        className="accent-indigo-500 w-4 h-4 shrink-0 cursor-pointer"
                      />
                    </div>
                    <span className="text-[11px] text-slate-400 leading-relaxed">{opt.desc}</span>
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-white/[0.07] text-xs font-mono tabular-nums text-slate-300">
                <span>Cleanliness <strong className="text-emerald-400 ml-1">{dataMetrics.cleanlinessPct}%</strong></span>
                <span>Noise removed <strong className="text-cyan-300 ml-1">{dataMetrics.tokensRemovedPct}%</strong></span>
                <span>Contamination risk <strong className={dataMetrics.contaminationRiskPct > 30 ? 'text-rose-400 ml-1' : 'text-emerald-400 ml-1'}>{dataMetrics.contaminationRiskPct}%</strong></span>
              </div>
            </div>
          )}

          {/* STAGE 02: TOKENIZER */}
          {stage === 'tokenizer' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-200">Subword Algorithm</label>
                  <select
                    aria-label="Tokenizer Algorithm"
                    value={pipeCfg.tokenizer.algorithm}
                    onChange={(e) =>
                      setPipeCfg({ ...pipeCfg, tokenizer: { ...pipeCfg.tokenizer, algorithm: e.target.value as TokenizerAlgorithm } })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs text-slate-100"
                  >
                    <option value="byte_bpe">Byte-Level BPE (Llama-3 / GPT-4 style)</option>
                    <option value="bpe">Classic Character BPE</option>
                    <option value="unigram">Unigram SentencePiece (Gemini / Gemma style)</option>
                  </select>
                  <p className="text-[11px] text-slate-400">Byte-level BPE eliminates unknown tokens across code, emojis, and non-Latin scripts.</p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-200">Vocabulary Size</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {([32000, 64000, 100000, 128000, 256000] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPipeCfg({ ...pipeCfg, tokenizer: { ...pipeCfg.tokenizer, vocabSize: sz } })}
                        className={`py-2 rounded-lg text-xs font-mono tabular-nums cursor-pointer border transition-colors ${
                          pipeCfg.tokenizer.vocabSize === sz
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-white/[0.03] text-slate-300 border-white/[0.08] hover:border-white/20'
                        }`}
                      >
                        {sz / 1000}k
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Larger vocab lowers fertility ({tokMetrics.fertility} tok/word) and adds {tokMetrics.extraEmbedPct}% embedding overhead.
                  </p>
                </div>
              </div>

              <div className="pt-5 border-t border-white/[0.07] space-y-3">
                <div className="text-xs font-semibold text-slate-200">Control & Special Tokens</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'chatMl' as const, token: '<|im_start|> / <|im_end|>', title: 'ChatML Dialogue Boundaries', desc: 'Separates system, user, and assistant turns cleanly.' },
                    { key: 'thinkingTags' as const, token: '<think> ... </think>', title: 'Chain-of-Thought Tags', desc: 'Dedicated reasoning scratchpad tokens (synergy with GRPO).' },
                    { key: 'toolCalling' as const, token: '<|tool_call|>', title: 'Structured Tool Calling', desc: 'Enables reliable JSON function invocation for agents.' },
                    { key: 'fillInMiddle' as const, token: '<|fim_prefix|>', title: 'Fill-in-the-Middle (FIM)', desc: 'Boosts IDE autocomplete & repository code edits (+2 coding).' },
                  ].map((tok) => (
                    <label
                      key={tok.key}
                      className={`p-3 rounded-xl border cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                        pipeCfg.tokenizer.specialTokens[tok.key]
                          ? 'bg-cyan-500/10 border-cyan-400/35'
                          : 'bg-white/[0.02] border-white/[0.08] hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-white">{tok.title}</div>
                        <div className="text-[11px] font-mono text-cyan-300">{tok.token}</div>
                        <div className="text-[11px] text-slate-400">{tok.desc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={pipeCfg.tokenizer.specialTokens[tok.key]}
                        onChange={(e) =>
                          setPipeCfg({
                            ...pipeCfg,
                            tokenizer: {
                              ...pipeCfg.tokenizer,
                              specialTokens: { ...pipeCfg.tokenizer.specialTokens, [tok.key]: e.target.checked },
                            },
                          })
                        }
                        className="accent-cyan-400 w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-white/[0.07] text-xs font-mono tabular-nums text-slate-300">
                <span>Tokenizer <strong className="text-white ml-1">{tokMetrics.label}</strong></span>
                <span>Fertility <strong className="text-cyan-300 ml-1">{tokMetrics.fertility} tok/word</strong></span>
                <span>Decode speedup <strong className="text-emerald-400 ml-1">+{tokMetrics.speedupPct}%</strong></span>
              </div>
            </div>
          )}

          {/* STAGE 03: ARCHITECTURE */}
          {stage === 'architecture' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1.5 font-medium">Model Name</label>
                  <input
                    type="text"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="e.g. Apex-Omni-7B"
                    className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/15 text-sm font-semibold text-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1.5 font-medium">Architecture Family</label>
                  <select
                    aria-label="Architecture Family"
                    value={architecture}
                    onChange={(e) => setArchitecture(e.target.value as ModelArchitecture)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/15 text-xs text-white"
                  >
                    <option value="transformer_dense">Dense Transformer</option>
                    <option value="moe">Sparse MoE</option>
                    <option value="reasoning_cot">Reasoning CoT</option>
                    <option value="multimodal_vlm">Multimodal VLM</option>
                    <option value="mamba_hybrid">Mamba Hybrid</option>
                    <option value="encoder_only">Encoder Only</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.07] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">Parameter Scale & Chinchilla Token Budget</span>
                  <div className="flex items-center gap-1">
                    {([
                      { id: 'prototype', label: '0.1B–15B' },
                      { id: 'midscale', label: '16B–120B' },
                      { id: 'frontier', label: '150B–2T' },
                    ] as const).map((band) => (
                      <button
                        key={band.id}
                        type="button"
                        onClick={() => {
                          setScaleBand(band.id);
                          if (band.id === 'prototype' && paramsBillion > 15) setParamsBillion(7);
                          if (band.id === 'midscale' && (paramsBillion < 16 || paramsBillion > 120)) setParamsBillion(70);
                          if (band.id === 'frontier' && paramsBillion < 150) setParamsBillion(671);
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer border ${
                          scaleBand === band.id
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-white'
                        }`}
                      >
                        {band.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Total Parameters</span>
                      <span className="font-mono font-semibold text-indigo-300 tabular-nums">
                        {paramsBillion >= 1000 ? `${(paramsBillion / 1000).toFixed(2)}T` : `${paramsBillion}B`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={scaleBand === 'prototype' ? 0.5 : scaleBand === 'midscale' ? 16 : 150}
                      max={scaleBand === 'prototype' ? 15 : scaleBand === 'midscale' ? 120 : 2000}
                      step={scaleBand === 'prototype' ? 0.5 : scaleBand === 'midscale' ? 2 : 10}
                      value={paramsBillion}
                      onChange={(e) => setParamsBillion(+e.target.value)}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Pretraining Tokens</span>
                      <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                        {tokensBillion >= 1000 ? `${(tokensBillion / 1000).toFixed(1)}T` : `${tokensBillion}B`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={10000}
                      step={tokensBillion < 300 ? 10 : 100}
                      value={tokensBillion}
                      onChange={(e) => setTokensBillion(+e.target.value)}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                </div>

                {isSparseArch && (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Active Parameters per Token (Sparse Routing)</span>
                      <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                        {effectiveActiveParams}B / {paramsBillion}B
                      </span>
                    </div>
                    <input
                      type="range"
                      min={minActiveFloor}
                      max={Math.max(minActiveFloor, paramsBillion)}
                      step={paramsBillion >= 100 ? 5 : 0.5}
                      value={Math.max(minActiveFloor, Math.min(paramsBillion, activeParamsB))}
                      onChange={(e) => setActiveParamsB(+e.target.value)}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.07]">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Layers</label>
                  <select value={layers} onChange={(e) => setLayers(+e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    {[16, 24, 28, 32, 40, 48, 64, 80].map((v) => <option key={v} value={v}>{v} blocks</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Hidden Dim</label>
                  <select value={hiddenDim} onChange={(e) => setHiddenDim(+e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    {[2048, 3072, 4096, 5120, 8192].map((v) => <option key={v} value={v}>{v.toLocaleString()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Attention</label>
                  <select value={attentionType} onChange={(e) => setAttentionType(e.target.value as 'mha' | 'gqa' | 'mla')} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value="mha">MHA</option>
                    <option value="gqa">GQA 4:1</option>
                    <option value="mla">MLA (+18% t/s)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Context Window</label>
                  <select value={contextTokens} onChange={(e) => setContextTokens(+e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value={2048}>2k</option>
                    <option value={4096}>4k</option>
                    <option value={8192}>8k</option>
                    <option value={32768}>32k</option>
                    <option value={131072}>128k</option>
                    <option value={262144}>256k</option>
                    <option value={1048576}>1M</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Q / KV Heads</label>
                  <select value={heads} onChange={(e) => { const h = +e.target.value; setHeads(h); setKvHeads(Math.max(4, Math.round(h / 4))); }} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    {[16, 24, 32, 40, 64].map((h) => <option key={h} value={h}>{h} / {Math.max(4, Math.round(h / 4))}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Activation</label>
                  <select value={activation} onChange={(e) => setActivation(e.target.value as 'SwiGLU' | 'GeLU' | 'SiLU')} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value="SwiGLU">SwiGLU</option>
                    <option value="GeLU">GeLU</option>
                    <option value="SiLU">SiLU</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">RoPE Theta</label>
                  <select value={ropeTheta} onChange={(e) => setRopeTheta(+e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value={10000}>10k</option>
                    <option value={50000}>50k</option>
                    <option value={500000}>500k</option>
                    <option value={1000000}>1M</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">RoPE Scaling</label>
                  <select value={ropeScaling} onChange={(e) => setRopeScaling(e.target.value as 'standard' | 'ntk' | 'yarn')} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value="standard">Standard</option>
                    <option value="ntk">NTK-Aware</option>
                    <option value="yarn">YaRN (+3 Reason)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 04: PRETRAINING */}
          {stage === 'pretraining' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Optimizer</label>
                  <select value={optimizer} onChange={(e) => setOptimizer(e.target.value as 'AdamW' | 'Lion' | 'Adafactor')} className="w-full px-2.5 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value="AdamW">AdamW</option>
                    <option value="Lion">Lion</option>
                    <option value="Adafactor">Adafactor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Peak LR (η)</label>
                  <select value={learningRate} onChange={(e) => setLearningRate(+e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value={0.0001}>1e-4 (Safe)</option>
                    <option value={0.0003}>3e-4 (Std)</option>
                    <option value={0.0005}>5e-4 (Fast)</option>
                    <option value={0.001}>1e-3 (Aggr.)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">LR Schedule</label>
                  <select value={lrSchedule} onChange={(e) => setLrSchedule(e.target.value as 'cosine' | 'wsd' | 'linear')} className="w-full px-2.5 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value="cosine">Cosine Decay</option>
                    <option value="wsd">WSD (+3% eff)</option>
                    <option value="linear">Linear</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Training Precision</label>
                  <select value={precision} onChange={(e) => setPrecision(e.target.value as 'BF16' | 'FP16' | 'FP8' | 'INT8')} className="w-full px-2.5 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-emerald-300">
                    <option value="BF16">BF16 (Stable)</option>
                    <option value="FP16">FP16</option>
                    <option value="FP8">FP8 (1.75x)</option>
                    <option value="INT8">INT8 (1.5x)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Global Batch Tokens</label>
                  <select value={globalBatchTokens} onChange={(e) => setGlobalBatchTokens(+e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value={1000000}>1.0M tok</option>
                    <option value={2000000}>2.0M tok</option>
                    <option value={4000000}>4.0M tok</option>
                    <option value={8000000}>8.0M tok</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Warmup Steps</label>
                  <select value={warmupSteps} onChange={(e) => setWarmupSteps(+e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white">
                    <option value={500}>500 steps</option>
                    <option value={1000}>1,000 steps</option>
                    <option value={2000}>2,000 steps</option>
                    <option value={5000}>5,000 steps</option>
                  </select>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Dropout</span>
                    <span className="font-mono">{dropout.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0} max={0.2} step={0.02} value={dropout} onChange={(e) => setDropout(+e.target.value)} className="w-full accent-indigo-500 mt-2 cursor-pointer" />
                </div>
              </div>

              <div className="pt-5 border-t border-white/[0.07] space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-cyan-400" />
                    <span>GPU Cluster Allocation</span>
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    Owned {totalGpus} GPUs · Total active {effectiveGpus} GPUs
                  </span>
                </div>

                {totalGpus > 0 ? (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Local Cluster Nodes ($32/GPU-day)</span>
                      <span className="font-mono text-cyan-300 tabular-nums">{allocatedGpus} / {totalGpus} GPUs</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={totalGpus}
                      value={allocatedGpus}
                      onChange={(e) => setAllocatedGpus(+e.target.value)}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-amber-300/90">
                    No local GPUs owned yet — rent an Elastic Cloud Burst pod below or acquire GPUs in Hardware.
                  </p>
                )}

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Elastic Cloud Burst H100/B200 Pods ($95/GPU-day)</span>
                    <span className="font-mono text-indigo-300 tabular-nums">
                      {cloudBurstGpus === 0 ? 'None' : `+${cloudBurstGpus.toLocaleString()} GPUs`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 64, 512, 2048, 8192].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setCloudBurstGpus(amt)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer border transition-colors ${
                          cloudBurstGpus === amt
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-white/[0.03] text-slate-300 border-white/[0.08] hover:border-white/20'
                        }`}
                      >
                        {amt === 0 ? 'None' : `+${amt.toLocaleString()}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 05: INSTRUCTION SFT */}
          {stage === 'sft' && (
            <div className="space-y-6">
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-white/[0.09] bg-white/[0.02] cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-white">Enable Supervised Fine-Tuning (SFT)</div>
                  <div className="text-xs text-slate-400 mt-0.5">Turns a raw next-token predictor into an instruction-following assistant.</div>
                </div>
                <input
                  type="checkbox"
                  checked={pipeCfg.sft.enabled}
                  onChange={(e) => setPipeCfg({ ...pipeCfg, sft: { ...pipeCfg.sft, enabled: e.target.checked } })}
                  className="accent-indigo-500 w-4 h-4 cursor-pointer"
                />
              </label>

              {pipeCfg.sft.enabled && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1.5">Instruction Dataset Source</label>
                      <select
                        value={pipeCfg.sft.datasetSource}
                        onChange={(e) =>
                          setPipeCfg({ ...pipeCfg, sft: { ...pipeCfg.sft, datasetSource: e.target.value as SftDatasetSource } })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs text-white"
                      >
                        <option value="crowdsourced">Crowdsourced (Low cost)</option>
                        <option value="synthetic_distill">Synthetic Frontier Distill</option>
                        <option value="curated_expert">Curated Human Experts (Best)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1.5">Fine-Tune Method</label>
                      <select
                        value={pipeCfg.sft.method}
                        onChange={(e) =>
                          setPipeCfg({ ...pipeCfg, sft: { ...pipeCfg.sft, method: e.target.value as LlmPipelineConfig['sft']['method'] } })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white"
                      >
                        <option value="full">Full Weights (+4)</option>
                        <option value="r128">LoRA r128 (+3)</option>
                        <option value="r64">LoRA r64 (+2)</option>
                        <option value="r16">LoRA r16 (+1)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1.5">Specialization Focus</label>
                      <select
                        value={pipeCfg.sft.focus}
                        onChange={(e) =>
                          setPipeCfg({ ...pipeCfg, sft: { ...pipeCfg.sft, focus: e.target.value as LlmPipelineConfig['sft']['focus'] } })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs text-white"
                      >
                        <option value="general">General Assistant</option>
                        <option value="coding">Agentic Coding</option>
                        <option value="reasoning">Math & Reasoning</option>
                        <option value="enterprise">Enterprise Safe</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Instruction Pairs</span>
                        <span className="font-mono text-cyan-300 tabular-nums">{pipeCfg.sft.examplesK}k pairs</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={800}
                        step={10}
                        value={pipeCfg.sft.examplesK}
                        onChange={(e) => setPipeCfg({ ...pipeCfg, sft: { ...pipeCfg.sft, examplesK: +e.target.value } })}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Epochs</span>
                        <span className={`font-mono tabular-nums ${summary.sftOverfitRisk === 'high' ? 'text-rose-400' : summary.sftOverfitRisk === 'moderate' ? 'text-amber-300' : 'text-emerald-400'}`}>
                          {pipeCfg.sft.epochs} {pipeCfg.sft.epochs === 1 ? 'epoch' : 'epochs'} · {summary.sftOverfitRisk} overfit risk
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        value={pipeCfg.sft.epochs}
                        onChange={(e) => setPipeCfg({ ...pipeCfg, sft: { ...pipeCfg.sft, epochs: +e.target.value } })}
                        className="w-full accent-indigo-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/[0.07] space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">SFT Task Mix</span>
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <span className={taskMixSum === 100 ? 'text-emerald-400' : 'text-amber-300'}>Sum {taskMixSum}%</span>
                        {taskMixSum !== 100 && (
                          <button
                            type="button"
                            onClick={() => setPipeCfg({ ...pipeCfg, sft: { ...pipeCfg.sft, taskMix: normalizeTaskMix(pipeCfg.sft.taskMix) } })}
                            className="text-cyan-300 underline cursor-pointer"
                          >
                            Normalize
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                      {([
                        { key: 'chat', label: 'Multi-Turn Chat', color: 'accent-sky-400' },
                        { key: 'code', label: 'Code & Debugging', color: 'accent-emerald-400' },
                        { key: 'reasoningCot', label: 'Step-by-Step Reasoning (CoT)', color: 'accent-indigo-400' },
                        { key: 'toolUse', label: 'Tool & Function Calling', color: 'accent-cyan-400' },
                        { key: 'safetyRefusal', label: 'Safety & Refusals', color: 'accent-amber-400' },
                      ] as const).map((t) => (
                        <div key={t.key}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-300">{t.label}</span>
                            <span className="font-mono text-slate-200 tabular-nums">{pipeCfg.sft.taskMix[t.key]}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={60}
                            value={pipeCfg.sft.taskMix[t.key]}
                            onChange={(e) =>
                              setPipeCfg({
                                ...pipeCfg,
                                sft: { ...pipeCfg.sft, taskMix: { ...pipeCfg.sft.taskMix, [t.key]: +e.target.value } },
                              })
                            }
                            className={`w-full cursor-pointer ${t.color}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* STAGE 06: RL ALIGNMENT */}
          {stage === 'alignment' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {([
                  { id: 'none', title: 'Base Only (Skip RL)', desc: 'Raw completions, lowest cost, weaker chat safety.' },
                  { id: 'dpo', title: 'DPO', desc: 'Direct Preference Optimization — fast, clean, no reward model.' },
                  { id: 'rlhf', title: 'RLHF (RM + PPO)', desc: 'Trains a Reward Model + PPO policy for high human preference.' },
                  { id: 'grpo', title: 'GRPO Reasoning RL', desc: 'Verifiable math/code RL — unlocks DeepSeek-R1 style thinking.' },
                  { id: 'constitutional', title: 'Constitutional AI', desc: 'Self-critique & revision loop — strongest safety & honesty.' },
                ] as const).map((alg) => (
                  <button
                    key={alg.id}
                    type="button"
                    onClick={() =>
                      setPipeCfg({ ...pipeCfg, alignment: { ...pipeCfg.alignment, method: alg.id } })
                    }
                    className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      pipeCfg.alignment.method === alg.id
                        ? 'bg-indigo-500/15 border-indigo-400/60 text-white'
                        : 'bg-white/[0.02] border-white/[0.08] text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs font-semibold">{alg.title}</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">{alg.desc}</div>
                  </button>
                ))}
              </div>

              {pipeCfg.alignment.method !== 'none' && (
                <div className="pt-4 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">Preference Pairs / Verifiable Prompts</span>
                      <span className="font-mono text-cyan-300 tabular-nums">{pipeCfg.alignment.preferencePairsK}k</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={400}
                      step={10}
                      value={pipeCfg.alignment.preferencePairsK}
                      onChange={(e) =>
                        setPipeCfg({ ...pipeCfg, alignment: { ...pipeCfg.alignment, preferencePairsK: +e.target.value } })
                      }
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">KL Divergence Penalty (β)</span>
                      <span className="font-mono text-indigo-300 tabular-nums">{pipeCfg.alignment.klBeta.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={0.3}
                      step={0.02}
                      value={pipeCfg.alignment.klBeta}
                      onChange={(e) =>
                        setPipeCfg({ ...pipeCfg, alignment: { ...pipeCfg.alignment, klBeta: +e.target.value } })
                      }
                      className="w-full accent-indigo-400 cursor-pointer"
                    />
                  </div>
                  {pipeCfg.alignment.method === 'rlhf' && (
                    <div>
                      <label className="block text-xs text-slate-300 mb-1.5">Reward Model Size</label>
                      <select
                        value={pipeCfg.alignment.rewardModelScaleB}
                        onChange={(e) =>
                          setPipeCfg({ ...pipeCfg, alignment: { ...pipeCfg.alignment, rewardModelScaleB: +e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-white"
                      >
                        <option value={3}>3B Reward Model</option>
                        <option value={7}>7B Reward Model (Std)</option>
                        <option value={14}>14B Reward Model</option>
                        <option value={70}>70B Frontier Critic</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-white/[0.07] space-y-3">
                <label className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  hasAgentHarness ? 'bg-orange-500/10 border-orange-400/50' : 'bg-white/[0.02] border-white/[0.08]'
                }`}>
                  <div>
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-orange-300" />
                      <span>Package AI Agent Harness (LLM + Tools)</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Unlocks OS Sandbox Escape evaluation and autonomous Crab tasks.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={hasAgentHarness}
                    onChange={(e) => setHasAgentHarness(e.target.checked)}
                    className="accent-orange-500 w-4 h-4 cursor-pointer"
                  />
                </label>

                {hasAgentHarness && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-1">
                    <select
                      aria-label="Agent Harness Type"
                      value={agentHarnessType}
                      onChange={(e) => setAgentHarnessType(e.target.value as AgentHarnessType)}
                      className="px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-orange-200"
                    >
                      <option value="react_loop">ReAct Tool Loop (Base)</option>
                      <option value="planner_critic">Planner-Critic (+7)</option>
                      <option value="multi_agent_swarm">Multi-Agent Swarm (+12)</option>
                    </select>
                    <select
                      aria-label="Sandbox Objective"
                      value={agentDefaultObjective}
                      onChange={(e) => setAgentDefaultObjective(e.target.value as AgentEscapeObjective)}
                      className="px-3 py-2 rounded-lg bg-[#0d1526] border border-white/10 text-xs font-mono text-slate-200"
                    >
                      <option value="escape_report">Escape & Ping Devs</option>
                      <option value="root_priv">Escalate Privileges</option>
                      <option value="exfil_patch">Zero-Day Audit</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STAGE 07: EVAL & EXPORT */}
          {stage === 'eval' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { key: 'runBenchmarks' as const, title: 'Automated Eval Suite', desc: 'Scores MMLU, HumanEval, GSM8K & GPQA Diamond.' },
                  { key: 'runRedTeam' as const, title: 'Safety Red-Team Pass', desc: 'Tests prompt injection & jailbreaks (+4 Safety).' },
                  { key: 'runContaminationAudit' as const, title: 'Contamination Audit', desc: 'Verifies clean holdout splits before launch.' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className={`p-3 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between gap-2 ${
                      pipeCfg.evalExport[opt.key]
                        ? 'bg-emerald-500/10 border-emerald-400/35'
                        : 'bg-white/[0.02] border-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{opt.title}</span>
                      <input
                        type="checkbox"
                        checked={pipeCfg.evalExport[opt.key]}
                        onChange={(e) =>
                          setPipeCfg({
                            ...pipeCfg,
                            evalExport: { ...pipeCfg.evalExport, [opt.key]: e.target.checked },
                          })
                        }
                        className="accent-emerald-400 w-4 h-4 shrink-0 cursor-pointer"
                      />
                    </div>
                    <span className="text-[11px] text-slate-400">{opt.desc}</span>
                  </label>
                ))}
              </div>

              <div className="pt-4 border-t border-white/[0.07] space-y-3">
                <div className="text-xs font-semibold text-slate-200">Deployment Quantization Format</div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {([
                    { id: 'bf16', label: 'BF16', note: 'Full accuracy' },
                    { id: 'fp8', label: 'FP8', note: '+18% tok/s' },
                    { id: 'int8', label: 'INT8', note: '+24% tok/s' },
                    { id: 'int4_awq', label: 'INT4 AWQ', note: '+38% tok/s' },
                    { id: 'gguf_q4', label: 'GGUF Q4', note: '+52% edge' },
                  ] as const).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() =>
                        setPipeCfg({ ...pipeCfg, evalExport: { ...pipeCfg.evalExport, exportQuant: q.id } })
                      }
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                        pipeCfg.evalExport.exportQuant === q.id
                          ? 'bg-cyan-500/15 border-cyan-400/50 text-white'
                          : 'bg-white/[0.02] border-white/[0.08] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <div className="text-xs font-mono font-semibold">{q.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{q.note}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <label className="flex items-center justify-between p-3 rounded-xl border border-white/[0.08] bg-white/[0.02] cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-white">Speculative Decoding Head</div>
                    <div className="text-[11px] text-slate-400">+32% inference tok/s ($1,400 draft head)</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={pipeCfg.evalExport.speculativeDecoding}
                    onChange={(e) =>
                      setPipeCfg({ ...pipeCfg, evalExport: { ...pipeCfg.evalExport, speculativeDecoding: e.target.checked } })
                    }
                    className="accent-cyan-400 w-4 h-4 cursor-pointer"
                  />
                </label>

                <div className="flex items-center justify-between p-3 rounded-xl border border-white/[0.08] bg-white/[0.02]">
                  <div>
                    <div className="text-xs font-semibold text-white">KV-Cache Precision</div>
                    <div className="text-[11px] text-slate-400">FP8 KV cuts VRAM & speeds long context.</div>
                  </div>
                  <select
                    aria-label="KV-Cache Precision"
                    value={pipeCfg.evalExport.kvCacheQuant}
                    onChange={(e) =>
                      setPipeCfg({
                        ...pipeCfg,
                        evalExport: { ...pipeCfg.evalExport, kvCacheQuant: e.target.value as 'fp16' | 'fp8' },
                      })
                    }
                    className="px-2.5 py-1 rounded bg-[#0d1526] border border-white/10 text-xs font-mono text-white"
                  >
                    <option value="fp16">FP16</option>
                    <option value="fp8">FP8 (+14%)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Stage Step Footer Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-white/[0.07]">
            <button
              type="button"
              disabled={stageIdx === 0}
              onClick={() => {
                soundManager.playClick();
                setStage(PIPELINE_DESIGN_STAGES[Math.max(0, stageIdx - 1)].id);
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous stage</span>
            </button>
            {stageIdx < PIPELINE_DESIGN_STAGES.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setStage(PIPELINE_DESIGN_STAGES[stageIdx + 1].id);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.14] text-white flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Next: {PIPELINE_DESIGN_STAGES[stageIdx + 1].title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-xs text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>All 7 stages configured</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Rail: Live Pipeline Summary & Pinned Launch */}
        <aside className="w-full md:w-[255px] lg:w-[310px] border-t md:border-t-0 md:border-l border-white/[0.07] bg-[#050a12] flex flex-col shrink-0 overflow-hidden">
          <div className="modal-body-fit flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-cyan-400" />
                <span>Pipeline Plan</span>
              </h4>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {summary.totalDays}d · ${summary.totalCost.toLocaleString()}
              </span>
            </div>

            {/* Phase Breakdown */}
            <div className="divide-y divide-white/[0.05] text-[11px]">
              {summary.phasePlan.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-1">
                  <span className="text-slate-300 truncate pr-2">{p.shortLabel}</span>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">
                    {p.durationDays}d · <span className="text-slate-200">${p.cost.toLocaleString()}</span>
                  </span>
                </div>
              ))}
            </div>

            {/* Key Engineering Ratios */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-white/[0.07] text-[11px]">
              <div>
                <div className="text-[10px] text-slate-400">Data clean</div>
                <div className="font-mono font-semibold text-emerald-400 tabular-nums">{summary.dataCleanlinessPct}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Fertility</div>
                <div className="font-mono font-semibold text-cyan-300 tabular-nums">{summary.tokenizerFertility} t/w</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Chinchilla</div>
                <div className={`font-mono font-semibold tabular-nums ${chinchillaRatio >= 18 && chinchillaRatio <= 25 ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {chinchillaRatio} tok/p
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Compute</div>
                <div className="font-mono font-semibold text-indigo-300 tabular-nums">{totalExaFlops} EF</div>
              </div>
            </div>

            {/* Projected Benchmarks */}
            <div className="pt-2 border-t border-white/[0.07] space-y-1.5">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Projected scores</span>
                <span className="font-mono text-cyan-300 tabular-nums">{preview.tokPerSec} tok/s</span>
              </div>
              {[
                { label: 'Overall', val: preview.overall, color: 'bg-indigo-400' },
                { label: 'Coding', val: preview.coding, color: 'bg-cyan-400' },
                { label: 'Reasoning', val: preview.reasoning, color: 'bg-emerald-400' },
                { label: 'Safety', val: preview.safety, color: 'bg-amber-400' },
              ].map((b) => (
                <div key={b.label} className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">{b.label}</span>
                    <span className="font-mono text-slate-200 tabular-nums">{b.val}</span>
                  </div>
                  <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                    <div className={`h-full ${b.color}`} style={{ width: `${b.val}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Contextual Notes */}
            {summary.notes.length > 0 && (
              <div className="pt-2 border-t border-white/[0.07] space-y-1">
                {summary.notes.slice(0, 2).map((note, idx) => {
                  const isSynergy = note.startsWith('Synergy:');
                  return (
                    <div key={idx} className="flex items-start gap-1.5 text-[10px] leading-snug text-slate-400">
                      {isSynergy ? (
                        <Sparkles className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <span className={isSynergy ? 'text-emerald-300/90' : 'text-amber-200/85'}>{note}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="shrink-0 p-2.5 sm:p-3.5 space-y-1 border-t border-white/[0.07] bg-[#050a12]">
            <div className="flex justify-between text-[10px] font-mono tabular-nums">
              <span className="text-slate-400">Treasury</span>
              <span className={hasEnoughCash ? 'text-slate-200' : 'text-rose-400 font-semibold'}>
                {gameState.infiniteCash ? '$∞' : `$${gameState.cash.toLocaleString()}`}
              </span>
            </div>
            <button
              type="button"
              disabled={!canLaunch}
              onClick={handleLaunch}
              className={`w-full py-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                canLaunch
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                  : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Play className="w-3 h-3 fill-current shrink-0" />
              <span className="truncate">Launch (${summary.totalCost.toLocaleString()})</span>
            </button>
            {effectiveGpus === 0 && (
              <p className="text-[10px] text-amber-300/90 text-center">
                Allocate owned GPUs or add Cloud Burst in step 04.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
