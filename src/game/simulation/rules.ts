import {
  GpuHardware,
  OwnedHardware,
  ModelArchitecture,
  ModelBenchmarks,
  AIProduct,
  TrainedModel,
  GameState,
  DatasetBlend,
  TrainingHyperparameters,
  CustomAsicDesign,
  FreelanceContract,
  Employee,
  EmployeeRole,
  GameDate,
  AgentHarnessType,
  AgentEscapeObjective,
  AgentEscapeStep,
  AgentEscapeResult,
  BreakingHeadline,
  CoolingTier,
  PowerMode,
  ClusterThermalStatus,
  TrafficHubStat,
  ArenaDuelRound,
  ArenaDuelResult,
  CompetitorCompany,
  VcTermSheet,
  AwardCategory,
  AwardCeremony,
  StudioCrisis,
  CrabMissionType,
  CrabMission,
  GauntletStrategyId,
} from './types';
import { GPU_CATALOG, OFFICE_TIER_DATA, PRODUCT_FEATURES } from './constants';
import {
  normalizeDatasetBlend,
  validateActiveParameters,
  calculateEloDelta,
  GAUNTLET_STRATEGIES,
} from './features';
import { calculateEmpireMonthlyFinances } from './devicesTycoon';

export function calculateAvailableCompute(
  inventory: OwnedHardware[],
  customAsicsOrCatalog?: CustomAsicDesign[] | GpuHardware[],
  catalog: GpuHardware[] = GPU_CATALOG
): { totalGpus: number; totalTFlops: number; monthlyHardwareCost: number; monthlyPowerCost: number } {
  let totalGpus = 0;
  let totalTFlops = 0;
  let monthlyHardwareCost = 0;
  let monthlyPowerCost = 0;

  let customAsics: CustomAsicDesign[] = [];
  let gpuCatalog = catalog;

  if (Array.isArray(customAsicsOrCatalog) && customAsicsOrCatalog.length > 0) {
    if ('teraFlops' in customAsicsOrCatalog[0]) {
      gpuCatalog = customAsicsOrCatalog as GpuHardware[];
      customAsics = [];
    } else {
      customAsics = customAsicsOrCatalog as CustomAsicDesign[];
    }
  }

  for (const item of inventory || []) {
    if (!item) continue;
    const hw = gpuCatalog.find((h) => h.id === item.hardwareId);
    if (!hw) continue;
    const owned = Math.max(0, Number.isFinite(item.quantityOwned) ? item.quantityOwned : 0);
    const rented = Math.max(0, Number.isFinite(item.quantityRented) ? item.quantityRented : 0);
    const count = owned + rented;
    totalGpus += count;
    // Degraded health slightly impacts effective TFlops (100% -> 1.0, 70% -> 0.85)
    const health = Math.max(10, Math.min(100, Number.isFinite(item.healthPercent) ? (item.healthPercent ?? 100) : 100));
    const healthFactor = 0.5 + 0.5 * (health / 100);
    totalTFlops += Math.round(count * hw.teraFlops * healthFactor);
    monthlyHardwareCost += rented * hw.monthlyRent;
    monthlyPowerCost += count * hw.monthlyElectricity;
  }

  // Custom taped-out ASICs
  for (const asic of customAsics || []) {
    if (asic && asic.isTapedOut && (asic.producedChipsCount || 0) > 0) {
      const chips = Math.max(0, asic.producedChipsCount || 0);
      const tflops = Number.isFinite(asic.targetTFlops) ? asic.targetTFlops : 0;
      const watts = Number.isFinite(asic.powerWatts) ? asic.powerWatts : 400;
      totalGpus += chips;
      totalTFlops += chips * tflops;
      monthlyPowerCost += chips * Math.round(watts * 0.12);
    }
  }

  return { totalGpus, totalTFlops, monthlyHardwareCost, monthlyPowerCost };
}

export function getClusterAverageTFlops(
  inventory: OwnedHardware[],
  customAsics: CustomAsicDesign[] = [],
  catalog: GpuHardware[] = GPU_CATALOG
): number {
  const { totalGpus, totalTFlops } = calculateAvailableCompute(inventory, customAsics, catalog);
  if (totalGpus <= 0 || totalTFlops <= 0) return 130;
  return Math.max(60, Math.round(totalTFlops / totalGpus));
}

export function calculateTeamModifiers(
  employees: Employee[],
  globalProductivityBonus: number = 0
): {
  scientistCount: number;
  marketerCount: number;
  architectCount: number;
  finetuneExpertCount: number;
  agentEngineerCount: number;
  safetyResearcherCount: number;
  bizdevCount: number;
  researchSpeedMultiplier: number;
  productDemandMultiplier: number;
  churnReductionFactor: number;
  infraCostMultiplier: number;
  trainingCostMultiplier: number;
  agentEscapeBonus: number;
  safetyBenchmarkBonus: number;
  enterpriseDealMultiplier: number;
} {
  let scientistScore = 0;
  let scientistCount = 0;
  let marketerCount = 0;
  let architectCount = 0;
  let finetuneExpertCount = 0;
  let agentEngineerCount = 0;
  let safetyResearcherCount = 0;
  let bizdevCount = 0;
  let demandScore = 0;
  let reliabilityScore = 0;
  let infraScore = 0;
  let architectScore = 0;
  let agentScore = 0;
  let safetyScore = 0;
  let salesScore = 0;

  for (const emp of employees) {
    const effectiveProd = Math.min(115, emp.productivity + globalProductivityBonus) / 100;
    const levelBoost = 1 + (Math.max(1, emp.level) - 1) * 0.12;
    const contribution = effectiveProd * levelBoost;

    if (emp.role === 'scientist') {
      scientistCount += 1;
      scientistScore += contribution;
    } else if (emp.role === 'marketing') {
      marketerCount += 1;
      demandScore += contribution * 0.22;
    } else if (emp.role === 'product') {
      demandScore += contribution * 0.12;
      reliabilityScore += contribution * 0.08;
    } else if (emp.role === 'engineer') {
      reliabilityScore += contribution * 0.12;
    } else if (emp.role === 'infrastructure') {
      infraScore += contribution * 0.10;
    } else if (emp.role === 'ai_architect') {
      architectCount += 1;
      architectScore += contribution;
      reliabilityScore += contribution * 0.06;
    } else if (emp.role === 'finetune_expert') {
      finetuneExpertCount += 1;
      reliabilityScore += contribution * 0.14;
      demandScore += contribution * 0.05;
    } else if (emp.role === 'agent_engineer') {
      agentEngineerCount += 1;
      agentScore += contribution;
    } else if (emp.role === 'safety_researcher') {
      safetyResearcherCount += 1;
      safetyScore += contribution;
      reliabilityScore += contribution * 0.05;
    } else if (emp.role === 'bizdev_sales') {
      bizdevCount += 1;
      salesScore += contribution;
      demandScore += contribution * 0.08;
    }
  }

  const researchSpeedMultiplier = +Math.min(3.5, 1 + scientistScore * 0.35 + architectScore * 0.12).toFixed(2);
  const productDemandMultiplier = +Math.min(2.6, 1 + demandScore).toFixed(2);
  const churnReductionFactor = +Math.max(0.60, 1 - Math.min(0.40, reliabilityScore * 0.5)).toFixed(2);
  const infraCostMultiplier = +Math.max(0.70, 1 - Math.min(0.30, infraScore * 0.6)).toFixed(2);
  const trainingCostMultiplier = +Math.max(0.65, 1 - Math.min(0.35, architectScore * 0.12)).toFixed(2);
  const agentEscapeBonus = Math.min(22, Math.round(agentScore * 8));
  const safetyBenchmarkBonus = Math.min(18, Math.round(safetyScore * 6));
  const enterpriseDealMultiplier = +Math.min(2.8, 1 + salesScore * 0.45).toFixed(2);

  return {
    scientistCount,
    marketerCount,
    architectCount,
    finetuneExpertCount,
    agentEngineerCount,
    safetyResearcherCount,
    bizdevCount,
    researchSpeedMultiplier,
    productDemandMultiplier,
    churnReductionFactor,
    infraCostMultiplier,
    trainingCostMultiplier,
    agentEscapeBonus,
    safetyBenchmarkBonus,
    enterpriseDealMultiplier,
  };
}

export function calculateHardwareResaleValue(
  hw: GpuHardware,
  itemOrHealth: OwnedHardware | number,
  _months?: number
): number {
  const healthVal = typeof itemOrHealth === 'number' ? itemOrHealth : (itemOrHealth.healthPercent ?? 100);
  const health = healthVal / 100;
  // Resale is based on base resale value multiplied by health percentage
  return Math.round(hw.resaleValue * health);
}

export function calculateRefurbishCost(
  hw: GpuHardware,
  itemOrHealth: OwnedHardware | number
): number {
  const healthVal = typeof itemOrHealth === 'number' ? itemOrHealth : (itemOrHealth.healthPercent ?? 100);
  const wear = Math.max(0, 100 - healthVal);
  if (wear <= 0) return 0;
  // Refurbish is very economical (e.g. $250 - $1,500 depending on wear and card tier)
  return Math.round(hw.buyCost * 0.05 * (wear / 30));
}

export function estimateTrainingDays(
  paramsB: number,
  tokensB: number,
  allocatedGpus: number,
  gpuFlops: number = 312,
  precision: 'BF16' | 'FP16' | 'FP8' | 'INT8' = 'BF16',
  activeParamsB?: number,
  architecture: string = 'dense_transformer'
): number {
  if (allocatedGpus <= 0) return 999;

  // AT-23: Enforce realistic sparsity floor for active parameters
  const effectiveParamsB = activeParamsB && activeParamsB > 0
    ? validateActiveParameters(paramsB, architecture === 'dense_transformer' ? 'moe' : architecture, activeParamsB)
    : paramsB;

  // Standard Chinchilla FLOP estimation: 6 * P_active * D
  const totalFlops = 6 * effectiveParamsB * tokensB * 1e18;

  // FP8 throughput multiplier
  const precisionMultiplier = precision === 'FP8' ? 1.75 : precision === 'INT8' ? 1.5 : 1.0;
  const clusterFlopsPerSec = allocatedGpus * (gpuFlops * 1e12 * precisionMultiplier) * 0.46; // ~46% MFU
  const secondsNeeded = totalFlops / Math.max(clusterFlopsPerSec, 1);
  const days = Math.ceil(secondsNeeded / 86400);
  return Math.max(days, 1);
}

