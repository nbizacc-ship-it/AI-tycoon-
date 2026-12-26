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
} from './types';
import { GPU_CATALOG, OFFICE_TIER_DATA, PRODUCT_FEATURES } from './constants';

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

  for (const item of inventory) {
    const hw = gpuCatalog.find((h) => h.id === item.hardwareId);
    if (!hw) continue;
    const count = item.quantityOwned + item.quantityRented;
    totalGpus += count;
    // Degraded health slightly impacts effective TFlops (100% -> 1.0, 70% -> 0.85)
    const healthFactor = 0.5 + 0.5 * ((item.healthPercent ?? 100) / 100);
    totalTFlops += Math.round(count * hw.teraFlops * healthFactor);
    monthlyHardwareCost += item.quantityRented * hw.monthlyRent;
    monthlyPowerCost += count * hw.monthlyElectricity;
  }

  // Custom taped-out ASICs
  for (const asic of customAsics) {
    if (asic.isTapedOut && asic.producedChipsCount > 0) {
      totalGpus += asic.producedChipsCount;
      totalTFlops += asic.producedChipsCount * asic.targetTFlops;
      monthlyPowerCost += asic.producedChipsCount * Math.round(asic.powerWatts * 0.12);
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
  researchSpeedMultiplier: number;
  productDemandMultiplier: number;
  churnReductionFactor: number;
  infraCostMultiplier: number;
} {
  let scientistScore = 0;
  let scientistCount = 0;
  let demandScore = 0;
  let reliabilityScore = 0;
  let infraScore = 0;

  for (const emp of employees) {
    const effectiveProd = Math.min(115, emp.productivity + globalProductivityBonus) / 100;
    const levelBoost = 1 + (Math.max(1, emp.level) - 1) * 0.12;
    const contribution = effectiveProd * levelBoost;

    if (emp.role === 'scientist') {
      scientistCount += 1;
      scientistScore += contribution;
    } else if (emp.role === 'marketing') {
      demandScore += contribution * 0.16;
    } else if (emp.role === 'product') {
      demandScore += contribution * 0.10;
      reliabilityScore += contribution * 0.08;
    } else if (emp.role === 'engineer') {
      reliabilityScore += contribution * 0.10;
    } else if (emp.role === 'infrastructure') {
      infraScore += contribution * 0.08;
    }
  }

  const researchSpeedMultiplier = +Math.min(3.0, 1 + scientistScore * 0.35).toFixed(2);
  const productDemandMultiplier = +Math.min(2.2, 1 + demandScore).toFixed(2);
  const churnReductionFactor = +Math.max(0.68, 1 - Math.min(0.32, reliabilityScore * 0.5)).toFixed(2);
  const infraCostMultiplier = +Math.max(0.75, 1 - Math.min(0.25, infraScore * 0.6)).toFixed(2);

  return {
    scientistCount,
    researchSpeedMultiplier,
    productDemandMultiplier,
    churnReductionFactor,
    infraCostMultiplier,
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
  activeParamsB?: number
): number {
  if (allocatedGpus <= 0) return 999;

  // For sparse MoE, active parameters govern forward/backward FLOPs per token
  const effectiveParamsB =
    activeParamsB && activeParamsB > 0 ? Math.min(paramsB, activeParamsB) : paramsB;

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
  const effectiveChinchillaParams =
    activeParamsB && activeParamsB > 0
      ? Math.min(paramsB, activeParamsB)
      : architecture === 'moe'
      ? Math.max(1, paramsB * 0.18)
      : paramsB;
  const optimalRatio = effectiveChinchillaParams >= 100 ? 15 : 20;
  const actualRatio = tokensB / Math.max(effectiveChinchillaParams, 0.05);
  const undertrainedPenalty = actualRatio < 4 && tokensB < 100 ? 0.72 : 1.0;
  const ratioEfficiency = Math.min(Math.max(actualRatio / optimalRatio, paramsB >= 150 ? 0.65 : 0.4), 1.35) * undertrainedPenalty;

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

  const codeWeightBonus = (datasetBlend.codePct / 100) * 16;
  const mathWeightBonus = (datasetBlend.mathPct / 100) * 18;
  const syntheticWeightBonus = (datasetBlend.syntheticPct / 100) * 12;

  const teamSkillFactor = Math.min(0.45, researcherCount * 0.04) * (avgResearcherSkill / 100);
  // Logarithmic parameter scale spanning 0.1B prototypes (~12) up to 2,000B frontier (~66)
  const basePower = Math.log10(Math.max(paramsB, 0.1) * 10 + 1) * 14.2;
  const rawScore = (basePower * ratioEfficiency * archBonus) + researchBonus + (teamSkillFactor * 14);

  const mmlu = Math.min(Math.max(Math.round(rawScore * 0.88 + (datasetBlend.webPct / 100) * 6), 20), 98);
  const coding = Math.min(Math.max(Math.round(rawScore * (researchIds.includes('res_code_specialization') ? 1.05 : 0.78) + codeWeightBonus), 14), 98);
  const reasoning = Math.min(Math.max(Math.round(rawScore * (researchIds.includes('res_reasoning_cot') ? 1.12 : 0.76) + mathWeightBonus + syntheticWeightBonus), 15), 99);
  const writing = Math.min(Math.max(Math.round(rawScore * (researchIds.includes('res_rlhf') ? 1.04 : 0.85) + 4), 22), 98);
  const safety = Math.min(Math.max(Math.round((researchIds.includes('res_safety_alignment') ? 88 : 48) + (researchIds.includes('res_rlhf') ? 8 : 0) + Math.min(3, paramsB / 300)), 20), 99);
  const gpqaDiamond = Math.min(Math.max(Math.round(reasoning * 0.78 + mathWeightBonus * 0.6), 10), 94);

  const arenaElo = Math.round(960 + Math.min(130, rawScore) * 4.1);

  const effectiveInferenceParams = architecture === 'moe' ? Math.max(0.5, paramsB * 0.12) : Math.max(0.3, paramsB);
  const latencyTokensSec = Math.round(
    Math.max(18, (architecture === 'moe' ? 110 : 65) * (hyperparams.precision === 'FP8' ? 1.45 : 1.0) / Math.pow(effectiveInferenceParams, 0.36))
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
  for (const featId of product.enabledFeatures) {
    const feat = PRODUCT_FEATURES.find((f) => f.id === featId);
    if (feat) {
      featureMultiplier *= feat.demandMultiplier;
      featureMaintenance += feat.monthlyMaintenance;
    }
  }

  const price = Math.max(product.monthlySubscriptionPrice, 1);
  const fairPrice = Math.max(10, Math.round((modelScore / 100) * 50));
  const priceAttractiveness = Math.max(0.25, Math.min(2.0, fairPrice / price));

  const brandFactor = Math.max(0.18, (brandAwareness + 20) / 100);
  const qualityFactor = Math.max(0.45, modelScore / 52);
  const reviewBonus = product.reviewScore ? product.reviewScore / 7.5 : 1.0;
  const teamDemandMod = teamModifiers?.demandMultiplier ?? 1.0;
  const teamChurnMod = teamModifiers?.churnReductionFactor ?? 1.0;
  const teamInfraMod = teamModifiers?.infraCostMultiplier ?? 1.0;

  let categoryScale = 140;
  if (product.category === 'chatbot') categoryScale = 260;
  if (product.category === 'coding_assistant') categoryScale = 180;
  if (product.category === 'enterprise_agent') categoryScale = 90;

  // Consumer/D2C subscriber target (reduced if Enterprise-only, full in D2C/Hybrid)
  const d2cFactor = channel === 'enterprise_licensing' ? 0.15 : 1.0;
  const targetSubscribers = Math.round(
    categoryScale * brandFactor * qualityFactor * priceAttractiveness * featureMultiplier * reviewBonus * teamDemandMod * d2cFactor
  );

  const monthlyGrossAdditions = Math.round(
    Math.max(4, ((targetSubscribers * 0.14) + (brandAwareness * 2.2) * (reviewBonus > 1.1 ? 1.5 : 1.0)) * teamDemandMod * d2cFactor)
  );

  const effectiveChurnRate = (product.churnRate ?? 0.035) * teamChurnMod;
  const monthlyChurnCount = Math.round(product.activeSubscribers * effectiveChurnRate);

  const apiPrice = Math.max(product.apiPricePerMillionTokens, 0.1);
  const apiPriceAttractiveness = Math.max(0.3, 3.5 / (apiPrice + 1.2));
  const targetTokensMillion = +Math.max(
    0.5,
    Math.max(product.activeSubscribers, 10) * 2.6 * apiPriceAttractiveness * (modelScore / 50)
  ).toFixed(1);

  // Enterprise Licensing Economics
  const entEnabled = channel === 'enterprise_licensing' || channel === 'hybrid';
  const entPrice = Math.max(1000, product.enterprisePriceMonthly || 8500);
  const fairEntPrice = Math.max(3000, Math.round((modelScore / 100) * 18000));
  const entAttractiveness = Math.max(0.2, Math.min(2.2, fairEntPrice / entPrice));
  const enterpriseContractsTarget = entEnabled
    ? Math.max(1, Math.round(14 * brandFactor * qualityFactor * entAttractiveness * reviewBonus * teamDemandMod))
    : 0;
  const currentEntContracts = entEnabled ? Math.max(product.enterpriseContracts || 1, 0) : 0;
  const enterpriseMonthlyRevenue = entEnabled ? currentEntContracts * entPrice : 0;

  const monthlyRevenue = Math.round(
    (product.activeSubscribers * product.monthlySubscriptionPrice) +
    (targetTokensMillion * product.apiPricePerMillionTokens) +
    enterpriseMonthlyRevenue
  );

  // Operational Inference & Hosting Costs
  // Effective serving cost scales gently with log(paramsB) for MoE/frontier rather than exploding linearly
  const perSubParamCost = Math.min(2.5, 0.18 + Math.sqrt(Math.max(paramsB, 0.5)) * 0.06);
  const serverlessMarkup = hostingMode === 'cloud_serverless' ? 1.35 : 1.0;
  const inferenceServer = Math.round(product.activeSubscribers * perSubParamCost * teamInfraMod * serverlessMarkup);
  const enterpriseServingCost = Math.round(currentEntContracts * (180 + Math.sqrt(paramsB) * 35) * teamInfraMod * serverlessMarkup);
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
  };
} {
  let subscriptionsRev = 0;
  let apiRev = 0;
  let enterpriseRev = 0;
  let productOperations = 0;

  for (const prod of state.products) {
    subscriptionsRev += Math.round(prod.activeSubscribers * prod.monthlySubscriptionPrice);
    apiRev += Math.round(prod.monthlyApiTokensMillion * prod.apiPricePerMillionTokens);
    enterpriseRev += Math.round(prod.enterpriseMonthlyRevenue || 0);
    productOperations += prod.monthlyServerCost;
  }

  const freelanceRev = 0;
  const totalRevenue = subscriptionsRev + apiRev + enterpriseRev;

  const teamMods = calculateTeamModifiers(state.employees, state.globalProductivityBonus ?? 0);
  const salaries = state.employees.reduce((acc, emp) => acc + emp.salaryMonthly, 0);

  const { monthlyHardwareCost, monthlyPowerCost } = calculateAvailableCompute(
    state.hardwareInventory,
    state.customAsics,
    GPU_CATALOG
  );
  const adjustedPowerCost = Math.round(monthlyPowerCost * teamMods.infraCostMultiplier);

  const officeData = OFFICE_TIER_DATA.find((o) => o.tier === state.officeTier) || OFFICE_TIER_DATA[0];
  const officeRent = officeData.monthlyRent;

  const activeCampaignSpend = (state.marketingCampaigns || []).reduce(
    (sum, c) => sum + (c.monthsRemaining > 0 ? c.monthlyCost : 0),
    0
  );
  const marketing = state.marketingMonthlySpend + activeCampaignSpend;
  const cloudStorage = 150 + (state.trainedModels.length * 80) + (state.products.length * 120);

  const totalExpenses =
    salaries +
    monthlyHardwareCost +
    adjustedPowerCost +
    officeRent +
    marketing +
    cloudStorage +
    productOperations;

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
    id: `fl_rnd_${Date.now()}_${idSuffix}`,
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
