import type {
  ActiveTrainingJob,
  DatasetBlend,
  GameDate,
  ModelArchitecture,
  ModelBenchmarks,
  TrainingHyperparameters,
} from './types';
import { normalizeDatasetBlend, validateActiveParameters } from './features';

// ============================================================================
// REAL-LIFE END-TO-END LLM CREATION PIPELINE
// 7 design stages -> 5 live execution phases:
//   Design:  01 Data -> 02 Tokenizer -> 03 Architecture -> 04 Pretraining -> 05 SFT -> 06 Alignment -> 07 Eval & Export
//   Execute: data_tokenization -> pretraining -> sft -> alignment -> evaluation -> completed
// ============================================================================

export type PipelineDesignStageId =
  | 'data'
  | 'tokenizer'
  | 'architecture'
  | 'pretraining'
  | 'sft'
  | 'alignment'
  | 'eval';

export type PipelinePhaseId =
  | 'data_tokenization'
  | 'pretraining'
  | 'sft'
  | 'alignment'
  | 'evaluation'
  | 'completed';

export type DedupMethod = 'none' | 'exact' | 'minhash_lsh' | 'semantic_dedup';
export type QualityFilterMethod = 'none' | 'heuristic' | 'fasttext' | 'llm_judge';
export type TokenizerAlgorithm = 'bpe' | 'byte_bpe' | 'unigram';
export type SftDatasetSource = 'crowdsourced' | 'curated_expert' | 'synthetic_distill';
export type AlignmentAlgorithm = 'none' | 'dpo' | 'rlhf' | 'grpo' | 'constitutional';
export type ExportQuantFormat = 'bf16' | 'fp8' | 'int8' | 'int4_awq' | 'gguf_q4';

export interface DataCurationConfig {
  dedupMethod: DedupMethod;
  qualityFilter: QualityFilterMethod;
  piiScrubbing: boolean;
  decontamination: boolean;
  syntheticRewriting: boolean;
}

export interface TokenizerConfig {
  algorithm: TokenizerAlgorithm;
  vocabSize: 32000 | 64000 | 100000 | 128000 | 256000;
  specialTokens: {
    chatMl: boolean;
    thinkingTags: boolean;
    toolCalling: boolean;
    fillInMiddle: boolean;
  };
}

export interface SftConfig {
  enabled: boolean;
  datasetSource: SftDatasetSource;
  examplesK: number; // 10k – 1000k instruction pairs
  method: 'full' | 'r128' | 'r64' | 'r16';
  epochs: number; // 1 – 5
  focus: 'general' | 'coding' | 'reasoning' | 'enterprise';
  taskMix: {
    chat: number;
    code: number;
    reasoningCot: number;
    toolUse: number;
    safetyRefusal: number;
  };
}

export interface AlignmentConfig {
  method: AlignmentAlgorithm;
  preferencePairsK: number; // 10k – 500k
  klBeta: number; // 0.01 – 0.50
  rewardModelScaleB: number; // e.g. 7, 14, 70
  safetyThreshold: 'standard' | 'strict' | 'permissive';
}

export interface EvalExportConfig {
  runBenchmarks: boolean;
  runRedTeam: boolean;
  runContaminationAudit: boolean;
  exportQuant: ExportQuantFormat;
  speculativeDecoding: boolean;
  kvCacheQuant: 'fp16' | 'fp8';
}

export interface LlmPipelineConfig {
  data: DataCurationConfig;
  tokenizer: TokenizerConfig;
  sft: SftConfig;
  alignment: AlignmentConfig;
  evalExport: EvalExportConfig;
}

export interface PipelineLogEntry {
  id: string;
  phase: PipelinePhaseId;
  day: number;
  level: 'info' | 'metric' | 'warn' | 'success';
  message: string;
}

export interface PipelinePhasePlan {
  id: PipelinePhaseId;
  label: string;
  shortLabel: string;
  startDay: number;
  endDay: number;
  durationDays: number;
  cost: number;
}

export interface PipelineEvaluationReport {
  mmlu: number;
  coding: number;
  reasoning: number;
  safety: number;
  gpqaDiamond: number;
  contaminationRiskPct: number;
  contaminationFlagged: boolean;
  redTeamPassed: boolean;
  redTeamPassRatePct: number;
  overfitDetected: boolean;
  tokenizerFertility: number;
  dataCleanlinessPct: number;
  notes: string[];
}

export interface PipelineSpikePrompt {
  id: string;
  step: number;
  lossBefore: number;
  lossAfter: number;
  cause: string;
  resolved: boolean;
  resolution?: 'rollback_lr' | 'clip_continue';
}

export interface LlmPipelineState {
  config: LlmPipelineConfig;
  currentPhase: PipelinePhaseId;
  phasePlan: PipelinePhasePlan[];
  phaseProgressPct: number; // 0..100 inside active phase
  dataCleanlinessPct: number;
  contaminationRiskPct: number;
  tokenizerFertility: number; // tokens/word (lower = better)
  effectiveTokenMultiplier: number; // tokenizer compression speedup
  sftLossHistory: number[];
  rlRewardHistory: number[];
  klHistory: number[];
  currentRlReward: number;
  currentKl: number;
  redTeamCompleted: boolean;
  evalReport?: PipelineEvaluationReport;
  logs: PipelineLogEntry[];
  activeSpike?: PipelineSpikePrompt | null;
  lrHalvedCount: number;
  spikePenalty: number;
  autoRunAllPhases: boolean;
}

export interface PipelineSummaryMetrics {
  dataCleanlinessPct: number;
  contaminationRiskPct: number;
  tokenizerFertility: number;
  tokensRemovedPct: number;
  phasePlan: PipelinePhasePlan[];
  totalDays: number;
  totalCost: number;
  sftOverfitRisk: 'low' | 'moderate' | 'high';
  estimatedSpeedupPct: number;
  notes: string[];
}

export interface PipelineLineageSummary {
  tokenizerLabel: string;
  cleanlinessPct: number;
  sftLabel: string;
  alignmentLabel: string;
  quantLabel: string;
  contaminationFlagged: boolean;
  redTeamPassed: boolean;
}

// ============================================================================
// DEFAULT CONFIG & PRESET HELPERS
// ============================================================================

