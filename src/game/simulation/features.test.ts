import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isLeapYear,
  getDaysInMonth,
  normalizeDatasetBlend,
  validateActiveParameters,
  createBlackoutIncident,
  stepBlackoutIncident,
  createFieldOp,
  evaluateFieldOp,
  GAUNTLET_STRATEGIES,
  calculateEloDelta,
  evaluateKeynoteDemo,
  runBreakthroughExperiment,
  createDynamicIndustryEvent,
  getGpuCatalogPriceMultiplier,
  getMarketPressureMultiplier,
  toDayStamp,
} from './features';
import {
  calculateBenchmarkScores,
  calculateProductEconomics,
  calculateUpdatedBrandAwareness,
  estimateTrainingDays,
  evaluateArenaDuel,
} from './rules';
import { createInitialState, advanceDate, tickSimulation } from './engine';
import { normalizeGameState } from './storage';
import { AIProduct, TrainedModel } from './types';

function makeModel(overrides?: Partial<TrainedModel>): TrainedModel {
  return {
    id: 'm_test',
    name: 'TestCore-70B',
    version: '1.0',
    architecture: 'moe',
    parametersBillion: 70,
    activeParametersBillion: 14,
    contextLengthTokens: 65536,
    trainedTokensBillion: 1200,
    layers: 64,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'FP8',
    datasetBlend: { webPct: 40, codePct: 25, mathPct: 20, arxivPct: 10, syntheticPct: 5 },
    trainingHyperparams: {
      optimizer: 'AdamW',
      learningRate: 0.0003,
      warmupSteps: 1000,
      weightDecay: 0.1,
      gradClipNorm: 1.0,
      globalBatchTokens: 2000000,
      tensorParallelism: 4,
      pipelineParallelism: 2,
      precision: 'FP8',
      activation: 'SwiGLU',
    },
    benchmarks: {
      mmlu: 80,
      coding: 82,
      reasoning: 79,
      writing: 78,
      safety: 81,
      gpqaDiamond: 62,
      arenaElo: 1280,
      latencyTokensSec: 95,
      overallScore: 80,
    },
    trainingCost: 50000,
    createdDate: { year: 2026, month: 3, day: 1 },
    isProprietary: true,
    isOpenWeights: false,
    hasAgentHarness: true,
    ...overrides,
  };
}

test('AT-09 & AT-10: leap year calendar and invalid save date clamping', () => {
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2026), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(getDaysInMonth(2024, 2), 29);
  assert.equal(getDaysInMonth(2026, 2), 28);

  const feb28Leap = advanceDate({ year: 2024, month: 2, day: 28 });
  assert.deepEqual(feb28Leap.newDate, { year: 2024, month: 2, day: 29 });
  assert.equal(feb28Leap.isNewMonth, false);

  const normalized = normalizeGameState({
    currentDate: { year: 2026, month: 2, day: 31 },
    products: [{ id: 'p_old', name: 'Legacy App', category: 'chatbot', modelId: 'm_1' }],
    crabMissions: Array.from({ length: 10 }, (_, i) => ({
      id: `c_${i}`,
      type: 'bug_bounty',
      title: 'Test',
      description: '',
      modelId: 'm_1',
      modelName: 'M1',
      totalDays: 3,
      daysRemaining: 0,
      cashReward: 1000,
      repReward: 1,
      benchmarkBoost: 1,
      status: 'completed',
      startedDate: { year: 2026, month: 1, day: 1 },
    })),
  });
  assert.ok(normalized);
  assert.equal(normalized.currentDate.day, 28, 'AT-09: invalid Feb 31 clamped to Feb 28');
  assert.equal(normalized.crabMissions?.length, 10, 'AT-08: all unclaimed crab missions preserved');
  assert.deepEqual(normalized.products[0].enabledFeatures, [], 'AT-22: missing enabledFeatures migrated');

  const healedPaused = normalizeGameState({ currentDate: { year: 2026, month: 3, day: 15 }, isPaused: true, speed: 1 });
  assert.ok(healedPaused);
  assert.equal(healedPaused.isPaused, false, 'Orphan isPaused without active modal is cleared on load');

  const ticked = tickSimulation(healedPaused);
  assert.notDeepEqual(ticked.currentDate, healedPaused.currentDate, 'Simulation clock advances calendar date on tick');
});

