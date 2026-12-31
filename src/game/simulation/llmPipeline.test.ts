import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advancePipelineTelemetry,
  applyPipelineModifiersToBenchmarks,
  buildPipelineLineageSummary,
  calculateDataCurationMetrics,
  calculatePipelinePlan,
  calculateTokenizerMetrics,
  createDefaultPipelineConfig,
  createInitialPipelineState,
  resolvePipelineSpike,
} from './llmPipeline';
import { createInitialState, tickSimulation } from './engine';
import type { ActiveTrainingJob } from './types';

test('data curation metrics reward dedup, quality filtering, and flag skipped decontamination', () => {
  const dirty = calculateDataCurationMetrics({
    dedupMethod: 'none',
    qualityFilter: 'none',
    piiScrubbing: false,
    decontamination: false,
    syntheticRewriting: false,
  });
  const clean = calculateDataCurationMetrics({
    dedupMethod: 'semantic_dedup',
    qualityFilter: 'llm_judge',
    piiScrubbing: true,
    decontamination: true,
    syntheticRewriting: true,
  });

  assert.ok(clean.cleanlinessPct > dirty.cleanlinessPct + 35);
  assert.ok(dirty.contaminationRiskPct >= 60);
  assert.ok(clean.contaminationRiskPct <= 10);
  assert.ok(dirty.notes.some((n) => n.toLowerCase().includes('decontamination')));
});

test('tokenizer fertility drops with larger vocabulary and byte-BPE', () => {
  const small = calculateTokenizerMetrics({
    algorithm: 'bpe',
    vocabSize: 32000,
    specialTokens: { chatMl: true, thinkingTags: false, toolCalling: false, fillInMiddle: false },
  });
  const large = calculateTokenizerMetrics({
    algorithm: 'byte_bpe',
    vocabSize: 256000,
    specialTokens: { chatMl: true, thinkingTags: true, toolCalling: true, fillInMiddle: true },
  });

  assert.ok(large.fertility < small.fertility);
  assert.ok(large.speedupPct > small.speedupPct);
  assert.equal(large.specialTokenCount, 4);
  assert.equal(large.label, 'Byte-BPE 256k');
});

test('pipeline plan sequences all real-life phases and scales days/cost', () => {
  const cfg = createDefaultPipelineConfig();
  const plan = calculatePipelinePlan(8, 2500, cfg, 7);
  const ids = plan.phasePlan.map((p) => p.id);

  assert.deepEqual(ids, ['data_tokenization', 'pretraining', 'sft', 'alignment', 'evaluation']);
  assert.equal(plan.totalDays, plan.phasePlan[plan.phasePlan.length - 1].endDay);
  assert.ok(plan.totalCost > 2500);
});

