import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAvailableCompute,
  estimateTrainingDays,
  calculateBenchmarkScores,
  calculateProductEconomics,
} from './rules';
import { GPU_CATALOG } from './constants';
import { OwnedHardware, AIProduct, TrainedModel } from './types';

test('calculateAvailableCompute computes total GPUs, TFLOPs and monthly costs', () => {
  const inventory: OwnedHardware[] = [
    { hardwareId: 'gpu_v100', quantityOwned: 4, quantityRented: 2 },
    { hardwareId: 'gpu_a100', quantityOwned: 0, quantityRented: 4 },
  ];

  const result = calculateAvailableCompute(inventory, GPU_CATALOG);
  // Total GPUs = (4+2) + (0+4) = 10
  assert.equal(result.totalGpus, 10);
  // TFlops = 6 * 130 + 4 * 312 = 780 + 1248 = 2028
  assert.equal(result.totalTFlops, 2028);
  // Monthly rent = 2 * 380 + 4 * 850 = 760 + 3400 = 4160
  assert.equal(result.monthlyHardwareCost, 4160);
  // Electricity = 6 * 45 + 4 * 65 = 270 + 260 = 530
  assert.equal(result.monthlyPowerCost, 530);
});

test('estimateTrainingDays scales with parameters and GPU allocation', () => {
  const daysSmall = estimateTrainingDays(0.5, 10, 8, 312);
  const daysLarge = estimateTrainingDays(7.0, 100, 8, 312);

  assert.ok(daysSmall >= 1);
  assert.ok(daysLarge > daysSmall, 'Large model must take strictly more compute days than small');
});

test('calculateBenchmarkScores rewards research synergies and Chinchilla ratios', () => {
  const datasetBlend = { webPct: 60, codePct: 20, mathPct: 10, arxivPct: 5, syntheticPct: 5 };
  const hyperparams = {
    optimizer: 'AdamW' as const,
    learningRate: 0.0003,
    warmupSteps: 1000,
    weightDecay: 0.1,
    gradClipNorm: 1.0,
    globalBatchTokens: 2000000,
    tensorParallelism: 1,
    pipelineParallelism: 1,
    precision: 'BF16' as const,
    activation: 'SwiGLU' as const,
  };

  const baselineScores = calculateBenchmarkScores(
    1.5,
    30,
    'transformer_dense',
    datasetBlend,
    hyperparams,
    ['res_transformer'],
    1,
    70
  );

  const advancedScores = calculateBenchmarkScores(
    7.0,
    140,
    'moe',
    datasetBlend,
    hyperparams,
    ['res_transformer', 'res_scaling_laws', 'res_sft', 'res_rlhf', 'res_reasoning_cot'],
    4,
    90
  );

  assert.ok(advancedScores.overallScore > baselineScores.overallScore);
  assert.ok(advancedScores.reasoning > baselineScores.reasoning);
  assert.ok(advancedScores.mmlu >= 20 && advancedScores.mmlu <= 100);
  assert.ok(advancedScores.arenaElo > baselineScores.arenaElo);
});

test('calculateProductEconomics produces positive demand and revenue', () => {
  const mockProduct: AIProduct = {
    id: 'prod_1',
    name: 'Nexus Chat',
    category: 'chatbot',
    modelId: 'model_1',
    releaseDate: { year: 2020, month: 1, day: 1 },
    monthlySubscriptionPrice: 20,
    apiPricePerMillionTokens: 2.5,
    activeSubscribers: 0,
    monthlyApiTokensMillion: 0,
    enabledFeatures: ['feat_web_search'],
    monthlyRevenue: 0,
    monthlyServerCost: 0,
    userRating: 4.5,
    reputationImpact: 5,
  };

  const mockModel: TrainedModel = {
    id: 'model_1',
    name: 'Genesis-7B',
    version: '1.0',
    architecture: 'transformer_dense',
    parametersBillion: 7,
    contextLengthTokens: 4096,
    trainedTokensBillion: 100,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    datasetBlend: { webPct: 60, codePct: 20, mathPct: 10, arxivPct: 5, syntheticPct: 5 },
    trainingHyperparams: {
      optimizer: 'AdamW',
      learningRate: 0.0003,
      warmupSteps: 2000,
      weightDecay: 0.1,
      gradClipNorm: 1.0,
      globalBatchTokens: 2000000,
      tensorParallelism: 1,
      pipelineParallelism: 1,
      precision: 'BF16',
      activation: 'SwiGLU',
    },
    benchmarks: {
      mmlu: 65,
      coding: 60,
      reasoning: 58,
      writing: 72,
      safety: 80,
      gpqaDiamond: 48,
      arenaElo: 1180,
      latencyTokensSec: 42,
      overallScore: 66,
    },
    trainingCost: 15000,
    createdDate: { year: 2020, month: 1, day: 1 },
    isProprietary: true,
    isOpenWeights: false,
  };

  const ecoZero = calculateProductEconomics(mockProduct, mockModel, 50);
  assert.ok(ecoZero.subscribers > 0, 'Demand target should be greater than zero');
  assert.equal(ecoZero.monthlyRevenue, 0, 'Unlaunched product with 0 active subscribers starts at $0 revenue (AT-12)');
  const eco = calculateProductEconomics({ ...mockProduct, activeSubscribers: 120 }, mockModel, 50);
  assert.ok(eco.subscribers > 0, 'Subscribers should be greater than zero');
  assert.ok(eco.monthlyRevenue > 0, 'Revenue should be positive for active subscribers');
  assert.ok(eco.monthlyServerCost >= 0);
});