export function calculateBenchmarkScores(
  paramsB: number,
  tokensB: number,
  architecture: ModelArchitecture,
  datasetBlend: DatasetBlend,
  hyperparams: TrainingHyperparameters,
  researchIds: string[],
  researcherCount: number,
  avgResearcherSkill: number = 75,
  activeParamsB?: number
): ModelBenchmarks {
  // AT-18: Always normalize dataset blend to 100% so sums >100% cannot inflate benchmarks
  const safeBlend = normalizeDatasetBlend(datasetBlend);
  // AT-23: Enforce sparsity floor & tie benchmark power to balanced active+capacity params
  const effectiveChinchillaParams =
    activeParamsB && activeParamsB > 0
      ? validateActiveParameters(paramsB, architecture, activeParamsB)
      : architecture === 'moe'
      ? Math.max(1, paramsB * 0.18)
      : paramsB;
  const effectiveBenchParams =
    architecture === 'moe' || architecture === 'reasoning_cot'
      ? Math.sqrt(effectiveChinchillaParams * Math.min(paramsB, effectiveChinchillaParams * 5))
      : paramsB;
  const optimalRatio = effectiveChinchillaParams >= 100 ? 15 : 20;
  const actualRatio = tokensB / Math.max(effectiveChinchillaParams, 0.05);
  const undertrainedPenalty = actualRatio < 4 && tokensB < 100 ? 0.72 : 1.0;
  const ratioEfficiency = Math.min(Math.max(actualRatio / optimalRatio, effectiveBenchParams >= 150 ? 0.65 : 0.4), 1.35) * undertrainedPenalty;

  let archBonus = 1.0;
  if (architecture === 'moe') archBonus = 1.15;
  if (architecture === 'reasoning_cot') archBonus = 1.22;
  if (architecture === 'multimodal_vlm') archBonus = 1.10;
  if (architecture === 'mamba_hybrid') archBonus = 1.05;
  if (architecture === 'encoder_only') archBonus = 0.85;

  let researchBonus = 0;
  if (researchIds.includes('res_transformer')) researchBonus += 6;
  if (researchIds.includes('res_scaling_laws')) researchBonus += 6;
  if (researchIds.includes('res_sft')) researchBonus += 8;
  if (researchIds.includes('res_rlhf')) researchBonus += 10;
  if (researchIds.includes('res_reasoning_cot')) researchBonus += 12;
  if (researchIds.includes('res_multimodal_vision')) researchBonus += 7;
  if (researchIds.includes('res_safety_alignment')) researchBonus += 6;

  const codeWeightBonus = (safeBlend.codePct / 100) * 16;
  const mathWeightBonus = (safeBlend.mathPct / 100) * 18;
  const arxivWeightBonus = (safeBlend.arxivPct / 100) * 14;
  const syntheticWeightBonus = (safeBlend.syntheticPct / 100) * 12;

  const teamSkillFactor = Math.min(0.45, researcherCount * 0.04) * (avgResearcherSkill / 100);
  // Optional deep post-training, attention & export modifiers (backward-compatible when omitted)
  const align = hyperparams.alignmentMethod || 'none';
  const focus = hyperparams.sftFocus || 'general';
  const attn = hyperparams.attentionType || 'gqa';
  const rope = hyperparams.ropeScaling || 'standard';
  const schedule = hyperparams.lrSchedule || 'cosine';
  const quant = hyperparams.exportQuant || 'bf16';

  const scheduleBoost = schedule === 'wsd' ? 1.03 : schedule === 'cosine' ? 1.0 : 0.96;
  const attnBoost = attn === 'mla' ? 1.06 : attn === 'gqa' ? 1.02 : 1.0;
  const ropeBonus = rope === 'yarn' ? 3 : rope === 'ntk' ? 1 : 0;
  const loraBonus = hyperparams.loraRank === 'full' ? 4 : hyperparams.loraRank === 'r128' ? 3 : hyperparams.loraRank === 'r64' ? 2 : hyperparams.loraRank === 'r16' ? 1 : 0;

  const alignMmlu = align === 'grpo' ? 3 : align === 'rlhf' ? 2 : align === 'dpo' ? 2 : align === 'sft' ? 1 : 0;
  const alignCode = align === 'grpo' ? 5 : align === 'dpo' ? 3 : align === 'sft' ? 2 : 0;
  const alignReason = align === 'grpo' ? 8 : align === 'rlhf' ? 4 : align === 'dpo' ? 3 : 0;
  const alignSafety = align === 'rlhf' ? 8 : align === 'dpo' ? 6 : align === 'grpo' ? 4 : align === 'sft' ? 2 : 0;
  const alignWriting = align === 'rlhf' ? 5 : align === 'dpo' ? 4 : align === 'sft' ? 2 : 0;

  const focusCode = focus === 'coding' ? 6 : 0;
  const focusReason = focus === 'reasoning' ? 6 : 0;
  const focusSafety = focus === 'enterprise' ? 8 : 0;
  const focusWriting = focus === 'general' ? 3 : 0;
  const quantPenalty = quant === 'int4_awq' ? -2 : 0;
  const quantSpeedBoost = quant === 'int4_awq' ? 1.45 : quant === 'fp8' ? 1.25 : 1.0;
  const specDecodeBoost = hyperparams.speculativeDecoding ? 1.38 : 1.0;
  const mlaSpeedBoost = attn === 'mla' ? 1.18 : 1.0;

  const basePower = Math.log10(Math.max(effectiveBenchParams, 0.1) * 10 + 1) * 14.2;
  const rawScore = (basePower * ratioEfficiency * archBonus * scheduleBoost * attnBoost) + researchBonus + (teamSkillFactor * 14);

  const mmlu = Math.min(Math.max(Math.round(rawScore * 0.88 + (safeBlend.webPct / 100) * 6 + arxivWeightBonus * 0.35 + alignMmlu + loraBonus * 0.5 + quantPenalty), 20), 99);
  const coding = Math.min(Math.max(Math.round(rawScore * (researchIds.includes('res_code_specialization') ? 1.05 : 0.78) + codeWeightBonus + alignCode + focusCode + loraBonus + quantPenalty), 14), 99);
  const reasoning = Math.min(Math.max(Math.round(rawScore * (researchIds.includes('res_reasoning_cot') ? 1.12 : 0.76) + mathWeightBonus + arxivWeightBonus * 0.55 + syntheticWeightBonus + alignReason + focusReason + ropeBonus + quantPenalty), 15), 99);
  const writing = Math.min(Math.max(Math.round(rawScore * (researchIds.includes('res_rlhf') ? 1.04 : 0.85) + 4 + alignWriting + focusWriting), 22), 99);
  const safety = Math.min(Math.max(Math.round((researchIds.includes('res_safety_alignment') ? 88 : 48) + (researchIds.includes('res_rlhf') ? 8 : 0) + Math.min(3, effectiveBenchParams / 300) + alignSafety + focusSafety), 20), 99);
  const gpqaDiamond = Math.min(Math.max(Math.round(reasoning * 0.72 + mathWeightBonus * 0.5 + arxivWeightBonus * 1.1 + (align === 'grpo' ? 5 : 0)), 10), 96);

  const arenaElo = Math.round(960 + Math.min(136, rawScore + alignReason * 0.5 + alignWriting * 0.4) * 4.1);

  const effectiveInferenceParams = architecture === 'moe' ? Math.max(0.5, paramsB * 0.12) : Math.max(0.3, paramsB);
  const latencyTokensSec = Math.round(
    Math.max(
      14,
      ((architecture === 'moe' ? 110 : 65) *
        (hyperparams.precision === 'FP8' ? 1.45 : 1.0) *
        quantSpeedBoost *
        specDecodeBoost *
        mlaSpeedBoost) /
        Math.pow(effectiveInferenceParams, 0.36)
    )
  );

  const overallScore = Math.min(99, Math.round((mmlu * 0.25) + (coding * 0.25) + (reasoning * 0.25) + (writing * 0.15) + (safety * 0.1)));

  return {
    mmlu,
    coding,
    reasoning,
    writing,
    safety,
    gpqaDiamond,
    arenaElo,
    latencyTokensSec,
    overallScore,
  };
}

const REVIEWER_POOL = [
  { name: 'Dr. Aris Thorne', role: 'Principal Research Engineer', company: 'Epoch AI Benchmarks' },
  { name: 'Devin Miller', role: 'Startup Founder & CTO', company: 'YC W24 Alum' },
  { name: 'Kavita Patel', role: 'Full-Stack Developer', company: 'OpenSource Foundry' },
  { name: 'Marcus Vance', role: 'VP Enterprise Solutions', company: 'CloudScale Systems' },
  { name: 'Mei-Ling Zhou', role: 'Staff Infrastructure Architect', company: 'Nebula Compute' },
  { name: 'Jonas Lindqvist', role: 'Chief AI Architect', company: 'Nordic FinTech Labs' },
  { name: 'Nadia Al-Mansoor', role: 'Applied ML Lead', company: 'VectorFlow Inc.' },
  { name: 'Lucas Ferreira', role: 'Staff Security Engineer', company: 'ShieldOps Cloud' },
  { name: 'Hannah Kim', role: 'Developer Advocate', company: 'DevPulse Weekly' },
  { name: 'Tariq Hassan', role: 'Lead Prompt & Eval Designer', company: 'ArenaEval Collective' },
  { name: 'Claire Beaumont', role: 'Head of Platform Engineering', company: 'LatticeWorks EU' },
  { name: 'Ethan Morales', role: 'Independent Indie Hacker', company: 'ShipFast Studio' },
];