test('pipeline execution transitions through all 5 phases and completes into Vault with lineage', () => {
  const state = createInitialState('sandbox', {
    sandboxConfig: {
      startingYear: 2024,
      startingCash: 5000000,
      startingTier: 3,
      infiniteCash: true,
    },
  });
  state.hardwareInventory = [{ hardwareId: 'gpu_h100', quantityOwned: 16, quantityRented: 0 }];

  const cfg = createDefaultPipelineConfig();
  cfg.alignment.method = 'grpo';
  cfg.evalExport.exportQuant = 'fp8';
  const pipeState = createInitialPipelineState(cfg, 4, 2000, 7);

  const job: ActiveTrainingJob = {
    id: 'job_pipe_test',
    modelName: 'Pipeline-Test-7B',
    architecture: 'reasoning_cot',
    parametersBillion: 7,
    activeParametersBillion: 7,
    contextLengthTokens: 32768,
    tokensBillion: 140,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    datasetBlend: { webPct: 45, codePct: 25, mathPct: 20, arxivPct: 5, syntheticPct: 5 },
    trainingHyperparams: {
      optimizer: 'AdamW',
      learningRate: 0.0003,
      warmupSteps: 1000,
      weightDecay: 0.1,
      gradClipNorm: 1.0,
      globalBatchTokens: 2000000,
      tensorParallelism: 8,
      pipelineParallelism: 2,
      precision: 'BF16',
      activation: 'SwiGLU',
      alignmentMethod: 'grpo',
    },
    allocatedGpus: 16,
    totalDays: pipeState.phasePlan[pipeState.phasePlan.length - 1].endDay,
    daysCompleted: 0,
    totalCost: 12000,
    currentStep: 0,
    totalSteps: 10000,
    currentLoss: 4.38,
    lossHistory: [4.38],
    validationPerplexity: 79.8,
    perplexityHistory: [79.8],
    learningRateNow: 0.0003,
    clusterTokensPerSec: 12000,
    mfuPercent: 25,
    checkpointsSaved: [],
    hadLossSpike: false,
    status: 'training',
    pipeline: pipeState,
  };

  state.activeTrainingJob = job;

  const seenPhases = new Set<string>([job.pipeline!.currentPhase]);
  let sim = state;
  for (let i = 0; i < 60 && sim.activeTrainingJob; i++) {
    if (sim.isPaused) {
      sim = { ...sim, isPaused: false, activeEventModal: null, pendingHeadline: null, activeCrisis: null, activeOfficeChaos: null, activeRivalShowdown: null };
    }
    sim = tickSimulation(sim);
    if (sim.activeTrainingJob?.pipeline) {
      seenPhases.add(sim.activeTrainingJob.pipeline.currentPhase);
      if (sim.activeTrainingJob.pipeline.activeSpike) {
        sim.activeTrainingJob = resolvePipelineSpike(sim.activeTrainingJob, 'rollback_lr');
      }
    }
  }

  assert.equal(sim.activeTrainingJob, null, 'Pipeline job should complete and clear');
  assert.ok(seenPhases.has('data_tokenization'));
  assert.ok(seenPhases.has('pretraining'));
  assert.ok(seenPhases.has('sft'));
  assert.ok(seenPhases.has('alignment'));
  assert.ok(seenPhases.has('evaluation'));

  const model = sim.trainedModels.find((m) => m.name === 'Pipeline-Test-7B');
  assert.ok(model, 'Completed model should be stored in Vault');
  assert.ok(model.pipelineLineage, 'Model should retain pipeline lineage summary');
  assert.equal(model.pipelineLineage.alignmentLabel, 'GRPO');
  assert.equal(model.pipelineLineage.quantLabel, 'FP8');
  assert.ok(model.evalReport, 'Model should retain evaluation report');
});

test('spike recovery rollback adds 1 day, lowers loss, and clears spike prompt', () => {
  const cfg = createDefaultPipelineConfig();
  const pipe = createInitialPipelineState(cfg, 6, 3000, 7);
  pipe.activeSpike = {
    id: 'spike_1',
    step: 4500,
    lossBefore: 1.85,
    lossAfter: 3.25,
    cause: 'Test spike',
    resolved: false,
  };
  const job: ActiveTrainingJob = {
    id: 'j1',
    modelName: 'Spike-Test',
    architecture: 'transformer_dense',
    parametersBillion: 7,
    contextLengthTokens: 8192,
    tokensBillion: 140,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    datasetBlend: { webPct: 50, codePct: 20, mathPct: 15, arxivPct: 10, syntheticPct: 5 },
    trainingHyperparams: {
      optimizer: 'AdamW',
      learningRate: 0.0003,
      warmupSteps: 1000,
      weightDecay: 0.1,
      gradClipNorm: 1.0,
      globalBatchTokens: 2000000,
      tensorParallelism: 1,
      pipelineParallelism: 1,
      precision: 'BF16',
      activation: 'SwiGLU',
    },
    allocatedGpus: 8,
    totalDays: pipe.phasePlan[pipe.phasePlan.length - 1].endDay,
    daysCompleted: 4,
    totalCost: 5000,
    currentStep: 4500,
    totalSteps: 10000,
    currentLoss: 3.25,
    lossHistory: [4.38, 1.85, 3.25],
    validationPerplexity: 25.8,
    perplexityHistory: [79.8, 6.3, 25.8],
    learningRateNow: 0.0002,
    clusterTokensPerSec: 8000,
    mfuPercent: 46,
    checkpointsSaved: [2500],
    hadLossSpike: true,
    status: 'training',
    pipeline: pipe,
  };

  const recovered = resolvePipelineSpike(job, 'rollback_lr');
  assert.equal(recovered.totalDays, job.totalDays + 1);
  assert.equal(recovered.pipeline?.activeSpike, null);
  assert.equal(recovered.pipeline?.lrHalvedCount, 1);
  assert.ok(recovered.currentLoss < 2.0);
});