export function createDefaultPipelineConfig(): LlmPipelineConfig {
  return {
    data: {
      dedupMethod: 'minhash_lsh',
      qualityFilter: 'fasttext',
      piiScrubbing: true,
      decontamination: true,
      syntheticRewriting: false,
    },
    tokenizer: {
      algorithm: 'byte_bpe',
      vocabSize: 128000,
      specialTokens: {
        chatMl: true,
        thinkingTags: true,
        toolCalling: true,
        fillInMiddle: false,
      },
    },
    sft: {
      enabled: true,
      datasetSource: 'curated_expert',
      examplesK: 150,
      method: 'full',
      epochs: 2,
      focus: 'reasoning',
      taskMix: {
        chat: 30,
        code: 25,
        reasoningCot: 25,
        toolUse: 12,
        safetyRefusal: 8,
      },
    },
    alignment: {
      method: 'dpo',
      preferencePairsK: 80,
      klBeta: 0.08,
      rewardModelScaleB: 7,
      safetyThreshold: 'standard',
    },
    evalExport: {
      runBenchmarks: true,
      runRedTeam: true,
      runContaminationAudit: true,
      exportQuant: 'bf16',
      speculativeDecoding: false,
      kvCacheQuant: 'fp16',
    },
  };
}

export const PIPELINE_DESIGN_STAGES: Array<{
  id: PipelineDesignStageId;
  num: string;
  title: string;
  shortTitle: string;
  subtitle: string;
}> = [
  { id: 'data', num: '01', title: 'Data Curation', shortTitle: 'Data', subtitle: 'Corpus blend, dedup, filtering & decontamination' },
  { id: 'tokenizer', num: '02', title: 'Tokenizer', shortTitle: 'Tokenizer', subtitle: 'Vocabulary size, subword algorithm & control tokens' },
  { id: 'architecture', num: '03', title: 'Architecture', shortTitle: 'Arch', subtitle: 'Transformer topology, MoE routing & scaling laws' },
  { id: 'pretraining', num: '04', title: 'Pretraining', shortTitle: 'Pretrain', subtitle: 'Optimizer, LR schedule & GPU cluster allocation' },
  { id: 'sft', num: '05', title: 'Instruction SFT', shortTitle: 'SFT', subtitle: 'Supervised fine-tuning data, epochs & LoRA rank' },
  { id: 'alignment', num: '06', title: 'RL Alignment', shortTitle: 'Align', subtitle: 'DPO, RLHF, GRPO reasoning RL & Constitutional AI' },
  { id: 'eval', num: '07', title: 'Eval & Export', shortTitle: 'Eval', subtitle: 'Benchmarks, red-team audit & quantization format' },
];

export const PIPELINE_EXECUTION_PHASES: Array<{
  id: Exclude<PipelinePhaseId, 'completed'>;
  label: string;
  shortLabel: string;
}> = [
  { id: 'data_tokenization', label: 'Data & Tokenization', shortLabel: 'Data & Tok' },
  { id: 'pretraining', label: 'Distributed Pretraining', shortLabel: 'Pretrain' },
  { id: 'sft', label: 'Instruction SFT', shortLabel: 'SFT' },
  { id: 'alignment', label: 'RL Alignment', shortLabel: 'Alignment' },
  { id: 'evaluation', label: 'Eval, Red-Team & Export', shortLabel: 'Eval & Export' },
];

// ============================================================================
// PURE METRIC CALCULATORS
// ============================================================================

export function calculateDataCurationMetrics(data: DataCurationConfig): {
  cleanlinessPct: number;
  contaminationRiskPct: number;
  tokensRemovedPct: number;
  costMultiplier: number;
  extraDays: number;
  notes: string[];
} {
  const notes: string[] = [];
  let cleanliness = 38;
  let tokensRemoved = 0;
  let costMult = 1.0;
  let extraDays = 1;

  switch (data.dedupMethod) {
    case 'none':
      notes.push('No deduplication: repeated boilerplate hurts generalization.');
      break;
    case 'exact':
      cleanliness += 12;
      tokensRemoved += 9;
      costMult += 0.01;
      break;
    case 'minhash_lsh':
      cleanliness += 22;
      tokensRemoved += 19;
      costMult += 0.03;
      extraDays += 1;
      break;
    case 'semantic_dedup':
      cleanliness += 28;
      tokensRemoved += 27;
      costMult += 0.06;
      extraDays += 2;
      break;
  }

  switch (data.qualityFilter) {
    case 'none':
      notes.push('Unfiltered raw crawl degrades reasoning and factual precision.');
      break;
    case 'heuristic':
      cleanliness += 8;
      tokensRemoved += 8;
      costMult += 0.01;
      break;
    case 'fasttext':
      cleanliness += 16;
      tokensRemoved += 14;
      costMult += 0.03;
      extraDays += 1;
      break;
    case 'llm_judge':
      cleanliness += 23;
      tokensRemoved += 21;
      costMult += 0.08;
      extraDays += 2;
      break;
  }

  if (data.piiScrubbing) {
    cleanliness += 5;
    tokensRemoved += 2;
    costMult += 0.01;
  } else {
    notes.push('PII scrubbing disabled: lowers safety compliance score.');
  }

  let contaminationRisk = 58;
  if (data.decontamination) {
    contaminationRisk = data.qualityFilter === 'llm_judge' ? 4 : data.dedupMethod === 'semantic_dedup' ? 6 : 9;
    cleanliness += 4;
    costMult += 0.02;
  } else {
    contaminationRisk = 72;
    notes.push('Skipping n-gram decontamination risks a benchmark contamination scandal.');
  }

  if (data.syntheticRewriting) {
    cleanliness += 8;
    costMult += 0.05;
    extraDays += 1;
  }

  return {
    cleanlinessPct: Math.min(99, Math.max(20, Math.round(cleanliness))),
    contaminationRiskPct: Math.min(95, Math.max(2, Math.round(contaminationRisk))),
    tokensRemovedPct: Math.min(55, tokensRemoved),
    costMultiplier: +costMult.toFixed(2),
    extraDays,
    notes,
  };
}