test('advanceDate rolls over months and years correctly', async () => {
  const { advanceDate } = await import('./engine');
  const d1 = { year: 2019, month: 1, day: 31 };
  const r1 = advanceDate(d1);
  assert.equal(r1.newDate.month, 2);
  assert.equal(r1.newDate.day, 1);
  assert.equal(r1.isNewMonth, true);

  const d2 = { year: 2019, month: 12, day: 31 };
  const r2 = advanceDate(d2);
  assert.equal(r2.newDate.year, 2020);
  assert.equal(r2.newDate.month, 1);
  assert.equal(r2.newDate.day, 1);
  assert.equal(r2.isNewYear, true);
});

test('createInitialState initializes historical mode with 2019 solo founder setup', async () => {
  const { createInitialState } = await import('./engine');
  const state = createInitialState('historical');
  assert.equal(state.currentDate.year, 2019);
  assert.equal(state.currentDate.month, 1);
  assert.equal(state.officeTier, 1);
  assert.equal(state.employees.length, 0);
  assert.ok(state.cash > 0);
});

test('calculateHardwareResaleValue and calculateRefurbishCost calculate fair wear and economics', async () => {
  const { calculateHardwareResaleValue, calculateRefurbishCost } = await import('./rules');
  const v100 = GPU_CATALOG.find((g) => g.id === 'gpu_v100')!;

  // 100% health resale
  const fullResale = calculateHardwareResaleValue(v100, 100);
  assert.equal(fullResale, v100.resaleValue);

  // 80% health resale
  const degradedResale = calculateHardwareResaleValue(v100, 80);
  assert.ok(degradedResale < fullResale);
  assert.equal(degradedResale, Math.round(v100.resaleValue * 0.8));

  // Refurbish cost when healthy is 0
  const zeroRefurb = calculateRefurbishCost(v100, 100);
  assert.equal(zeroRefurb, 0);

  // Refurbish cost when worn (e.g. 70% health)
  const refurbCost = calculateRefurbishCost(v100, 70);
  assert.ok(refurbCost > 0);
  assert.ok(refurbCost < v100.buyCost * 0.2); // Very affordable
});

test('calculateAvailableCompute integrates custom taped-out ASICs', async () => {
  const { calculateAvailableCompute } = await import('./rules');
  const inventory: OwnedHardware[] = [
    { hardwareId: 'gpu_h100', quantityOwned: 2, quantityRented: 0, healthPercent: 100 },
  ];
  const customAsics = [
    {
      id: 'asic_1',
      name: 'Apex-NPU',
      fabPartner: 'TSMC 3nm' as const,
      sramMb: 128,
      targetTFlops: 2000,
      tapeoutCost: 500000,
      tapeOutCost: 500000,
      monthsRemaining: 0,
      isTapedOut: true,
      producedChipsCount: 4,
      costPerChip: 4000,
      powerWatts: 450,
    },
  ];

  const compute = calculateAvailableCompute(inventory, customAsics, GPU_CATALOG);
  // Total GPUs/chips = 2 H100 + 4 ASICs = 6
  assert.equal(compute.totalGpus, 6);
  // TFlops = 2 * 989 + 4 * 2000 = 1978 + 8000 = 9978
  assert.equal(compute.totalTFlops, 9978);
});

test('calculateMonthlyFinances includes active marketing campaigns and syncFinancialEstimates matches', async () => {
  const { createInitialState } = await import('./engine');
  const { calculateMonthlyFinances, syncFinancialEstimates } = await import('./rules');
  const state = createInitialState('historical');
  state.marketingMonthlySpend = 1000;
  state.marketingCampaigns = [
    {
      id: 'camp_test_1',
      type: 'tech_youtuber',
      name: 'AI Channel Sponsorship',
      description: 'Test campaign',
      monthlyCost: 6500,
      durationMonths: 3,
      monthsRemaining: 2,
      brandGrowthBonus: 10,
      subscriberMultiplier: 1.4,
    },
    {
      id: 'camp_expired',
      type: 'online_ads',
      name: 'Expired Ads',
      description: 'Should not bill',
      monthlyCost: 4000,
      durationMonths: 1,
      monthsRemaining: 0,
      brandGrowthBonus: 5,
      subscriberMultiplier: 1.2,
    },
  ];

  const fin = calculateMonthlyFinances(state);
  assert.equal(fin.breakdown.marketing, 7500);
  assert.equal(fin.breakdown.campaignMarketing, 6500);

  const synced = syncFinancialEstimates(state);
  assert.equal(synced.monthlyExpenseEst, fin.totalExpenses);
  assert.equal(synced.monthlyRevenueEst, fin.totalRevenue);
});