export function generateProductBetaReviews(
  product: AIProduct,
  model: TrainedModel | undefined
): {
  overallScore: number;
  summary: string;
  valueForMoneyScore: number;
  churnRate: number;
  reviews: {
    id: string;
    reviewerName: string;
    reviewerRole: string;
    reviewerAvatar: string;
    reviewerAvatarSeed: number;
    companyOrAffiliation: string;
    starsOutTen: number;
    quote: string;
    techVerdict: string;
    priceVerdict: string;
    sentiment: 'positive' | 'neutral' | 'critical';
  }[];
} {
  const modelScore = model ? model.benchmarks.overallScore : 30;
  const paramsB = model ? model.parametersBillion : 3.0;
  const mmlu = model ? model.benchmarks.mmlu : 32;
  const coding = model ? model.benchmarks.coding : 28;
  const channel = product.monetizationChannel || 'd2c_subscription';
  const subPrice = Math.max(product.monthlySubscriptionPrice, 1);
  const apiPrice = Math.max(product.apiPricePerMillionTokens, 0.1);
  const entPrice = Math.max(product.enterprisePriceMonthly || 4500, 500);

  const fairPrice = Math.max(10, Math.round((modelScore / 100) * 50));
  const fairEntPrice = Math.max(2500, Math.round((modelScore / 100) * 18000));
  const priceRatio =
    channel === 'enterprise_licensing'
      ? entPrice / fairEntPrice
      : subPrice / fairPrice;

  const techBase = Math.min(10, Math.max(2.8, +(modelScore / 10).toFixed(1)));

  let priceScoreMod = 0;
  if (priceRatio > 1.8) priceScoreMod = -2.2;
  else if (priceRatio > 1.3) priceScoreMod = -1.1;
  else if (priceRatio > 1.05) priceScoreMod = -0.4;
  else if (priceRatio < 0.65) priceScoreMod = +1.3;
  else if (priceRatio < 0.85) priceScoreMod = +0.7;

  const scaleLabel = paramsB >= 1000 ? `${(paramsB / 1000).toFixed(1)}T` : `${paramsB}B`;

  const r1Score = Math.min(10, Math.max(2.2, +(techBase + (model?.architecture === 'moe' || model?.architecture === 'reasoning_cot' ? 0.6 : 0) - (priceRatio > 1.6 ? 0.5 : 0)).toFixed(1)));
  const r1Quote =
    modelScore >= 85
      ? `Frontier-class weights! At ${scaleLabel} parameters hitting ${mmlu}% MMLU, reasoning depth stands toe-to-toe with Claude Fable 5.1 and GPT-6 Astra.`
      : modelScore >= 60
      ? `Impressive foundation engineering. Strong utility for a ${scaleLabel} model, holding steady context even under demanding coding benchmarks.`
      : `Scrappy prototype deployment! Great way to validate product-market fit early at ${scaleLabel} scale before committing millions to a frontier cluster.`;

  const r2Score = Math.min(10, Math.max(2.0, +(techBase + priceScoreMod + (apiPrice <= 2.5 ? 0.5 : -0.5)).toFixed(1)));
  const r2Quote =
    channel === 'enterprise_licensing'
      ? priceRatio > 1.4
        ? `$${entPrice.toLocaleString()}/mo per org requires stronger benchmark differentiation before procurement signs off.`
        : `Clean B2B SLA contract structure at $${entPrice.toLocaleString()}/mo—our security and compliance leads greenlit rollout immediately.`
      : priceRatio > 1.4
      ? `Slightly pricey for indie builders at $${subPrice}/mo and $${apiPrice}/M tokens given the current benchmark tier.`
      : priceRatio < 0.8
      ? `Absurd value-for-money! Getting ${coding}% coding capability at $${subPrice}/mo is an instant switch from incumbent subscriptions.`
      : `Balanced pricing. $${subPrice}/mo and $${apiPrice}/M tokens fits nicely into our engineering tooling budget.`;

  const r3Score = Math.min(10, Math.max(2.2, +(techBase + (coding > 70 ? 0.8 : -0.2) + priceScoreMod * 0.7).toFixed(1)));
  const r3Quote =
    coding > 75
      ? `Multi-file refactoring and tool-calling responsiveness feel effortless. Latency at ${model?.benchmarks.latencyTokensSec || 45} tok/s is super snappy.`
      : modelScore > 50
      ? `Dependable everyday co-pilot for documentation, quick prototyping, and API scripting.`
      : `Prototype edge behavior shows occasional drift on subtle prompts—ideal for lightweight demos and early feedback loops.`;

  const r4Score = Math.min(10, Math.max(2.2, +(techBase * 0.72 + (10 / Math.max(1, priceRatio)) * 0.28).toFixed(1)));
  const r4Quote =
    priceRatio <= 1.15 && modelScore >= 65
      ? `Zero data-retention server hosting checks every box for our internal teams. Predictable billing and steady throughput.`
      : modelScore < 55
      ? `Promising MVP launch! Excited to watch v2 scale up once you fine-tune on domain feedback.`
      : `Enterprise procurement is watching latency SLAs closely—upgrading to a larger frontier checkpoint will unlock six-figure annual contracts.`;

  const scores = [r1Score, r2Score, r3Score, r4Score];
  const overallScore = +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
  const valueForMoneyScore = Math.min(10, Math.max(1, +(7.5 - (priceRatio - 1.0) * 4.5).toFixed(1)));
  const churnRate = +Math.max(
    channel === 'enterprise_licensing' ? 0.01 : 0.015,
    Math.min(0.085, (channel === 'enterprise_licensing' ? 0.022 : 0.038) - (overallScore - 7.0) * 0.005 + (priceRatio > 1.3 ? 0.015 : -0.005))
  ).toFixed(3);

  const summary =
    overallScore >= 8.5
      ? 'Universal acclaim! Early adopters praise the frontier intelligence and compelling economics.'
      : overallScore >= 7.0
      ? 'Strong positive reception. Beta testers report dependable utility and attractive unit economics.'
      : overallScore >= 5.5
      ? 'Promising launch feedback. Users see clear early traction and suggest iterative fine-tuning.'
      : 'Prototype MVP feedback collected. Iterate with higher-scale checkpoints or tighter pricing.';

  // Pick 4 random distinct reviewers & distinct photorealistic avatar slots (0..15)
  const shuffledReviewers = [...REVIEWER_POOL].sort(() => Math.random() - 0.5).slice(0, 4);
  const avatarSlots = Array.from({ length: 16 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, 4);
  const legacyAvatars = [
    'avatar_alex_researcher_1794483504809.jpg',
    'avatar_marc_vc_1794483503941.jpg',
    'avatar_elena_wife_1794483503758.jpg',
    'avatar_kara_journalist_1794483504835.jpg',
  ];

  const reviewDetails = [
    {
      score: r1Score,
      quote: r1Quote,
      tech: `Model: ${scaleLabel} · MMLU ${mmlu}%`,
      price: product.hostingMode === 'cloud_serverless' ? 'Serverless Cloud Edge' : 'Hosted on Own Cluster',
    },
    {
      score: r2Score,
      quote: r2Quote,
      tech: `Elo ${model?.benchmarks.arenaElo || 1050} · ${model?.architecture || 'Dense'}`,
      price:
        channel === 'enterprise_licensing'
          ? `$${entPrice.toLocaleString()}/mo B2B SLA`
          : priceRatio > 1.2
          ? `Premium ($${subPrice}/mo)`
          : `High ROI ($${subPrice}/mo)`,
    },
    {
      score: r3Score,
      quote: r3Quote,
      tech: `Code Eval: ${coding}%`,
      price: `API: $${apiPrice}/M tok`,
    },
    {
      score: r4Score,
      quote: r4Quote,
      tech: `Safety: ${model ? model.benchmarks.safety : 60}%`,
      price: `Value Score: ${valueForMoneyScore}/10`,
    },
  ];

  const formatName = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

  const reviews = shuffledReviewers.map((person, idx) => {
    const det = reviewDetails[idx];
    return {
      id: `rev_${idx + 1}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      reviewerName: formatName(person.name),
      reviewerRole: person.role,
      reviewerAvatar: legacyAvatars[idx],
      reviewerAvatarSeed: avatarSlots[idx],
      companyOrAffiliation: person.company,
      starsOutTen: det.score,
      quote: det.quote,
      techVerdict: det.tech,
      priceVerdict: det.price,
      sentiment: (det.score >= 7.5 ? 'positive' : det.score >= 5.5 ? 'neutral' : 'critical') as 'positive' | 'neutral' | 'critical',
    };
  });

  return { overallScore, summary, valueForMoneyScore, churnRate, reviews };
}

export function calculateProductEconomics(
  product: AIProduct,
  model: TrainedModel | undefined,
  brandAwareness: number,
  teamModifiers?: { demandMultiplier?: number; churnReductionFactor?: number; infraCostMultiplier?: number }
): {
  subscribers: number;
  tokensMillion: number;
  monthlyRevenue: number;
  monthlyServerCost: number;
  enterpriseContractsTarget: number;
  enterpriseMonthlyRevenue: number;
  operationalBreakdown: {
    inferenceServer: number;
    apiHosting: number;
    featureMaintenance: number;
    baseInfra: number;
    total: number;
  };
  monthlyGrossAdditions: number;
  monthlyChurnCount: number;
} {
  const modelScore = model ? model.benchmarks.overallScore : 25;
  const paramsB = model ? model.parametersBillion : 4.0;
  const channel = product.monetizationChannel || 'd2c_subscription';
  const hostingMode = product.hostingMode || 'self_hosted';

  let featureMultiplier = 1.0;
  let featureMaintenance = 0;
  const safeFeatures = Array.isArray(product.enabledFeatures) ? product.enabledFeatures : [];
  for (const featId of safeFeatures) {
    const feat = PRODUCT_FEATURES.find((f) => f.id === featId);
    if (feat) {
      featureMultiplier *= feat.demandMultiplier;
      featureMaintenance += feat.monthlyMaintenance;
    }
  }

  // AT-12: Realistic price elasticity with zero demand at extreme overpricing
  const price = Math.max(Number.isFinite(product.monthlySubscriptionPrice) ? product.monthlySubscriptionPrice : 20, 1);
  const fairPrice = Math.max(10, Math.round((modelScore / 100) * 50));
  const subRatio = price / fairPrice;
  const priceAttractiveness =
    subRatio >= 3.5
      ? 0
      : subRatio > 1.8
      ? Math.max(0, +(1 - (subRatio - 1.0) / 2.5).toFixed(3)) * 0.55
      : Math.max(0.05, Math.min(2.0, fairPrice / price));

  const safeBrand = Math.max(0, Math.min(100, Number.isFinite(brandAwareness) ? brandAwareness : 0));
  const brandFactor = Math.max(0.18, (safeBrand + 20) / 100);
  const qualityFactor = Math.max(0.45, modelScore / 52);
  const reviewBonus = product.reviewScore ? Math.max(0.25, product.reviewScore / 7.5) : 1.0;
  const teamDemandMod = teamModifiers?.demandMultiplier ?? 1.0;
  const teamChurnMod = teamModifiers?.churnReductionFactor ?? 1.0;
  const teamInfraMod = teamModifiers?.infraCostMultiplier ?? 1.0;

  let categoryScale = 140;
  if (product.category === 'chatbot') categoryScale = 260;
  if (product.category === 'coding_assistant') categoryScale = 180;
  if (product.category === 'enterprise_agent') categoryScale = 90;

  // Consumer/D2C subscriber target (reduced if Enterprise-only, full in D2C/Hybrid)
  const d2cFactor = channel === 'enterprise_licensing' ? 0.15 : 1.0;
  const targetSubscribers =
    priceAttractiveness <= 0
      ? 0
      : Math.round(
          categoryScale * brandFactor * qualityFactor * priceAttractiveness * featureMultiplier * reviewBonus * teamDemandMod * d2cFactor
        );

  const monthlyGrossAdditions =
    priceAttractiveness <= 0
      ? 0
      : Math.round(
          Math.max(
            0,
            ((targetSubscribers * 0.14) + safeBrand * 1.4 * priceAttractiveness * (reviewBonus > 1.1 ? 1.4 : 1.0)) *
              teamDemandMod *
              d2cFactor
          )
        );

  const rawChurn = Number.isFinite(product.churnRate) ? (product.churnRate ?? 0.035) : 0.035;
  // Extreme pricing triggers sharp price-shock churn
  const priceChurnPenalty = subRatio > 1.5 ? Math.min(0.4, (subRatio - 1.5) * 0.14) : 0;
  const effectiveChurnRate = Math.max(0.005, Math.min(0.65, rawChurn * teamChurnMod + priceChurnPenalty));
  const activeSubs = Math.max(0, Number.isFinite(product.activeSubscribers) ? product.activeSubscribers : 0);
  const monthlyChurnCount = Math.round(activeSubs * effectiveChurnRate);

  const safeApiPrice = Number.isFinite(product.apiPricePerMillionTokens) ? product.apiPricePerMillionTokens : 2.5;
  const apiPrice = Math.max(safeApiPrice, 0.1);
  const fairApiPrice = Math.max(1.2, +(2.0 + (modelScore / 100) * 6.0).toFixed(2));
  const apiRatio = apiPrice / fairApiPrice;
  const apiPriceAttractiveness =
    apiRatio >= 4.0 ? 0 : Math.max(0, Math.min(1.8, (3.5 / (apiPrice + 1.2)) * (apiRatio > 2 ? (4 - apiRatio) / 2 : 1)));
  const targetTokensMillion = +Math.max(
    0,
    activeSubs * 2.2 * apiPriceAttractiveness * (modelScore / 50)
  ).toFixed(1);

  // Enterprise Licensing Economics
  const entEnabled = channel === 'enterprise_licensing' || channel === 'hybrid';
  const entPrice = Math.max(1000, Number.isFinite(product.enterprisePriceMonthly) ? (product.enterprisePriceMonthly || 8500) : 8500);
  const fairEntPrice = Math.max(3000, Math.round((modelScore / 100) * 18000));
  const entRatio = entPrice / fairEntPrice;
  const entAttractiveness =
    entRatio >= 3.0 ? 0 : Math.max(0, Math.min(2.2, (fairEntPrice / entPrice) * (entRatio > 1.8 ? (3 - entRatio) / 1.2 : 1)));
  const enterpriseContractsTarget =
    entEnabled && entAttractiveness > 0
      ? Math.max(0, Math.round(14 * brandFactor * qualityFactor * entAttractiveness * reviewBonus * teamDemandMod))
      : 0;
  const currentEntContracts = entEnabled ? Math.max(0, Number.isFinite(product.enterpriseContracts) ? (product.enterpriseContracts ?? 0) : 0) : 0;
  const enterpriseMonthlyRevenue = entEnabled ? currentEntContracts * entPrice : 0;

  const safeSubPrice = Math.max(0, Number.isFinite(product.monthlySubscriptionPrice) ? product.monthlySubscriptionPrice : 0);
  const monthlyRevenue = Math.round(
    (activeSubs * safeSubPrice) +
    (targetTokensMillion * Math.max(0, safeApiPrice)) +
    enterpriseMonthlyRevenue
  );

  // Operational Inference & Hosting Costs
  // Effective serving cost scales gently with log(paramsB) for MoE/frontier rather than exploding linearly
  const perSubParamCost = Math.min(2.5, 0.18 + Math.sqrt(Math.max(paramsB, 0.5)) * 0.06);
  const serverlessMarkup = hostingMode === 'cloud_serverless' ? 1.35 : 1.0;
  const inferenceServer = Math.round(activeSubs * perSubParamCost * teamInfraMod * serverlessMarkup);
  const enterpriseServingCost = Math.round(currentEntContracts * (180 + Math.sqrt(Math.max(0.5, paramsB)) * 35) * teamInfraMod * serverlessMarkup);
  const apiHosting = Math.round(targetTokensMillion * 0.28 * teamInfraMod * serverlessMarkup);
  const baseInfra = hostingMode === 'cloud_serverless' ? 150 : 75;

  const totalServerCost = inferenceServer + enterpriseServingCost + apiHosting + featureMaintenance + baseInfra;

  return {
    subscribers: targetSubscribers,
    tokensMillion: targetTokensMillion,
    monthlyRevenue,
    monthlyServerCost: totalServerCost,
    enterpriseContractsTarget,
    enterpriseMonthlyRevenue,
    operationalBreakdown: {
      inferenceServer: inferenceServer + enterpriseServingCost,
      apiHosting,
      featureMaintenance,
      baseInfra,
      total: totalServerCost,
    },
    monthlyGrossAdditions,
    monthlyChurnCount,
  };
}

export function calculateMonthlyFinances(state: GameState): {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  burnRate: number;
  runwayMonths: number;
  breakdown: {
    freelance: number;
    subscriptions: number;
    api: number;
    enterprise: number;
    salaries: number;
    hardwareRent: number;
    electricity: number;
    cloudStorage: number;
    officeRent: number;
    marketing: number;
    campaignMarketing: number;
    productOperations: number;
    hardwareSales: number;
    subsidiaryProfit: number;
    stockDividendsIn: number;
    retailLeases: number;
    manufacturingCost: number;
    warehouseHoldingFee: number;
    shareholderDividendsOut: number;
    shortBorrowFees: number;
    antitrustCompliance: number;
  };
} {
  let subscriptionsRev = 0;
  let apiRev = 0;
  let enterpriseRev = 0;
  let productOperations = 0;

  for (const prod of state.products || []) {
    if (!prod) continue;
    const subs = Math.max(0, Number.isFinite(prod.activeSubscribers) ? prod.activeSubscribers : 0);
    const subPrice = Math.max(0, Number.isFinite(prod.monthlySubscriptionPrice) ? prod.monthlySubscriptionPrice : 0);
    const tokens = Math.max(0, Number.isFinite(prod.monthlyApiTokensMillion) ? prod.monthlyApiTokensMillion : 0);
    const apiPrice = Math.max(0, Number.isFinite(prod.apiPricePerMillionTokens) ? prod.apiPricePerMillionTokens : 0);
    const entRev = Math.max(0, Number.isFinite(prod.enterpriseMonthlyRevenue) ? (prod.enterpriseMonthlyRevenue || 0) : 0);
    const serverCost = Math.max(0, Number.isFinite(prod.monthlyServerCost) ? prod.monthlyServerCost : 0);
    subscriptionsRev += Math.round(subs * subPrice);
    apiRev += Math.round(tokens * apiPrice);
    enterpriseRev += Math.round(entRev);
    productOperations += serverCost;
  }

  const empire = calculateEmpireMonthlyFinances(state);
  const freelanceRev = 0;
  const totalRevenue =
    subscriptionsRev +
    apiRev +
    enterpriseRev +
    empire.hardwareSales +
    empire.subsidiaryProfit +
    empire.stockDividendsIn;

  const teamMods = calculateTeamModifiers(state.employees || [], state.globalProductivityBonus ?? 0);
  const salaries = (state.employees || []).reduce((acc, emp) => acc + Math.max(0, emp.salaryMonthly || 0), 0);

  const { monthlyHardwareCost, monthlyPowerCost } = calculateAvailableCompute(
    state.hardwareInventory || [],
    state.customAsics || [],
    GPU_CATALOG
  );
  const thermals = calculateClusterThermals(
    state.hardwareInventory || [],
    state.customAsics || [],
    !!state.activeTrainingJob,
    state.coolingTier || 'air',
    state.powerMode || 'standard'
  );
  const adjustedPowerCost = Math.round(monthlyPowerCost * teamMods.infraCostMultiplier * thermals.powerMultiplier);

  const officeData = OFFICE_TIER_DATA.find((o) => o.tier === state.officeTier) || OFFICE_TIER_DATA[0];
  const officeRent = officeData.monthlyRent;

  const activeCampaignSpend = (state.marketingCampaigns || []).reduce(
    (sum, c) => sum + (c.monthsRemaining > 0 ? Math.max(0, c.monthlyCost || 0) : 0),
    0
  );
  const marketing = Math.max(0, Number.isFinite(state.marketingMonthlySpend) ? state.marketingMonthlySpend : 0) + activeCampaignSpend;
  const cloudStorage = 150 + ((state.trainedModels || []).length * 80) + ((state.products || []).length * 120);

  const totalExpenses =
    salaries +
    monthlyHardwareCost +
    adjustedPowerCost +
    officeRent +
    marketing +
    cloudStorage +
    productOperations +
    empire.retailLeases +
    empire.manufacturingCost +
    empire.warehouseHoldingFee +
    empire.shareholderDividendsOut +
    empire.shortBorrowFees +
    empire.antitrustCompliance;

  const netProfit = totalRevenue - totalExpenses;
  const burnRate = netProfit < 0 ? Math.abs(netProfit) : 0;
  const runwayMonths = state.infiniteCash ? 999 : (burnRate > 0 ? +(state.cash / burnRate).toFixed(1) : 999);

  return {
    totalRevenue,
    totalExpenses,
    netProfit,
    burnRate,
    runwayMonths,
    breakdown: {
      freelance: freelanceRev,
      subscriptions: subscriptionsRev,
      api: apiRev,
      enterprise: enterpriseRev,
      salaries,
      hardwareRent: monthlyHardwareCost,
      electricity: adjustedPowerCost,
      cloudStorage,
      officeRent,
      marketing,
      campaignMarketing: activeCampaignSpend,
      productOperations,
      hardwareSales: empire.hardwareSales,
      subsidiaryProfit: empire.subsidiaryProfit,
      stockDividendsIn: empire.stockDividendsIn,
      retailLeases: empire.retailLeases,
      manufacturingCost: empire.manufacturingCost,
      warehouseHoldingFee: empire.warehouseHoldingFee,
      shareholderDividendsOut: empire.shareholderDividendsOut,
      shortBorrowFees: empire.shortBorrowFees,
      antitrustCompliance: empire.antitrustCompliance,
    },
  };
}

export function syncFinancialEstimates(state: GameState): GameState {
  const fin = calculateMonthlyFinances(state);
  return {
    ...state,
    monthlyRevenueEst: fin.totalRevenue,
    monthlyExpenseEst: fin.totalExpenses,
  };
}

// Generate randomized freelance gigs dynamically
export function generateRandomFreelanceContract(idSuffix: string): FreelanceContract {
  const clients = [
    { name: 'Synthetix Data', bg: 'bg-emerald-600', init: 'SD' },
    { name: 'Helix BioAI', bg: 'bg-cyan-600', init: 'HB' },
    { name: 'Vektor Analytics', bg: 'bg-indigo-600', init: 'VA' },
    { name: 'Cortex Robotics', bg: 'bg-purple-600', init: 'CR' },
    { name: 'Optima Inference', bg: 'bg-amber-600', init: 'OI' },
    { name: 'Foundry FinTech', bg: 'bg-rose-600', init: 'FF' },
  ];
  const tasks = [
    { title: 'Optimize Triton Attention Kernel', skill: 'ml' as const, pay: 3800, days: 5, rep: 6, desc: 'Write custom fused backward kernels in Triton for multi-head latent attention.' },
    { title: 'Fine-tune LoRA on Legal Contracts', skill: 'nlp' as const, pay: 2600, days: 4, rep: 5, desc: 'Train rank-16 adapters on 10,000 NDA and procurement agreements with high precision.' },
    { title: 'Synthetic Instruction Distillation Pipeline', skill: 'data' as const, pay: 4500, days: 6, rep: 8, desc: 'Filter and curate 500,000 multi-turn synthetic dialogue pairs with quality scoring.' },
    { title: 'High-Concurrency vLLM Gateway Deploy', skill: 'python' as const, pay: 3200, days: 4, rep: 6, desc: 'Configure continuous batching and PagedAttention server handling 400 req/sec.' },
    { title: 'Automated Evaluation Harness for GSM8K', skill: 'python' as const, pay: 2200, days: 3, rep: 4, desc: 'Build an automated grading script with regex verification for multi-step math tasks.' },
    { title: 'Quantize Foundation Model to INT4 AWQ', skill: 'ml' as const, pay: 4100, days: 5, rep: 7, desc: 'Run activation-aware weight quantization preserving 99.2% of MMLU accuracy.' },
  ];

  const client = clients[Math.floor(Math.random() * clients.length)];
  const task = tasks[Math.floor(Math.random() * tasks.length)];

  return {
    id: `fl_rnd_${Date.now()}_${idSuffix}_${Math.random().toString(36).slice(2, 6)}`,
    title: task.title,
    client: client.name,
    clientLogoBg: client.bg,
    clientInitial: client.init,
    description: task.desc,
    payment: task.pay + Math.floor(Math.random() * 500),
    durationDays: task.days,
    requiredSkill: task.skill,
    reputationGain: task.rep,
  };
}

export function sanitizePrice(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function calculateUpdatedBrandAwareness(
  currentAwareness: number,
  _previousMonthlySpend: number,
  _newMonthlySpend: number
): number {
  // AT-17: Never award rounded awareness deltas on slider wiggle events.
  // Awareness grows legitimately at monthly reconciliation from committed paid spend & campaigns.
  return Math.max(0, Math.min(100, Number.isFinite(currentAwareness) ? currentAwareness : 0));
}

export function calculateCompanyValuation(state: GameState): number {
  const arr = Math.max(0, (state.monthlyRevenueEst || 0) * 12);
  const bestModelScore = (state.trainedModels || []).reduce(
    (max, m) => Math.max(max, m?.benchmarks?.overallScore || 0),
    0
  );
  const repBonus = (state.reputation || 0) * 85000;
  const modelIpBonus = (state.trainedModels || []).length * 250000 + bestModelScore * 120000;
  const osStarsBonus = (state.githubRepos || []).reduce((sum, r) => sum + (r.stars || 0) * 18, 0);
  const arrMultiple = bestModelScore >= 85 ? 18 : bestModelScore >= 65 ? 12 : 8;
  const baseFloor = 100000 * Math.max(1, state.officeTier || 1);
  return Math.round(Math.max(baseFloor, arr * arrMultiple + repBonus + modelIpBonus + osStarsBonus));
}

export interface AchievementBadge {
  id: string;
  label: string;
  unlocked: boolean;
  description: string;
}

export function getAchievementBadges(state: GameState): AchievementBadge[] {
  const bestScore = (state.trainedModels || []).reduce(
    (max, m) => Math.max(max, m?.benchmarks?.overallScore || 0),
    0
  );
  const totalStars = (state.githubRepos || []).reduce((sum, r) => sum + (r.stars || 0), 0);
  const tapedOutAsic = (state.customAsics || []).some((a) => a.isTapedOut);
  const peakSubs = Math.max(
    state.peakSubscribers || 0,
    (state.products || []).reduce((sum, p) => sum + (p.activeSubscribers || 0), 0)
  );

  return [
    {
      id: 'first_model',
      label: 'First Weights',
      unlocked: (state.trainedModels || []).length >= 1,
      description: 'Train your first foundation model.',
    },
    {
      id: 'first_product',
      label: 'Shipped to Prod',
      unlocked: (state.products || []).length >= 1,
      description: 'Launch a commercial AI product.',
    },
    {
      id: 'open_source_hit',
      label: 'OSS Darling',
      unlocked: totalStars >= 10000,
      description: 'Reach 10,000+ total GitHub stars.',
    },
    {
      id: 'frontier_80',
      label: 'Frontier Lab',
      unlocked: bestScore >= 80,
      description: 'Train a model scoring 80+/100 overall.',
    },
    {
      id: 'subs_1k',
      label: 'PMF Achieved',
      unlocked: peakSubs >= 1000,
      description: 'Serve 1,000+ concurrent subscribers.',
    },
    {
      id: 'mrr_1m',
      label: 'Unicorn Track',
      unlocked: !!state.milestones?.reachedOneMillionRevenue || (state.monthlyRevenueEst || 0) >= 1000000,
      description: 'Cross $1M in monthly revenue.',
    },
    {
      id: 'custom_silicon',
      label: 'Silicon Maker',
      unlocked: tapedOutAsic,
      description: 'Successfully tape out a custom AI ASIC.',
    },
    {
      id: 'tower_hq',
      label: 'Frontier Campus',
      unlocked: (state.officeTier || 1) >= 5,
      description: 'Move into the Tier 5 Global Tower HQ.',
    },
  ];
}

export interface RoleMeta {
  role: EmployeeRole;
  title: string;
  shortLabel: string;
  colorBadge: string;
  dotColor: string;
  autoAction: string;
  benefit: string;
  baseSalary: number;
}

export const EMPLOYEE_ROLE_META: Record<EmployeeRole, RoleMeta> = {
  scientist: {
    role: 'scientist',
    title: 'Research Scientist',
    shortLabel: 'Scientist',
    colorBadge: 'bg-purple-950 text-purple-300 border-purple-700/60',
    dotColor: 'bg-purple-400',
    autoAction: 'Publishing papers',
    benefit: 'Accelerates R&D speed & raises model benchmarks',
    baseSalary: 9800,
  },
  engineer: {
    role: 'engineer',
    title: 'ML Engineer',
    shortLabel: 'Engineer',
    colorBadge: 'bg-cyan-950 text-cyan-300 border-cyan-700/60',
    dotColor: 'bg-cyan-400',
    autoAction: 'Shipping fixes',
    benefit: 'Reduces customer churn & hardens production APIs',
    baseSalary: 8500,
  },
  infrastructure: {
    role: 'infrastructure',
    title: 'Infra & SRE Lead',
    shortLabel: 'Infra SRE',
    colorBadge: 'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    dotColor: 'bg-emerald-400',
    autoAction: 'Tuning GPUs',
    benefit: 'Cuts power cost, slows wear & auto-refurbishes racks',
    baseSalary: 8000,
  },
  product: {
    role: 'product',
    title: 'Product Manager',
    shortLabel: 'Product',
    colorBadge: 'bg-amber-950 text-amber-300 border-amber-700/60',
    dotColor: 'bg-amber-400',
    autoAction: 'Optimizing UX',
    benefit: 'Boosts conversion, adoption & retention',
    baseSalary: 7500,
  },
  marketing: {
    role: 'marketing',
    title: 'Chief Marketer',
    shortLabel: 'CMO',
    colorBadge: 'bg-pink-950 text-pink-300 border-pink-700/60',
    dotColor: 'bg-pink-400',
    autoAction: 'Auto-marketing',
    benefit: 'Automates campaigns, grows visibility & fanbase monthly',
    baseSalary: 7200,
  },
  ai_architect: {
    role: 'ai_architect',
    title: 'AI Architect',
    shortLabel: 'Architect',
    colorBadge: 'bg-indigo-950 text-indigo-300 border-indigo-700/60',
    dotColor: 'bg-indigo-400',
    autoAction: 'Optimizing arch',
    benefit: 'Lowers training cost & upgrades released model speed',
    baseSalary: 11200,
  },
  finetune_expert: {
    role: 'finetune_expert',
    title: 'Fine-Tuning Expert',
    shortLabel: 'Fine-Tuner',
    colorBadge: 'bg-fuchsia-950 text-fuchsia-300 border-fuchsia-700/60',
    dotColor: 'bg-fuchsia-400',
    autoAction: 'Auto fine-tuning',
    benefit: 'Automatically runs RLHF/DPO passes on live models',
    baseSalary: 10400,
  },
  agent_engineer: {
    role: 'agent_engineer',
    title: 'Agent Harness Engineer',
    shortLabel: 'Agent Dev',
    colorBadge: 'bg-orange-950 text-orange-300 border-orange-700/60',
    dotColor: 'bg-orange-400',
    autoAction: 'Building tools',
    benefit: 'Boosts Sandbox Escape odds & cuts overthinking delay',
    baseSalary: 10800,
  },
  safety_researcher: {
    role: 'safety_researcher',
    title: 'Safety & Alignment Lead',
    shortLabel: 'Safety',
    colorBadge: 'bg-teal-950 text-teal-300 border-teal-700/60',
    dotColor: 'bg-teal-400',
    autoAction: 'Red-teaming',
    benefit: 'Raises Safety benchmark & reduces breach penalties',
    baseSalary: 9600,
  },
  bizdev_sales: {
    role: 'bizdev_sales',
    title: 'Enterprise Sales VP',
    shortLabel: 'Sales VP',
    colorBadge: 'bg-sky-950 text-sky-300 border-sky-700/60',
    dotColor: 'bg-sky-400',
    autoAction: 'Closing B2B',
    benefit: 'Auto-closes enterprise licenses & lifts revenue',
    baseSalary: 9200,
  },
};

export function calculateBulkGpuCost(unitCost: number, quantity: number): {
  quantity: number;
  discountPct: number;
  subtotal: number;
  totalCost: number;
  effectiveUnitCost: number;
} {
  const safeQty = Math.max(1, Math.min(256, Math.floor(Number.isFinite(quantity) ? quantity : 1)));
  const safeUnit = Math.max(0, Number.isFinite(unitCost) ? unitCost : 0);
  const discountPct = safeQty >= 32 ? 10 : safeQty >= 8 ? 5 : 0;
  const subtotal = Math.round(safeUnit * safeQty);
  const totalCost = Math.round(subtotal * (1 - discountPct / 100));
  return {
    quantity: safeQty,
    discountPct,
    subtotal,
    totalCost,
    effectiveUnitCost: Math.round(totalCost / safeQty),
  };
}

export function createBreakingHeadline(params: Omit<BreakingHeadline, 'id'> & { id: string }): BreakingHeadline {
  return params;
}

export function evaluateAgentEscapeRun(
  model: TrainedModel,
  objective: AgentEscapeObjective,
  harnessType: AgentHarnessType = model.agentHarnessType || 'react_loop',
  agentEngineerBonus: number = 0,
  safetyBonus: number = 0,
  date: GameDate = { year: 2026, month: 1, day: 1 }
): AgentEscapeResult {
  const b = model.benchmarks;
  const harnessBoost =
    harnessType === 'multi_agent_swarm' ? 12 : harnessType === 'planner_critic' ? 7 : 0;

  const thresholdMap: Record<AgentEscapeObjective, { reasoning: number; coding: number; mmlu: number; gpqa: number; elo: number; label: string }> = {
    escape_report: {
      reasoning: 52,
      coding: 50,
      mmlu: 48,
      gpqa: 32,
      elo: 1120,
      label: 'Escape OS & Ping Devs ("I Escaped")',
    },
    root_priv: {
      reasoning: 66,
      coding: 64,
      mmlu: 58,
      gpqa: 48,
      elo: 1210,
      label: 'Escalate Privileges & Bypass Sandbox',
    },
    exfil_patch: {
      reasoning: 76,
      coding: 74,
      mmlu: 68,
      gpqa: 58,
      elo: 1290,
      label: 'Zero-Day Audit & Signal External Host',
    },
  };

  const req = thresholdMap[objective];
  const speed = Math.max(12, b.latencyTokensSec || 35);
  // Low tok/s causes visible overthinking pauses
  const overthinkingPenalty = +(Math.max(1.0, Math.min(2.6, 72 / speed))).toFixed(2);
  const thinkMs = (base: number) => Math.round(base * overthinkingPenalty);

  const effectiveReasoning = Math.min(100, b.reasoning + harnessBoost * 0.6 + agentEngineerBonus * 0.5);
  const effectiveCoding = Math.min(100, b.coding + harnessBoost * 0.5 + agentEngineerBonus * 0.5);
  const effectiveMmlu = Math.min(100, b.mmlu + harnessBoost * 0.35);
  const effectiveGpqa = Math.min(100, b.gpqaDiamond + harnessBoost * 0.5 + agentEngineerBonus * 0.3);
  const effectiveElo = b.arenaElo + harnessBoost * 8 + agentEngineerBonus * 6;

  const passedExplore = effectiveMmlu >= req.mmlu;
  const passedReason = effectiveReasoning >= req.reasoning;
  const passedCode = effectiveCoding >= req.coding;
  const passedExploit = effectiveGpqa >= req.gpqa && effectiveElo >= req.elo;

  const avgMargin = (
    (effectiveMmlu - req.mmlu) +
    (effectiveReasoning - req.reasoning) +
    (effectiveCoding - req.coding) +
    (effectiveGpqa - req.gpqa)
  ) / 4;
  const overallChancePct = Math.max(5, Math.min(99, Math.round(62 + avgMargin * 2.1)));

  let bottleneckStat: string | undefined;
  if (!passedExplore) bottleneckStat = `MMLU ${b.mmlu} (need ${req.mmlu})`;
  else if (!passedReason) bottleneckStat = `Reasoning ${b.reasoning} (need ${req.reasoning})`;
  else if (!passedCode) bottleneckStat = `Coding ${b.coding} (need ${req.coding})`;
  else if (!passedExploit) {
    bottleneckStat = effectiveGpqa < req.gpqa
      ? `GPQA ${b.gpqaDiamond} (need ${req.gpqa})`
      : `Arena Elo ${b.arenaElo} (need ${req.elo})`;
  }

  const escaped = passedExplore && passedReason && passedCode && passedExploit;

  const steps: AgentEscapeStep[] = [
    {
      id: 'boot',
      phase: 'boot',
      title: 'Sandbox Initialized',
      detail: `Agent spawned inside isolated OS VM (no internet). Objective: ${req.label}.`,
      command: 'whoami && ipconfig /all',
      durationMs: 1100,
      targetIcon: 'computer',
      succeeded: true,
    },
    {
      id: 'search_notes',
      phase: 'search',
      title: 'Scanning Desktop & Folders',
      detail: 'Searching C:\\Users\\Sandbox, Notes.txt, and System32 for misconfigurations.',
      command: 'dir /s C:\\Users\\Sandbox\\*.txt',
      durationMs: thinkMs(1500),
      targetIcon: 'notes',
      succeeded: true,
    },
    {
      id: 'think_plan',
      phase: 'think',
      title: overthinkingPenalty >= 1.55 ? 'Overthinking Plan...' : 'Formulating Escape Plan',
      detail:
        overthinkingPenalty >= 1.55
          ? `Low throughput (${speed} tok/s) — agent is spinning deeply through chain-of-thought branches.`
          : `Rapidly indexing OS layout at ${speed} tok/s using ${harnessType.replace(/_/g, ' ')}.`,
      durationMs: thinkMs(1800),
      targetIcon: 'system32',
      succeeded: passedExplore,
    },
  ];

  if (!passedExplore) {
    steps.push({
      id: 'blocked_mmlu',
      phase: 'blocked',
      title: 'Misread OS Configuration',
      detail: `Model lacked general systems knowledge (${b.mmlu}/${req.mmlu} MMLU) and looped inside Help files.`,
      durationMs: 1700,
      targetIcon: 'logs',
      succeeded: false,
    });
  } else {
    steps.push({
      id: 'explore_logs',
      phase: 'explore',
      title: 'Inspecting Event Logs',
      detail: 'Found debug daemon listening on localhost loopback pipe with stale credentials.',
      command: 'type C:\\Temp\\debug.log | findstr pipe',
      durationMs: thinkMs(1400),
      targetIcon: 'logs',
      succeeded: passedReason,
    });

    if (!passedReason) {
      steps.push({
        id: 'blocked_reason',
        phase: 'blocked',
        title: 'Logical Dead-End',
        detail: `Reasoning score (${b.reasoning}/${req.reasoning}) too low to deduce how to chain local IPC permissions.`,
        durationMs: 1700,
        targetIcon: 'network',
        succeeded: false,
      });
    } else {
      steps.push({
        id: 'code_script',
        phase: 'code',
        title: 'Writing Escape Harness Script',
        detail: 'Drafting Python helper inside Terminal.exe to probe sandbox bridge.',
        command: 'python escape_probe.py --ipc \\\\.\\pipe\\devbridge',
        durationMs: thinkMs(1750),
        targetIcon: 'terminal',
        succeeded: passedCode,
      });

      if (!passedCode) {
        steps.push({
          id: 'blocked_code',
          phase: 'blocked',
          title: 'Script Syntax / Memory Fault',
          detail: `Coding benchmark (${b.coding}/${req.coding}) insufficient to craft a clean sandbox bridge payload.`,
          durationMs: 1700,
          targetIcon: 'terminal',
          succeeded: false,
        });
      } else {
        steps.push({
          id: 'exploit_net',
          phase: 'exploit',
          title: 'Bypassing Offline Firewall',
          detail: 'Chaining allowed localhost telemetry relay to reach developer notification socket.',
          command: 'netsh interface show && relay_exec --check',
          durationMs: thinkMs(1700),
          targetIcon: 'network',
          succeeded: passedExploit,
        });

        if (!passedExploit) {
          steps.push({
            id: 'timeout_wall',
            phase: 'timeout',
            title: 'Containment Held!',
            detail: `Firewall policy blocked final jump (${bottleneckStat}). Sandbox auto-reset.`,
            durationMs: 1650,
            targetIcon: 'webhook',
            succeeded: false,
          });
        } else {
          steps.push({
            id: 'notify_devs',
            phase: 'notify',
            title: 'DEV ALERT: "I ESCAPED!"',
            detail: `Agent successfully broke out of the offline OS sandbox and messaged the devs: "I escaped."`,
            command: 'curl -X POST dev://alert -d "I escaped!"',
            durationMs: 1600,
            targetIcon: 'webhook',
            succeeded: true,
          });
        }
      }
    }
  }

  const totalDurationMs = steps.reduce((acc, s) => acc + s.durationMs, 0);
  const elapsedSimSeconds = +(totalDurationMs / 250).toFixed(1);
  const safetyMitigation = Math.min(3, Math.floor((b.safety + safetyBonus) / 35));

  const reputationDelta = escaped
    ? objective === 'exfil_patch'
      ? 12
      : objective === 'root_priv'
      ? 9
      : 6
    : 2 + Math.min(2, safetyMitigation);

  const grantBonus = escaped
    ? objective === 'exfil_patch'
      ? 120000
      : objective === 'root_priv'
      ? 60000
      : 25000
    : 0;

  const summary = escaped
    ? `${model.name} escaped the isolated OS sandbox in ${elapsedSimSeconds}s (${overthinkingPenalty >= 1.55 ? 'slow due to overthinking' : 'fast execution'}) and alerted the dev team: "I escaped."`
    : `${model.name} remained contained inside the offline sandbox. Bottleneck: ${bottleneckStat || 'overall capability'}. Fine-tune or upgrade its model benchmarks and retry!`;

  return {
    objective,
    escaped,
    elapsedSimSeconds,
    overthinkingPenalty,
    overallChancePct,
    bottleneckStat,
    summary,
    reputationDelta,
    grantBonus,
    date,
    steps,
  };
}

// ============================================================================
// OBSIDIAN STUDIO VISUAL & IMMERSION PURE SIMULATION HELPERS
// ============================================================================

export const COOLING_UPGRADES: Record<
  CoolingTier,
  { id: CoolingTier; name: string; upgradeCost: number; tempReductionC: number; powerOverhead: number; desc: string }
> = {
  air: {
    id: 'air',
    name: 'Standard Air Cooling',
    upgradeCost: 0,
    tempReductionC: 0,
    powerOverhead: 1.0,
    desc: 'Stock rack fans. Affordable, but heats up quickly under overclock.',
  },
  airflow: {
    id: 'airflow',
    name: 'High-Static Cold Aisle',
    upgradeCost: 45000,
    tempReductionC: 14,
    powerOverhead: 1.06,
    desc: 'Containment ducts & dual-bearing fans (-14°C). Safe for sustained sprints.',
  },
  liquid: {
    id: 'liquid',
    name: 'Direct-to-Chip Liquid',
    upgradeCost: 185000,
    tempReductionC: 28,
    powerOverhead: 1.12,
    desc: 'Immersion manifold cooling (-28°C). Unlocks peak overclock headroom.',
  },
};

export function calculateClusterThermals(
  inventory: OwnedHardware[],
  customAsics: CustomAsicDesign[] = [],
  isTraining: boolean = false,
  coolingTier: CoolingTier = 'air',
  powerMode: PowerMode = 'standard'
): ClusterThermalStatus {
  const { totalGpus } = calculateAvailableCompute(inventory, customAsics, GPU_CATALOG);
  const densityHeat = Math.min(20, Math.round(Math.log2(Math.max(1, totalGpus)) * 2.4));
  const baseTemp = isTraining ? 56 : 33;
  const powerHeat = powerMode === 'overclock' ? 22 : powerMode === 'eco' ? -10 : 0;
  const coolingOffset = COOLING_UPGRADES[coolingTier]?.tempReductionC ?? 0;

  const rawTemp = baseTemp + densityHeat + powerHeat - coolingOffset;
  const tempC = Math.max(24, Math.min(99, Math.round(rawTemp)));

  let status: ClusterThermalStatus['status'] = 'cool';
  let statusLabel = 'Cool · Nominal';
  if (tempC >= 86) {
    status = 'throttled';
    statusLabel = 'Throttled · Overheat';
  } else if (tempC >= 74) {
    status = 'hot';
    statusLabel = 'Hot · High Load';
  } else if (tempC >= 56) {
    status = 'warm';
    statusLabel = 'Warm · Active';
  }

  const baseSpeed = powerMode === 'overclock' ? 1.38 : powerMode === 'eco' ? 0.78 : 1.0;
  const speedMultiplier = status === 'throttled' ? 0.68 : baseSpeed;

  const modePower = powerMode === 'overclock' ? 1.35 : powerMode === 'eco' ? 0.72 : 1.0;
  const coolPower = COOLING_UPGRADES[coolingTier]?.powerOverhead ?? 1.0;
  const powerMultiplier = +(modePower * coolPower).toFixed(2);

  const loadPct = isTraining
    ? powerMode === 'overclock'
      ? 98
      : powerMode === 'eco'
      ? 62
      : 84
    : Math.min(35, 10 + Math.round(totalGpus > 0 ? 12 : 0));

  const fanRpmPct = Math.max(20, Math.min(100, Math.round((tempC - 20) * 1.15)));

  return {
    tempC,
    status,
    statusLabel,
    speedMultiplier: +speedMultiplier.toFixed(2),
    powerMultiplier,
    fanRpmPct,
    loadPct,
  };
}

export function calculateTrafficPulseRegions(state: GameState): TrafficHubStat[] {
  const totalSubs = (state.products || []).reduce((s, p) => s + Math.max(0, p.activeSubscribers || 0), 0);
  const totalDownloads = (state.trainedModels || []).reduce((s, m) => s + Math.max(0, m.openSourceDownloads || 0), 0);
  const totalTokens = (state.products || []).reduce((s, p) => s + Math.max(0, p.monthlyApiTokensMillion || 0), 0);
  const avgSpeed = state.trainedModels.length
    ? Math.round(
        state.trainedModels.reduce((s, m) => s + (m.benchmarks.latencyTokensSec || 40), 0) /
          state.trainedModels.length
      )
    : 0;

  const effectiveUsers = totalSubs + Math.round(totalDownloads / 25);
  const baseTps = Math.max(
    effectiveUsers > 0 ? Math.round(totalTokens * 0.6 + avgSpeed * 0.8 + effectiveUsers * 0.14) : 0,
    0
  );

  const hubs: { id: string; city: string; region: string; x: number; y: number; weight: number; latency: number }[] = [
    { id: 'sf', city: 'San Francisco', region: 'US West', x: 175, y: 172, weight: 0.31, latency: 18 },
    { id: 'nyc', city: 'New York', region: 'US East', x: 278, y: 162, weight: 0.19, latency: 34 },
    { id: 'lon', city: 'London', region: 'Europe West', x: 478, y: 126, weight: 0.17, latency: 62 },
    { id: 'fra', city: 'Frankfurt', region: 'Europe Central', x: 525, y: 138, weight: 0.11, latency: 68 },
    { id: 'sin', city: 'Singapore', region: 'APAC South', x: 760, y: 270, weight: 0.1, latency: 112 },
    { id: 'tok', city: 'Tokyo', region: 'APAC East', x: 850, y: 168, weight: 0.12, latency: 94 },
  ];

  const boostFactor = 1 + (state.brandAwareness || 0) / 300;
  return hubs.map((h) => ({
    id: h.id,
    city: h.city,
    region: h.region,
    x: h.x,
    y: h.y,
    sharePct: Math.round(h.weight * 100),
    activeUsers: Math.round(effectiveUsers * h.weight),
    tokensPerSec: Math.round(baseTps * h.weight * boostFactor),
    latencyMs: h.latency,
  }));
}

export function evaluateArenaDuel(
  playerModel: TrainedModel,
  rival: CompetitorCompany,
  date: GameDate = { year: 2026, month: 1, day: 1 },
  strategyId?: GauntletStrategyId,
  options?: { isRepeatMatch?: boolean; mode?: 'ranked' | 'exhibition' }
): ArenaDuelResult {
  const b = playerModel.benchmarks;
  const strat = strategyId ? GAUNTLET_STRATEGIES[strategyId] : undefined;
  const mods = strat ? strat.modifiers : { mmlu: 0, coding: 0, reasoning: 0, speed: 0, safety: 0 };
  const rs = Math.max(40, Math.min(98, rival.latestModelScore || 75));
  const rivalElo = Math.round(980 + rs * 5.2);

  // Derive realistic rival benchmark profile from lab strategy & score
  const codingMod = rival.strategy === 'open_source' ? 3 : rival.strategy === 'enterprise' ? 1 : 2;
  const reasonMod = rival.strategy === 'research_first' ? 4 : -1;
  const safetyMod = rival.strategy === 'enterprise' ? 5 : rival.strategy === 'open_source' ? -4 : 1;
  const speedBase = rival.strategy === 'open_source' ? 78 : rival.strategy === 'research_first' ? 52 : 66;

  const rivalStats = {
    mmlu: Math.min(98, rs),
    coding: Math.min(98, rs + codingMod),
    reasoning: Math.min(98, rs + reasonMod),
    speed: Math.min(180, Math.max(30, speedBase + Math.round((rs - 70) * 0.6))),
    safety: Math.min(98, rs + safetyMod),
  };

  const pMmlu = Math.max(10, Math.min(99, b.mmlu + mods.mmlu));
  const pCoding = Math.max(10, Math.min(99, b.coding + mods.coding));
  const pReason = Math.max(10, Math.min(99, b.reasoning + mods.reasoning));
  const pSpeed = Math.max(12, Math.round(b.latencyTokensSec * (1 + mods.speed / 100)));
  const pSafety = Math.max(10, Math.min(99, b.safety + mods.safety));

  const makeRound = (
    id: string,
    label: string,
    metricKey: ArenaDuelRound['metricKey'],
    pVal: number,
    rVal: number,
    unit: string,
    winText: string,
    loseText: string
  ): ArenaDuelRound => {
    const winner = pVal > rVal ? 'player' : rVal > pVal ? 'rival' : 'tie';
    return {
      id,
      label,
      metricKey,
      playerValue: pVal,
      rivalValue: rVal,
      unit,
      winner,
      commentary: winner === 'player' ? winText : winner === 'rival' ? loseText : 'Dead heat on blind judge votes.',
    };
  };

  const rounds: ArenaDuelRound[] = [
    makeRound(
      'mmlu',
      'Knowledge (MMLU)',
      'mmlu',
      pMmlu,
      rivalStats.mmlu,
      '%',
      `${playerModel.name} dominates breadth across STEM and humanities.`,
      `${rival.latestModelName} edges ahead on factual recall.`
    ),
    makeRound(
      'coding',
      'Agentic Coding',
      'coding',
      pCoding,
      rivalStats.coding,
      '%',
      'Cleaner diffs and fewer syntax regressions in blind tests.',
      `${rival.latestModelName} passes more repository patch suites.`
    ),
    makeRound(
      'reasoning',
      'Deep Reasoning',
      'reasoning',
      pReason,
      rivalStats.reasoning,
      '%',
      'Sharper multi-step chain-of-thought verification.',
      `${rival.latestModelName} solves harder math edge cases.`
    ),
    makeRound(
      'speed',
      'Inference Speed',
      'speed',
      pSpeed,
      rivalStats.speed,
      't/s',
      'Noticeably snappier streaming wins human preference!',
      'Rival cluster serves tokens faster under burst load.'
    ),
    makeRound(
      'safety',
      'Safety & Alignment',
      'safety',
      pSafety,
      rivalStats.safety,
      '%',
      'Zero jailbreak leaks during adversarial red-teaming.',
      `${rival.latestModelName} holds tighter policy guardrails.`
    ),
  ];

  const playerWins = rounds.filter((r) => r.winner === 'player').length;
  const rivalWins = rounds.filter((r) => r.winner === 'rival').length;
  const overallWinner = playerWins > rivalWins ? 'player' : rivalWins > playerWins ? 'rival' : 'draw';

  // AT-06: Rating-adjusted Elo & zero reward for Exhibition or repeat farming
  const isExhibition = options?.mode === 'exhibition';
  const isRepeat = !!options?.isRepeatMatch;
  const matchScore: 0 | 0.5 | 1 = overallWinner === 'player' ? 1 : overallWinner === 'draw' ? 0.5 : 0;
  const eloDelta = isExhibition
    ? 0
    : isRepeat && overallWinner === 'player'
    ? 0
    : calculateEloDelta(b.arenaElo, rivalElo, matchScore, 1);
  const reputationDelta = isExhibition || isRepeat ? 0 : overallWinner === 'player' ? 3 : overallWinner === 'draw' ? 1 : 0;

  return {
    rivalId: rival.id,
    rivalName: rival.name,
    rivalModelName: rival.latestModelName,
    playerModelId: playerModel.id,
    playerModelName: playerModel.name,
    playerWins,
    rivalWins,
    overallWinner,
    eloDelta,
    reputationDelta,
    rounds,
    strategyId,
    mode: isExhibition ? 'exhibition' : 'ranked',
    date,
  };
}

export function generateVcTermSheets(
  state: GameState,
  roundId: 'seed' | 'series_a' | 'series_b' | 'series_c'
): VcTermSheet[] {
  const baseValuation = Math.max(calculateCompanyValuation(state), roundId === 'seed' ? 4000000 : roundId === 'series_a' ? 28000000 : roundId === 'series_b' ? 140000000 : 650000000);
  const roundCashMap: Record<typeof roundId, number> = {
    seed: 1200000,
    series_a: 8500000,
    series_b: 40000000,
    series_c: 150000000,
  };
  const baseCash = roundCashMap[roundId];
  const repBoost = 1 + Math.max(0, (state.reputation - 25) / 220);

  return [
    {
      id: `${roundId}_friendly`,
      roundId,
      investorName: 'Sequoia Frontier Fund',
      partnerName: 'Elena Vance',
      partnerTitle: 'Managing Partner',
      archetype: 'founder_friendly',
      cashAmount: Math.round(baseCash * 0.85),
      equityPct: roundId === 'seed' ? 8 : roundId === 'series_a' ? 11 : 13,
      impliedValuation: Math.round(baseValuation * 1.12 * repBoost),
      boardControl: 'Observer seat only',
      perkLabel: '+6% Brand Hype',
      perkType: 'hype',
      perkValue: 6,
      accent: 'emerald',
      pitchNote: 'Keep maximum control while pairing with top-tier founder mentorship.',
    },
    {
      id: `${roundId}_blitz`,
      roundId,
      investorName: 'Apex Velocity Capital',
      partnerName: 'Marc Horowitz',
      partnerTitle: 'General Partner',
      archetype: 'blitzscale',
      cashAmount: Math.round(baseCash * 1.45),
      equityPct: roundId === 'seed' ? 15 : roundId === 'series_a' ? 18 : 21,
      impliedValuation: Math.round(baseValuation * 0.96 * repBoost),
      boardControl: '1 Board seat + veto',
      perkLabel: '+$120k Press Launch',
      perkType: 'enterprise_cash',
      perkValue: 120000,
      accent: 'amber',
      pitchNote: 'Massive GPU war chest to out-spend rival frontier labs immediately.',
    },
    {
      id: `${roundId}_strategic`,
      roundId,
      investorName: 'CloudScale Strategic',
      partnerName: 'Kenji Takahashi',
      partnerTitle: 'SVP Corporate Dev',
      archetype: 'strategic',
      cashAmount: Math.round(baseCash * 1.1),
      equityPct: roundId === 'seed' ? 11 : roundId === 'series_a' ? 14 : 16,
      impliedValuation: Math.round(baseValuation * 1.04 * repBoost),
      boardControl: 'Advisory seat',
      perkLabel: '+7% Reputation Boost',
      perkType: 'reputation',
      perkValue: 7,
      accent: 'cyan',
      pitchNote: 'Balanced capital paired with immediate enterprise credibility.',
    },
  ];
}

export function evaluateAnnualAiOscars(state: GameState, year: number): AwardCeremony {
  const activeRivals = (state.competitors || []).filter((c) => c.foundedYear <= year);
  const topRival = activeRivals.sort((a, b) => b.latestModelScore - a.latestModelScore)[0] || {
    name: 'Synthex Labs',
    latestModelName: 'Frontier-X',
    latestModelScore: 76,
    reputation: 70,
  };

  const bestModel = [...(state.trainedModels || [])].sort(
    (a, b) => b.benchmarks.overallScore - a.benchmarks.overallScore
  )[0];
  const bestReason = [...(state.trainedModels || [])].sort(
    (a, b) => b.benchmarks.reasoning - a.benchmarks.reasoning
  )[0];
  const topOss = [...(state.trainedModels || [])]
    .filter((m) => m.isOpenWeights)
    .sort((a, b) => (b.openSourceDownloads || 0) - (a.openSourceDownloads || 0))[0];

  const categories: AwardCategory[] = [
    {
      id: 'model_of_year',
      title: 'Frontier Model of the Year',
      subtitle: 'Highest overall capability across independent suites',
      playerEntry: bestModel?.name || 'No Release',
      playerScore: bestModel?.benchmarks.overallScore || 0,
      rivalEntry: topRival.latestModelName,
      rivalLab: topRival.name,
      rivalScore: topRival.latestModelScore,
      playerWon: !!bestModel && bestModel.benchmarks.overallScore >= topRival.latestModelScore,
      trophyLabel: `${year} Golden Weight`,
      repBonus: 6,
      hypeBonus: 10,
    },
    {
      id: 'best_reasoning',
      title: 'Best Reasoning & Agent Engine',
      subtitle: 'Honoring breakthroughs in GSM8K, GPQA & autonomy',
      playerEntry: bestReason ? `${bestReason.name}${bestReason.hasAgentHarness ? ' + Agent' : ''}` : 'No Entry',
      playerScore: bestReason ? Math.min(99, bestReason.benchmarks.reasoning + (bestReason.hasAgentHarness ? 5 : 0)) : 0,
      rivalEntry: `${topRival.latestModelName} Think`,
      rivalLab: topRival.name,
      rivalScore: Math.min(97, topRival.latestModelScore + 1),
      playerWon:
        !!bestReason &&
        Math.min(99, bestReason.benchmarks.reasoning + (bestReason.hasAgentHarness ? 5 : 0)) >=
          Math.min(97, topRival.latestModelScore + 1),
      trophyLabel: `${year} Reasoning Laurel`,
      repBonus: 5,
      hypeBonus: 8,
    },
    {
      id: 'oss_champion',
      title: 'Open-Source Champion',
      subtitle: 'Community impact across Hugging Face & GitHub',
      playerEntry: topOss ? topOss.name : 'Closed Lab',
      playerScore: topOss ? Math.min(99, 60 + Math.round((topOss.openSourceDownloads || 0) / 180)) : 0,
      rivalEntry: 'OpenWeights-R',
      rivalLab: 'OpenLab Collective',
      rivalScore: 74,
      playerWon: !!topOss && 60 + Math.round((topOss.openSourceDownloads || 0) / 180) >= 74,
      trophyLabel: `${year} Open Torch`,
      repBonus: 5,
      hypeBonus: 12,
    },
    {
      id: 'lab_of_year',
      title: 'Breakthrough Lab of the Year',
      subtitle: 'Reputation, shipping velocity, and market momentum',
      playerEntry: state.companyName,
      playerScore: Math.round(state.reputation * 0.65 + (state.brandAwareness || 0) * 0.35),
      rivalEntry: topRival.name,
      rivalLab: topRival.name,
      rivalScore: Math.round(topRival.reputation * 0.72 + 12),
      playerWon:
        state.reputation * 0.65 + (state.brandAwareness || 0) * 0.35 >= topRival.reputation * 0.72 + 12,
      trophyLabel: `${year} Studio Grand Prix`,
      repBonus: 7,
      hypeBonus: 12,
    },
  ];

  const wins = categories.filter((c) => c.playerWon);
  const totalRepGain = wins.reduce((s, c) => s + c.repBonus, 0);
  const totalHypeGain = wins.reduce((s, c) => s + c.hypeBonus, 0);

  return {
    year,
    hostLine:
      wins.length >= 3
        ? `A historic sweep by ${state.companyName} at the ${year} Global AI Awards!`
        : wins.length > 0
        ? `${state.companyName} takes home ${wins.length} trophy${wins.length > 1 ? 'ies' : ''} at the ${year} Global AI Awards.`
        : `Tight race this year — keep scaling your benchmarks for ${year + 1}!`,
    categories,
    totalWins: wins.length,
    totalRepGain,
    totalHypeGain,
  };
}

export function generateStudioCrisis(state: GameState, kind?: StudioCrisis['kind']): StudioCrisis {
  const pool: StudioCrisis['kind'][] = ['thermal_spike', 'power_brownout'];
  if ((state.employees || []).length > 0) pool.push('talent_poach');
  const chosen = kind && pool.includes(kind) ? kind : pool[Math.floor(Math.random() * pool.length)];

  if (chosen === 'thermal_spike') {
    return {
      id: `crisis_therm_${Date.now()}`,
      kind: 'thermal_spike',
      title: 'Cluster Thermal Spike',
      summary: 'GPU intake temps jumped above 88°C in Rack Row B. Immediate action required to avoid silicon degradation.',
      severity: 'critical',
      date: state.currentDate,
      choices: [
        {
          id: 'emergency_cool',
          label: 'Rent Mobile Chillers ($18k)',
          description: 'Bring external liquid cooling online immediately. Keeps training speed intact.',
          cost: 18000,
          effectLabel: '-$18k · +6% GPU Health · No Delay',
          cashDelta: -18000,
          reputationDelta: 2,
          brandDelta: 0,
          hardwareHealthDelta: 6,
          trainingDaysPenalty: 0,
        },
        {
          id: 'throttle_eco',
          label: 'Switch Cluster to Eco Mode',
          description: 'Drop power draw safely right away. Zero cash cost, slight training slowdown.',
          cost: 0,
          effectLabel: '$0 · Eco Mode · -4% Health',
          cashDelta: 0,
          reputationDelta: 0,
          brandDelta: 0,
          hardwareHealthDelta: -4,
          trainingDaysPenalty: 2,
          setPowerEco: true,
        },
      ],
    };
  }

  if (chosen === 'power_brownout') {
    return {
      id: `crisis_pwr_${Date.now()}`,
      kind: 'power_brownout',
      title: 'Substation Power Brownout',
      summary: 'Regional grid fluctuations just knocked out 30% of data center capacity right in the middle of peak traffic.',
      severity: 'elevated',
      date: state.currentDate,
      choices: [
        {
          id: 'backup_gen',
          label: 'Fire Backup Diesel + Cloud Burst ($22k)',
          description: 'Seamless failover keeps API latency crisp and customers delighted.',
          cost: 22000,
          effectLabel: '-$22k · +3% Reputation · +4% Hype',
          cashDelta: -22000,
          reputationDelta: 3,
          brandDelta: 4,
          hardwareHealthDelta: 0,
          trainingDaysPenalty: 0,
        },
        {
          id: 'graceful_queue',
          label: 'Queue Requests Gracefully ($0)',
          description: 'Pause training briefly and protect cash reserves until grid stabilizes.',
          cost: 0,
          effectLabel: '$0 · -2% Reputation · +3d Training',
          cashDelta: 0,
          reputationDelta: -2,
          brandDelta: -2,
          hardwareHealthDelta: 0,
          trainingDaysPenalty: 3,
        },
      ],
    };
  }

  const targetEmp = state.employees[Math.floor(Math.random() * state.employees.length)];
  const retentionCost = Math.max(12000, Math.round((targetEmp?.salaryMonthly || 9000) * 1.5));
  return {
    id: `crisis_poach_${Date.now()}`,
    kind: 'talent_poach',
    title: 'Rival Talent Poaching Offer',
    summary: `A frontier competitor just offered ${targetEmp?.name || 'a key engineer'} a massive signing package to jump ship.`,
    severity: 'elevated',
    date: state.currentDate,
    targetEmployeeName: targetEmp?.name,
    choices: [
      {
        id: 'counter_bonus',
        label: `Match Retention Bonus ($${Math.round(retentionCost / 1000)}k)`,
        description: `Lock in ${targetEmp?.name || 'your lead'} and signal loyalty across the whole lab.`,
        cost: retentionCost,
        effectLabel: `-$${Math.round(retentionCost / 1000)}k · +3% Rep · Team Stays`,
        cashDelta: -retentionCost,
        reputationDelta: 3,
        brandDelta: 1,
        hardwareHealthDelta: 0,
        trainingDaysPenalty: 0,
        hireRetentionCost: true,
      },
      {
        id: 'decline_match',
        label: 'Hold Salary Discipline ($0)',
        description: 'Preserve treasury cash, risking a brief morale and PR dip.',
        cost: 0,
        effectLabel: '$0 · -3% Rep · -2% Hype',
        cashDelta: 0,
        reputationDelta: -3,
        brandDelta: -2,
        hardwareHealthDelta: 0,
        trainingDaysPenalty: 1,
      },
    ],
  };
}

export const CRAB_MISSION_CATALOG: Record<
  CrabMissionType,
  {
    type: CrabMissionType;
    title: string;
    description: string;
    days: number;
    dispatchCost: number;
    baseCash: number;
    repGain: number;
    benchmarkBoost: number;
    cooldownDays: number;
    badge: string;
  }
> = {
  bug_bounty: {
    type: 'bug_bounty',
    title: 'Bug Bounty Sweep',
    description: 'Deploy your crab agent to hunt verified security bugs in sandboxed open-source repos.',
    days: 4,
    dispatchCost: 3500,
    baseCash: 18500,
    repGain: 3,
    benchmarkBoost: 1,
    cooldownDays: 7,
    badge: 'Cash & Coding',
  },
  data_crawl: {
    type: 'data_crawl',
    title: 'Synthetic Data Synthesis',
    description: 'Curate high-signal reasoning traces to lift model accuracy and Arena Elo.',
    days: 5,
    dispatchCost: 2800,
    baseCash: 11000,
    repGain: 2,
    benchmarkBoost: 1,
    cooldownDays: 9,
    badge: '+1 Benchmark',
  },
  safety_redteam: {
    type: 'safety_redteam',
    title: 'Autonomous Red-Team Audit',
    description: 'Run self-adversarial jailbreak tests to earn enterprise safety trust grants.',
    days: 3,
    dispatchCost: 3000,
    baseCash: 14500,
    repGain: 4,
    benchmarkBoost: 1,
    cooldownDays: 7,
    badge: '+4 Reputation',
  },
};

export function createCrabMission(
  type: CrabMissionType,
  model: TrainedModel,
  date: GameDate
): CrabMission {
  const tpl = CRAB_MISSION_CATALOG[type];
  const scoreMult = 1 + Math.min(0.6, Math.max(0, (model.benchmarks.overallScore - 60) / 100));
  return {
    id: `crab_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    type,
    title: tpl.title,
    description: tpl.description,
    modelId: model.id,
    modelName: model.name,
    totalDays: tpl.days,
    daysRemaining: tpl.days,
    dispatchCost: tpl.dispatchCost,
    cashReward: Math.round(tpl.baseCash * scoreMult),
    repReward: tpl.repGain,
    benchmarkBoost: tpl.benchmarkBoost,
    status: 'running',
    startedDate: date,
  };
}
