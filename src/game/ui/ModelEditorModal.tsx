import React, { useState } from 'react';
import {
  GameState,
  ModelArchitecture,
  ActiveTrainingJob,
  TrainedModel,
  DatasetBlend,
  TrainingHyperparameters,
  AgentHarnessType,
  AgentEscapeObjective,
} from '../simulation/types';
import { calculateAvailableCompute, estimateTrainingDays, getClusterAverageTFlops } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import {
  X,
  Cpu,
  Layers,
  Sparkles,
  Play,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Flame,
  Activity,
  HardDrive,
  Sliders,
  Database,
  Gauge,
  TrendingDown,
  Terminal,
  ShieldCheck,
  Zap,
  HelpCircle,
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
              💡 {ruleOfThumb}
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
}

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
}

const PRESETS: ArchitecturePreset[] = [
  {
    name: 'Bedroom Prototype 0.5B (Fast Test)',
    desc: 'Ultra-compact 500M prototype for rapid iteration in your bedroom.',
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
  },
  {
    name: 'Llama-Class 8B (Local Sweet Spot)',
    desc: 'Standard open-weight local foundation model with Grouped-Query Attention.',
    arch: 'transformer_dense',
    params: 8.0,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    tokens: 160,
    context: 8192,
    activation: 'SwiGLU',
  },
  {
    name: 'DeepSeek R1 Class 671B MoE (37B Active)',
    desc: 'Frontier Sparse MoE reasoning powerhouse activating only 37B params per token.',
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
  },
  {
    name: 'Claude Fable 5.1 Class (420B CoT)',
    desc: 'Deep agentic coding & multi-step chain-of-thought frontier flagship.',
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
  },
  {
    name: 'GPT-6 Astra Frontier (1.8T MoE)',
    desc: 'Sovereign-scale 1.8 Trillion parameter frontier MoE with 1M token context.',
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
  },
];