test('GRPO + Constitutional + contamination modifiers apply accurately to final benchmarks', () => {
  const baseBench = {
    mmlu: 65,
    coding: 60,
    reasoning: 58,
    writing: 62,
    safety: 60,
    gpqaDiamond: 42,
    arenaElo: 1180,
    latencyTokensSec: 50,
    overallScore: 61,
  };

  const grpoCfg = createDefaultPipelineConfig();
  grpoCfg.alignment.method = 'grpo';
  grpoCfg.evalExport.exportQuant = 'int4_awq';
  grpoCfg.evalExport.speculativeDecoding = true;
  const grpoPipe = createInitialPipelineState(grpoCfg, 4, 2000, 7);
  const grpoRes = applyPipelineModifiersToBenchmarks(baseBench, grpoPipe);

  const constCfg = createDefaultPipelineConfig();
  constCfg.alignment.method = 'constitutional';
  constCfg.data.decontamination = false;
  const constPipe = createInitialPipelineState(constCfg, 4, 2000, 7);
  const constRes = applyPipelineModifiersToBenchmarks(baseBench, constPipe);

  assert.ok(grpoRes.benchmarks.reasoning > baseBench.reasoning);
  assert.ok(grpoRes.benchmarks.latencyTokensSec > baseBench.latencyTokensSec * 1.5);
  assert.ok(constRes.benchmarks.safety > grpoRes.benchmarks.safety);
  assert.equal(constRes.report.contaminationFlagged, true);

  const lineage = buildPipelineLineageSummary({ ...grpoPipe, evalReport: grpoRes.report });
  assert.equal(lineage.quantLabel, 'INT4 AWQ');
  assert.equal(lineage.alignmentLabel, 'GRPO');
});

test('advancePipelineTelemetry records mid-run logs cleanly without throwing', () => {
  const cfg = createDefaultPipelineConfig();
  const pipe = createInitialPipelineState(cfg, 4, 2000, 7);
  const job: ActiveTrainingJob = {
    id: 'j2',
    modelName: 'Log-Test',
    architecture: 'transformer_dense',
    parametersBillion: 7,
    contextLengthTokens: 8192,
    tokensBillion: 100,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    datasetBlend: { webPct: 50, codePct: 20, mathPct: 15, arxivPct: 10, syntheticPct: 5 },
    trainingHyperparams: {
      optimizer: 'AdamW',
      learningRate: 0.0003,
      warmupSteps: 1000,
      weightDecay: 0.1,
      gradClipNorm: 1.0,
      globalBatchTokens: 2000000,
      tensorParallelism: 1,
      pipelineParallelism: 1,
      precision: 'BF16',
      activation: 'SwiGLU',
    },
    allocatedGpus: 8,
    totalDays: pipe.phasePlan[pipe.phasePlan.length - 1].endDay,
    daysCompleted: pipe.phasePlan[0].endDay,
    totalCost: 4000,
    currentStep: 0,
    totalSteps: 10000,
    currentLoss: 4.38,
    lossHistory: [4.38],
    validationPerplexity: 79.8,
    perplexityHistory: [79.8],
    learningRateNow: 0.0003,
    clusterTokensPerSec: 8000,
    mfuPercent: 25,
    checkpointsSaved: [],
    hadLossSpike: false,
    status: 'training',
    pipeline: pipe,
  };

  const res = advancePipelineTelemetry(job, 1, true, { year: 2024, month: 1, day: 5 });
  assert.equal(res.phaseChangedTo, 'pretraining');
  assert.ok(job.pipeline!.logs.length >= 3);
});