export function calculateTokenizerMetrics(tok: TokenizerConfig): {
  fertility: number; // tokens per English word (lower is better; ~1.22 to 1.55)
  speedupPct: number;
  extraEmbedPct: number;
  specialTokenCount: number;
  label: string;
} {
  const baseFertility =
    tok.vocabSize === 256000 ? 1.21
    : tok.vocabSize === 128000 ? 1.28
    : tok.vocabSize === 100000 ? 1.32
    : tok.vocabSize === 64000 ? 1.39
    : 1.49;

  const algoAdj = tok.algorithm === 'byte_bpe' ? -0.02 : tok.algorithm === 'unigram' ? -0.01 : 0.02;
  const fertility = +(Math.max(1.16, baseFertility + algoAdj)).toFixed(2);
  const speedupPct = Math.round(((1.49 - fertility) / 1.49) * 58);
  const extraEmbedPct =
    tok.vocabSize === 256000 ? 6.5
    : tok.vocabSize === 128000 ? 3.2
    : tok.vocabSize === 100000 ? 2.4
    : tok.vocabSize === 64000 ? 1.4
    : 0.7;

  const specialTokenCount = Object.values(tok.specialTokens).filter(Boolean).length;
  const algoLabel =
    tok.algorithm === 'byte_bpe' ? 'Byte-BPE'
    : tok.algorithm === 'unigram' ? 'Unigram'
    : 'BPE';
  const label = `${algoLabel} ${Math.round(tok.vocabSize / 1000)}k`;

  return { fertility, speedupPct: Math.max(0, speedupPct), extraEmbedPct, specialTokenCount, label };
}

export function getSftOverfitRisk(sft: SftConfig): 'low' | 'moderate' | 'high' {
  if (!sft.enabled) return 'low';
  if (sft.epochs >= 4 && sft.examplesK < 120) return 'high';
  if (sft.epochs >= 5) return 'high';
  if (sft.epochs === 3 && sft.examplesK < 80) return 'moderate';
  if (sft.epochs >= 4) return 'moderate';
  return 'low';
}

export function calculatePipelinePlan(
  pretrainDays: number,
  pretrainCost: number,
  config: LlmPipelineConfig,
  paramsB: number
): PipelineSummaryMetrics {
  const dataMetrics = calculateDataCurationMetrics(config.data);
  const tokMetrics = calculateTokenizerMetrics(config.tokenizer);
  const scaleFactor = Math.max(0.6, Math.min(2.4, Math.log10(Math.max(paramsB, 0.5) * 10 + 1) * 0.7));

  const dataDays = Math.max(1, dataMetrics.extraDays + (config.tokenizer.vocabSize >= 128000 ? 1 : 0));
  const dataCost = Math.round(pretrainCost * (dataMetrics.costMultiplier - 1) + (config.data.syntheticRewriting ? 1200 * scaleFactor : 0));

  const safePretrainDays = Math.max(1, Math.round(pretrainDays));
  const safePretrainCost = Math.max(0, Math.round(pretrainCost));

  const sftDays = config.sft.enabled
    ? Math.max(1, Math.round((config.sft.epochs * (config.sft.examplesK / 220) * (config.sft.method === 'full' ? 1.5 : 0.7)) * scaleFactor))
    : 0;
  const sftSourceMult =
    config.sft.datasetSource === 'curated_expert' ? 2.1
    : config.sft.datasetSource === 'synthetic_distill' ? 1.4
    : 0.7;
  const sftCost = config.sft.enabled
    ? Math.round((900 + config.sft.examplesK * 14 * sftSourceMult) * (config.sft.method === 'full' ? 1.25 : 0.65) * Math.min(1.6, scaleFactor))
    : 0;

  const alignDays = config.alignment.method === 'none'
    ? 0
    : config.alignment.method === 'grpo'
    ? Math.max(2, Math.round(3 * scaleFactor))
    : config.alignment.method === 'rlhf'
    ? Math.max(2, Math.round(2.5 * scaleFactor))
    : Math.max(1, Math.round(1.5 * scaleFactor));

  const alignCost = config.alignment.method === 'none'
    ? 0
    : config.alignment.method === 'rlhf'
    ? Math.round((2400 + config.alignment.preferencePairsK * 22 + config.alignment.rewardModelScaleB * 180) * Math.min(1.7, scaleFactor))
    : config.alignment.method === 'grpo'
    ? Math.round((2800 + config.alignment.preferencePairsK * 16) * Math.min(1.7, scaleFactor))
    : config.alignment.method === 'constitutional'
    ? Math.round((1900 + config.alignment.preferencePairsK * 14) * Math.min(1.6, scaleFactor))
    : Math.round((1100 + config.alignment.preferencePairsK * 10) * Math.min(1.5, scaleFactor));

  const evalDays =
    (config.evalExport.runBenchmarks ? 1 : 0) +
    (config.evalExport.runRedTeam ? 1 : 0);
  const evalCost =
    (config.evalExport.runBenchmarks ? 450 : 0) +
    (config.evalExport.runRedTeam ? 850 : 0) +
    (config.evalExport.runContaminationAudit ? 350 : 0) +
    (config.evalExport.speculativeDecoding ? 1400 : 0);

  let cursor = 0;
  const phasePlan: PipelinePhasePlan[] = [];

  const pushPhase = (id: Exclude<PipelinePhaseId, 'completed'>, label: string, shortLabel: string, durationDays: number, cost: number) => {
    phasePlan.push({
      id,
      label,
      shortLabel,
      startDay: cursor,
      endDay: cursor + durationDays,
      durationDays,
      cost,
    });
    cursor += durationDays;
  };

  pushPhase('data_tokenization', 'Data & Tokenization', 'Data & Tok', dataDays, dataCost);
  pushPhase('pretraining', 'Distributed Pretraining', 'Pretrain', safePretrainDays, safePretrainCost);
  if (config.sft.enabled) {
    pushPhase('sft', 'Instruction SFT', 'SFT', sftDays, sftCost);
  }
  if (config.alignment.method !== 'none') {
    const label =
      config.alignment.method === 'grpo' ? 'GRPO Reasoning RL'
      : config.alignment.method === 'rlhf' ? 'RLHF (RM + PPO)'
      : config.alignment.method === 'constitutional' ? 'Constitutional AI'
      : 'DPO Alignment';
    pushPhase('alignment', label, config.alignment.method.toUpperCase(), alignDays, alignCost);
  }
  if (evalDays > 0 || evalCost > 0) {
    pushPhase('evaluation', 'Eval, Red-Team & Export', 'Eval & Export', Math.max(1, evalDays), evalCost);
  }

  const notes = [...dataMetrics.notes];
  const sftOverfitRisk = getSftOverfitRisk(config.sft);
  if (sftOverfitRisk === 'high') {
    notes.push(`SFT overfitting risk: ${config.sft.epochs} epochs on ${config.sft.examplesK}k pairs can hurt generalization.`);
  }
  if (config.alignment.method === 'none') {
    notes.push('Base model only: skipping RL alignment yields weaker chat safety and instruction following.');
  }
  if (config.tokenizer.specialTokens.thinkingTags && config.alignment.method === 'grpo') {
    notes.push('Synergy: <think> special tokens + GRPO boost math & GPQA reasoning.');
  }
  if (!config.evalExport.runRedTeam) {
    notes.push('Skipping Red-Team eval leaves jailbreak vulnerabilities undetected.');
  }
  if (config.sft.enabled && config.sft.taskMix.toolUse >= 15 && config.tokenizer.specialTokens.toolCalling) {
    notes.push('Synergy: Tool-calling tokens + SFT tool mix strengthen agent workflows.');
  }

  return {
    dataCleanlinessPct: dataMetrics.cleanlinessPct,
    contaminationRiskPct: dataMetrics.contaminationRiskPct,
    tokenizerFertility: tokMetrics.fertility,
    tokensRemovedPct: dataMetrics.tokensRemovedPct,
    phasePlan,
    totalDays: Math.max(1, cursor),
    totalCost: Math.max(0, dataCost + safePretrainCost + sftCost + alignCost + evalCost),
    sftOverfitRisk,
    estimatedSpeedupPct: tokMetrics.speedupPct,
    notes,
  };
}