test('getClusterAverageTFlops and calculateTeamModifiers scale properly', async () => {
  const { getClusterAverageTFlops, calculateTeamModifiers } = await import('./rules');
  const { generateCandidate } = await import('./engine');

  const h100Cluster: OwnedHardware[] = [
    { hardwareId: 'gpu_h100', quantityOwned: 8, quantityRented: 0, healthPercent: 100 },
  ];
  const avgH100 = getClusterAverageTFlops(h100Cluster, [], GPU_CATALOG);
  assert.equal(avgH100, 989);

  const emptyAvg = getClusterAverageTFlops([], [], GPU_CATALOG);
  assert.equal(emptyAvg, 130);

  const sci1 = { ...generateCandidate(1, 2021), role: 'scientist' as const, productivity: 90, level: 2 };
  const sci2 = { ...generateCandidate(2, 2021), role: 'scientist' as const, productivity: 85, level: 1 };
  const infra1 = { ...generateCandidate(3, 2021), role: 'infrastructure' as const, productivity: 88, level: 2 };
  const mkt1 = { ...generateCandidate(4, 2021), role: 'marketing' as const, productivity: 85, level: 1 };

  const mods = calculateTeamModifiers([sci1, sci2, infra1, mkt1], 10);
  assert.equal(mods.scientistCount, 2);
  assert.ok(mods.researchSpeedMultiplier > 1.5, 'Scientists should accelerate research speed');
  assert.ok(mods.productDemandMultiplier > 1.1, 'Marketing staff should increase product demand');
  assert.ok(mods.infraCostMultiplier < 1.0, 'Infrastructure staff should lower power & wear costs');
});

test('sandbox config initializes custom year, capital, and era research', async () => {
  const { createInitialState } = await import('./engine');
  const state = createInitialState('sandbox', {
    companyName: 'Nova Frontier',
    founderName: 'Ada',
    sandboxConfig: {
      startingYear: 2023,
      startingCash: 2500000,
      startingTier: 3,
      difficulty: 'relaxed',
    },
  });

  assert.equal(state.currentDate.year, 2023);
  assert.equal(state.cash, 2500000);
  assert.equal(state.officeTier, 3);
  assert.equal(state.economicDifficulty, 'relaxed');
  assert.ok(state.unlockedResearchIds.includes('res_moe'));
  assert.equal(state.hardwareInventory[0].hardwareId, 'gpu_h100');
});