export const ModelEditorModal: React.FC<ModelEditorModalProps> = ({
  gameState,
  onClose,
  onStartTraining,
  onToggleOpenWeights,
  onDeployModelToServer,
  onOpenSandbox,
  onAttachAgentHarness,
  onFineTuneTrainedModel,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'active' | 'models'>(
    gameState.activeTrainingJob ? 'active' : 'create'
  );

  // Model designer form state
  const [modelName, setModelName] = useState<string>('Apex-Omni-7B');
  const [architecture, setArchitecture] = useState<ModelArchitecture>('transformer_dense');
  const [scaleBand, setScaleBand] = useState<'prototype' | 'midscale' | 'frontier'>('prototype');
  const [paramsBillion, setParamsBillion] = useState<number>(7.0);
  const [activeParamsB, setActiveParamsB] = useState<number>(7.0);
  const [contextTokens, setContextTokens] = useState<number>(8192);
  const [tokensBillion, setTokensBillion] = useState<number>(140);
  const [layers, setLayers] = useState<number>(32);
  const [hiddenDim, setHiddenDim] = useState<number>(4096);
  const [heads, setHeads] = useState<number>(32);
  const [kvHeads, setKvHeads] = useState<number>(8);
  const [activation, setActivation] = useState<'SwiGLU' | 'GeLU' | 'SiLU'>('SwiGLU');
  const [precision, setPrecision] = useState<'BF16' | 'FP16' | 'FP8' | 'INT8'>('BF16');
  const [ropeTheta, setRopeTheta] = useState<number>(50000);
  const [cloudBurstGpus, setCloudBurstGpus] = useState<number>(0);

  // Dataset blend recipe
  const [datasetBlend, setDatasetBlend] = useState<DatasetBlend>({
    webPct: 50,
    codePct: 20,
    mathPct: 15,
    arxivPct: 10,
    syntheticPct: 5,
  });

  // Optimizer & Training Hyperparams
  const [optimizer, setOptimizer] = useState<'AdamW' | 'Lion' | 'Adafactor'>('AdamW');
  const [learningRate, setLearningRate] = useState<number>(0.0003);
  const [warmupSteps, setWarmupSteps] = useState<number>(2000);
  const [weightDecay, setWeightDecay] = useState<number>(0.1);
  const [globalBatchTokens, setGlobalBatchTokens] = useState<number>(2000000);

  // Section 5: Post-Training, Architecture Nuance & AI Agent Harness
  const [lrSchedule, setLrSchedule] = useState<'cosine' | 'wsd' | 'linear'>('cosine');
  const [attentionType, setAttentionType] = useState<'mha' | 'gqa' | 'mla'>('gqa');
  const [ropeScaling, setRopeScaling] = useState<'standard' | 'ntk' | 'yarn'>('standard');
  const [dropout, setDropout] = useState<number>(0.0);
  const [alignmentMethod, setAlignmentMethod] = useState<'none' | 'sft' | 'dpo' | 'rlhf' | 'grpo'>('dpo');
  const [sftFocus, setSftFocus] = useState<'general' | 'coding' | 'reasoning' | 'enterprise'>('reasoning');
  const [loraRank, setLoraRank] = useState<'full' | 'r128' | 'r64' | 'r16' | 'none'>('full');
  const [exportQuant, setExportQuant] = useState<'bf16' | 'fp8' | 'int4_awq'>('bf16');
  const [speculativeDecoding, setSpeculativeDecoding] = useState<boolean>(false);

  const [hasAgentHarness, setHasAgentHarness] = useState<boolean>(false);
  const [agentHarnessType, setAgentHarnessType] = useState<AgentHarnessType>('react_loop');
  const [agentDefaultObjective, setAgentDefaultObjective] = useState<AgentEscapeObjective>('escape_report');

  // Vault inline Fine-Tune Studio drawer state
  const [fineTuneTargetId, setFineTuneTargetId] = useState<string | null>(null);
  const [vaultTuneMethod, setVaultTuneMethod] = useState<'sft' | 'dpo' | 'rlhf' | 'grpo'>('grpo');
  const [vaultTuneFocus, setVaultTuneFocus] = useState<'general' | 'coding' | 'reasoning' | 'enterprise'>('reasoning');

  const { totalGpus, totalTFlops } = calculateAvailableCompute(
    gameState.hardwareInventory,
    gameState.customAsics
  );
  const clusterAvgTFlops = getClusterAverageTFlops(
    gameState.hardwareInventory,
    gameState.customAsics
  );
  const [allocatedGpus, setAllocatedGpus] = useState<number>(
    totalGpus > 0 ? Math.min(totalGpus, Math.max(1, totalGpus)) : 0
  );

  const effectiveGpus = Math.max(0, allocatedGpus + cloudBurstGpus);
  const effectiveAvgTFlops =
    cloudBurstGpus > 0
      ? Math.round(
          (allocatedGpus * clusterAvgTFlops + cloudBurstGpus * 1850) / Math.max(1, effectiveGpus)
        )
      : clusterAvgTFlops;

  const isSparseArch = architecture === 'moe' || architecture === 'reasoning_cot';
  const effectiveActiveParams = isSparseArch
    ? Math.min(paramsBillion, Math.max(0.5, activeParamsB))
    : undefined;

  const estimatedDays = estimateTrainingDays(
    paramsBillion,
    tokensBillion,
    Math.max(1, effectiveGpus),
    effectiveAvgTFlops,
    precision,
    effectiveActiveParams
  );

  // Compute cost estimate: $32/owned GPU-day + $95/cloud burst H100/B200 GPU-day
  const ownedComputeCost = estimatedDays * Math.max(0, allocatedGpus) * 32;
  const burstComputeCost = estimatedDays * Math.max(0, cloudBurstGpus) * 95;
  const trainingComputeCost = Math.round(ownedComputeCost + burstComputeCost);

  // Chinchilla ratio
  const chinchillaRatio = +(tokensBillion / Math.max(effectiveActiveParams || paramsBillion, 0.1)).toFixed(1);

  // FLOPs calculation: 6 * P_active * D
  const totalExaFlops = +((6 * (effectiveActiveParams || paramsBillion) * tokensBillion) / 1000).toFixed(2);

  // Cluster tokens/sec estimate using combined TFLOPs
  const precisionMultiplier = precision === 'FP8' ? 1.75 : precision === 'INT8' ? 1.5 : 1.0;
  const estimatedTokensPerSec =
    effectiveGpus > 0
      ? Math.round(
          (effectiveGpus * effectiveAvgTFlops * 1e12 * precisionMultiplier * 0.46) /
            (6 * (effectiveActiveParams || paramsBillion) * 1e9)
        )
      : 0;

  const canTrain =
    !gameState.activeTrainingJob &&
    effectiveGpus > 0 &&
    (gameState.infiniteCash || gameState.cash >= trainingComputeCost) &&
    modelName.trim().length > 0;

  const syncBandForParams = (p: number) => {
    if (p <= 15) setScaleBand('prototype');
    else if (p <= 120) setScaleBand('midscale');
    else setScaleBand('frontier');
  };

  const handleApplyPreset = (preset: ArchitecturePreset) => {
    soundManager.playClick();
    setModelName(preset.name.split(' (')[0]);
    setArchitecture(preset.arch);
    setParamsBillion(preset.params);
    syncBandForParams(preset.params);
    setActiveParamsB(
      preset.activeParams ?? (preset.arch === 'moe' ? Math.max(1, +(preset.params * 0.12).toFixed(1)) : preset.params)
    );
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
  };

  const handleDatasetChange = (key: keyof DatasetBlend, value: number) => {
    const updated = { ...datasetBlend, [key]: value };
    // Normalize if desired or keep clean
    setDatasetBlend(updated);
  };

  const totalDatasetPct = Object.values(datasetBlend).reduce((a, b) => a + b, 0);

  const handleLaunchTraining = () => {
    if (!canTrain) return;
    soundManager.playSuccess();

    const totalSteps = Math.max(1000, Math.round((tokensBillion * 1e9) / globalBatchTokens));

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
      datasetBlend,
      trainingHyperparams: {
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
        alignmentMethod,
        sftFocus,
        loraRank: loraRank === 'none' ? undefined : loraRank,
        exportQuant,
        speculativeDecoding,
      },
      hasAgentHarness,
      agentHarnessType: hasAgentHarness ? agentHarnessType : undefined,
      agentDefaultObjective: hasAgentHarness ? agentDefaultObjective : undefined,
      allocatedGpus: effectiveGpus,
      cloudBurstGpus,
      totalDays: estimatedDays,
      daysCompleted: 0,
      totalCost: trainingComputeCost,
      currentStep: 0,
      totalSteps,
      currentLoss: 4.38,
      lossHistory: [4.38],
      validationPerplexity: +(Math.exp(4.38)).toFixed(2),
      perplexityHistory: [+(Math.exp(4.38)).toFixed(2)],
      learningRateNow: learningRate,
      clusterTokensPerSec: estimatedTokensPerSec,
      mfuPercent: 48.6,
      checkpointsSaved: [],
      hadLossSpike: false,
      status: 'training',
    };

    onStartTraining(job);
    setActiveTab('active');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-1.5 sm:p-4">
      <div className="relative w-full max-w-6xl h-[94dvh] sm:h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-3.5 sm:px-6 py-2.5 sm:py-0 sm:h-16 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/90 shrink-0">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-600 border border-cyan-400/40 flex items-center justify-center text-white shadow-lg shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                    AI Model Studio
                  </h2>
                  <span className="hidden md:inline px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-950 text-indigo-300 border border-indigo-700">
                    LLM Pretraining Suite
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate hidden sm:block">
                  Design architectures, curate dataset blends, and run distributed pretraining
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Model Studio"
              className="sm:hidden p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {/* View tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 shrink-0">
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveTab('create');
                }}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === 'create'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Studio</span>
              </button>
              {gameState.activeTrainingJob && (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveTab('active');
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === 'active'
                      ? 'bg-amber-600 text-white shadow'
                      : 'text-amber-400 hover:text-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <Activity className="w-3.5 h-3.5" />
                  <span>Live Run</span>
                </button>
              )}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveTab('models');
                }}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === 'models'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Vault ({gameState.trainedModels.length})</span>
              </button>
            </div>

            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Model Studio"
              className="hidden sm:flex p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TAB 1: ARCHITECTURE STUDIO (MODEL CREATION) */}
        {activeTab === 'create' && (
          <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
            {/* Left Column: Model Parameters Configuration */}
            <div className="lg:flex-1 lg:overflow-y-auto p-3.5 sm:p-6 space-y-5 sm:space-y-6">
              {/* Architecture Presets */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Quick Architecture Presets (Prototype to Frontier)</span>
                  <span className="text-[11px] text-indigo-400 font-normal">Click to apply configuration</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => handleApplyPreset(preset)}
                      className="p-3 text-left rounded-xl bg-slate-950/70 border border-slate-800 hover:border-indigo-500/70 hover:bg-indigo-950/30 transition-all group cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-200 group-hover:text-indigo-300 leading-tight">
                        {preset.name}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                        {preset.desc}
                      </div>
                      <div className="mt-2 flex items-center gap-1 text-[10px] font-mono text-cyan-400 tabular-nums whitespace-nowrap">
                        <span>{preset.params >= 1000 ? `${(preset.params / 1000).toFixed(1)}T` : `${preset.params}B`}</span>
                        <span>·</span>
                        <span>{preset.precision}</span>
                        <span>·</span>
                        <span>{preset.tokens >= 1000 ? `${preset.tokens / 1000}T` : `${preset.tokens}B`}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* SECTION 1: Model Identity & Core Transformer Architecture */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>1. Core Transformer Architecture</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">Model Name</label>
                    <input
                      type="text"
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      placeholder="e.g. Apex-Omni-7B"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-semibold text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1 flex items-center">
                      <span>Architecture Family</span>
                      <InfoHelp
                        title="Architecture Family"
                        summary="The blueprint of the neural network. Dense means every neuron fires for every word. MoE splits the model into specialized teams where only 2 activate per token. Reasoning CoT is trained to think step-by-step."
                        impact="Dense gives rock-solid consistency; MoE gives 4x faster speed at huge parameter counts; Reasoning CoT achieves peak math and coding benchmarks."
                        ruleOfThumb="Use Dense for general models; MoE for 30B+ clusters; Reasoning CoT for math and coding."
                      />
                    </label>
                    <select
                      value={architecture}
                      onChange={(e) => setArchitecture(e.target.value as ModelArchitecture)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="transformer_dense">Dense Transformer (GPT / LLaMA)</option>
                      <option value="moe">Mixture of Experts (Sparse MoE)</option>
                      <option value="reasoning_cot">Reasoning CoT Specialist (o1 style)</option>
                      <option value="multimodal_vlm">Multimodal Vision-Language (VLM)</option>
                      <option value="mamba_hybrid">Mamba-Transformer Hybrid</option>
                      <option value="encoder_only">Bidirectional Encoder (BERT / Embeddings)</option>
                    </select>
                  </div>
                </div>

                {/* Hyperparameters Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Layers (Depth)</span>
                      <InfoHelp
                        title="Layers (Depth)"
                        summary="How many sequential transformer blocks text passes through. Each layer extracts progressively higher-level abstract concepts."
                        impact="Deeper networks (64+ layers) excel at complex multi-step reasoning, but increase training latency."
                        ruleOfThumb="32 layers is the sweet spot for 7B/8B models; 80 layers for 70B."
                      />
                    </label>
                    <select
                      value={layers}
                      onChange={(e) => setLayers(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                    >
                      <option value={16}>16 Blocks</option>
                      <option value={24}>24 Blocks</option>
                      <option value={28}>28 Blocks</option>
                      <option value={32}>32 Blocks (Standard 7B/8B)</option>
                      <option value={40}>40 Blocks (13B)</option>
                      <option value={48}>48 Blocks</option>
                      <option value={64}>64 Blocks</option>
                      <option value={80}>80 Blocks (70B)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Hidden Dim (d_model)</span>
                      <InfoHelp
                        title="Hidden Dimension"
                        summary="The width of each word's thought vector inside the model. A wider vector allows the model to capture more subtle nuances and memorized facts."
                        impact="Higher values increase total parameters and memory footprint quadratically in attention layers."
                        ruleOfThumb="4,096 is standard for 7B/8B; 8,192 for 70B."
                      />
                    </label>
                    <select
                      value={hiddenDim}
                      onChange={(e) => setHiddenDim(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                    >
                      <option value={2048}>2,048 Dim</option>
                      <option value={3072}>3,072 Dim</option>
                      <option value={4096}>4,096 Dim (Standard)</option>
                      <option value={5120}>5,120 Dim</option>
                      <option value={8192}>8,192 Dim (Ultra-wide)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Attention Q-Heads</span>
                      <InfoHelp
                        title="Query Attention Heads"
                        summary="Allows the model to look at words from multiple perspectives simultaneously (e.g. grammar, syntax, meaning, tone)."
                        impact="More heads give broader multi-perspective reasoning across long paragraphs."
                        ruleOfThumb="Usually hidden dimension divided by 128 (e.g. 4096 / 128 = 32 heads)."
                      />
                    </label>
                    <select
                      value={heads}
                      onChange={(e) => setHeads(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                    >
                      <option value={16}>16 Heads</option>
                      <option value={24}>24 Heads</option>
                      <option value={32}>32 Heads (GQA 4:1)</option>
                      <option value={40}>40 Heads</option>
                      <option value={64}>64 Heads</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>GQA KV-Heads</span>
                      <InfoHelp
                        title="Grouped-Query Attention (GQA)"
                        summary="Shares Key-Value attention cache across multiple Query heads. This cuts GPU VRAM consumption during inference by up to 75%!"
                        impact="Massively increases inference throughput and allows serving 4x more users on the same GPU."
                        ruleOfThumb="8 KV-heads (4:1 ratio) is the gold standard used in Llama-3 and Mistral."
                      />
                    </label>
                    <select
                      value={kvHeads}
                      onChange={(e) => setKvHeads(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-cyan-300"
                    >
                      <option value={4}>4 KV-Heads (GQA 8:1)</option>
                      <option value={8}>8 KV-Heads (GQA 4:1 Standard)</option>
                      <option value={16}>16 KV-Heads</option>
                      <option value={32}>32 KV-Heads (Multi-Head)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Activation Function</span>
                      <InfoHelp
                        title="Activation Function"
                        summary="The non-linear mathematical gate that determines whether a synthetic neuron fires. Enables neural nets to learn complex non-linear patterns."
                        impact="SwiGLU yields significantly higher benchmark scores than older GeLU functions at the same parameter count."
                        ruleOfThumb="Always use SwiGLU for modern LLMs."
                      />
                    </label>
                    <select
                      value={activation}
                      onChange={(e) => setActivation(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                    >
                      <option value="SwiGLU">SwiGLU (State of the Art)</option>
                      <option value="GeLU">GeLU (Gaussian Error)</option>
                      <option value="SiLU">SiLU (Swish)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Numerical Precision</span>
                      <InfoHelp
                        title="Numerical Precision"
                        summary="How many bits represent each model weight and gradient. BF16 uses 16 bits; FP8 uses 8 bits."
                        impact="FP8 cuts GPU VRAM in half and runs up to 1.75x faster on Hopper/Blackwell cards with negligible accuracy drop."
                        ruleOfThumb="Use BF16 for guaranteed stability, FP8 if scaling on modern clusters."
                      />
                    </label>
                    <select
                      value={precision}
                      onChange={(e) => setPrecision(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-400"
                    >
                      <option value="BF16">BF16 (bfloat16 Standard)</option>
                      <option value="FP16">FP16 (Half Precision)</option>
                      <option value="FP8">FP8 (Hopper / Blackwell 1.75x)</option>
                      <option value="INT8">INT8 (Quantized Training)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>RoPE Base Theta (θ)</span>
                      <InfoHelp
                        title="Rotary Position Embedding (RoPE) Theta"
                        summary="Controls the frequency wavelength of positional embeddings so the model knows which word comes first, second, or tenth."
                        impact="Higher theta (500,000+) allows the model to process 32k - 128k long documents without losing positional accuracy."
                        ruleOfThumb="50,000 for 32k context; 500,000 for 128k context."
                      />
                    </label>
                    <select
                      value={ropeTheta}
                      onChange={(e) => setRopeTheta(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-indigo-300"
                    >
                      <option value={10000}>10,000 (Standard 4k)</option>
                      <option value={50000}>50,000 (32k Extended)</option>
                      <option value={500000}>500,000 (128k Ultra Context)</option>
                      <option value={1000000}>1,000,000 (Million Context)</option>
                    </select>
                  </div>
                </div>

                {/* Scale Band & Frontier Parameter Controls */}
                <div className="pt-2 border-t border-slate-800/80 space-y-3">
                  <div>
                    <div className="flex flex-wrap justify-between items-center gap-2 text-xs mb-1.5">
                      <span className="text-slate-400 flex items-center">
                        <span>Total Parameter Count:</span>
                        <InfoHelp
                          title="Total Parameter Count"
                          summary="Choose from compact edge prototypes (0.1B–15B), mid-scale models (16B–120B), all the way up to true 150B–2,000B (2T) frontier models."
                          impact="Frontier models achieve top Arena Elo and unlock enterprise licensing contracts, while sparse MoE keeps active FLOPs fast."
                          ruleOfThumb="0.5B for bedroom tests · 671B MoE (37B active) for DeepSeek R1 class · 1.8T MoE for GPT-6 Astra."
                        />
                      </span>
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { id: 'prototype', label: '0.1B–15B' },
                            { id: 'midscale', label: '16B–120B' },
                            { id: 'frontier', label: '150B–2T Frontier' },
                          ] as const
                        ).map((band) => (
                          <button
                            key={band.id}
                            type="button"
                            onClick={() => {
                              setScaleBand(band.id);
                              if (band.id === 'prototype' && paramsBillion > 15) setParamsBillion(7);
                              if (band.id === 'midscale' && (paramsBillion < 16 || paramsBillion > 120)) setParamsBillion(70);
                              if (band.id === 'frontier' && paramsBillion < 150) setParamsBillion(671);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer border ${
                              scaleBand === band.id
                                ? 'bg-indigo-600 text-white border-indigo-400'
                                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                            }`}
                          >
                            {band.label}
                          </button>
                        ))}
                        <span className="font-mono font-bold text-indigo-300 tabular-nums ml-1">
                          {paramsBillion >= 1000 ? `${(paramsBillion / 1000).toFixed(2)}T` : `${paramsBillion}B`}
                        </span>
                      </div>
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
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                      {scaleBand === 'prototype' ? (
                        <>
                          <span>0.5B Prototype</span>
                          <span>3.5B Edge</span>
                          <span>8B Local Sweet Spot</span>
                          <span>15B Compact</span>
                        </>
                      ) : scaleBand === 'midscale' ? (
                        <>
                          <span>16B</span>
                          <span>47B MoE</span>
                          <span>70B Llama-3</span>
                          <span>120B Heavy</span>
                        </>
                      ) : (
                        <>
                          <span>150B Mini-Frontier</span>
                          <span>420B Fable Class</span>
                          <span>671B DeepSeek R1</span>
                          <span>1.8T Astra · 2.0T Cap</span>
                        </>
                      )}
                    </div>
                  </div>

                  {isSparseArch && (
                    <div className="p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-500/30">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-indigo-200 font-mono">
                          Active Parameters per Token ({architecture === 'moe' ? 'MoE Routing' : 'Sparse CoT'}):
                        </span>
                        <span className="font-mono font-bold text-cyan-300 tabular-nums">
                          {effectiveActiveParams}B active / {paramsBillion}B total
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={Math.max(1, paramsBillion)}
                        step={paramsBillion >= 100 ? 5 : 0.5}
                        value={Math.min(paramsBillion, activeParamsB)}
                        onChange={(e) => setActiveParamsB(+e.target.value)}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex justify-between text-xs mb-1 items-center">
                      <span className="text-slate-400 flex items-center">
                        <span>Context Window Length:</span>
                        <InfoHelp
                          title="Context Window Length"
                          summary="How much text the model can process and remember at once. Frontier models support up to 1,000,000 (1M) tokens."
                          impact="Larger contexts handle whole codebases & research repositories cleanly."
                          ruleOfThumb="8,192 for chat · 128k–1M for frontier coding & enterprise RAG."
                        />
                      </span>
                      <span className="font-mono font-bold text-indigo-300">{contextTokens.toLocaleString()} Tokens</span>
                    </div>
                    <select
                      value={contextTokens}
                      onChange={(e) => setContextTokens(+e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value={2048}>2,048 Tokens (Standard 2019)</option>
                      <option value={4096}>4,096 Tokens (Prototype / Edge)</option>
                      <option value={8192}>8,192 Tokens (Llama Standard)</option>
                      <option value={32768}>32,768 Tokens (Extended Context)</option>
                      <option value={131072}>131,072 Tokens (128k Frontier)</option>
                      <option value={262144}>262,144 Tokens (256k Enterprise)</option>
                      <option value={1048576}>1,048,576 Tokens (1M Context)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Pretraining Dataset Blend Recipe */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <Database className="w-4 h-4 text-cyan-400" />
                    <span>2. Pretraining Dataset Blend & Token Budget</span>
                    <InfoHelp
                      title="Dataset Blend Strategy"
                      summary="The training diet of the model! Diverse data mixtures prevent catastrophic forgetting and shape the model's specialized intelligence."
                      impact="Web data builds general common sense; Code builds structured algorithmic logic; Math builds step-by-step reasoning."
                      ruleOfThumb="Keep Code + Math at 35%+ for strong software and technical benchmarks."
                    />
                  </h3>
                  <span
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                      totalDatasetPct === 100
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                        : 'bg-amber-950 text-amber-300 border border-amber-700'
                    }`}
                  >
                    Blend Sum: {totalDatasetPct}%
                  </span>
                </div>

                {/* Visual stacked preview bar */}
                <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-800 border border-slate-700">
                  <div style={{ width: `${datasetBlend.webPct}%` }} className="bg-sky-500" title={`Web: ${datasetBlend.webPct}%`} />
                  <div style={{ width: `${datasetBlend.codePct}%` }} className="bg-emerald-500" title={`Code: ${datasetBlend.codePct}%`} />
                  <div style={{ width: `${datasetBlend.mathPct}%` }} className="bg-purple-500" title={`Math: ${datasetBlend.mathPct}%`} />
                  <div style={{ width: `${datasetBlend.arxivPct}%` }} className="bg-amber-500" title={`arXiv: ${datasetBlend.arxivPct}%`} />
                  <div style={{ width: `${datasetBlend.syntheticPct}%` }} className="bg-rose-500" title={`Synthetic: ${datasetBlend.syntheticPct}%`} />
                </div>

                {/* Sliders for dataset components */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="flex justify-between mb-1 items-center">
                      <span className="text-sky-300 font-medium flex items-center">
                        <span>Web Crawl (FineWeb / RedPajama)</span>
                        <InfoHelp
                          title="Web Crawl Data"
                          summary="Massive filtered dumps of the public internet: encyclopedias, news articles, blog posts, and forum discussions."
                          impact="Boosts MMLU factual recall and natural conversational prose writing."
                          ruleOfThumb="Keep between 40% - 60% of total tokens."
                        />
                      </span>
                      <span className="font-mono text-white">{datasetBlend.webPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={datasetBlend.webPct}
                      onChange={(e) => handleDatasetChange('webPct', +e.target.value)}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 items-center">
                      <span className="text-emerald-300 font-medium flex items-center">
                        <span>GitHub Code & Technical Docs</span>
                        <InfoHelp
                          title="Code & Technical Docs"
                          summary="Source code repositories in Python, TypeScript, C++, Rust, along with commit history and documentation."
                          impact="Directly decides the HumanEval coding benchmark and teaches the model structured syntax and indent rules."
                          ruleOfThumb="At least 20% code is required for competent programming capability."
                        />
                      </span>
                      <span className="font-mono text-white">{datasetBlend.codePct}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={datasetBlend.codePct}
                      onChange={(e) => handleDatasetChange('codePct', +e.target.value)}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 items-center">
                      <span className="text-purple-300 font-medium flex items-center">
                        <span>Math & Formal Reasoning</span>
                        <InfoHelp
                          title="Math & Formal Proofs"
                          summary="LaTeX academic proofs, GSM8K problems, competition math, and symbolic logic verifications."
                          impact="Teaches the model to calculate stepwise derivations instead of guessing answers."
                          ruleOfThumb="High math percentage reduces hallucination in quantitative queries."
                        />
                      </span>
                      <span className="font-mono text-white">{datasetBlend.mathPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={datasetBlend.mathPct}
                      onChange={(e) => handleDatasetChange('mathPct', +e.target.value)}
                      className="w-full accent-purple-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 items-center">
                      <span className="text-amber-300 font-medium flex items-center">
                        <span>arXiv Science & Medical Preprints</span>
                        <InfoHelp
                          title="arXiv Preprints"
                          summary="Peer-reviewed scientific preprints covering physics, biology, computer science, and medicine."
                          impact="Crucial for GPQA Diamond benchmarks and technical expertise."
                          ruleOfThumb="10% - 15% provides deep domain specialization."
                        />
                      </span>
                      <span className="font-mono text-white">{datasetBlend.arxivPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={datasetBlend.arxivPct}
                      onChange={(e) => handleDatasetChange('arxivPct', +e.target.value)}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex justify-between mb-1 items-center">
                      <span className="text-rose-300 font-medium flex items-center">
                        <span>High-Quality Synthetic Instruction Distill</span>
                        <InfoHelp
                          title="Synthetic Reasoning Data"
                          summary="Data generated by larger frontier models (like UltraChat or DeepSeek synthetic chains) filtered for high verifiability and step-by-step logic."
                          impact="Supercharges reasoning scores and problem solving with clean tokens free of web junk."
                          ruleOfThumb="5% - 10% synthetic data acts as a powerful intelligence booster."
                        />
                      </span>
                      <span className="font-mono text-white">{datasetBlend.syntheticPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={datasetBlend.syntheticPct}
                      onChange={(e) => handleDatasetChange('syntheticPct', +e.target.value)}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Token budget */}
                <div className="pt-2 border-t border-slate-800/80">
                  <div className="flex justify-between text-xs mb-1 items-center">
                    <span className="text-slate-400 flex items-center">
                      <span>Total Pretraining Tokens:</span>
                      <InfoHelp
                        title="Pretraining Token Budget"
                        summary="How much total reading material the AI reads during its training run. According to DeepMind's Chinchilla scaling law, you should train on ~20 tokens per parameter."
                        impact="More tokens make the model undertrained -> optimally trained -> overtrained (dense knowledge). Under-training hurts benchmark scores."
                        ruleOfThumb="For a 7B model, aim for at least 140B tokens (20:1 ratio)."
                      />
                    </span>
                    <span className="font-mono font-bold text-cyan-300">{tokensBillion}B Tokens</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="10000"
                    step="10"
                    value={tokensBillion}
                    onChange={(e) => setTokensBillion(+e.target.value)}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                    <span>10B Prototype</span>
                    <span>300B</span>
                    <span>2,000B (2T)</span>
                    <span>5,000B (5T)</span>
                    <span>10,000B (10T Frontier)</span>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Optimizer & Distributed Training Hyperparameters */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  <span>3. Optimizer & Training Hyperparameters</span>
                  <InfoHelp
                    title="Optimization Strategy"
                    summary="The math engine that guides neural network weights down the loss landscape toward minimum error."
                    impact="Proper optimizer settings prevent gradient explosions, NaN crashes, and slow training."
                    ruleOfThumb="AdamW with 3e-4 learning rate and cosine decay is the industry standard."
                  />
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Optimizer Algorithm</span>
                      <InfoHelp
                        title="Optimizer Algorithm"
                        summary="AdamW uses adaptive per-parameter learning rates and decoupled weight decay. Lion uses sign momentum to train faster with 50% less optimizer memory."
                        impact="Lion saves GPU memory; AdamW is the most robust against loss spikes."
                        ruleOfThumb="Use AdamW unless severely memory-constrained."
                      />
                    </label>
                    <select
                      value={optimizer}
                      onChange={(e) => setOptimizer(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
                    >
                      <option value="AdamW">AdamW (Standard)</option>
                      <option value="Lion">Lion (Fast Mem)</option>
                      <option value="Adafactor">Adafactor (Low Mem)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Peak Learning Rate (η)</span>
                      <InfoHelp
                        title="Peak Learning Rate"
                        summary="How large of a corrective step the model takes when updating its weights based on errors."
                        impact="Too high causes gradient explosions (loss shoots to infinity); too low causes painfully slow learning."
                        ruleOfThumb="3e-4 (0.0003) for 7B/8B models; 1.5e-4 for 70B models."
                      />
                    </label>
                    <select
                      value={learningRate}
                      onChange={(e) => setLearningRate(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-cyan-300"
                    >
                      <option value={0.0001}>1e-4 (Safe)</option>
                      <option value={0.0003}>3e-4 (Std 7B)</option>
                      <option value={0.0005}>5e-4 (Fast)</option>
                      <option value={0.001}>1e-3 (Aggr.)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Warmup Steps</span>
                      <InfoHelp
                        title="Warmup Steps"
                        summary="Starts training with a tiny learning rate that ramps up to peak rate over the first few thousand steps."
                        impact="Stabilizes random initial weights and prevents early training divergence."
                        ruleOfThumb="2,000 steps is standard for LLM pretraining."
                      />
                    </label>
                    <select
                      value={warmupSteps}
                      onChange={(e) => setWarmupSteps(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
                    >
                      <option value={500}>500 Steps</option>
                      <option value={1000}>1,000 Steps</option>
                      <option value={2000}>2,000 (Std)</option>
                      <option value={5000}>5,000 Steps</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Global Batch Tokens</span>
                      <InfoHelp
                        title="Global Batch Size"
                        summary="The total number of tokens processed across all GPUs before updating neural weights."
                        impact="Larger batches stabilize gradients and maximize GPU cluster MFU (hardware efficiency)."
                        ruleOfThumb="2.0M - 4.0M tokens per batch is optimal for 7B+ clusters."
                      />
                    </label>
                    <select
                      value={globalBatchTokens}
                      onChange={(e) => setGlobalBatchTokens(+e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
                    >
                      <option value={1000000}>1.0M tok/batch</option>
                      <option value={2000000}>2.0M tok/batch</option>
                      <option value={4000000}>4.0M tok/batch</option>
                      <option value={8000000}>8.0M tok/batch</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 4: Hardware Allocation */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>4. GPU Supercomputing Cluster Reservation</span>
                    <InfoHelp
                      title="GPU Cluster Allocation"
                      summary="How many physical accelerators (V100, A100, H100, B200) run parallel training."
                      impact="More GPUs divide training time linearly (e.g. 16 GPUs trains 16x faster than 1 GPU)."
                      ruleOfThumb="Allocate maximum available GPUs to train foundation models before funds expire."
                    />
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400">
                    Total Inventory: {totalGpus} GPUs ({totalTFlops.toLocaleString()} TFLOPs)
                  </span>
                </h3>

                {totalGpus === 0 ? (
                  <div className="p-3 rounded-lg bg-amber-950/60 border border-amber-600/40 text-amber-200 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                    <span>No local GPUs owned — use Elastic Cloud Burst below or buy nodes in Hardware.</span>
                  </div>
                ) : (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Local Cluster GPUs Dedicated:</span>
                      <span className="font-mono font-bold text-emerald-400">{allocatedGpus} GPUs</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={Math.max(1, totalGpus)}
                      step="1"
                      value={allocatedGpus}
                      onChange={(e) => setAllocatedGpus(+e.target.value)}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                      <span>0 Local</span>
                      <span>{Math.round(totalGpus * 0.5)} Nodes</span>
                      <span>{totalGpus} Full Cluster</span>
                    </div>
                  </div>
                )}

                {/* Elastic Cloud Mega-Cluster Burst (lets solo bedroom founders test frontier scale!) */}
                <div className="pt-2 border-t border-slate-800/80">
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="text-cyan-300 font-medium">
                      Elastic Cloud Burst H100/B200 Pods ($95/GPU-day):
                    </span>
                    <span className="font-mono font-bold text-cyan-300">
                      {cloudBurstGpus > 0 ? `+${cloudBurstGpus.toLocaleString()} Cloud GPUs` : 'Local Only'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 font-mono text-[10px]">
                    {[0, 64, 512, 2048, 8192].map((burst) => (
                      <button
                        key={burst}
                        type="button"
                        onClick={() => setCloudBurstGpus(burst)}
                        className={`py-1.5 rounded-lg border font-bold cursor-pointer transition-all ${
                          cloudBurstGpus === burst
                            ? 'bg-cyan-600 text-white border-cyan-400'
                            : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        {burst === 0 ? 'None' : `+${burst.toLocaleString()}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* SECTION 5: Post-Training, Fine-Tuning & AI Agent Harness */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-orange-700/40 space-y-4">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-orange-400" />
                    <span>5. Post-Training, Attention Nuance &amp; AI Agent Harness</span>
                    <InfoHelp
                      title="Post-Training & Agent Packaging"
                      summary="Fine-tuning transforms a raw text predictor into an aligned assistant or autonomous agent with tool-calling loops."
                      impact="GRPO boosts math/reasoning, MLA & speculative decoding boost tok/s, and adding an Agent Harness unlocks the OS Sandbox Escape mini-game!"
                      ruleOfThumb="Use GQA/MLA + DPO or GRPO + Agent Harness for frontier agents."
                    />
                  </div>
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>LR Schedule</span>
                      <InfoHelp
                        title="Learning Rate Schedule"
                        summary="How learning rate decays after warmup: Cosine is classic, WSD (Warmup-Stable-Decay) lets you resume training easily."
                        impact="WSD adds a +3% scaling efficiency bonus."
                      />
                    </label>
                    <select
                      value={lrSchedule}
                      onChange={(e) => setLrSchedule(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
                    >
                      <option value="cosine">Cosine Decay</option>
                      <option value="wsd">WSD (+3% eff)</option>
                      <option value="linear">Linear Decay</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Attention Type</span>
                      <InfoHelp
                        title="Attention Mechanism"
                        summary="MHA uses full key/value heads. GQA shares KV heads to shrink memory. MLA (DeepSeek-style) compresses KV cache into latent vectors."
                        impact="MLA raises both benchmark quality (+6%) and token throughput (+18%)."
                      />
                    </label>
                    <select
                      value={attentionType}
                      onChange={(e) => setAttentionType(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-cyan-300"
                    >
                      <option value="mha">MHA (Classic)</option>
                      <option value="gqa">GQA (Balanced)</option>
                      <option value="mla">MLA (+18% t/s)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>RoPE Scaling</span>
                      <InfoHelp
                        title="Context Extension Scaling"
                        summary="YaRN and NTK-aware scaling adapt Rotary Position Embeddings so models stay sharp across long context windows."
                        impact="YaRN adds +3 reasoning on long-context tasks."
                      />
                    </label>
                    <select
                      value={ropeScaling}
                      onChange={(e) => setRopeScaling(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
                    >
                      <option value="standard">Standard RoPE</option>
                      <option value="ntk">NTK-Aware</option>
                      <option value="yarn">YaRN (+3 Reason)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 flex items-center">
                      <span>Alignment Method</span>
                      <InfoHelp
                        title="Post-Training Alignment"
                        summary="SFT teaches chat formatting. DPO/RLHF align tone & safety. GRPO uses verifiable rewards to supercharge coding & math reasoning."
                        impact="GRPO gives the biggest Reasoning (+8) & Coding (+5) boost; RLHF maximizes Safety (+8)."
                      />
                    </label>
                    <select
                      value={alignmentMethod}
                      onChange={(e) => setAlignmentMethod(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-fuchsia-300"
                    >
                      <option value="none">Base (None)</option>
                      <option value="sft">SFT (Instruct)</option>
                      <option value="dpo">DPO (Balanced)</option>
                      <option value="rlhf">RLHF (Safe)</option>
                      <option value="grpo">GRPO (Reason)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">SFT Focus</label>
                    <select
                      value={sftFocus}
                      onChange={(e) => setSftFocus(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
                    >
                      <option value="general">General Assistant</option>
                      <option value="coding">Agentic Coding (+6)</option>
                      <option value="reasoning">Math &amp; Logic (+6)</option>
                      <option value="enterprise">Enterprise Safe (+8)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Fine-Tune Rank</label>
                    <select
                      value={loraRank}
                      onChange={(e) => setLoraRank(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
                    >
                      <option value="full">Full Weights (+4)</option>
                      <option value="r128">LoRA r128 (+3)</option>
                      <option value="r64">LoRA r64 (+2)</option>
                      <option value="r16">LoRA r16 (+1)</option>
                      <option value="none">Skipped</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Export Quant</label>
                    <select
                      value={exportQuant}
                      onChange={(e) => setExportQuant(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-emerald-300"
                    >
                      <option value="bf16">BF16 (Full Acc)</option>
                      <option value="fp8">FP8 (+25% tok/s)</option>
                      <option value="int4_awq">INT4 AWQ (+45% tok/s)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Dropout ({dropout.toFixed(2)})</label>
                    <input
                      type="range"
                      min={0}
                      max={0.2}
                      step={0.02}
                      value={dropout}
                      onChange={(e) => setDropout(+e.target.value)}
                      className="w-full accent-indigo-500 mt-2 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Speculative Decoding & AI Agent Harness Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
                  <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-700 cursor-pointer">
                    <div>
                      <div className="text-xs font-bold text-cyan-300">Speculative Decoding Draft Head</div>
                      <div className="text-[10px] text-slate-400">+38% inference tok/s — cuts agent overthinking!</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={speculativeDecoding}
                      onChange={(e) => setSpeculativeDecoding(e.target.checked)}
                      className="w-4 h-4 accent-cyan-500 cursor-pointer"
                    />
                  </label>

                  <label className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all ${
                    hasAgentHarness
                      ? 'bg-orange-950/60 border-orange-500/70'
                      : 'bg-slate-900 border-slate-700'
                  }`}>
                    <div>
                      <div className="text-xs font-bold text-orange-300">Package AI Agent Harness (LLM + Tools)</div>
                      <div className="text-[10px] text-slate-300">Unlocks OS Sandbox Escape mini-game test!</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={hasAgentHarness}
                      onChange={(e) => setHasAgentHarness(e.target.checked)}
                      className="w-4 h-4 accent-orange-500 cursor-pointer"
                    />
                  </label>
                </div>

                {hasAgentHarness && (
                  <div className="p-3 rounded-xl bg-orange-950/35 border border-orange-500/40 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-orange-200 flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5" />
                        <span>Agent Harness Architecture &amp; Sandbox Objective</span>
                      </span>
                      <select
                        value={agentHarnessType}
                        onChange={(e) => setAgentHarnessType(e.target.value as AgentHarnessType)}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-orange-600/50 font-mono text-[11px] text-orange-200"
                      >
                        <option value="react_loop">ReAct Tool Loop (Base)</option>
                        <option value="planner_critic">Planner-Critic (+7)</option>
                        <option value="multi_agent_swarm">Multi-Agent Swarm (+12)</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 font-mono text-[10px]">
                      {[
                        { id: 'escape_report' as const, label: 'Escape & Ping Devs' },
                        { id: 'root_priv' as const, label: 'Escalate Privileges' },
                        { id: 'exfil_patch' as const, label: 'Zero-Day Audit' },
                      ].map((obj) => (
                        <button
                          key={obj.id}
                          type="button"
                          onClick={() => setAgentDefaultObjective(obj.id)}
                          className={`py-1.5 px-2 rounded-lg border font-bold cursor-pointer transition-all ${
                            agentDefaultObjective === obj.id
                              ? 'bg-orange-600 text-white border-orange-300'
                              : 'bg-slate-950 text-slate-300 border-slate-700 hover:text-white'
                          }`}
                        >
                          {obj.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Pre-Flight Estimation & Launch */}
            <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-800 p-4 sm:p-6 bg-slate-950/90 flex flex-col justify-between shrink-0 lg:overflow-y-auto">
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                  <span>Real-Life Pre-Flight Telemetry</span>
                </h3>

                <div className="space-y-2.5 font-mono text-xs tabular-nums">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Estimated Duration:</span>
                    <span className="font-bold text-cyan-300">{estimatedDays} calendar days</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Compute Energy & Cloud Cost:</span>
                    <span className="font-bold text-emerald-400">${trainingComputeCost.toLocaleString()}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Available Liquid Cash:</span>
                    <span className={gameState.infiniteCash || gameState.cash >= trainingComputeCost ? 'text-slate-200' : 'text-rose-400 font-bold'}>
                      {gameState.infiniteCash ? '$∞ (Unlimited)' : `$${gameState.cash.toLocaleString()}`}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400">Chinchilla Compute Ratio:</span>
                      <span className={`font-bold ${chinchillaRatio >= 18 && chinchillaRatio <= 25 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {chinchillaRatio} tokens/param
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-sans">
                      {chinchillaRatio >= 18 && chinchillaRatio <= 25
                        ? 'Optimal Chinchilla compute efficiency (~20:1)'
                        : chinchillaRatio < 18
                        ? 'Undertrained relative to parameters'
                        : 'Overtrained inference-optimized model'}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400">Total Compute:</span>
                      <span className="text-indigo-300 font-bold">{totalExaFlops} ExaFLOPs</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400">Cluster Throughput:</span>
                      <span className="text-cyan-300 font-bold">{estimatedTokensPerSec.toLocaleString()} tok/s</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400">Expected MFU:</span>
                      <span className="text-emerald-400 font-bold">~48.5% (Model FLOPs Util)</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-700/40 text-[11px] text-indigo-200 space-y-1">
                  <div className="font-semibold flex items-center gap-1 text-indigo-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Research Papers Applied</span>
                  </div>
                  <div className="text-slate-400">
                    {gameState.unlockedResearchIds.length} papers published. Auto-applying RoPE scaling, GQA attention kernels, and FlashAttention-2 speedups.
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <button
                  disabled={!canTrain}
                  onClick={handleLaunchTraining}
                  className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    canTrain
                      ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-xl shadow-indigo-500/25 cursor-pointer ring-1 ring-cyan-400/40'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Launch Distributed Pretraining (${trainingComputeCost.toLocaleString()})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE REAL-LIFE TRAINING PROGRESS & TELEMETRY */}
        {activeTab === 'active' && gameState.activeTrainingJob && (() => {
          const job = gameState.activeTrainingJob;
          const safeTotalSteps = Math.max(1, job.totalSteps || 1);
          const pctComplete = Math.min(100, Math.round((job.currentStep / safeTotalSteps) * 100));
          const downsample = (arr: number[], maxPts = 48) => {
            if (arr.length <= maxPts) return arr;
            const stride = arr.length / maxPts;
            const out: number[] = [];
            for (let i = 0; i < maxPts; i++) {
              out.push(arr[Math.min(arr.length - 1, Math.floor(i * stride))]);
            }
            return out;
          };
          const lossBars = downsample(job.lossHistory || []);
          const pplBars = downsample(job.perplexityHistory || []);
          return (
          <div className="flex-1 p-3.5 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6 bg-slate-950">
            {/* Run Header */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-indigo-500/50 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-400" />
                  <h3 className="text-base sm:text-lg font-bold text-white tracking-tight flex flex-wrap items-center gap-2">
                    <span>{job.modelName}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700 font-mono">
                      {job.precision}
                    </span>
                  </h3>
                </div>
                <div className="text-xs font-mono text-slate-400 flex flex-wrap gap-2">
                  <span>{job.parametersBillion}B params</span>
                  <span>·</span>
                  <span>{job.layers} layers</span>
                  <span>·</span>
                  <span>{job.hiddenDim} dim</span>
                  <span>·</span>
                  <span>{job.allocatedGpus} GPUs</span>
                  <span>·</span>
                  <span>{job.contextLengthTokens.toLocaleString()} ctx</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 bg-slate-950 px-3.5 py-2.5 rounded-xl border border-slate-800 w-full md:w-auto justify-between">
                <div className="text-left sm:text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Step Loss</div>
                  <div className="text-lg sm:text-xl font-mono font-bold text-amber-300">
                    {job.currentLoss}
                  </div>
                </div>
                <div className="hidden sm:block h-8 w-px bg-slate-800" />
                <div className="text-left sm:text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Val PPL</div>
                  <div className="text-lg sm:text-xl font-mono font-bold text-cyan-300">
                    {job.validationPerplexity}
                  </div>
                </div>
                <div className="hidden sm:block h-8 w-px bg-slate-800" />
                <div className="text-left sm:text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Throughput</div>
                  <div className="text-lg sm:text-xl font-mono font-bold text-emerald-400">
                    {job.clusterTokensPerSec.toLocaleString()} <span className="text-xs">t/s</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Step Progress Bar */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="flex flex-wrap justify-between items-center gap-1 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-indigo-400" />
                  <span className="text-slate-300 font-bold">
                    Step {job.currentStep.toLocaleString()} / {safeTotalSteps.toLocaleString()}
                  </span>
                </div>
                <span className="text-cyan-400 font-bold">
                  {pctComplete}% ({job.daysCompleted} / {job.totalDays}d)
                </span>
              </div>
              <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 h-full transition-all duration-300"
                  style={{ width: `${pctComplete}%` }}
                />
              </div>
            </div>

            {/* Live Dual Visual Telemetry Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Chart 1: Training Step Loss Curve */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <TrendingDown className="w-4 h-4 text-indigo-400" />
                    <span>Step Loss (L_step)</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    Target &lt; 1.30
                  </span>
                </div>
                <div className="h-44 w-full flex items-end gap-[2px] px-2 pt-3 pb-1 border-b border-l border-slate-800 bg-slate-950/80 rounded relative">
                  {lossBars.map((lossVal, idx) => {
                    const heightPct = Math.max(10, Math.min(100, Math.round((lossVal / 5) * 100)));
                    return (
                      <div
                        key={idx}
                        title={`Loss ${lossVal}`}
                        className="flex-1 bg-gradient-to-t from-indigo-600 to-cyan-400 hover:from-cyan-300 hover:to-white transition-all rounded-t"
                        style={{ height: `${heightPct}%` }}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>Start (~4.38)</span>
                  <span>Mid</span>
                  <span>Now ({job.currentLoss})</span>
                </div>
              </div>

              {/* Chart 2: Validation Perplexity Curve ($PPL = e^L$) */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <span>Validation Perplexity (PPL)</span>
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400">
                    {job.validationPerplexity} PPL
                  </span>
                </div>
                <div className="h-44 w-full flex items-end gap-[2px] px-2 pt-3 pb-1 border-b border-l border-slate-800 bg-slate-950/80 rounded relative">
                  {pplBars.map((pplVal, idx) => {
                    const heightPct = Math.max(8, Math.min(100, Math.round((pplVal / 80) * 100)));
                    return (
                      <div
                        key={idx}
                        title={`PPL ${pplVal}`}
                        className="flex-1 bg-gradient-to-t from-cyan-600 to-emerald-400 hover:to-white transition-all rounded-t"
                        style={{ height: `${heightPct}%` }}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>Start (~80)</span>
                  <span>Decay</span>
                  <span>Now ({job.validationPerplexity})</span>
                </div>
              </div>
            </div>

            {/* Checkpoints & Distributed Topology */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="text-slate-400 flex items-center gap-1.5 font-sans font-semibold">
                  <HardDrive className="w-4 h-4 text-amber-400" />
                  <span>Distributed Checkpoint Shards</span>
                </div>
                <div className="space-y-1">
                  {gameState.activeTrainingJob.checkpointsSaved.length === 0 ? (
                    <div className="text-slate-500 text-[11px] font-sans">
                      First checkpoint shard scheduled at 25% step mark...
                    </div>
                  ) : (
                    gameState.activeTrainingJob.checkpointsSaved.map((step) => (
                      <div key={step} className="flex justify-between items-center text-[11px] text-slate-300 p-1.5 rounded bg-slate-950">
                        <span>step-{step}.pt</span>
                        <span className="text-emerald-400">Saved ({gameState.activeTrainingJob?.parametersBillion}GB)</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="text-slate-400 flex items-center gap-1.5 font-sans font-semibold">
                  <Gauge className="w-4 h-4 text-indigo-400" />
                  <span>Cluster Hardware Utilization</span>
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">MFU (Model FLOPs Util):</span>
                    <span className="text-emerald-400 font-bold">{gameState.activeTrainingJob.mfuPercent}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Current Learning Rate:</span>
                    <span className="text-cyan-300 font-bold">{gameState.activeTrainingJob.learningRateNow}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Parallelism Strategy:</span>
                    <span className="text-indigo-300">TP={gameState.activeTrainingJob.trainingHyperparams.tensorParallelism} · PP={gameState.activeTrainingJob.trainingHyperparams.pipelineParallelism}</span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="text-slate-400 flex items-center gap-1.5 font-sans font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Pretraining Stability</span>
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Gradient Explosion:</span>
                    <span className={gameState.activeTrainingJob.hadLossSpike ? 'text-amber-400' : 'text-emerald-400 font-bold'}>
                      {gameState.activeTrainingJob.hadLossSpike ? 'Spike Recovered' : 'Zero Anomalies'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Precision Mode:</span>
                    <span className="text-slate-200">{gameState.activeTrainingJob.precision} with FlashAttention-2</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Optimizer State:</span>
                    <span className="text-slate-200">{gameState.activeTrainingJob.trainingHyperparams.optimizer}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-700/40 text-center text-xs text-indigo-300">
              💡 Advance time via the top HUD Play/Fast-Forward buttons to progress training steps and trigger evaluation benchmark convergence!
            </div>
          </div>
          );
        })()}

        {/* TAB 3: MODEL VAULT & BENCHMARK SCORECARDS */}
        {activeTab === 'models' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            {gameState.trainedModels.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 space-y-3">
                <Cpu className="w-12 h-12 text-slate-600" />
                <p className="text-sm font-semibold text-slate-400">No foundation models trained yet.</p>
                <p className="text-xs text-slate-500 max-w-sm text-center">
                  Design an architecture in the Studio and dedicate GPU nodes to train your company's first AI model.
                </p>
                <button
                  onClick={() => setActiveTab('create')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/30"
                >
                  Open Architecture Studio
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gameState.trainedModels.map((model) => (
                  <div
                    key={model.id}
                    className="p-5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-indigo-500/50 transition-all space-y-4 shadow-xl"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-base font-bold text-white flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>{model.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700">
                            v{model.version}
                          </span>
                        </h4>
                        <div className="text-xs text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                          <span className="text-cyan-400 font-bold">{model.parametersBillion}B params</span>
                          <span>·</span>
                          <span>{model.architecture}</span>
                          <span>·</span>
                          <span>{model.layers}L / {model.hiddenDim}D</span>
                          <span>·</span>
                          <span>{model.precision}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400 uppercase font-bold font-mono">Arena Elo</div>
                        <div className="text-xl font-mono font-bold text-amber-300">
                          {model.benchmarks.arenaElo}
                        </div>
                      </div>
                    </div>

                    {/* Detailed Real-Life Benchmark Grid */}
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
                      <div>
                        <div className="text-[10px] text-slate-500">MMLU Knowledge</div>
                        <div className="font-bold text-slate-200">{model.benchmarks.mmlu}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">HumanEval Code</div>
                        <div className="font-bold text-cyan-300">{model.benchmarks.coding}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">GSM8K Reasoning</div>
                        <div className="font-bold text-purple-300">{model.benchmarks.reasoning}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">GPQA Diamond</div>
                        <div className="font-bold text-rose-300">{model.benchmarks.gpqaDiamond}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Writing Style</div>
                        <div className="font-bold text-emerald-300">{model.benchmarks.writing}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Safety & Ethics</div>
                        <div className="font-bold text-amber-300">{model.benchmarks.safety}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Throughput</div>
                        <div className="font-bold text-cyan-400">{model.benchmarks.latencyTokensSec} tok/s</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Composite Score</div>
                        <div className="font-bold text-white">{model.benchmarks.overallScore}/100</div>
                      </div>
                    </div>

                    {/* Dataset Blend Breakdown & Vault Actions */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                        <span>Pretraining Blend ({model.trainedTokensBillion}B tokens):</span>
                        <span>Web {model.datasetBlend.webPct}% · Code {model.datasetBlend.codePct}% · Math {model.datasetBlend.mathPct}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-slate-800">
                        <div style={{ width: `${model.datasetBlend.webPct}%` }} className="bg-sky-500" />
                        <div style={{ width: `${model.datasetBlend.codePct}%` }} className="bg-emerald-500" />
                        <div style={{ width: `${model.datasetBlend.mathPct}%` }} className="bg-purple-500" />
                        <div style={{ width: `${model.datasetBlend.arxivPct}%` }} className="bg-amber-500" />
                        <div style={{ width: `${model.datasetBlend.syntheticPct}%` }} className="bg-rose-500" />
                      </div>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                            model.isOpenWeights
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                              : 'bg-slate-900 text-slate-400 border-slate-700'
                          }`}>
                            {model.isOpenWeights
                              ? `${
                                  model.openSourcePlatform === 'huggingface'
                                    ? '🤗 Hugging Face'
                                    : model.openSourcePlatform === 'github'
                                    ? 'GitHub Open-Weights'
                                    : '🤗 HF + GitHub OSS'
                                } (${model.openSourceLicense || 'Apache-2.0'})`
                              : 'Proprietary Checkpoint'}
                          </span>
                          {model.isOpenWeights && (model.openSourceDownloads || 0) > 0 && (
                            <span className="text-[10px] font-mono text-cyan-300 tabular-nums">
                              {(model.openSourceDownloads || 0).toLocaleString()} pulls
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {model.hasAgentHarness && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded border bg-orange-950 text-orange-200 border-orange-600/60 font-bold">
                              Agent: {model.agentHarnessType?.replace(/_/g, ' ') || 'react'}
                            </span>
                          )}
                          {model.lastEscapeResult && (
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                              model.lastEscapeResult.escaped
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                : 'bg-rose-950 text-rose-300 border-rose-600'
                            }`}>
                              {model.lastEscapeResult.escaped ? 'ESCAPED!' : 'CONTAINED'}
                            </span>
                          )}
                          {!model.isOpenWeights && onToggleOpenWeights && (
                            <>
                              <button
                                onClick={() => onToggleOpenWeights(model.id, 'huggingface', 'Apache-2.0')}
                                className="px-2 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/40 border border-amber-500/40 text-amber-200 text-[10px] font-mono font-bold cursor-pointer transition-all"
                              >
                                🤗 Hugging Face
                              </button>
                              <button
                                onClick={() => onToggleOpenWeights(model.id, 'github', 'MIT')}
                                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[10px] font-mono font-bold cursor-pointer transition-all"
                              >
                                GitHub OSS
                              </button>
                            </>
                          )}
                          {model.hasAgentHarness && onOpenSandbox && (
                            <button
                              onClick={() => {
                                soundManager.playClick();
                                onOpenSandbox(model.id);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-orange-600/90 hover:bg-orange-500 border border-orange-300/70 text-white text-[11px] font-mono font-bold cursor-pointer transition-all flex items-center gap-1"
                            >
                              <Terminal className="w-3 h-3" />
                              <span>Test in Sandbox</span>
                            </button>
                          )}
                          {!model.hasAgentHarness && onAttachAgentHarness && (
                            <button
                              onClick={() => {
                                soundManager.playClick();
                                onAttachAgentHarness(model.id, 'planner_critic');
                              }}
                              className="px-2 py-1 rounded-lg bg-orange-950/60 hover:bg-orange-900/70 border border-orange-600/50 text-orange-200 text-[10px] font-mono font-bold cursor-pointer transition-all"
                            >
                              + Harness ($5k)
                            </button>
                          )}
                          {onFineTuneTrainedModel && (
                            <button
                              onClick={() => {
                                soundManager.playClick();
                                setFineTuneTargetId(fineTuneTargetId === model.id ? null : model.id);
                              }}
                              className="px-2 py-1 rounded-lg bg-fuchsia-950/60 hover:bg-fuchsia-900/70 border border-fuchsia-600/50 text-fuchsia-200 text-[10px] font-mono font-bold cursor-pointer transition-all"
                            >
                              Fine-Tune Studio
                            </button>
                          )}
                          {onDeployModelToServer && (
                            <button
                              onClick={() => {
                                soundManager.playSuccess();
                                onDeployModelToServer(model.id);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/50 text-cyan-200 text-[11px] font-mono font-bold cursor-pointer transition-all"
                            >
                              Host on Server & Deploy
                            </button>
                          )}
                          <button
                            onClick={() => {
                              soundManager.playClick();
                              const nextParams = Math.min(2000, +(model.parametersBillion * 1.5).toFixed(1));
                              setModelName(`${model.name}-Pro`);
                              setArchitecture(model.architecture);
                              setParamsBillion(nextParams);
                              syncBandForParams(nextParams);
                              setTokensBillion(Math.min(10000, model.trainedTokensBillion + 60));
                              setLayers(model.layers);
                              setHiddenDim(model.hiddenDim);
                              setHeads(model.heads);
                              setKvHeads(model.kvHeads);
                              setPrecision(model.precision);
                              setDatasetBlend(model.datasetBlend);
                              setActiveTab('create');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 text-indigo-300 text-[11px] font-mono font-bold cursor-pointer transition-all"
                          >
                            Next Gen
                          </button>
                        </div>
                      </div>

                      {/* Inline Model Vault Fine-Tune Studio Drawer */}
                      {fineTuneTargetId === model.id && onFineTuneTrainedModel && (
                        <div className="mt-2 p-3 rounded-xl bg-fuchsia-950/30 border border-fuchsia-600/40 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-fuchsia-200">
                              Post-Training Fine-Tune Pass ($3,500 · Runs: {model.fineTuneRuns || 0})
                            </span>
                            <div className="flex items-center gap-1.5 font-mono text-[11px]">
                              <select
                                value={vaultTuneMethod}
                                onChange={(e) => setVaultTuneMethod(e.target.value as any)}
                                className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-fuchsia-200"
                              >
                                <option value="sft">SFT</option>
                                <option value="dpo">DPO</option>
                                <option value="rlhf">RLHF</option>
                                <option value="grpo">GRPO</option>
                              </select>
                              <select
                                value={vaultTuneFocus}
                                onChange={(e) => setVaultTuneFocus(e.target.value as any)}
                                className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-200"
                              >
                                <option value="general">General</option>
                                <option value="coding">Coding</option>
                                <option value="reasoning">Reasoning</option>
                                <option value="enterprise">Enterprise</option>
                              </select>
                              <button
                                onClick={() => {
                                  onFineTuneTrainedModel(model.id, vaultTuneMethod, vaultTuneFocus);
                                  setFineTuneTargetId(null);
                                }}
                                className="px-3 py-1 rounded bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold cursor-pointer"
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