export function createInitialPipelineState(
  config: LlmPipelineConfig,
  pretrainDays: number,
  pretrainCost: number,
  paramsB: number
): LlmPipelineState {
  const summary = calculatePipelinePlan(pretrainDays, pretrainCost, config, paramsB);
  const tokMetrics = calculateTokenizerMetrics(config.tokenizer);
  const firstPhase = summary.phasePlan[0]?.id || 'pretraining';

  return {
    config,
    currentPhase: firstPhase,
    phasePlan: summary.phasePlan,
    phaseProgressPct: 0,
    dataCleanlinessPct: summary.dataCleanlinessPct,
    contaminationRiskPct: summary.contaminationRiskPct,
    tokenizerFertility: summary.tokenizerFertility,
    effectiveTokenMultiplier: +(1.28 / tokMetrics.fertility).toFixed(2),
    sftLossHistory: [],
    rlRewardHistory: [],
    klHistory: [],
    currentRlReward: 0,
    currentKl: 0,
    redTeamCompleted: false,
    logs: [
      {
        id: `log_init_${Date.now()}`,
        phase: firstPhase,
        day: 0,
        level: 'info',
        message: `Pipeline queued (${summary.phasePlan.length} stages, ${summary.totalDays}d total). Streaming corpus ingestion started.`,
      },
      {
        id: `log_tok_${Date.now()}_2`,
        phase: firstPhase,
        day: 0,
        level: 'metric',
        message: `Tokenizer config: ${tokMetrics.label} · ${tokMetrics.fertility} tok/word · ${tokMetrics.specialTokenCount} control tokens.`,
      },
    ],
    activeSpike: null,
    lrHalvedCount: 0,
    spikePenalty: 0,
    autoRunAllPhases: true,
  };
}

// ============================================================================
// LIVE PHASE TRANSITION & TELEMETRY UPDATER (Called from engine.ts daily tick)
// ============================================================================

export function determinePhaseForDay(
  phasePlan: PipelinePhasePlan[],
  daysCompleted: number
): { phase: PipelinePhasePlan; phaseProgressPct: number; isCompleted: boolean } {
  if (!phasePlan || phasePlan.length === 0) {
    return {
      phase: { id: 'pretraining', label: 'Pretraining', shortLabel: 'Pretrain', startDay: 0, endDay: 1, durationDays: 1, cost: 0 },
      phaseProgressPct: 0,
      isCompleted: false,
    };
  }
  const last = phasePlan[phasePlan.length - 1];
  if (daysCompleted >= last.endDay) {
    return { phase: last, phaseProgressPct: 100, isCompleted: true };
  }
  for (const p of phasePlan) {
    if (daysCompleted >= p.startDay && daysCompleted < p.endDay) {
      const pct = Math.min(100, Math.max(0, Math.round(((daysCompleted - p.startDay) / Math.max(1, p.durationDays)) * 100)));
      return { phase: p, phaseProgressPct: pct, isCompleted: false };
    }
  }
  return { phase: phasePlan[0], phaseProgressPct: 0, isCompleted: false };
}