test('AT-12 & AT-13: extreme pricing kills demand & API volume matches cost basis', () => {
  const model = makeModel();
  const overpriced: AIProduct = {
    id: 'p_exp',
    name: 'Overpriced AI',
    category: 'chatbot',
    modelId: model.id,
    releaseDate: { year: 2026, month: 1, day: 1 },
    monetizationChannel: 'hybrid',
    monthlySubscriptionPrice: 500,
    apiPricePerMillionTokens: 100,
    enterprisePriceMonthly: 500000,
    enterpriseContracts: 0,
    activeSubscribers: 0,
    monthlyApiTokensMillion: 0,
    enabledFeatures: [],
    monthlyRevenue: 0,
    monthlyServerCost: 0,
    userRating: 4.0,
    reputationImpact: 0,
  };
  const econ = calculateProductEconomics(overpriced, model, 80);
  assert.equal(econ.subscribers, 0, 'Extreme sub price must yield 0 target demand');
  assert.equal(econ.monthlyGrossAdditions, 0, 'Extreme sub price must yield 0 gross additions');
  assert.equal(econ.tokensMillion, 0, 'Extreme API price must yield 0 token volume');
  assert.equal(econ.enterpriseContractsTarget, 0, 'Extreme enterprise price must yield 0 target deals');
});

test('AT-16: active training pauses instead of completing when GPUs are removed', () => {
  const state = createInitialState('sandbox');
  state.hardwareInventory = [];
  state.customAsics = [];
  state.speed = 1;
  state.isPaused = false;
  state.activeTrainingJob = {
    id: 'job_no_gpu',
    modelName: 'GhostModel',
    architecture: 'transformer_dense',
    parametersBillion: 7,
    contextLengthTokens: 4096,
    tokensBillion: 100,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    datasetBlend: { webPct: 50, codePct: 20, mathPct: 15, arxivPct: 10, syntheticPct: 5 },
    trainingHyperparams: makeModel().trainingHyperparams,
    allocatedGpus: 2,
    cloudBurstGpus: 0,
    totalCost: 5000,
    daysCompleted: 0,
    totalDays: 2,
    currentStep: 0,
    totalSteps: 1000,
    currentLoss: 4.2,
    lossHistory: [4.2],
    validationPerplexity: 66,
    perplexityHistory: [66],
    learningRateNow: 0.0003,
    clusterTokensPerSec: 1000,
    mfuPercent: 45,
    checkpointsSaved: [],
    hadLossSpike: false,
    status: 'training',
  };
  const d1 = tickSimulation(state);
  const d2 = tickSimulation(d1);
  assert.equal(d2.trainedModels.length, 0, 'Model must not finish training with 0 GPUs');
  assert.equal(d2.activeTrainingJob?.currentStep, 0, 'Training steps must stall at 0 GPUs');
});

test('AT-17: marketing slider wiggle does not mint free brand awareness', () => {
  let awareness = 10;
  for (let i = 0; i < 5; i++) {
    awareness = calculateUpdatedBrandAwareness(awareness, 0, 1500);
    awareness = calculateUpdatedBrandAwareness(awareness, 1500, 3000);
    awareness = calculateUpdatedBrandAwareness(awareness, 3000, 0);
  }
  assert.equal(awareness, 10);
});

test('AT-18 & AT-23: dataset blend normalization, arXiv scoring, and sparse active param floor', () => {
  const hp = makeModel().trainingHyperparams;
  const b100 = calculateBenchmarkScores(7, 140, 'transformer_dense', { webPct: 50, codePct: 20, mathPct: 15, arxivPct: 10, syntheticPct: 5 }, hp, [], 1);
  const b500 = calculateBenchmarkScores(7, 140, 'transformer_dense', { webPct: 250, codePct: 100, mathPct: 75, arxivPct: 50, syntheticPct: 25 }, hp, [], 1);
  assert.deepEqual(b100, b500, 'AT-18: scaled 500% blend must normalize identically to 100%');

  const noArxiv = calculateBenchmarkScores(7, 140, 'transformer_dense', { webPct: 50, codePct: 20, mathPct: 20, arxivPct: 0, syntheticPct: 10 }, hp, [], 1);
  const withArxiv = calculateBenchmarkScores(7, 140, 'transformer_dense', { webPct: 20, codePct: 20, mathPct: 20, arxivPct: 30, syntheticPct: 10 }, hp, [], 1);
  assert.ok(withArxiv.gpqaDiamond > noArxiv.gpqaDiamond, 'AT-18: arXiv mix must lift GPQA Diamond');

  const clamped = validateActiveParameters(2000, 'moe', 0.5);
  assert.ok(clamped >= 240, 'AT-23: 2000B MoE active params must enforce >= 12% floor');
  const days = estimateTrainingDays(2000, 140, 2, 312, 'FP8', 0.5, 'moe');
  assert.ok(days > 1000, 'AT-23: 2000B MoE training days cannot exploit 0.5B compute shortcut');
});