test('MoE active parameters, frontier scale benchmarks, randomized review avatar seeds, and enterprise licensing', async () => {
  const { generateProductBetaReviews, calculateMonthlyFinances } = await import('./rules');
  const { createInitialState, tickSimulation } = await import('./engine');

  // 1. MoE 671B with 37B active trains dramatically faster than dense 671B
  const daysDense671 = estimateTrainingDays(671, 2000, 512, 1850, 'FP8');
  const daysMoe671 = estimateTrainingDays(671, 2000, 512, 1850, 'FP8', 37);
  assert.ok(daysMoe671 < daysDense671, 'MoE with 37B active params must train faster than 671B dense');

  // 2. Frontier benchmarks separate 0.5B -> 8B -> 671B -> 1800B smoothly
  const blend = { webPct: 50, codePct: 25, mathPct: 15, arxivPct: 5, syntheticPct: 5 };
  const hp = {
    optimizer: 'AdamW' as const,
    learningRate: 0.0003,
    warmupSteps: 2000,
    weightDecay: 0.1,
    gradClipNorm: 1.0,
    globalBatchTokens: 2000000,
    tensorParallelism: 8,
    pipelineParallelism: 2,
    precision: 'FP8' as const,
    activation: 'SwiGLU' as const,
  };
  const research = ['res_transformer', 'res_scaling_laws', 'res_sft', 'res_rlhf', 'res_moe', 'res_reasoning_cot'];
  const sProto = calculateBenchmarkScores(0.5, 15, 'transformer_dense', blend, hp, research, 1, 90);
  const sLocal = calculateBenchmarkScores(8, 160, 'transformer_dense', blend, hp, research, 1, 90);
  const sFrontier = calculateBenchmarkScores(671, 2000, 'moe', blend, hp, research, 1, 90);
  const sAstra = calculateBenchmarkScores(1800, 8000, 'moe', blend, hp, research, 1, 90);

  assert.ok(sProto.overallScore < sLocal.overallScore);
  assert.ok(sLocal.overallScore < sFrontier.overallScore);
  assert.ok(sFrontier.overallScore <= sAstra.overallScore);
  assert.ok(sAstra.overallScore >= 85 && sAstra.overallScore <= 99);

  // 3. Review cards generate unique random avatar seeds in 0..15 & enterprise verdicts
  const entProduct: AIProduct = {
    id: 'prod_ent_1',
    name: 'Astra Enterprise Cloud',
    category: 'enterprise_agent',
    modelId: 'm_astra',
    releaseDate: { year: 2026, month: 1, day: 1 },
    hostingMode: 'cloud_serverless',
    monetizationChannel: 'enterprise_licensing',
    monthlySubscriptionPrice: 20,
    apiPricePerMillionTokens: 2.5,
    enterprisePriceMonthly: 25000,
    enterpriseContracts: 2,
    enterpriseMonthlyRevenue: 50000,
    activeSubscribers: 0,
    monthlyApiTokensMillion: 20,
    enabledFeatures: [],
    monthlyRevenue: 50050,
    monthlyServerCost: 500,
    userRating: 4.8,
    reputationImpact: 8,
  };
  const astraModel: TrainedModel = {
    id: 'm_astra',
    name: 'GPT-6 Astra',
    version: '1.0',
    architecture: 'moe',
    parametersBillion: 1800,
    activeParametersBillion: 180,
    contextLengthTokens: 1048576,
    trainedTokensBillion: 8000,
    layers: 80,
    hiddenDim: 8192,
    heads: 64,
    kvHeads: 8,
    precision: 'FP8',
    datasetBlend: blend,
    trainingHyperparams: hp,
    benchmarks: sAstra,
    trainingCost: 5000000,
    createdDate: { year: 2026, month: 1, day: 1 },
    isProprietary: true,
    isOpenWeights: false,
  };
  const revPack = generateProductBetaReviews(entProduct, astraModel);
  assert.equal(revPack.reviews.length, 4);
  const seeds = revPack.reviews.map((r) => r.reviewerAvatarSeed);
  assert.ok(seeds.every((s) => typeof s === 'number' && s >= 0 && s < 16));
  assert.equal(new Set(seeds).size, 4, 'All 4 reviewer portraits must have distinct randomized seeds');

  // 4. Bedroom infinite cash vs Billionaire tier 5 sandbox scales
  const bedroomState = createInitialState('sandbox', {
    sandboxConfig: {
      startingYear: 2025,
      startingCash: 999999999999,
      startingTier: 1,
      difficulty: 'relaxed',
      infiniteCash: true,
      starterScale: 'bedroom_infinite',
    },
  });
  assert.equal(bedroomState.infiniteCash, true);
  assert.equal(bedroomState.officeTier, 1);
  assert.equal(bedroomState.employees.length, 0);
  assert.equal(bedroomState.hardwareInventory[0].quantityOwned, 2);
  assert.ok(bedroomState.reputation <= 20);
  assert.equal(calculateMonthlyFinances(bedroomState).runwayMonths, 999);
  bedroomState.products.push(entProduct);
  bedroomState.trainedModels.push(astraModel);
  const ticked = tickSimulation(bedroomState);
  assert.equal(ticked.isGameOver, false);
  assert.equal(ticked.cash, 999999999999);

  const billionaireState = createInitialState('sandbox', {
    sandboxConfig: {
      startingYear: 2026,
      startingCash: 5000000000,
      startingTier: 5,
      difficulty: 'relaxed',
      starterScale: 'frontier_billionaire',
    },
  });
  assert.equal(billionaireState.officeTier, 5);
  assert.equal(billionaireState.hardwareInventory[0].hardwareId, 'gpu_b200');
  assert.ok(billionaireState.employees.length >= 4);
  const deepseek = billionaireState.competitors.find((c) => c.id === 'comp_deepseek');
  const openai = billionaireState.competitors.find((c) => c.id === 'comp_openai');
  const anthropic = billionaireState.competitors.find((c) => c.id === 'comp_anthropic');
  assert.ok(deepseek && deepseek.latestModelName.includes('DeepSeek'));
  assert.ok(openai && openai.latestModelName.includes('GPT-6 Astra'));
  assert.ok(anthropic && anthropic.latestModelName.includes('Claude Fable 5.1'));
});