export function advancePipelineTelemetry(
  job: ActiveTrainingJob,
  speedMult: number,
  hasMixedPrecision: boolean,
  newDate: GameDate
): {
  completed: boolean;
  phaseChangedTo?: PipelinePhaseId;
  spikeTriggered?: PipelineSpikePrompt;
} {
  const pipe = job.pipeline;
  if (!pipe) return { completed: job.daysCompleted >= job.totalDays };

  const prevPhase = pipe.currentPhase;
  const { phase, phaseProgressPct, isCompleted } = determinePhaseForDay(pipe.phasePlan, job.daysCompleted);
  pipe.currentPhase = isCompleted ? 'completed' : phase.id;
  pipe.phaseProgressPct = phaseProgressPct;

  const dayNum = Math.round(job.daysCompleted);
  const pushLog = (level: PipelineLogEntry['level'], message: string, logPhase: PipelinePhaseId = phase.id) => {
    pipe.logs.push({
      id: `log_${dayNum}_${pipe.logs.length}_${Math.floor(Math.random() * 1000)}`,
      phase: logPhase,
      day: dayNum,
      level,
      message,
    });
    if (pipe.logs.length > 60) {
      pipe.logs = pipe.logs.slice(-60);
    }
  };

  let phaseChangedTo: PipelinePhaseId | undefined;
  if (prevPhase !== pipe.currentPhase) {
    phaseChangedTo = pipe.currentPhase;
    if (prevPhase === 'data_tokenization') {
      const dataM = calculateDataCurationMetrics(pipe.config.data);
      pushLog('success', `Corpus ready: ${pipe.config.data.dedupMethod.replace('_', ' ')} removed ${dataM.tokensRemovedPct}% noise (${pipe.dataCleanlinessPct}% clean).`, 'data_tokenization');
      pushLog('info', `Pretraining started across ${job.allocatedGpus} GPUs (TP=${job.trainingHyperparams.tensorParallelism}, PP=${job.trainingHyperparams.pipelineParallelism}).`, 'pretraining');
    } else if (phase.id === 'sft') {
      if (job.currentStep < job.totalSteps) {
        job.currentStep = job.totalSteps;
      }
      const shardMilestones = [
        Math.round(job.totalSteps * 0.25),
        Math.round(job.totalSteps * 0.5),
        Math.round(job.totalSteps * 0.75),
        job.totalSteps,
      ];
      for (const ms of shardMilestones) {
        if (!job.checkpointsSaved.includes(ms)) {
          job.checkpointsSaved.push(ms);
        }
      }
      if (job.lossHistory.length < 2) {
        const cleanBonus = ((pipe.dataCleanlinessPct - 55) / 100) * 0.22;
        const endLoss = Math.max(0.96, +(1.14 - cleanBonus - pipe.lrHalvedCount * 0.04).toFixed(3));
        const midLoss = +((4.38 + endLoss) * 0.5).toFixed(3);
        job.lossHistory.push(midLoss, endLoss);
        job.perplexityHistory.push(+(Math.exp(midLoss)).toFixed(2), +(Math.exp(endLoss)).toFixed(2));
        job.currentLoss = endLoss;
        job.validationPerplexity = +(Math.exp(endLoss)).toFixed(2);
      } else {
        const cleanBonus = ((pipe.dataCleanlinessPct - 55) / 100) * 0.22;
        const endLoss = Math.min(job.currentLoss, Math.max(0.96, +(1.14 - cleanBonus - pipe.lrHalvedCount * 0.04).toFixed(3)));
        if (endLoss < job.currentLoss) {
          job.lossHistory.push(endLoss);
          job.perplexityHistory.push(+(Math.exp(endLoss)).toFixed(2));
          job.currentLoss = endLoss;
          job.validationPerplexity = +(Math.exp(endLoss)).toFixed(2);
        }
      }
      pushLog('metric', `Checkpoint shards saved (${job.checkpointsSaved.length} shards up to step-${job.totalSteps.toLocaleString()}.pt).`, 'pretraining');
      pushLog('success', `Pretraining converged at loss ${job.currentLoss} (PPL ${job.validationPerplexity}). Checkpoints archived.`, 'pretraining');
      pushLog('info', `Instruction SFT started (${pipe.config.sft.examplesK}k ${pipe.config.sft.datasetSource.replace('_', ' ')} pairs, ${pipe.config.sft.epochs} epochs).`, 'sft');
    } else if (phase.id === 'alignment') {
      pushLog('info', `Starting ${pipe.config.alignment.method.toUpperCase()} alignment (${pipe.config.alignment.preferencePairsK}k preference pairs, KL β=${pipe.config.alignment.klBeta}).`, 'alignment');
    } else if (phase.id === 'evaluation') {
      pushLog('info', `Running automated eval suite, contamination check & ${pipe.config.evalExport.exportQuant.toUpperCase()} quantization.`, 'evaluation');
    }
  }

  let spikeTriggered: PipelineSpikePrompt | undefined;

  if (phase.id === 'data_tokenization') {
    const tokProg = phaseProgressPct / 100;
    job.mfuPercent = Math.round(18 + tokProg * 16);
    job.currentLoss = 4.38;
    job.validationPerplexity = +(Math.exp(4.38)).toFixed(2);
    if (phaseProgressPct >= 50 && !pipe.logs.some((l) => l.message.includes('Tokenization'))) {
      pushLog('metric', `Tokenization shard pass 50% · fertility ${pipe.tokenizerFertility} tok/word.`, 'data_tokenization');
    }
  } else if (phase.id === 'pretraining') {
    const rawFrac = (job.daysCompleted - phase.startDay) / Math.max(1, phase.durationDays);
    const preFrac = Math.min(1, Math.max(0.08, rawFrac + (phase.durationDays <= 1 ? 0.85 : 0.05)));
    job.currentStep = Math.min(job.totalSteps, Math.max(job.currentStep, Math.round(preFrac * job.totalSteps)));

    const cleanBonus = ((pipe.dataCleanlinessPct - 55) / 100) * 0.22;
    const baseLoss = 3.30 * Math.exp(-3.1 * preFrac) + Math.max(0.92, 1.08 - cleanBonus - pipe.lrHalvedCount * 0.04);
    const noise = (Math.random() * 0.03 - 0.015);
    const targetLoss = Math.max(0.88, +(baseLoss + noise + pipe.spikePenalty * 0.06).toFixed(3));
    job.currentLoss = targetLoss;
    job.lossHistory.push(job.currentLoss);
    job.validationPerplexity = +(Math.exp(job.currentLoss)).toFixed(2);
    job.perplexityHistory.push(job.validationPerplexity);

    const peakLr = job.trainingHyperparams.learningRate * Math.pow(0.5, pipe.lrHalvedCount);
    const minLr = peakLr * 0.1;
    job.learningRateNow = +(minLr + 0.5 * (peakLr - minLr) * (1 + Math.cos(Math.PI * preFrac))).toExponential(2);
    job.mfuPercent = +(45.5 + Math.min(7, (pipe.effectiveTokenMultiplier - 0.9) * 14) + Math.random() * 2.2).toFixed(1);

    // Checkpoints during pretraining
    const milestoneSteps = [
      Math.round(job.totalSteps * 0.25),
      Math.round(job.totalSteps * 0.5),
      Math.round(job.totalSteps * 0.75),
    ];
    for (const ms of milestoneSteps) {
      if (job.currentStep >= ms && !job.checkpointsSaved.includes(ms)) {
        job.checkpointsSaved.push(ms);
        pushLog('metric', `Checkpoint shard step-${ms.toLocaleString()}.pt saved (loss ${job.currentLoss}, PPL ${job.validationPerplexity}).`, 'pretraining');
      }
    }

    // Trigger realistic mid-run gradient loss spike if unstable
    const spikeChance = hasMixedPrecision ? 0.045 : 0.14;
    if (
      !job.hadLossSpike &&
      !pipe.activeSpike &&
      preFrac > 0.28 &&
      preFrac < 0.8 &&
      speedMult > 0 &&
      Math.random() < spikeChance
    ) {
      const before = job.currentLoss;
      const after = +(before + 1.15 + Math.random() * 0.45).toFixed(3);
      job.hadLossSpike = true;
      job.currentLoss = after;
      job.lossHistory.push(after);
      job.validationPerplexity = +(Math.exp(after)).toFixed(2);
      job.perplexityHistory.push(job.validationPerplexity);
      const prompt: PipelineSpikePrompt = {
        id: `spike_${newDate.year}_${newDate.month}_${newDate.day}_${job.currentStep}`,
        step: job.currentStep,
        lossBefore: before,
        lossAfter: after,
        cause: hasMixedPrecision
          ? 'Bad micro-batch outlier in web crawl caused a sharp gradient norm jump.'
          : 'BF16/FP16 numerical overflow in attention logits (no Mixed Precision research unlocked).',
        resolved: false,
      };
      pipe.activeSpike = prompt;
      spikeTriggered = prompt;
      pushLog('warn', `Loss spike at step ${job.currentStep.toLocaleString()}: ${before} → ${after}. Awaiting recovery choice.`, 'pretraining');
    }
  } else if (phase.id === 'sft') {
    if (job.currentStep < job.totalSteps) {
      job.currentStep = job.totalSteps;
    }
    const sftFrac = Math.min(1, Math.max(0, (job.daysCompleted - phase.startDay) / Math.max(1, phase.durationDays)));
    const sftBase = 0.86 * Math.exp(-2.1 * sftFrac) + (pipe.config.sft.datasetSource === 'curated_expert' ? 0.56 : 0.72);
    const sftLoss = +(sftBase + (Math.random() * 0.025 - 0.012)).toFixed(3);
    pipe.sftLossHistory.push(sftLoss);
    job.currentLoss = sftLoss;
    job.lossHistory.push(sftLoss);
    job.validationPerplexity = +(Math.exp(sftLoss)).toFixed(2);
    job.perplexityHistory.push(job.validationPerplexity);
    job.mfuPercent = +(42 + Math.random() * 3).toFixed(1);
    const curEpoch = Math.min(pipe.config.sft.epochs, Math.max(1, Math.ceil(sftFrac * pipe.config.sft.epochs)));
    if (!pipe.logs.some((l) => l.message.includes(`SFT epoch ${curEpoch}/`))) {
      pushLog('metric', `SFT epoch ${curEpoch}/${pipe.config.sft.epochs} active · instruction loss ${sftLoss}.`, 'sft');
    }
  } else if (phase.id === 'alignment') {
    const alignFrac = Math.min(1, Math.max(0, (job.daysCompleted - phase.startDay) / Math.max(1, phase.durationDays)));
    const targetGain =
      pipe.config.alignment.method === 'grpo' ? 0.86
      : pipe.config.alignment.method === 'rlhf' ? 0.76
      : pipe.config.alignment.method === 'constitutional' ? 0.79
      : 0.68;
    const reward = +((0.12 + targetGain * (1 - Math.exp(-3.1 * alignFrac))) + (Math.random() * 0.03 - 0.015)).toFixed(3);
    const klCap = Math.min(0.18, Math.max(0.015, 0.065 / Math.max(0.04, pipe.config.alignment.klBeta * 12)));
    const kl = +(klCap * Math.min(1, alignFrac * 1.15) + (Math.random() * 0.006 - 0.002)).toFixed(4);
    pipe.currentRlReward = reward;
    pipe.currentKl = Math.max(0.005, kl);
    pipe.rlRewardHistory.push(reward);
    pipe.klHistory.push(pipe.currentKl);
    job.mfuPercent = +(39 + Math.random() * 4).toFixed(1);
    if (phaseProgressPct >= 50 && !pipe.logs.some((l) => l.message.includes('policy checkpoint'))) {
      pushLog('metric', `Mid-RL policy checkpoint · reward ${reward} · KL divergence ${pipe.currentKl}.`, 'alignment');
    }
  } else if (phase.id === 'evaluation') {
    if (!pipe.redTeamCompleted && phaseProgressPct >= 40) {
      pipe.redTeamCompleted = true;
      if (pipe.config.evalExport.runRedTeam) {
        pushLog('success', 'Red-team adversarial suite complete — safety guardrails verified.', 'evaluation');
      } else {
        pushLog('warn', 'Red-team suite skipped — residual jailbreak exposure remains.', 'evaluation');
      }
    }
    if (isCompleted) {
      pushLog('success', `Quantized to ${pipe.config.evalExport.exportQuant.toUpperCase()} and pushed to Model Vault.`, 'evaluation');
    }
  }

  return { completed: isCompleted, phaseChangedTo, spikeTriggered };
}