test('AT-06 & AT-19: Arena anti-farm Elo & accrued feature maintenance billing', () => {
  const state = createInitialState('sandbox');
  const model = makeModel();
  const rival = state.competitors[0];
  const first = evaluateArenaDuel(model, rival, state.currentDate, 'tool_mastery', { mode: 'ranked', isRepeatMatch: false });
  const repeat = evaluateArenaDuel(model, rival, state.currentDate, 'tool_mastery', { mode: 'ranked', isRepeatMatch: true });
  const exhib = evaluateArenaDuel(model, rival, state.currentDate, 'tool_mastery', { mode: 'exhibition' });

  assert.equal(exhib.eloDelta, 0);
  assert.equal(exhib.reputationDelta, 0);
  assert.equal(repeat.reputationDelta, 0);
  assert.ok(first.rounds.length === 5);
  assert.ok(calculateEloDelta(1500, 1000, 1) < calculateEloDelta(1000, 1500, 1));
  assert.ok(Object.keys(GAUNTLET_STRATEGIES).length === 5);
});

test('Feature 1–6 simulation helpers produce deterministic, valid, bounded state transitions', () => {
  const state = createInitialState('sandbox', {
    sandboxConfig: { startingYear: 2026, startingCash: 500000, startingTier: 4, difficulty: 'standard' },
  });
  const model = makeModel();
  state.trainedModels.push(model);

  // 1. Blackout Protocol
  state.coolingTier = 'airflow';
  let blk = createBlackoutIncident(state, 42);
  assert.equal(blk.status, 'active');
  blk = stepBlackoutIncident(blk, { type: 'emergency_cooling' });
  assert.equal(blk.emergencyCoolingActive, true);
  assert.ok(blk.emergencyCostAccrued > 0);
  blk = stepBlackoutIncident(blk, { type: 'pause_training', rackId: 'rack_a02' });
  blk = stepBlackoutIncident(blk, { type: 'set_power_eco' });
  assert.ok(['active', 'stabilized', 'failed'].includes(blk.status));

  // 2. Crab Field Ops
  let op = createFieldOp('bug_bounty', model, state.currentDate, 1);
  op.inspectedIds = op.evidence.filter((e) => e.isRelevant).map((e) => e.id);
  op.selectedOptionId = op.options.find((o) => o.correctness === 'optimal')!.id;
  op = evaluateFieldOp(op);
  assert.equal(op.testPassed, true);
  assert.ok(op.cashReward > 0);

  // 4. Keynote Demo Disaster
  const prod: AIProduct = {
    id: 'p_k1',
    name: 'Nova Studio',
    category: 'coding_assistant',
    modelId: model.id,
    releaseDate: state.currentDate,
    monthlySubscriptionPrice: 25,
    apiPricePerMillionTokens: 2.5,
    activeSubscribers: 0,
    monthlyApiTokensMillion: 0,
    enabledFeatures: [],
    monthlyRevenue: 0,
    monthlyServerCost: 0,
    userRating: 4,
    reputationImpact: 0,
  };
  const goodDemo = evaluateKeynoteDemo(prod, model, 'coding_benchmark', 'burst', state.currentDate, 'launch_1');
  assert.equal(goodDemo.succeeded, true);
  const weakModel = makeModel({ hasAgentHarness: false, benchmarks: { ...model.benchmarks, overallScore: 30, coding: 25 } });
  const badDemo = evaluateKeynoteDemo(prod, weakModel, 'autonomous_agent', 'standard', state.currentDate, 'launch_2');
  assert.equal(badDemo.succeeded, false);

  // 5. Breakthrough Experiments
  const exp = runBreakthroughExperiment(model, 'reasoning_sft', { webPct: 20, codePct: 20, mathPct: 30, arxivPct: 20, syntheticPct: 10 }, 3, [], state.currentDate, 99);
  assert.ok(exp.delta >= 0);
  const sum = Object.values(exp.datasetBlend).reduce((a, b) => a + b, 0);
  assert.equal(sum, 100);

  // 6. Dynamic Industry Events
  const evt = createDynamicIndustryEvent(state, 'gpu_supply_crisis');
  assert.equal(evt.choices.length, 2);
  state.gpuPriceMultiplier = 1.22;
  state.gpuPriceMultiplierUntilDayStamp = toDayStamp(state.currentDate) + 30;
  assert.equal(getGpuCatalogPriceMultiplier(state), 1.22);
  assert.equal(getMarketPressureMultiplier(state), 1.0);
  assert.deepEqual(normalizeDatasetBlend({ webPct: 0, codePct: 0, mathPct: 0, arxivPct: 0, syntheticPct: 0 }), {
    webPct: 45,
    codePct: 20,
    mathPct: 15,
    arxivPct: 10,
    syntheticPct: 10,
  });
});