test('normalizeGameState repairs legacy/corrupt saves and rejects invalid payloads', async () => {
  const { normalizeGameState } = await import('./storage');

  assert.equal(normalizeGameState(null), null);
  assert.equal(normalizeGameState('bad-json'), null);
  assert.equal(normalizeGameState({ companyName: 'NoDate Inc' }), null);

  const repaired = normalizeGameState({
    mode: 'historical',
    currentDate: { year: 1999, month: 99, day: -5 },
    speed: 99,
    officeTier: 9,
    cash: Number.NaN,
    reputation: 250,
    brandAwareness: -10,
    founderEquityPercent: 2,
    coffeeBoostDaysRemaining: -3,
    peakSubscribers: Number.POSITIVE_INFINITY,
    marketingMonthlySpend: -500,
    companyName: '   ',
  });

  assert.ok(repaired);
  assert.equal(repaired.currentDate.year, 2019);
  assert.equal(repaired.currentDate.month, 12);
  assert.equal(repaired.currentDate.day, 1);
  assert.equal(repaired.speed, 1);
  assert.equal(repaired.officeTier, 5);
  assert.ok(Number.isFinite(repaired.cash));
  assert.equal(repaired.reputation, 100);
  assert.equal(repaired.brandAwareness, 0);
  assert.equal(repaired.founderEquityPercent, 5);
  assert.equal(repaired.coffeeBoostDaysRemaining, 0);
  assert.equal(repaired.peakSubscribers, 0);
  assert.equal(repaired.marketingMonthlySpend, 0);
  assert.ok(repaired.companyName.trim().length > 0);
});

test('sanitizePrice, calculateUpdatedBrandAwareness, enterprise zero-guard, valuation, and badges', async () => {
  const {
    sanitizePrice,
    calculateUpdatedBrandAwareness,
    calculateCompanyValuation,
    getAchievementBadges,
  } = await import('./rules');
  const { createInitialState } = await import('./engine');

  // sanitizePrice
  assert.equal(sanitizePrice(Number.NaN, 1, 500, 20), 20);
  assert.equal(sanitizePrice(Number.POSITIVE_INFINITY, 1, 500, 20), 20);
  assert.equal(sanitizePrice(-10, 1, 500, 20), 1);
  assert.equal(sanitizePrice(9999, 1, 500, 20), 500);
  assert.equal(sanitizePrice(49, 1, 500, 20), 49);

  // AT-17: calculateUpdatedBrandAwareness does NOT mint free awareness from slider changes
  const reduced = calculateUpdatedBrandAwareness(60, 5000, 0);
  assert.equal(reduced, 60);
  const boosted = calculateUpdatedBrandAwareness(20, 0, 10000);
  assert.equal(boosted, 20);
  assert.equal(calculateUpdatedBrandAwareness(99, 0, 50000), 99);

  // calculateProductEconomics respects explicit enterpriseContracts: 0
  const zeroEntProduct: AIProduct = {
    id: 'prod_zero_ent',
    name: 'ZeroEnt Test',
    category: 'enterprise_agent',
    modelId: 'm_1',
    releaseDate: { year: 2025, month: 1, day: 1 },
    hostingMode: 'cloud_serverless',
    monetizationChannel: 'd2c_subscription',
    monthlySubscriptionPrice: 20,
    apiPricePerMillionTokens: 2.0,
    enterprisePriceMonthly: 20000,
    enterpriseContracts: 0,
    activeSubscribers: 100,
    monthlyApiTokensMillion: 0,
    enabledFeatures: [],
    monthlyRevenue: 0,
    monthlyServerCost: 0,
    userRating: 4.0,
    reputationImpact: 2,
  };
  const weakModel: TrainedModel = {
    id: 'm_1',
    name: 'Mini-1B',
    version: '1.0',
    architecture: 'transformer_dense',
    parametersBillion: 1,
    contextLengthTokens: 2048,
    trainedTokensBillion: 20,
    layers: 16,
    hiddenDim: 2048,
    heads: 16,
    kvHeads: 4,
    precision: 'BF16',
    datasetBlend: { webPct: 80, codePct: 10, mathPct: 5, arxivPct: 5, syntheticPct: 0 },
    trainingHyperparams: {
      optimizer: 'AdamW',
      learningRate: 0.0003,
      warmupSteps: 500,
      weightDecay: 0.1,
      gradClipNorm: 1.0,
      globalBatchTokens: 1000000,
      tensorParallelism: 1,
      pipelineParallelism: 1,
      precision: 'BF16',
      activation: 'SwiGLU',
    },
    benchmarks: {
      mmlu: 45,
      coding: 40,
      reasoning: 38,
      writing: 45,
      safety: 60,
      gpqaDiamond: 25,
      arenaElo: 1000,
      latencyTokensSec: 90,
      overallScore: 44,
    },
    trainingCost: 1000,
    createdDate: { year: 2025, month: 1, day: 1 },
    isProprietary: true,
    isOpenWeights: false,
  };
  const ecoZero = calculateProductEconomics(zeroEntProduct, weakModel, 30);
  assert.equal(ecoZero.enterpriseContractsTarget, 0);
  assert.ok(ecoZero.monthlyChurnCount >= 0 && ecoZero.monthlyChurnCount <= 100);

  // Valuation & achievement badges
  const state = createInitialState('historical');
  const baseVal = calculateCompanyValuation(state);
  assert.ok(baseVal >= 100000);
  const badgesBefore = getAchievementBadges(state);
  assert.equal(badgesBefore.find((b) => b.id === 'first_model')?.unlocked, false);

  state.trainedModels.push({ ...weakModel, benchmarks: { ...weakModel.benchmarks, overallScore: 85 } });
  state.products.push({ ...zeroEntProduct, activeSubscribers: 1500 });
  state.monthlyRevenueEst = 1200000;
  state.officeTier = 5;
  state.githubRepos = [{
    id: 'r1',
    name: 'mini-1b',
    description: 'Open weights',
    stars: 15000,
    forks: 2000,
    primaryLanguage: 'Python',
    license: 'MIT',
    latestCommit: 'Release v1.0',
    commitsCount: 42,
    openIssues: 5,
    isOpenWeights: true,
    isOpenSource: true,
  }];
  state.customAsics = [{
    id: 'a1', name: 'ASIC-1', fabPartner: 'TSMC 3nm', sramMb: 64, targetTFlops: 1500,
    tapeoutCost: 100000, tapeOutCost: 100000, monthsRemaining: 0, isTapedOut: true,
    producedChipsCount: 4, costPerChip: 3000, powerWatts: 400,
  }];

  const boostedVal = calculateCompanyValuation(state);
  assert.ok(boostedVal > baseVal * 10);
  const badgesAfter = getAchievementBadges(state);
  assert.ok(badgesAfter.every((b) => b.unlocked), 'All 8 achievement badges should be unlocked');
});