export function resolvePipelineSpike(
  job: ActiveTrainingJob,
  action: 'rollback_lr' | 'clip_continue'
): ActiveTrainingJob {
  if (!job.pipeline?.activeSpike) return job;
  const pipe: LlmPipelineState = {
    ...job.pipeline,
    activeSpike: null,
    logs: [...job.pipeline.logs],
  };

  let addedDays = 0;
  let nextLoss = job.currentLoss;
  let nextPlan = pipe.phasePlan;

  if (action === 'rollback_lr') {
    addedDays = 1;
    pipe.lrHalvedCount += 1;
    nextLoss = +(Math.max(0.95, job.pipeline.activeSpike.lossBefore + 0.02)).toFixed(3);
    // Shift remaining days out by 1 day so the rollback actually costs time
    nextPlan = pipe.phasePlan.map((p) => {
      if (p.id === 'pretraining') return { ...p, endDay: p.endDay + 1, durationDays: p.durationDays + 1 };
      if (p.startDay >= (pipe.phasePlan.find((x) => x.id === 'pretraining')?.endDay || 0)) {
        return { ...p, startDay: p.startDay + 1, endDay: p.endDay + 1 };
      }
      return p;
    });
    pipe.phasePlan = nextPlan;
    pipe.logs.push({
      id: `log_recover_${Date.now()}`,
      phase: 'pretraining',
      day: Math.round(job.daysCompleted),
      level: 'success',
      message: `Rolled back to last shard & halved LR. Loss stabilized at ${nextLoss} (+1 day overhead).`,
    });
  } else {
    pipe.spikePenalty += 1;
    nextLoss = +(Math.max(1.05, job.pipeline.activeSpike.lossBefore + 0.16)).toFixed(3);
    pipe.logs.push({
      id: `log_clip_${Date.now()}`,
      phase: 'pretraining',
      day: Math.round(job.daysCompleted),
      level: 'warn',
      message: `Clipped gradient norm to 1.0 and continued. Minor accuracy penalty applied.`,
    });
  }

  return {
    ...job,
    totalDays: job.totalDays + addedDays,
    currentLoss: nextLoss,
    lossHistory: [...job.lossHistory, nextLoss],
    validationPerplexity: +(Math.exp(nextLoss)).toFixed(2),
    perplexityHistory: [...job.perplexityHistory, +(Math.exp(nextLoss)).toFixed(2)],
    pipeline: pipe,
  };
}

// ============================================================================
// PIPELINE BENCHMARK MODIFIERS & FINAL EVAL REPORT
// ============================================================================

export function applyPipelineModifiersToBenchmarks(
  base: ModelBenchmarks,
  pipe: LlmPipelineState
): { benchmarks: ModelBenchmarks; report: PipelineEvaluationReport } {
  const { config } = pipe;
  const dataM = calculateDataCurationMetrics(config.data);
  const tokM = calculateTokenizerMetrics(config.tokenizer);
  const overfitRisk = getSftOverfitRisk(config.sft);
  const notes: string[] = [];

  // Data cleanliness delta (-6 to +6)
  const dataDelta = Math.round(((dataM.cleanlinessPct - 70) / 30) * 6);
  // Tokenizer fertility efficiency bonus on coding & speed
  const tokBonus = tokM.fertility <= 1.28 ? 2 : tokM.fertility <= 1.35 ? 1 : 0;

  // SFT adjustment
  let sftBonus = 0;
  let sftCode = 0;
  let sftReason = 0;
  let sftSafety = 0;
  if (config.sft.enabled) {
    sftBonus = config.sft.datasetSource === 'curated_expert' ? 3 : config.sft.datasetSource === 'synthetic_distill' ? 2 : 0;
    sftCode = Math.round((config.sft.taskMix.code / 100) * 6);
    sftReason = Math.round((config.sft.taskMix.reasoningCot / 100) * 7);
    sftSafety = Math.round((config.sft.taskMix.safetyRefusal / 100) * 8);
    if (overfitRisk === 'high') {
      sftBonus -= 4;
      notes.push('SFT overfitting lowered generalization across held-out evals.');
    }
  } else {
    sftBonus = -5;
    notes.push('Skipped SFT: raw base model struggles with chat instructions.');
  }

  // Alignment bonuses
  const align = config.alignment.method;
  const pairsScale = Math.min(1.25, config.alignment.preferencePairsK / 120);
  const alignReason = align === 'grpo' ? Math.round(5 * pairsScale) : align === 'rlhf' ? 2 : 0;
  const alignSafety =
    align === 'constitutional' ? 10
    : align === 'rlhf' ? 6
    : align === 'dpo' ? 3
    : align === 'none' ? -10
    : 2;
  const alignMmlu = align === 'grpo' ? 2 : align === 'constitutional' ? 1 : 0;
  const alignWrite = align === 'rlhf' ? 3 : align === 'constitutional' ? 2 : align === 'none' ? -6 : 1;

  if (align === 'grpo' && config.tokenizer.specialTokens.thinkingTags) {
    notes.push('<think> tokens + GRPO unlocked emergent chain-of-thought reasoning.');
  }
  if (align === 'constitutional') {
    notes.push('Constitutional AI self-critique dramatically strengthened safety.');
  }

  // Contamination & spike effects
  const spikeHit = pipe.spikePenalty * 3;
  if (spikeHit > 0) notes.push('Unreverted gradient spike left minor benchmark noise.');

  const contaminationFlagged =
    !config.data.decontamination &&
    config.evalExport.runContaminationAudit &&
    dataM.contaminationRiskPct >= 60;

  if (contaminationFlagged) {
    notes.push('Contamination audit flagged overlap with MMLU / HumanEval test sets.');
  }

  // Quantization accuracy & speed
  const quantAccDelta =
    config.evalExport.exportQuant === 'gguf_q4' ? -2
    : config.evalExport.exportQuant === 'int4_awq' ? -1
    : 0;
  const quantSpeed =
    config.evalExport.exportQuant === 'gguf_q4' ? 1.52
    : config.evalExport.exportQuant === 'int4_awq' ? 1.38
    : config.evalExport.exportQuant === 'int8' ? 1.24
    : config.evalExport.exportQuant === 'fp8' ? 1.18
    : 1.0;
  const kvSpeed = config.evalExport.kvCacheQuant === 'fp8' ? 1.14 : 1.0;
  const specSpeed = config.evalExport.speculativeDecoding ? 1.32 : 1.0;
  const tokSpeed = 1 + tokM.speedupPct / 100;

  const redTeamPassRate = Math.min(
    99,
    Math.max(
      42,
      Math.round(
        58 +
          alignSafety * 2.2 +
          sftSafety * 1.4 +
          (config.data.piiScrubbing ? 6 : -5) +
          (config.evalExport.runRedTeam ? 8 : -8)
      )
    )
  );
  const redTeamPassed = redTeamPassRate >= 74;

  const mmlu = Math.min(99, Math.max(20, base.mmlu + dataDelta + sftBonus + alignMmlu + quantAccDelta - spikeHit));
  const coding = Math.min(99, Math.max(14, base.coding + dataDelta + tokBonus + sftCode + (config.tokenizer.specialTokens.fillInMiddle ? 2 : 0) + quantAccDelta - spikeHit));
  const reasoning = Math.min(99, Math.max(15, base.reasoning + dataDelta + sftReason + alignReason + (config.tokenizer.specialTokens.thinkingTags ? 2 : 0) + quantAccDelta - spikeHit));
  const writing = Math.min(99, Math.max(20, base.writing + Math.round(dataDelta * 0.6) + sftBonus + alignWrite));
  const safety = Math.min(99, Math.max(18, base.safety + alignSafety + sftSafety + (config.data.piiScrubbing ? 4 : -6) + (config.evalExport.runRedTeam ? 4 : -5)));
  const gpqaDiamond = Math.min(96, Math.max(10, Math.round(reasoning * 0.72 + (align === 'grpo' ? 7 : 0) + (dataM.cleanlinessPct >= 85 ? 4 : 0))));
  const overallScore = Math.min(99, Math.round(mmlu * 0.25 + coding * 0.25 + reasoning * 0.25 + writing * 0.15 + safety * 0.1));
  const arenaElo = Math.round(base.arenaElo + (overallScore - base.overallScore) * 4.2 + (align === 'rlhf' || align === 'grpo' ? 12 : 0));
  const latencyTokensSec = Math.max(14, Math.round(base.latencyTokensSec * quantSpeed * kvSpeed * specSpeed * Math.min(1.25, tokSpeed)));

  return {
    benchmarks: {
      mmlu,
      coding,
      reasoning,
      writing,
      safety,
      gpqaDiamond,
      arenaElo,
      latencyTokensSec,
      overallScore,
    },
    report: {
      mmlu,
      coding,
      reasoning,
      safety,
      gpqaDiamond,
      contaminationRiskPct: dataM.contaminationRiskPct,
      contaminationFlagged,
      redTeamPassed,
      redTeamPassRatePct: redTeamPassRate,
      overfitDetected: overfitRisk === 'high',
      tokenizerFertility: tokM.fertility,
      dataCleanlinessPct: dataM.cleanlinessPct,
      notes,
    },
  };
}