test('all 10 employee roles, bulk GPU volume discounts, post-training modifiers, and sandbox escape simulation', async () => {
  const {
    EMPLOYEE_ROLE_META,
    calculateTeamModifiers,
    calculateBulkGpuCost,
    evaluateAgentEscapeRun,
  } = await import('./rules');
  const { generateCandidate } = await import('./engine');

  // 1. Verify all 10 roles exist in EMPLOYEE_ROLE_META
  const expectedRoles = [
    'scientist',
    'engineer',
    'infrastructure',
    'product',
    'marketing',
    'ai_architect',
    'finetune_expert',
    'agent_engineer',
    'safety_researcher',
    'bizdev_sales',
  ] as const;
  for (const r of expectedRoles) {
    assert.ok(EMPLOYEE_ROLE_META[r], `Missing role metadata for ${r}`);
    assert.ok(EMPLOYEE_ROLE_META[r].autoAction.length > 0);
    assert.ok(EMPLOYEE_ROLE_META[r].benefit.length > 0);
  }

  // 2. Verify new roles contribute to calculateTeamModifiers
  const team = [
    { ...generateCandidate(10, 2024), role: 'ai_architect' as const, productivity: 90, level: 2 },
    { ...generateCandidate(11, 2024), role: 'finetune_expert' as const, productivity: 90, level: 2 },
    { ...generateCandidate(12, 2024), role: 'agent_engineer' as const, productivity: 90, level: 2 },
    { ...generateCandidate(13, 2024), role: 'safety_researcher' as const, productivity: 90, level: 2 },
    { ...generateCandidate(14, 2024), role: 'bizdev_sales' as const, productivity: 90, level: 2 },
  ];
  const mods = calculateTeamModifiers(team, 0);
  assert.equal(mods.architectCount, 1);
  assert.equal(mods.finetuneExpertCount, 1);
  assert.equal(mods.agentEngineerCount, 1);
  assert.equal(mods.safetyResearcherCount, 1);
  assert.equal(mods.bizdevCount, 1);
  assert.ok(mods.trainingCostMultiplier < 1.0, 'AI Architect must reduce training cost');
  assert.ok(mods.agentEscapeBonus > 0, 'Agent Engineer must boost sandbox escape');
  assert.ok(mods.safetyBenchmarkBonus > 0, 'Safety Researcher must boost safety bonus');
  assert.ok(mods.enterpriseDealMultiplier > 1.0, 'Enterprise Sales VP must lift deal multiplier');

  // 3. Verify bulk GPU purchase volume discounts & clamping
  const b1 = calculateBulkGpuCost(10000, 1);
  assert.equal(b1.discountPct, 0);
  assert.equal(b1.totalCost, 10000);

  const b8 = calculateBulkGpuCost(10000, 8);
  assert.equal(b8.discountPct, 5);
  assert.equal(b8.totalCost, 76000);

  const b32 = calculateBulkGpuCost(10000, 32);
  assert.equal(b32.discountPct, 10);
  assert.equal(b32.totalCost, 288000);

  const bClamped = calculateBulkGpuCost(1000, 999);
  assert.equal(bClamped.quantity, 256);

  // 4. Post-training GRPO + MLA + speculative decoding improve benchmarks & tok/s
  const blend = { webPct: 45, codePct: 25, mathPct: 15, arxivPct: 10, syntheticPct: 5 };
  const baseHp = {
    optimizer: 'AdamW' as const,
    learningRate: 0.0003,
    warmupSteps: 2000,
    weightDecay: 0.1,
    gradClipNorm: 1.0,
    globalBatchTokens: 2000000,
    tensorParallelism: 8,
    pipelineParallelism: 2,
    precision: 'BF16' as const,
    activation: 'SwiGLU' as const,
  };
  const tunedHp = {
    ...baseHp,
    lrSchedule: 'wsd' as const,
    attentionType: 'mla' as const,
    ropeScaling: 'yarn' as const,
    alignmentMethod: 'grpo' as const,
    sftFocus: 'reasoning' as const,
    loraRank: 'full' as const,
    exportQuant: 'fp8' as const,
    speculativeDecoding: true,
  };
  const res = ['res_transformer', 'res_scaling_laws', 'res_sft'];
  const baseScore = calculateBenchmarkScores(8, 120, 'transformer_dense', blend, baseHp, res, 1, 75);
  const tunedScore = calculateBenchmarkScores(8, 120, 'transformer_dense', blend, tunedHp, res, 1, 75);
  assert.ok(tunedScore.reasoning > baseScore.reasoning, `GRPO+YaRN must uplift reasoning (${baseScore.reasoning} -> ${tunedScore.reasoning})`);
  assert.ok(tunedScore.gpqaDiamond > baseScore.gpqaDiamond, `GRPO must uplift GPQA Diamond (${baseScore.gpqaDiamond} -> ${tunedScore.gpqaDiamond})`);
  assert.ok(tunedScore.latencyTokensSec > baseScore.latencyTokensSec, `MLA+FP8+SpecDecode must lift tok/s (${baseScore.latencyTokensSec} -> ${tunedScore.latencyTokensSec})`);

  // 5. Agent Sandbox escape evaluation: weak blocked, strong escapes, slow overthinks
  const baseModel: TrainedModel = {
    id: 'm_agent_test',
    name: 'Crab-Agent-Test',
    version: '1.0',
    architecture: 'reasoning_cot',
    parametersBillion: 70,
    contextLengthTokens: 131072,
    trainedTokensBillion: 1400,
    layers: 64,
    hiddenDim: 8192,
    heads: 64,
    kvHeads: 8,
    precision: 'FP8',
    datasetBlend: blend,
    trainingHyperparams: tunedHp,
    hasAgentHarness: true,
    agentHarnessType: 'multi_agent_swarm',
    agentDefaultObjective: 'escape_report',
    benchmarks: {
      mmlu: 38,
      coding: 35,
      reasoning: 34,
      writing: 50,
      safety: 60,
      gpqaDiamond: 20,
      arenaElo: 980,
      latencyTokensSec: 80,
      overallScore: 41,
    },
    trainingCost: 50000,
    createdDate: { year: 2026, month: 2, day: 1 },
    isProprietary: true,
    isOpenWeights: false,
  };

  const weakRun = evaluateAgentEscapeRun(baseModel, 'escape_report', 'react_loop');
  assert.equal(weakRun.escaped, false);
  assert.ok(weakRun.bottleneckStat && weakRun.bottleneckStat.includes('MMLU'));
  assert.equal(weakRun.grantBonus, 0);

  const fastStrongModel: TrainedModel = {
    ...baseModel,
    benchmarks: {
      mmlu: 84,
      coding: 86,
      reasoning: 88,
      writing: 82,
      safety: 85,
      gpqaDiamond: 74,
      arenaElo: 1360,
      latencyTokensSec: 110,
      overallScore: 85,
    },
  };
  const slowStrongModel: TrainedModel = {
    ...fastStrongModel,
    benchmarks: {
      ...fastStrongModel.benchmarks,
      latencyTokensSec: 25,
    },
  };

  const fastRun = evaluateAgentEscapeRun(fastStrongModel, 'exfil_patch', 'multi_agent_swarm');
  const slowRun = evaluateAgentEscapeRun(slowStrongModel, 'exfil_patch', 'multi_agent_swarm');

  assert.equal(fastRun.escaped, true);
  assert.ok(fastRun.grantBonus > 0);
  assert.ok(fastRun.steps.some((s) => s.phase === 'notify' && s.title.includes('I ESCAPED')));
  assert.ok(slowRun.overthinkingPenalty > fastRun.overthinkingPenalty, 'Slow tok/s model must overthink more');
  assert.ok(slowRun.elapsedSimSeconds > fastRun.elapsedSimSeconds, 'Slow tok/s model must take longer to escape');
});