export function buildPipelineLineageSummary(pipe: LlmPipelineState): PipelineLineageSummary {
  const tokM = calculateTokenizerMetrics(pipe.config.tokenizer);
  const quantLabelMap: Record<ExportQuantFormat, string> = {
    bf16: 'BF16',
    fp8: 'FP8',
    int8: 'INT8',
    int4_awq: 'INT4 AWQ',
    gguf_q4: 'GGUF Q4',
  };
  return {
    tokenizerLabel: tokM.label,
    cleanlinessPct: pipe.dataCleanlinessPct,
    sftLabel: pipe.config.sft.enabled
      ? `SFT ${pipe.config.sft.method === 'full' ? 'Full' : pipe.config.sft.method.toUpperCase()}`
      : 'No SFT',
    alignmentLabel: pipe.config.alignment.method === 'none' ? 'Base' : pipe.config.alignment.method.toUpperCase(),
    quantLabel: quantLabelMap[pipe.config.evalExport.exportQuant] || 'BF16',
    contaminationFlagged: !!pipe.evalReport?.contaminationFlagged,
    redTeamPassed: pipe.evalReport ? pipe.evalReport.redTeamPassed : true,
  };
}

export function normalizeTaskMix(mix: SftConfig['taskMix']): SftConfig['taskMix'] {
  const sum = mix.chat + mix.code + mix.reasoningCot + mix.toolUse + mix.safetyRefusal;
  if (sum <= 0) return { chat: 30, code: 25, reasoningCot: 25, toolUse: 12, safetyRefusal: 8 };
  const chat = Math.round((mix.chat / sum) * 100);
  const code = Math.round((mix.code / sum) * 100);
  const reasoningCot = Math.round((mix.reasoningCot / sum) * 100);
  const toolUse = Math.round((mix.toolUse / sum) * 100);
  const safetyRefusal = Math.max(0, 100 - chat - code - reasoningCot - toolUse);
  return { chat, code, reasoningCot, toolUse, safetyRefusal };
}

export function syncLegacyHyperparamsFromPipeline(
  base: TrainingHyperparameters,
  config: LlmPipelineConfig
): TrainingHyperparameters {
  const mappedAlign: TrainingHyperparameters['alignmentMethod'] =
    config.alignment.method === 'constitutional' ? 'rlhf' : config.alignment.method;
  const mappedQuant: TrainingHyperparameters['exportQuant'] =
    config.evalExport.exportQuant === 'gguf_q4' ? 'int4_awq'
    : config.evalExport.exportQuant === 'int8' ? 'fp8'
    : config.evalExport.exportQuant;

  return {
    ...base,
    alignmentMethod: mappedAlign,
    sftFocus: config.sft.focus,
    loraRank: config.sft.enabled ? config.sft.method : undefined,
    exportQuant: mappedQuant,
    speculativeDecoding: config.evalExport.speculativeDecoding,
  };
}

export function previewPipelineBenchmarks(
  paramsB: number,
  tokensB: number,
  architecture: ModelArchitecture,
  blend: DatasetBlend,
  hyperparams: TrainingHyperparameters,
  config: LlmPipelineConfig,
  researchCount: number,
  activeParamsB?: number
): { overall: number; reasoning: number; coding: number; safety: number; tokPerSec: number } {
  const safeBlend = normalizeDatasetBlend(blend);
  const effParams =
    activeParamsB && activeParamsB > 0
      ? validateActiveParameters(paramsB, architecture, activeParamsB)
      : paramsB;
  const baseScale = Math.log10(Math.max(effParams, 0.2) * 10 + 1) * 16.5;
  const tokRatio = Math.min(1.25, Math.max(0.55, tokensB / Math.max(1, effParams * 18)));
  const dataM = calculateDataCurationMetrics(config.data);
  const tokM = calculateTokenizerMetrics(config.tokenizer);
  const archMult = architecture === 'reasoning_cot' ? 1.15 : architecture === 'moe' ? 1.1 : 1.0;

  const base = Math.min(86, baseScale * tokRatio * archMult + Math.min(12, researchCount * 1.6));
  const dataBoost = ((dataM.cleanlinessPct - 65) / 35) * 6;
  const sftBoost = config.sft.enabled ? (config.sft.datasetSource === 'curated_expert' ? 4 : 2) : -4;
  const alignReason = config.alignment.method === 'grpo' ? 9 : config.alignment.method === 'rlhf' ? 4 : config.alignment.method === 'dpo' ? 3 : 0;
  const alignSafety = config.alignment.method === 'constitutional' ? 18 : config.alignment.method === 'rlhf' ? 14 : config.alignment.method === 'dpo' ? 10 : -8;

  const coding = Math.min(99, Math.max(18, Math.round(base * 0.9 + (safeBlend.codePct / 100) * 14 + dataBoost + sftBoost + (config.tokenizer.specialTokens.fillInMiddle ? 2 : 0))));
  const reasoning = Math.min(99, Math.max(18, Math.round(base * 0.88 + (safeBlend.mathPct / 100) * 16 + dataBoost + sftBoost + alignReason + (config.tokenizer.specialTokens.thinkingTags ? 2 : 0))));
  const safety = Math.min(99, Math.max(20, Math.round(58 + alignSafety + (config.data.piiScrubbing ? 6 : -6) + (config.evalExport.runRedTeam ? 6 : -4))));
  const overall = Math.min(99, Math.max(20, Math.round(base * 0.45 + coding * 0.22 + reasoning * 0.23 + safety * 0.1)));

  const qSpeed = config.evalExport.exportQuant === 'gguf_q4' ? 1.5 : config.evalExport.exportQuant === 'int4_awq' ? 1.38 : config.evalExport.exportQuant === 'fp8' ? 1.18 : 1.0;
  const sSpeed = config.evalExport.speculativeDecoding ? 1.32 : 1.0;
  const tokPerSec = Math.max(16, Math.round(((architecture === 'moe' ? 115 : 68) * qSpeed * sSpeed * (1 + tokM.speedupPct / 100)) / Math.pow(Math.max(0.5, effParams), 0.34)));

  return { overall, reasoning, coding, safety, tokPerSec };
}