test('obsidian immersion helpers: thermals, traffic pulse, arena duel, VC sheets, AI Oscars, crises, and crab missions', async () => {
  const {
    calculateClusterThermals,
    calculateTrafficPulseRegions,
    evaluateArenaDuel,
    generateVcTermSheets,
    evaluateAnnualAiOscars,
    generateStudioCrisis,
    createCrabMission,
  } = await import('./rules');
  const { createInitialState } = await import('./engine');

  const state = createInitialState('sandbox', {
    sandboxConfig: {
      startingYear: 2026,
      startingCash: 5000000,
      startingTier: 4,
      difficulty: 'standard',
    },
  });

  // 1. Cluster thermals: overclock heats up vs liquid cooling cools down
  const hotAir = calculateClusterThermals(state.hardwareInventory, [], true, 'air', 'overclock');
  const coolLiq = calculateClusterThermals(state.hardwareInventory, [], true, 'liquid', 'overclock');
  assert.ok(hotAir.tempC > coolLiq.tempC, 'Liquid cooling must run cooler than air');
  assert.ok(coolLiq.speedMultiplier >= 1.3, 'Liquid overclock must preserve speed boost');
  assert.ok(hotAir.powerMultiplier > 1.2);

  // 2. Traffic pulse map computes 6 hubs
  const emptyHubs = calculateTrafficPulseRegions(state);
  assert.equal(emptyHubs.length, 6);
  assert.equal(emptyHubs.reduce((s, h) => s + h.activeUsers, 0), 0);

  const sampleModel: TrainedModel = {
    id: 'm_obsidian',
    name: 'Obsidian-70B',
    version: '1.0',
    architecture: 'moe',
    parametersBillion: 70,
    activeParametersBillion: 12,
    contextLengthTokens: 131072,
    trainedTokensBillion: 2000,
    layers: 64,
    hiddenDim: 6144,
    heads: 48,
    kvHeads: 8,
    precision: 'FP8',
    datasetBlend: { webPct: 40, codePct: 25, mathPct: 20, arxivPct: 10, syntheticPct: 5 },
    trainingHyperparams: {
      optimizer: 'AdamW',
      learningRate: 0.0003,
      warmupSteps: 2000,
      weightDecay: 0.1,
      gradClipNorm: 1.0,
      globalBatchTokens: 2000000,
      tensorParallelism: 8,
      pipelineParallelism: 2,
      precision: 'FP8',
      activation: 'SwiGLU',
    },
    benchmarks: {
      mmlu: 88,
      coding: 90,
      reasoning: 89,
      writing: 85,
      safety: 86,
      gpqaDiamond: 72,
      arenaElo: 1340,
      latencyTokensSec: 120,
      overallScore: 88,
    },
    trainingCost: 100000,
    createdDate: { year: 2026, month: 3, day: 1 },
    isProprietary: true,
    isOpenWeights: true,
    openSourceDownloads: 15000,
    hasAgentHarness: true,
  };
  state.trainedModels.push(sampleModel);
  state.products.push({
    id: 'p_obsidian',
    name: 'Obsidian Chat',
    category: 'chatbot',
    modelId: sampleModel.id,
    releaseDate: { year: 2026, month: 3, day: 1 },
    monthlySubscriptionPrice: 20,
    apiPricePerMillionTokens: 2.5,
    activeSubscribers: 4000,
    monthlyApiTokensMillion: 40,
    enabledFeatures: [],
    monthlyRevenue: 80100,
    monthlyServerCost: 4000,
    userRating: 4.8,
    reputationImpact: 8,
  });

  const liveHubs = calculateTrafficPulseRegions(state);
  assert.ok(liveHubs.reduce((s, h) => s + h.activeUsers, 0) > 0);
  assert.ok(liveHubs.reduce((s, h) => s + h.tokensPerSec, 0) > 0);

  // 3. Arena 5-round duel
  const rival = state.competitors[0];
  const duel = evaluateArenaDuel(sampleModel, rival, state.currentDate);
  assert.equal(duel.rounds.length, 5);
  assert.equal(duel.playerWins + duel.rivalWins + duel.rounds.filter((r) => r.winner === 'tie').length, 5);

  // 4. VC term sheets return 3 competing offers
  const sheets = generateVcTermSheets(state, 'series_a');
  assert.equal(sheets.length, 3);
  assert.ok(sheets[1].cashAmount > sheets[0].cashAmount);
  assert.ok(sheets[1].equityPct > sheets[0].equityPct);

  // 5. Annual AI Oscars returns 4 categories
  const ceremony = evaluateAnnualAiOscars(state, 2026);
  assert.equal(ceremony.categories.length, 4);
  assert.equal(ceremony.year, 2026);

  // 6. Studio crisis produces 2 choices
  const crisis = generateStudioCrisis(state, 'thermal_spike');
  assert.equal(crisis.choices.length, 2);
  assert.equal(crisis.kind, 'thermal_spike');

  // 7. Crab mission creation charges dispatch cost and scales reward with benchmark score (AT-07)
  const mission = createCrabMission('bug_bounty', sampleModel, state.currentDate);
  assert.equal(mission.status, 'running');
  assert.ok((mission.dispatchCost ?? 0) > 0);
  assert.ok(mission.cashReward >= 18500);
});
