import {
  GameState,
  GameMode,
  GameDate,
  Employee,
  EmployeeRole,
  TrainedModel,
  ActiveTrainingJob,
  GameNotification,
  SocialFeedItem,
  EmployeeResume,
  SandboxConfig,
  BreakingHeadline,
} from './types';
import {
  FREELANCE_CONTRACTS,
  RESEARCH_TREE,
  INITIAL_COMPETITORS,
  HISTORICAL_EVENTS,
  OFFICE_TIER_DATA,
  INITIAL_CHAT_CONTACTS,
  INITIAL_REELS_FEED,
  INITIAL_GITHUB_REPOS,
  COMPETITOR_MODEL_TIMELINE,
} from './constants';
import {
  calculateBenchmarkScores,
  calculateProductEconomics,
  calculateMonthlyFinances,
  generateRandomFreelanceContract,
  calculateTeamModifiers,
  syncFinancialEstimates,
  EMPLOYEE_ROLE_META,
  createBreakingHeadline,
  calculateClusterThermals,
  evaluateAnnualAiOscars,
  generateStudioCrisis,
} from './rules';
import {
  getDaysInMonth,
  toDayStamp,
  createBlackoutIncident,
  createDynamicIndustryEvent,
  getMarketPressureMultiplier,
  calculateAllocatedGpuCount,
} from './features';
import {
  advancePipelineTelemetry,
  applyPipelineModifiersToBenchmarks,
  buildPipelineLineageSummary,
} from './llmPipeline';
import {
  advanceAutopilotTaskStep,
  createOfficeChaosEvent,
  createRivalShowdownEncounter,
  syncCrabHqUnlocks,
} from './extendedFeatures';
import {
  computeAntitrustState,
  createDefaultAntitrustState,
  createDefaultRetailRegions,
  createDefaultRivalHoldings,
  createDefaultStockExchange,
  processMonthlyExchangeTick,
  processMonthlyRetailAndLogistics,
} from './devicesTycoon';
import { calculateCompanyValuation } from './rules';

const UNIVERSITIES = [
  'Stanford University', 'MIT CSAIL', 'UC Berkeley EECS', 'Carnegie Mellon (CMU)',
  'University of Oxford', 'ETH Zürich', 'Tsinghua University', 'University of Cambridge'
];

const PRIOR_COMPANIES = [
  'Google Brain', 'OpenAI', 'Meta AI (FAIR)', 'Google DeepMind',
  'Nvidia AI Research', 'Microsoft Research', 'Scale AI', 'Amazon AWS AI Labs'
];

const PAPERS_POOL = [
  'FlashAttention-2: Faster Attention with Better Parallelism',
  'Direct Preference Optimization: Your Language Model is Secretly a Reward Model',
  'Scaling Laws for Autoregressive Neural Language Models',
  'DeepSeek-R1: Incentivizing Reasoning in LLMs via Reinforcement Learning',
  'Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism',
  'Mixture of Experts with Expert Choice Routing and Capacity Control'
];

const TECH_STACK_POOL = [
  ['PyTorch', 'Triton', 'CUDA C++', 'Megatron-LM', 'FlashAttention'],
  ['JAX', 'XLA', 'Ray', 'vLLM', 'TensorRT-LLM'],
  ['HuggingFace', 'Deepspeed', 'Slurm', 'NCCL', 'Weights & Biases'],
  ['FastAPI', 'Kubernetes', 'Prometheus', 'Docker', 'Triton Inference Server']
];

const FIRST_NAMES = [
  'Elena', 'Alex', 'Marcus', 'Priya', 'David', 'Sophia', 'Kenji', 'Sarah', 'Li', 'Hassan',
  'Maya', 'Julian', 'Chloe', 'Wei', 'Amara', 'Lucas', 'Fatima', 'Nikolai', 'Aria', 'Mateo'
];

const LAST_NAMES = [
  'Vance', 'Chen', 'Sutskever', 'Patel', 'Novak', 'Kim', 'O\'Connor', 'Al-Mansoor', 'Zhao', 'Dubois',
  'Müller', 'Rao', 'Kovacs', 'Takahashi', 'Santos', 'Lindqvist', 'Nakamoto', 'Iyer', 'Larsson', 'Volkov'
];

const COUNTRIES = [
  { name: 'United States', code: 'US', flag: '🇺🇸' },
  { name: 'United Kingdom', code: 'GB', flag: '🇬🇧' },
  { name: 'France', code: 'FR', flag: '🇫🇷' },
  { name: 'Germany', code: 'DE', flag: '🇩🇪' },
  { name: 'Canada', code: 'CA', flag: '🇨🇦' },
  { name: 'Japan', code: 'JP', flag: '🇯🇵' },
  { name: 'Switzerland', code: 'CH', flag: '🇨🇭' },
  { name: 'Singapore', code: 'SG', flag: '🇸🇬' },
];

export function generateCandidate(seed: number, year: number): Employee {
  const fName = FIRST_NAMES[seed % FIRST_NAMES.length];
  const lName = LAST_NAMES[(seed * 7) % LAST_NAMES.length];
  const roles: EmployeeRole[] = [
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
  ];
  const role = roles[Math.abs(seed * 3 + Math.floor(seed / 2)) % roles.length];
  const meta = EMPLOYEE_ROLE_META[role];
  const baseSalary = meta.baseSalary;

  const yearDiff = Math.max(0, year - 2019);
  const salary = Math.round(baseSalary * (1 + yearDiff * 0.07));

  const productivity = 68 + ((seed * 13) % 28);
  const creativity = 62 + ((seed * 17) % 34);
  const loyalty = 72 + ((seed * 19) % 24);
  const avatarIndex = (seed * 2) % 4; // 0, 1, 2, 3

  const country = COUNTRIES[seed % COUNTRIES.length];
  const experienceYears = 3 + (seed % 9);
  const age = 22 + (seed % 14);
  const rating = Math.min(99, Math.max(72, Math.round((productivity * 0.4) + (creativity * 0.35) + (loyalty * 0.25))));

  const detailedBios = [
    `${meta.title} with ${experienceYears} years of hands-on AI industry leadership. ${meta.benefit}. Prior to entering the talent market, served at ${PRIOR_COMPANIES[(seed * 3) % PRIOR_COMPANIES.length]} shipping production systems at scale.`,
    `Accomplished ${meta.title} holding a ${role === 'scientist' || role === 'safety_researcher' ? 'Ph.D.' : 'Master\'s'} from ${UNIVERSITIES[seed % UNIVERSITIES.length]}. Built automated pipelines for ${meta.autoAction.toLowerCase()} and rigorous benchmark reproducibility.`,
    `Frontier ${meta.title} focused on autonomous excellence. ${meta.benefit}. Known for crisp execution across global teams and zero-downtime launches.`,
  ];

  const resume: EmployeeResume = {
    university: UNIVERSITIES[seed % UNIVERSITIES.length],
    degree: role === 'scientist' || role === 'safety_researcher' ? 'Ph.D. in Computer Science (AI)' : 'M.S. in Electrical Engineering & CS',
    priorCompany: PRIOR_COMPANIES[(seed * 3) % PRIOR_COMPANIES.length],
    yearsExperience: experienceYears,
    country: country.name,
    countryCode: country.code,
    countryFlag: country.flag,
    age,
    rating,
    signatureName: `${fName} ${lName}`,
    keyPublications: [
      PAPERS_POOL[seed % PAPERS_POOL.length],
      PAPERS_POOL[(seed + 2) % PAPERS_POOL.length]
    ],
    techStack: TECH_STACK_POOL[seed % TECH_STACK_POOL.length],
    bio: detailedBios[seed % detailedBios.length],
  };

  return {
    id: `emp_${Date.now()}_${seed}`,
    name: `${fName} ${lName}`,
    role,
    avatarSeed: seed,
    avatarIndex,
    salaryMonthly: salary,
    productivity,
    creativity,
    loyalty,
    level: 1 + (seed % 3),
    resume,
    status: 'working',
  };
}

export function createInitialState(
  mode: GameMode = 'historical',
  config?: Partial<GameState> & { sandboxConfig?: SandboxConfig }
): GameState {
  const { sandboxConfig, ...stateOverrides } = config || {};
  const startYear = mode === 'sandbox' ? (sandboxConfig?.startingYear ?? 2019) : 2019;
  const initialDate: GameDate = { year: startYear, month: 1, day: 1 };

  const candidatePool: Employee[] = [
    { ...generateCandidate(12, startYear), role: 'marketing' as const },
    { ...generateCandidate(34, startYear), role: 'ai_architect' as const },
    { ...generateCandidate(56, startYear), role: 'finetune_expert' as const },
    { ...generateCandidate(78, startYear), role: 'agent_engineer' as const },
    generateCandidate(91, startYear),
    generateCandidate(107, startYear),
  ].map((c, i) => ({
    ...c,
    salaryMonthly: Math.round(EMPLOYEE_ROLE_META[c.role].baseSalary * (1 + Math.max(0, startYear - 2019) * 0.07)),
    resume: {
      ...c.resume,
      bio: `${EMPLOYEE_ROLE_META[c.role].title}: ${EMPLOYEE_ROLE_META[c.role].benefit}. Former lead at ${PRIOR_COMPANIES[i % PRIOR_COMPANIES.length]}.`,
    },
  }));

  const initialFeed: SocialFeedItem[] = [
    {
      id: 'feed_init_1',
      date: initialDate,
      author: 'AI Research Weekly',
      handle: '@airesearch',
      avatarLetter: 'AR',
      avatarBg: 'bg-emerald-600',
      content: `Happy ${startYear}! Deep learning researchers are scaling self-attention architectures and distributed GPU clusters. A new wave of frontier labs is emerging.`,
      tag: 'news',
      likes: 342,
      retweets: 89,
      verified: true,
    },
    {
      id: 'feed_init_2',
      date: { year: startYear, month: 1, day: 2 },
      author: 'TechChronicle',
      handle: '@techchronicle',
      avatarLetter: 'TC',
      avatarBg: 'bg-indigo-600',
      content: 'Early-stage startup founders in Silicon Valley and Europe report skyrocketing demand for Python data engineering, attention layer implementations, and tokenizers.',
      tag: 'market',
      likes: 189,
      retweets: 42,
      verified: true,
    },
  ];

  const unlockedForSandbox =
    mode === 'sandbox'
      ? RESEARCH_TREE.filter((r) => r.historicalYear <= startYear).map((r) => r.id)
      : [];

  const isInfiniteCash = mode === 'sandbox' && !!sandboxConfig?.infiniteCash;
  const startingCash =
    mode === 'sandbox'
      ? isInfiniteCash
        ? 999999999999
        : (sandboxConfig?.startingCash ?? 500000)
      : 7500;
  const startingTier =
    mode === 'sandbox' ? (sandboxConfig?.startingTier ?? 2) : 1;
  const isBedroomScale =
    mode === 'sandbox' &&
    (sandboxConfig?.starterScale === 'bedroom_infinite' ||
      (startingTier === 1 && sandboxConfig?.starterScale !== 'frontier_billionaire'));
  const isBillionaireScale =
    mode === 'sandbox' &&
    !isBedroomScale &&
    (sandboxConfig?.starterScale === 'frontier_billionaire' ||
      startingTier === 5 ||
      (!isInfiniteCash && startingCash >= 500000000));

  const sandboxGpus =
    mode === 'sandbox'
      ? isBillionaireScale
        ? [{ hardwareId: 'gpu_b200', quantityOwned: 256, quantityRented: 0, healthPercent: 100, monthsInService: 0 }]
        : startingTier === 1
        ? [{ hardwareId: startYear >= 2023 ? 'gpu_h100' : 'gpu_v100', quantityOwned: 2, quantityRented: 0, healthPercent: 100, monthsInService: 0 }]
        : startYear >= 2023
        ? [{ hardwareId: 'gpu_h100', quantityOwned: 4, quantityRented: 4, healthPercent: 100, monthsInService: 0 }]
        : [{ hardwareId: 'gpu_v100', quantityOwned: 4, quantityRented: 4, healthPercent: 100, monthsInService: 0 }]
      : [];

  const sandboxEmployees: Employee[] = isBillionaireScale
    ? [
        { ...generateCandidate(201, startYear), role: 'scientist', productivity: 94, level: 3 },
        { ...generateCandidate(202, startYear), role: 'scientist', productivity: 92, level: 3 },
        { ...generateCandidate(203, startYear), role: 'infrastructure', productivity: 93, level: 3 },
        { ...generateCandidate(204, startYear), role: 'marketing', productivity: 90, level: 3 },
      ]
    : [];

  const baseState: GameState = {
    version: 1,
    mode,
    companyName: stateOverrides.companyName || 'Apex AI',
    founderName: stateOverrides.founderName || 'Solo Founder',
    currentDate: initialDate,
    speed: 1,
    cash: startingCash,
    infiniteCash: isInfiniteCash,
    reputation: mode === 'sandbox' ? (isBillionaireScale ? 78 : isBedroomScale ? 18 : 50) : 10,
    officeTier: startingTier,
    economicDifficulty: sandboxConfig?.difficulty ?? 'standard',
    globalProductivityBonus: 0,
    founderEquityPercent: 100,
    completedFundingRounds: [],
    coffeeBoostDaysRemaining: 0,
    peakSubscribers: 0,

    freelanceContracts: [...FREELANCE_CONTRACTS],
    activeContract: null,
    completedContractCount: 0,

    unlockedResearchIds: mode === 'sandbox'
      ? (unlockedForSandbox.length > 0 ? unlockedForSandbox : ['res_linear_grad', 'res_transformer', 'res_mixed_prec'])
      : [],
    activeResearch: null,

    hardwareInventory: sandboxGpus,
    customAsics: [],

    trainedModels: [],
    activeTrainingJob: null,

    products: [],
    employees: sandboxEmployees,
    candidatePool,

    marketingMonthlySpend: 0,
    marketingCampaigns: [],
    brandAwareness: mode === 'sandbox' ? (isBillionaireScale ? 60 : isBedroomScale ? 10 : 25) : 5,

    financialHistory: [],
    monthlyRevenueEst: 0,
    monthlyExpenseEst: 850,

    competitors: (JSON.parse(JSON.stringify(INITIAL_COMPETITORS)) as GameState['competitors']).map((comp) => {
      const roadmap = COMPETITOR_MODEL_TIMELINE[comp.id] || [];
      const milestone = roadmap
        .filter((m) => m.year <= startYear)
        .sort((a, b) => b.year - a.year)[0];
      if (!milestone) return comp;
      return {
        ...comp,
        latestModelName: milestone.modelName,
        latestModelScore: Math.max(comp.latestModelScore, milestone.minScore),
      };
    }),
    socialFeed: initialFeed,
    notifications: [
      {
        id: 'notif_welcome',
        date: initialDate,
        title: 'Welcome to AI Tycoon',
        message:
          mode === 'sandbox'
            ? isInfiniteCash
              ? `January ${startYear}. Sandbox Unlimited Treasury ($∞) active in Tier ${startingTier}. Prototype fast, open-source on HuggingFace/GitHub, or scale frontier clusters freely!`
              : isBillionaireScale
              ? `January ${startYear}. Billionaire Frontier Campus initialized with 256x Blackwell B200s and senior staff. Ready to challenge GPT-6 Astra, DeepSeek R1 & Claude Fable 5.1!`
              : `January ${startYear}. Sandbox lab initialized with frontier compute and strategic capital. Start training models or expanding your team!`
            : 'January 2019. You are in your modest rented room with a laptop and smartphone. Check your phone for freelance contracts to build early capital!',
        type: 'info',
        read: false,
      },
    ],

    // Phone Apps Data
    chatContacts: JSON.parse(JSON.stringify(INITIAL_CHAT_CONTACTS)),
    reelsFeed: JSON.parse(JSON.stringify(INITIAL_REELS_FEED)),
    companyPosts: [],
    githubRepos: JSON.parse(JSON.stringify(INITIAL_GITHUB_REPOS)),

    activeEventModal: null,
    resolvedEventIds: [],
    pendingHeadline: null,
    shownHeadlineIds: [],
    headlineHistory: [],
    sandboxRunsCount: 0,

    milestones: {
      firstFreelanceDone: mode === 'sandbox',
      companyIncorporated: mode === 'sandbox',
      firstResearchDone: mode === 'sandbox',
      firstGpuPurchased: mode === 'sandbox',
      firstModelTrained: false,
      firstProductLaunched: false,
      officeUpgraded: mode === 'sandbox' && startingTier > 1,
      reachedOneMillionRevenue: false,
      firstAgentEscape: false,
    },

    isGameOver: false,
    isPaused: false,
    hardwareDevices: [],
    retailRegions: createDefaultRetailRegions(),
    stockExchange: createDefaultStockExchange(stateOverrides.companyName || 'Apex AI'),
    rivalHoldings: createDefaultRivalHoldings(
      (JSON.parse(JSON.stringify(INITIAL_COMPETITORS)) as GameState['competitors'])
    ),
    antitrustState: createDefaultAntitrustState(),
    appVisualThemes: {},
    devicePatchesApplied: 0,
    ...stateOverrides,
  };

  return syncFinancialEstimates(baseState);
}

export function advanceDate(date: GameDate): { newDate: GameDate; isNewMonth: boolean; isNewYear: boolean } {
  let { year, month, day } = date;
  day += 1;
  let isNewMonth = false;
  let isNewYear = false;

  // AT-10: Real Gregorian leap-year calendar (Feb 29 included)
  const maxDays = getDaysInMonth(year, month);

  if (day > maxDays) {
    day = 1;
    month += 1;
    isNewMonth = true;
    if (month > 12) {
      month = 1;
      year += 1;
      isNewYear = true;
    }
  }

  return { newDate: { year, month, day }, isNewMonth, isNewYear };
}

export function tickSimulation(state: GameState): GameState {
  if (state.isGameOver || state.isPaused || state.speed === 0) {
    return state;
  }

  const newState: GameState =
    typeof structuredClone === 'function'
      ? structuredClone(state)
      : JSON.parse(JSON.stringify(state));
  const { newDate, isNewMonth } = advanceDate(newState.currentDate);
  newState.currentDate = newDate;

  // Tick optional Espresso / Team Morale boost
  const activeCoffeeBoost = (newState.coffeeBoostDaysRemaining || 0) > 0;
  if (activeCoffeeBoost) {
    newState.coffeeBoostDaysRemaining = Math.max(0, (newState.coffeeBoostDaysRemaining || 0) - 1);
  }

  const effectiveBonus = (newState.globalProductivityBonus ?? 0) + (activeCoffeeBoost ? 12 : 0);
  const teamMods = calculateTeamModifiers(newState.employees || [], effectiveBonus);

  // 1. Progress Freelance Contract
  if (newState.activeContract) {
    newState.activeContract.daysRemaining -= 1;
    if (newState.activeContract.daysRemaining <= 0) {
      const reward = newState.activeContract.payment;
      const rep = newState.activeContract.reputationGain;
      if (!newState.infiniteCash) newState.cash += reward;
      newState.reputation = Math.min(100, newState.reputation + rep);
      newState.completedContractCount += 1;
      newState.milestones.firstFreelanceDone = true;

      newState.notifications.unshift({
        id: `notif_fl_${Date.now()}`,
        date: newDate,
        title: 'Freelance Contract Delivered!',
        message: `Delivered "${newState.activeContract.title}". Received $${reward.toLocaleString()} and +${rep}% reputation.`,
        type: 'success',
        read: false,
      });

      if (!newState.milestones.companyIncorporated && (newState.completedContractCount >= 2 || newState.cash >= 10000)) {
        newState.milestones.companyIncorporated = true;
        newState.notifications.unshift({
          id: `notif_inc_${Date.now()}`,
          date: newDate,
          title: 'Company Incorporated!',
          message: `${newState.companyName} is officially registered! You can now recruit researchers, lease offices, and build foundation models.`,
          type: 'success',
          read: false,
        });
      }

      newState.activeContract = null;
    }
  }

  // 2. Progress Research (accelerated by scientist headcount & productivity)
  if (newState.activeResearch) {
    const resDailyProgress =
      teamMods.researchSpeedMultiplier >= 1.8
        ? 2
        : teamMods.researchSpeedMultiplier >= 1.25 && newDate.day % 2 === 0
        ? 2
        : 1;
    newState.activeResearch.daysRemaining -= resDailyProgress;
    if (newState.activeResearch.daysRemaining <= 0) {
      const resId = newState.activeResearch.researchId;
      const resItem = RESEARCH_TREE.find((r) => r.id === resId);
      if (resItem && !newState.unlockedResearchIds.includes(resId)) {
        newState.unlockedResearchIds.push(resId);
        newState.milestones.firstResearchDone = true;
        newState.reputation = Math.min(100, newState.reputation + 4);

        newState.notifications.unshift({
          id: `notif_res_${Date.now()}`,
          date: newDate,
          title: 'Research Breakthrough!',
          message: `Published technical report on "${resItem.name}". New model capabilities and architecture scaling unlocked.`,
          type: 'success',
          read: false,
        });

        newState.socialFeed.unshift({
          id: `feed_res_${Date.now()}`,
          date: newDate,
          author: newState.companyName,
          handle: `@${newState.companyName.toLowerCase().replace(/\s+/g, '')}`,
          avatarLetter: newState.companyName.substring(0, 2).toUpperCase(),
          avatarBg: 'bg-cyan-600',
          content: `We just open-sourced our benchmark findings on "${resItem.name}". Full arXiv preprint and weights documentation live!`,
          tag: 'paper',
          likes: 280 + Math.round(newState.reputation * 8),
          retweets: 95 + Math.round(newState.reputation * 3),
          verified: true,
        });
      }
      newState.activeResearch = null;
    }
  }

  // 3. Progress Active Real-Life Training Job (AT-05 & AT-16: verify live GPU cluster capacity)
  let trainingCompletedToday = false;
  if (newState.activeTrainingJob) {
    const job = newState.activeTrainingJob;
    const ownedOrRentedGpus = calculateAllocatedGpuCount(newState);
    const customAsicChips = (newState.customAsics || []).reduce(
      (s, a) => s + (a.isTapedOut ? Math.max(0, a.producedChipsCount || 0) : 0),
      0
    );
    const burstGpus = Math.max(0, job.cloudBurstGpus || 0);
    const availableGpus = ownedOrRentedGpus + customAsicChips + burstGpus;

    if (availableGpus <= 0) {
      // Pause job if all GPUs were sold/returned — never complete with zero compute
      if (newDate.day % 5 === 1) {
        newState.notifications.unshift({
          id: `notif_train_paused_${Date.now()}`,
          date: newDate,
          title: `Training Paused: No GPUs Available`,
          message: `${job.modelName} is stalled because all cluster GPUs were sold or returned. Acquire or rent compute to resume.`,
          type: 'warning',
          read: false,
        });
      }
    } else {
      const thermals = calculateClusterThermals(
        newState.hardwareInventory,
        newState.customAsics,
        true,
        newState.coolingTier || 'air',
        newState.powerMode || 'standard'
      );
      const requiredGpus = Math.max(1, job.allocatedGpus || 1);
      const capacityRatio = Math.min(1.25, availableGpus / requiredGpus);
      const speedMult = Math.max(0.2, thermals.speedMultiplier * capacityRatio);
      job.daysCompleted = +(job.daysCompleted + speedMult).toFixed(2);

      // Advance steps realistically based on live capacity & thermal multiplier
      const stepsPerDay = Math.max(1, Math.round((job.totalSteps / Math.max(1, job.totalDays)) * speedMult));
      if (job.pipeline) {
        const pipeRes = advancePipelineTelemetry(
          job,
          speedMult,
          newState.unlockedResearchIds.includes('res_mixed_prec'),
          newDate
        );
        trainingCompletedToday = pipeRes.completed;
        if (pipeRes.phaseChangedTo && pipeRes.phaseChangedTo !== 'completed') {
          const phaseTitles: Record<string, string> = {
            pretraining: 'Pretraining Started',
            sft: 'Instruction SFT Started',
            alignment: `${job.pipeline.config.alignment.method.toUpperCase()} Alignment Started`,
            evaluation: 'Eval & Red-Team Started',
          };
          const phaseTitle = phaseTitles[pipeRes.phaseChangedTo];
          if (phaseTitle) {
            newState.notifications.unshift({
              id: `notif_phase_${Date.now()}_${pipeRes.phaseChangedTo}`,
              date: newDate,
              title: `${job.modelName}: ${phaseTitle}`,
              message: `LLM pipeline advanced to ${pipeRes.phaseChangedTo.replace('_', ' ')} on day ${Math.round(job.daysCompleted)}.`,
              type: 'info',
              read: false,
            });
          }
        }
        if (pipeRes.spikeTriggered) {
          newState.notifications.unshift({
            id: `notif_spike_${Date.now()}`,
            date: newDate,
            title: `Loss Spike: ${job.modelName}`,
            message: `Step ${pipeRes.spikeTriggered.step.toLocaleString()} jumped ${pipeRes.spikeTriggered.lossBefore} → ${pipeRes.spikeTriggered.lossAfter}. Open Live Run to rollback or clip gradients.`,
            type: 'warning',
            read: false,
          });
        }
      } else {
        job.currentStep = Math.min(job.totalSteps, job.currentStep + stepsPerDay);
        trainingCompletedToday = job.daysCompleted >= job.totalDays || job.currentStep >= job.totalSteps;
      }
    }

    if (!job.pipeline) {
      const progressFrac = Math.min(1.0, job.currentStep / Math.max(1, job.totalSteps));

      // Realistic loss decay: L(t) = 4.25 * exp(-3.2 * t) + 1.15 + noise
      const baseLoss = 4.25 * Math.exp(-3.2 * progressFrac) + 1.12;
      const noise = (Math.random() * 0.04 - 0.02);
      job.currentLoss = +(baseLoss + noise).toFixed(3);
      job.lossHistory.push(job.currentLoss);

      // Validation Perplexity = exp(loss)
      job.validationPerplexity = +(Math.exp(job.currentLoss)).toFixed(2);
      job.perplexityHistory.push(job.validationPerplexity);

      // Learning rate cosine schedule
      const peakLr = job.trainingHyperparams.learningRate;
      const minLr = peakLr * 0.1;
      job.learningRateNow = +(minLr + 0.5 * (peakLr - minLr) * (1 + Math.cos(Math.PI * progressFrac))).toExponential(2);

      // Checkpoint save triggers
      const milestoneSteps = [
        Math.round(job.totalSteps * 0.25),
        Math.round(job.totalSteps * 0.5),
        Math.round(job.totalSteps * 0.75),
      ];
      for (const ms of milestoneSteps) {
        if (job.currentStep >= ms && !job.checkpointsSaved.includes(ms)) {
          job.checkpointsSaved.push(ms);
          newState.notifications.unshift({
            id: `notif_ckpt_${Date.now()}_${ms}`,
            date: newDate,
            title: `Checkpoint Saved: Step ${ms}`,
            message: `Saved model weights shard for ${job.modelName}. Validation PPL: ${job.validationPerplexity}.`,
            type: 'info',
            read: true,
          });
        }
      }

      // Gradient spike check if missing mixed precision
      if (!newState.unlockedResearchIds.includes('res_mixed_prec') && progressFrac > 0.4 && !job.hadLossSpike && Math.random() < 0.12) {
        job.hadLossSpike = true;
        job.currentLoss += 1.4;
        job.lossHistory.push(job.currentLoss);
        newState.notifications.unshift({
          id: `notif_spike_${Date.now()}`,
          date: newDate,
          title: 'Training Instability Detected',
          message: 'Encountered gradient explosion! Researching Mixed Precision (BF16) and AdamW weight decay stabilizes loss.',
          type: 'warning',
          read: false,
        });
      }
    }

    if (trainingCompletedToday) {
      // Benchmark evaluation incorporating globalProductivityBonus
      const researchers = newState.employees.filter((e) => e.role === 'scientist');
      const bonus = newState.globalProductivityBonus ?? 0;
      const avgSkill = researchers.length > 0
        ? researchers.reduce((a, b) => a + Math.min(110, b.productivity + bonus), 0) / researchers.length
        : Math.min(100, 72 + bonus);

      const baseBench = calculateBenchmarkScores(
        job.parametersBillion,
        job.tokensBillion,
        job.architecture,
        job.datasetBlend,
        job.trainingHyperparams,
        newState.unlockedResearchIds,
        researchers.length + teamMods.architectCount,
        avgSkill,
        job.activeParametersBillion
      );
      const rawBenchmarks = {
        ...baseBench,
        safety: Math.min(99, baseBench.safety + teamMods.safetyBenchmarkBonus),
        overallScore: Math.min(
          99,
          baseBench.overallScore + (teamMods.architectCount > 0 ? Math.min(4, teamMods.architectCount * 2) : 0)
        ),
        latencyTokensSec: Math.round(baseBench.latencyTokensSec * (1 + Math.min(0.3, teamMods.architectCount * 0.1))),
      };

      const pipelineEval = job.pipeline
        ? applyPipelineModifiersToBenchmarks(rawBenchmarks, job.pipeline)
        : null;
      const benchmarks = pipelineEval ? pipelineEval.benchmarks : rawBenchmarks;
      if (job.pipeline && pipelineEval) {
        job.pipeline.evalReport = pipelineEval.report;
      }

      const newModel: TrainedModel = {
        id: `model_${Date.now()}`,
        name: job.modelName,
        version: `${newState.trainedModels.filter((m) => m.name.toLowerCase() === job.modelName.toLowerCase()).length + 1}.0`,
        architecture: job.architecture,
        parametersBillion: job.parametersBillion,
        activeParametersBillion: job.activeParametersBillion,
        contextLengthTokens: job.contextLengthTokens,
        trainedTokensBillion: job.tokensBillion,
        layers: job.layers,
        hiddenDim: job.hiddenDim,
        heads: job.heads,
        kvHeads: job.kvHeads,
        precision: job.precision,
        datasetBlend: job.datasetBlend,
        trainingHyperparams: job.trainingHyperparams,
        benchmarks,
        trainingCost: job.totalCost,
        createdDate: newDate,
        isProprietary: true,
        isOpenWeights: false,
        hasAgentHarness: !!job.hasAgentHarness,
        agentHarnessType: job.hasAgentHarness ? (job.agentHarnessType || 'react_loop') : undefined,
        agentDefaultObjective: job.hasAgentHarness ? (job.agentDefaultObjective || 'escape_report') : undefined,
        fineTuneRuns: 0,
        pipelineLineage: job.pipeline ? buildPipelineLineageSummary(job.pipeline) : undefined,
        evalReport: pipelineEval?.report,
      };

      newState.trainedModels.push(newModel);
      newState.milestones.firstModelTrained = true;
      const contamPenalty = pipelineEval?.report.contaminationFlagged ? 4 : 0;
      if (contamPenalty > 0) {
        newState.notifications.unshift({
          id: `notif_contam_${Date.now()}`,
          date: newDate,
          title: `Contamination Audit Flagged: ${job.modelName}`,
          message: `Skipped decontamination triggered overlap warnings on MMLU/HumanEval. Reputation took a -${contamPenalty}% hit.`,
          type: 'alert',
          read: false,
        });
      }
      newState.reputation = Math.max(0, Math.min(100, newState.reputation + Math.round(benchmarks.overallScore / 9) - contamPenalty));

      const shown = newState.shownHeadlineIds || [];
      if (!newState.pendingHeadline) {
        if (benchmarks.overallScore >= 80 && !shown.includes('frontier_80')) {
          const hl: BreakingHeadline = createBreakingHeadline({
            id: 'frontier_80',
            kicker: 'SPECIAL EDITION · BENCHMARK SHOCKER',
            headline: `${newState.companyName.toUpperCase()} BREAKS 80+ FRONTIER BARRIER WITH ${newModel.name.toUpperCase()}`,
            subheadline: `Independent evaluators confirm ${benchmarks.overallScore}/100 overall and ${benchmarks.arenaElo} Arena Elo — rivals scramble to respond.`,
            body: `In a stunning announcement, ${newState.companyName} unveiled ${newModel.name} (${newModel.parametersBillion}B params), jumping into the global top tier of foundation models. Developer communities across GitHub and Hugging Face are already calling it a generational leap.`,
            analystQuote: 'Few labs cross 80+ on independent suites without burning billions. This changes the entire competitive map.',
            analystName: 'Kara Lin, Global AI Press',
            source: 'Global AI Press',
            date: newDate,
            tone: 'breakthrough',
            impacts: [
              { label: 'Reputation', value: '+8%', positive: true },
              { label: 'Brand Hype', value: '+14%', positive: true },
              { label: 'Arena Elo', value: `${benchmarks.arenaElo}`, positive: true },
            ],
          });
          newState.pendingHeadline = hl;
          newState.shownHeadlineIds = [...shown, 'frontier_80'];
          newState.headlineHistory = [hl, ...(newState.headlineHistory || [])].slice(0, 30);
          newState.brandAwareness = Math.min(100, newState.brandAwareness + 14);
          newState.isPaused = true;
        } else if (newState.trainedModels.length === 1 && !shown.includes('first_model')) {
          const hl: BreakingHeadline = createBreakingHeadline({
            id: 'first_model',
            kicker: 'TECH WIRE · NEW CHALLENGER',
            headline: `${newState.companyName.toUpperCase()} TRAINS FIRST FOUNDATION MODEL: ${newModel.name.toUpperCase()}`,
            subheadline: `A new lab enters the AI race scoring ${benchmarks.overallScore}/100 overall with ${newModel.parametersBillion}B parameters.`,
            body: `${newState.founderName}'s fledgling lab has officially graduated from research experiments to trained neural weights. ${newModel.name} completed ${job.tokensBillion}B tokens with final validation perplexity ${job.validationPerplexity}.`,
            analystQuote: 'Every giant in AI started with a single checkpoint on a glowing monitor. Keep an eye on them.',
            analystName: 'TechChronicle Desk',
            source: 'TechChronicle',
            date: newDate,
            tone: 'triumph',
            impacts: [
              { label: 'Reputation', value: `+${Math.round(benchmarks.overallScore / 9)}%`, positive: true },
              { label: 'Brand Awareness', value: '+8%', positive: true },
              { label: 'Score', value: `${benchmarks.overallScore}/100`, positive: true },
            ],
          });
          newState.pendingHeadline = hl;
          newState.shownHeadlineIds = [...shown, 'first_model'];
          newState.headlineHistory = [hl, ...(newState.headlineHistory || [])].slice(0, 30);
          newState.brandAwareness = Math.min(100, newState.brandAwareness + 8);
          newState.isPaused = true;
        }
      }

      newState.notifications.unshift({
        id: `notif_train_done_${Date.now()}`,
        date: newDate,
        title: `Model Training Complete: ${job.modelName}`,
        message: `Final Loss: ${job.currentLoss} (PPL: ${job.validationPerplexity}). Evaluation Suite: MMLU ${benchmarks.mmlu}%, Code ${benchmarks.coding}%, Arena Elo ${benchmarks.arenaElo}.${newModel.hasAgentHarness ? ' Agent Sandbox Escape test unlocked!' : ''}`,
        type: 'success',
        read: false,
      });

      newState.socialFeed.unshift({
        id: `feed_model_${Date.now()}`,
        date: newDate,
        author: newState.companyName,
        handle: `@${newState.companyName.toLowerCase().replace(/\s+/g, '')}`,
        avatarLetter: newState.companyName.substring(0, 2).toUpperCase(),
        avatarBg: 'bg-indigo-600',
        content: `Unveiling ${job.modelName} (${job.parametersBillion}B params, ${job.architecture}, trained on ${job.tokensBillion}B tokens). Benchmarked at ${benchmarks.overallScore}/100 and ${benchmarks.arenaElo} Arena Elo!${newModel.hasAgentHarness ? ' Ships with autonomous AI Agent Harness.' : ''}`,
        tag: 'release',
        likes: 640 + Math.round(benchmarks.overallScore * 24),
        retweets: 180 + Math.round(benchmarks.overallScore * 8),
        verified: true,
      });

      newState.activeTrainingJob = null;
    }
  }

  // 3b. Open-Source Model Community Downloads Growth (Hugging Face & GitHub)
  for (const model of newState.trainedModels) {
    if (model.isOpenWeights) {
      const dailyPulls = Math.round(
        (25 + model.benchmarks.overallScore * 1.8 + newState.reputation * 2.2) *
          (model.openSourcePlatform === 'both' ? 1.4 : 1.0)
      );
      model.openSourceDownloads = (model.openSourceDownloads || 0) + dailyPulls;
    }
  }

  // 4. Products Daily Growth, Churn, Enterprise Licensing, and Operational Economics
  const marketPressure = getMarketPressureMultiplier(newState);
  for (const prod of newState.products) {
    if (!Array.isArray(prod.enabledFeatures)) prod.enabledFeatures = [];
    const model = newState.trainedModels.find((m) => m.id === prod.modelId);
    const economics = calculateProductEconomics(prod, model, newState.brandAwareness, {
      demandMultiplier: teamMods.productDemandMultiplier * marketPressure,
      churnReductionFactor: teamMods.churnReductionFactor,
      infraCostMultiplier: teamMods.infraCostMultiplier,
    });

    // AT-19: Accrue daily feature maintenance liability so disabling before month close never skips billing
    const dailyMaint = (economics.operationalBreakdown.featureMaintenance || 0) / 30;
    prod.accruedFeatureMaintenance = +((prod.accruedFeatureMaintenance || 0) + dailyMaint).toFixed(2);

    const marketingMultiplier = newState.marketingCampaigns.reduce(
      (acc, c) => acc + (c.monthsRemaining > 0 ? c.subscriberMultiplier - 1 : 0),
      1.0
    );

    const channel = prod.monetizationChannel || 'd2c_subscription';

    if (channel !== 'enterprise_licensing') {
      const dailyGrossAdd = (economics.monthlyGrossAdditions / 30) * marketingMultiplier;
      const dailyChurn = economics.monthlyChurnCount / 30;
      const netDailyDelta = dailyGrossAdd - dailyChurn;
      const integerStep = Math.floor(netDailyDelta);
      const fractionalPart = netDailyDelta - integerStep;
      const extraStep = Math.random() < fractionalPart ? 1 : 0;
      const finalChange = integerStep + extraStep;
      prod.activeSubscribers = Math.max(0, prod.activeSubscribers + finalChange);
    } else {
      prod.activeSubscribers = Math.max(0, prod.activeSubscribers);
    }

    // Enterprise B2B licensing contract acquisition (boosted by Sales VP)
    if (channel === 'enterprise_licensing' || channel === 'hybrid') {
      const targetDeals = Math.ceil(economics.enterpriseContractsTarget * teamMods.enterpriseDealMultiplier);
      const currentDeals = prod.enterpriseContracts || 0;
      if (currentDeals < targetDeals && Math.random() < 0.08 * marketingMultiplier * teamMods.enterpriseDealMultiplier) {
        prod.enterpriseContracts = currentDeals + 1;
      }
      const entPrice = prod.enterprisePriceMonthly || 8500;
      prod.enterpriseMonthlyRevenue = (prod.enterpriseContracts || 0) * entPrice;
    } else {
      prod.enterpriseMonthlyRevenue = 0;
    }

    // AT-13: Use single consistent token volume for both revenue and hosting cost
    prod.monthlyApiTokensMillion = economics.tokensMillion;

    const safeSubPrice = Number.isFinite(prod.monthlySubscriptionPrice) ? prod.monthlySubscriptionPrice : 0;
    const safeApiPrice = Number.isFinite(prod.apiPricePerMillionTokens) ? prod.apiPricePerMillionTokens : 0;
    const livePlusAccruedMaint = Math.max(
      economics.operationalBreakdown.featureMaintenance,
      Math.round(prod.accruedFeatureMaintenance || 0)
    );
    const baseOpsWithoutMaint = Math.max(0, economics.monthlyServerCost - economics.operationalBreakdown.featureMaintenance);
    prod.monthlyServerCost = baseOpsWithoutMaint + livePlusAccruedMaint;
    prod.operationalCostBreakdown = {
      ...economics.operationalBreakdown,
      featureMaintenance: livePlusAccruedMaint,
      total: prod.monthlyServerCost,
    };
    prod.monthlyRevenue = Math.round(
      (prod.activeSubscribers * safeSubPrice) +
      (prod.monthlyApiTokensMillion * safeApiPrice) +
      (prod.enterpriseMonthlyRevenue || 0)
    );
  }

  const totalCurrentSubs = (newState.products || []).reduce((sum, p) => sum + (p.activeSubscribers || 0), 0);
  if (totalCurrentSubs > (newState.peakSubscribers || 0)) {
    newState.peakSubscribers = totalCurrentSubs;
  }

  // 5. Historical Events Trigger
  for (const evt of HISTORICAL_EVENTS) {
    if (
      !newState.resolvedEventIds.includes(evt.id) &&
      newDate.year === evt.triggerYear &&
      newDate.month === evt.triggerMonth &&
      newDate.day === evt.triggerDay
    ) {
      newState.activeEventModal = evt;
      newState.resolvedEventIds.push(evt.id);
      newState.isPaused = true;
      break;
    }
  }

  // 6. Monthly Financial Reconciliation (+ Devices Tycoon Retail, Exchange, Lawsuits & Antitrust)
  if (isNewMonth) {
    // 6a. Process hardware manufacturing, 6-region flagship sales, stockouts, and holding fees
    const retailRes = processMonthlyRetailAndLogistics(
      newState.hardwareDevices || [],
      newState.retailRegions && newState.retailRegions.length === 6
        ? newState.retailRegions
        : createDefaultRetailRegions(),
      newState.brandAwareness,
      newState.stockExchange?.marketRegime || 'expansion'
    );
    newState.hardwareDevices = retailRes.devices;
    newState.retailRegions = retailRes.regions;
    if (retailRes.totalHoldingFees > 0) {
      newState.notifications.unshift({
        id: `notif_hold_${Date.now()}`,
        date: newDate,
        title: 'Warehouse Holding Fees Charged',
        message: `Overproduction triggered $${retailRes.totalHoldingFees.toLocaleString()} in excess storage fees. Lower batch targets in Global Retail.`,
        type: 'warning',
        read: false,
      });
    }
    if (retailRes.totalStockouts > 0) {
      newState.notifications.unshift({
        id: `notif_stockout_${Date.now()}`,
        date: newDate,
        title: 'Hardware Stockouts Reported',
        message: `${retailRes.totalStockouts.toLocaleString()} buyer orders went unfulfilled last month. Raise monthly batch targets.`,
        type: 'warning',
        read: false,
      });
    }

    const fin = calculateMonthlyFinances(newState);
    if (newState.infiniteCash) {
      newState.cash = Math.max(999999999999, newState.cash);
    } else {
      newState.cash += fin.netProfit;
    }
    newState.monthlyRevenueEst = fin.totalRevenue;
    newState.monthlyExpenseEst = fin.totalExpenses;

    // 6b. Process Stock Exchange macro regime, repricing, dividends, shorts, squeeze & lawsuits
    const exState = newState.stockExchange || createDefaultStockExchange(newState.companyName);
    const rivalHoldings = newState.rivalHoldings || createDefaultRivalHoldings(newState.competitors);
    const valuation = calculateCompanyValuation(newState);
    const exTick = processMonthlyExchangeTick({
      exchange: exState,
      rivalHoldings,
      monthlyRevenue: fin.totalRevenue,
      netProfit: fin.netProfit,
      valuation,
      date: newDate,
    });
    newState.stockExchange = exTick.updatedExchange;
    newState.rivalHoldings = exTick.updatedRivals;
    if (exTick.eventNote) {
      newState.notifications.unshift({
        id: `notif_ex_${Date.now()}`,
        date: newDate,
        title: 'Market Exchange Alert',
        message: exTick.eventNote,
        type: exTick.eventNote.includes('Crash') || exTick.eventNote.includes('lawsuit') || exTick.eventNote.includes('squeeze') ? 'alert' : 'info',
        read: false,
      });
    }

    // 6c. Recompute antitrust scrutiny & fines
    const antiPrev = newState.antitrustState || createDefaultAntitrustState();
    const antiNext = computeAntitrustState(
      antiPrev,
      newState.competitors,
      newState.rivalHoldings,
      newState.products.length,
      (newState.hardwareDevices || []).length
    );
    if (antiNext.breakupWarningActive && antiPrev.breakupMonthsLeft > 0) {
      antiNext.breakupMonthsLeft = Math.max(0, antiPrev.breakupMonthsLeft - 1);
      if (antiNext.breakupMonthsLeft === 0 && !newState.infiniteCash) {
        const fine = Math.round(Math.max(120000, valuation * 0.015));
        newState.cash -= fine;
        antiNext.finesPaidTotal += fine;
        antiNext.lastFineAmount = fine;
        antiNext.breakupMonthsLeft = 6;
        newState.notifications.unshift({
          id: `notif_anti_fine_${Date.now()}`,
          date: newDate,
          title: 'Antitrust Penalty Assessed',
          message: `Regulators fined ${newState.companyName} $${fine.toLocaleString()} for ${antiNext.combinedMarketSharePct}% combined market share.`,
          type: 'alert',
          read: false,
        });
      }
    }
    newState.antitrustState = antiNext;

    newState.financialHistory.unshift({
      month: newDate.month === 1 ? 12 : newDate.month - 1,
      year: newDate.month === 1 ? newDate.year - 1 : newDate.year,
      revenue: fin.totalRevenue,
      expenses: fin.totalExpenses,
      netProfit: fin.netProfit,
      cashEnding: newState.cash,
      breakdown: fin.breakdown,
    });

    if (newState.financialHistory.length > 24) {
      newState.financialHistory.pop();
    }

    // AT-17: Award gradual brand awareness from actual committed paid monthly marketing spend
    if (newState.marketingMonthlySpend >= 2500) {
      const organicGain = Math.min(4, Math.max(1, Math.floor(newState.marketingMonthlySpend / 5000)));
      newState.brandAwareness = Math.min(100, newState.brandAwareness + organicGain);
    }

    // AT-19: Reset accrued feature maintenance counter after month close reconciliation
    for (const prod of newState.products) {
      prod.accruedFeatureMaintenance = 0;
    }

    if (fin.totalRevenue >= 1000000) {
      newState.milestones.reachedOneMillionRevenue = true;
      const shown = newState.shownHeadlineIds || [];
      if (!newState.pendingHeadline && !shown.includes('mrr_1m')) {
        const hl = createBreakingHeadline({
          id: 'mrr_1m',
          kicker: 'WALL STREET & SILICON VALLEY · SPECIAL REPORT',
          headline: `${newState.companyName.toUpperCase()} CROSSES $1,000,000 IN MONTHLY REVENUE`,
          subheadline: `From indie AI lab to $12M+ annualized run rate as enterprise and D2C demand surges.`,
          body: `Audited monthly financials show ${newState.companyName} crossed $${fin.totalRevenue.toLocaleString()} MRR this month, cementing its position among the fastest-growing AI companies of the decade.`,
          analystQuote: 'Investors are reportedly lining up around the block to lead the next funding round.',
          analystName: 'Marc Horowitz, Venture Daily',
          source: 'Financial Wire',
          date: newDate,
          tone: 'triumph',
          impacts: [
            { label: 'MRR', value: `$${(fin.totalRevenue / 1e6).toFixed(2)}M`, positive: true },
            { label: 'ARR', value: `$${((fin.totalRevenue * 12) / 1e6).toFixed(1)}M`, positive: true },
            { label: 'Reputation', value: '+6%', positive: true },
          ],
        });
        newState.pendingHeadline = hl;
        newState.shownHeadlineIds = [...shown, 'mrr_1m'];
        newState.headlineHistory = [hl, ...(newState.headlineHistory || [])].slice(0, 30);
        newState.reputation = Math.min(100, newState.reputation + 6);
        newState.isPaused = true;
      }
    }

    // === AUTOMATED EMPLOYEE ROLE ACTIONS (MONTHLY) ===
    // 1. Chief Marketer automates brand growth & fanbase visibility
    if (teamMods.marketerCount > 0) {
      const gain = Math.min(12, 3 * teamMods.marketerCount);
      newState.brandAwareness = Math.min(100, newState.brandAwareness + gain);
      newState.reputation = Math.min(100, newState.reputation + Math.min(3, teamMods.marketerCount));
      newState.notifications.unshift({
        id: `notif_auto_mkt_${Date.now()}`,
        date: newDate,
        title: 'Chief Marketer Auto-Campaign',
        message: `Automated social launches & creator outreach boosted Brand Awareness +${gain}% (now ${newState.brandAwareness}%).`,
        type: 'info',
        read: false,
      });
    }

    // 2. AI Architect & Fine-Tuning Expert automatically fine-tune released models & boost live benchmarks!
    if ((teamMods.finetuneExpertCount > 0 || teamMods.architectCount > 0) && newState.trainedModels.length > 0) {
      const targetModel = newState.trainedModels[newState.trainedModels.length - 1];
      const deltaScore = teamMods.finetuneExpertCount > 0 ? 1 : 0;
      const deltaSpeed = teamMods.architectCount > 0 ? 4 : 0;
      targetModel.benchmarks = {
        ...targetModel.benchmarks,
        overallScore: Math.min(99, targetModel.benchmarks.overallScore + deltaScore),
        reasoning: Math.min(99, targetModel.benchmarks.reasoning + (teamMods.finetuneExpertCount > 0 ? 1 : 0)),
        coding: Math.min(99, targetModel.benchmarks.coding + (teamMods.finetuneExpertCount > 0 ? 1 : 0)),
        arenaElo: Math.min(1550, targetModel.benchmarks.arenaElo + (teamMods.finetuneExpertCount > 0 ? 6 : 2)),
        latencyTokensSec: Math.min(320, targetModel.benchmarks.latencyTokensSec + deltaSpeed),
      };
      targetModel.fineTuneRuns = (targetModel.fineTuneRuns || 0) + 1;
      for (const prod of newState.products) {
        if (prod.modelId === targetModel.id) {
          prod.fineTuneCount = (prod.fineTuneCount || 0) + 1;
          prod.userRating = Math.min(5.0, +(prod.userRating + 0.05).toFixed(2));
          prod.churnRate = Math.max(0.01, +((prod.churnRate || 0.035) * 0.94).toFixed(3));
        }
      }
      newState.notifications.unshift({
        id: `notif_auto_ft_${Date.now()}`,
        date: newDate,
        title: `Auto Fine-Tune: ${targetModel.name}`,
        message: `${teamMods.finetuneExpertCount > 0 ? 'Fine-Tuning Expert' : 'AI Architect'} ran automated optimization pass (+${deltaScore} score, +${deltaSpeed} tok/s, Elo ${targetModel.benchmarks.arenaElo}).`,
        type: 'success',
        read: false,
      });
    }

    // 3. Infra & SRE Lead auto-services degraded hardware below 82%
    if (teamMods.infraCostMultiplier < 1) {
      for (const item of newState.hardwareInventory) {
        if ((item.healthPercent ?? 100) < 82) {
          item.healthPercent = Math.min(100, (item.healthPercent ?? 100) + 12);
        }
      }
    }

    // 4. Refresh candidate pool each month with full resumes (spanning all 10 functional roles!)
    newState.candidatePool = [
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 1, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 2, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 3, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 4, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 5, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 6, newDate.year),
    ];

    if (newState.officeTier <= 2 && newState.freelanceContracts.length < 3) {
      const existingIds = new Set(newState.freelanceContracts.map((c) => c.id));
      for (const baseContract of FREELANCE_CONTRACTS) {
        if (!existingIds.has(baseContract.id)) {
          newState.freelanceContracts.push(baseContract);
        }
      }
    }

    const insolvencyFloor =
      newState.economicDifficulty === 'relaxed'
        ? -100000
        : newState.economicDifficulty === 'hardcore'
        ? 0
        : -25000;

    if (!newState.infiniteCash && newState.cash < insolvencyFloor) {
      newState.isGameOver = true;
      newState.gameOverReason = `Bankruptcy: Cash reserves fell below $${insolvencyFloor.toLocaleString()} due to unsustainable hardware rental and payroll.`;
    }

    // Progress Marketing Campaigns (AT-04: first month billed upfront with durationMonths-1 remaining)
    const activeCampaigns = [];
    for (const camp of newState.marketingCampaigns) {
      newState.brandAwareness = Math.min(100, newState.brandAwareness + camp.brandGrowthBonus);
      camp.monthsRemaining -= 1;
      if (camp.monthsRemaining > 0) {
        activeCampaigns.push(camp);
      } else {
        newState.notifications.unshift({
          id: `notif_camp_end_${Date.now()}_${camp.id}`,
          date: newDate,
          title: `Marketing Campaign Concluded`,
          message: `Campaign "${camp.name}" has completed its run. Brand awareness reached ${newState.brandAwareness}%.`,
          type: 'info',
          read: false,
        });
      }
    }
    newState.marketingCampaigns = activeCampaigns;

    // Gentle hardware wear during heavy training (mitigated by Infrastructure staff!)
    if (newState.activeTrainingJob) {
      const wearPerMonth = +(0.4 * teamMods.infraCostMultiplier).toFixed(2);
      for (const item of newState.hardwareInventory) {
        item.monthsInService = (item.monthsInService || 0) + 1;
        const currentHealth = item.healthPercent ?? 100;
        if (currentHealth > 70) {
          item.healthPercent = Math.max(70, +(currentHealth - wearPerMonth).toFixed(1));
        }
      }
    }
  }

  // Progress Custom Silicon ASIC Tape-Outs
  for (const asic of newState.customAsics) {
    const daysLeft = asic.tapeoutDaysRemaining ?? asic.tapeoutDaysTotal ?? 180;
    if (!asic.isTapedOut && daysLeft > 0) {
      asic.tapeoutDaysRemaining = daysLeft - 1;
      if (asic.tapeoutDaysRemaining <= 0) {
        asic.isTapedOut = true;
        asic.producedChipsCount = 16;
        newState.pendingTapeOutRevealId = asic.id;
        newState.isPaused = true;
        newState.notifications.unshift({
          id: `notif_asic_${Date.now()}_${asic.id}`,
          date: newDate,
          title: `Custom Silicon Taped Out: ${asic.name}!`,
          message: `Finished fabrication at ${asic.fabPartner}. First 16 custom accelerator chips mounted in cluster!`,
          type: 'success',
          read: false,
        });
      }
    }
  }

  // Progress Active Autonomous Crab Missions
  if (newState.crabMissions && newState.crabMissions.length > 0) {
    newState.crabMissions = newState.crabMissions.map((m) => {
      if (m.status !== 'running') return m;
      const nextDays = Math.max(0, m.daysRemaining - 1);
      if (nextDays === 0) {
        newState.notifications.unshift({
          id: `notif_crab_${Date.now()}_${m.id}`,
          date: newDate,
          title: `Crab Agent Mission Complete: ${m.title}`,
          message: `${m.modelName} finished! Open Crab Missions to claim $${m.cashReward.toLocaleString()} and +${m.repReward}% reputation.`,
          type: 'success',
          read: false,
        });
        return { ...m, daysRemaining: 0, status: 'completed' as const };
      }
      return { ...m, daysRemaining: nextDays };
    });
  }

  // Annual AI Oscars Ceremony (December 20th)
  if (
    newDate.month === 12 &&
    newDate.day === 20 &&
    (newState.lastAwardYear || 0) < newDate.year &&
    (newState.trainedModels.length > 0 || newState.products.length > 0) &&
    !newState.pendingAwardsCeremony
  ) {
    newState.pendingAwardsCeremony = evaluateAnnualAiOscars(newState, newDate.year);
    newState.lastAwardYear = newDate.year;
    newState.isPaused = true;
  }

  // Occasional Studio Crisis / Blackout Protocol / Dynamic Industry Event (strict cooldowns, no stacking)
  const dayStamp = toDayStamp(newDate);
  const modalFree =
    !newState.isPaused &&
    !newState.pendingHeadline &&
    !newState.pendingAwardsCeremony &&
    !newState.pendingTapeOutRevealId &&
    !newState.activeCrisis &&
    !newState.activeBlackout &&
    !newState.activeIndustryEvent &&
    !newState.activeOfficeChaos &&
    !newState.activeRivalShowdown &&
    !newState.activeEventModal;

  // Advance running Crab Autopilot task steps on the authoritative simulation clock
  if (newState.autopilotTasks && newState.autopilotTasks.some((t) => t.status === 'running')) {
    const nextTasks = [];
    const nextHistory = [...(newState.autopilotHistory || [])];
    for (const task of newState.autopilotTasks) {
      if (task.status === 'running') {
        const res = advanceAutopilotTaskStep(newState, task);
        if (!newState.infiniteCash && res.costCharged > 0) {
          newState.cash = Math.max(0, newState.cash - res.costCharged);
        }
        nextTasks.push(res.updated);
        if (res.report && !nextHistory.some((h) => h.id === res.report!.id)) {
          nextHistory.unshift(res.report);
        }
      } else {
        nextTasks.push(task);
      }
    }
    newState.autopilotTasks = nextTasks.slice(0, 8);
    newState.autopilotHistory = nextHistory.slice(0, 25);
  }

  // Convert queued qualified leads smoothly into real product demand (bounded, never instant huge cash)
  if ((newState.pendingQualifiedLeads || 0) > 0 && newState.products.length > 0 && newDate.day % 5 === 0) {
    const convert = Math.min(newState.pendingQualifiedLeads || 0, Math.max(1, Math.ceil((newState.pendingQualifiedLeads || 0) * 0.25)));
    newState.pendingQualifiedLeads = Math.max(0, (newState.pendingQualifiedLeads || 0) - convert);
    newState.products[0] = {
      ...newState.products[0],
      activeSubscribers: newState.products[0].activeSubscribers + convert,
    };
  }

  // Keep Crab HQ unlocks synced with verified company milestones
  newState.crabHq = syncCrabHqUnlocks(newState);

  if (
    modalFree &&
    dayStamp - (newState.lastBlackoutDayStamp || 0) >= 140 &&
    calculateAllocatedGpuCount(newState) >= 2 &&
    Math.random() < 0.008
  ) {
    newState.activeBlackout = createBlackoutIncident(newState);
    newState.lastBlackoutDayStamp = dayStamp;
    newState.isPaused = true;
  } else if (
    modalFree &&
    dayStamp - (newState.lastIndustryEventDayStamp || 0) >= 75 &&
    (newState.trainedModels.length > 0 || newState.products.length > 0) &&
    Math.random() < 0.015
  ) {
    newState.activeIndustryEvent = createDynamicIndustryEvent(newState);
    newState.lastIndustryEventDayStamp = dayStamp;
    newState.isPaused = true;
  } else if (
    modalFree &&
    dayStamp - (newState.lastOfficeChaosDayStamp || 0) >= 85 &&
    (newState.employees.length > 0 || newState.trainedModels.length > 0) &&
    Math.random() < 0.012
  ) {
    const chaos = createOfficeChaosEvent(newState);
    if (chaos) {
      newState.activeOfficeChaos = chaos;
      newState.lastOfficeChaosDayStamp = dayStamp;
      newState.isPaused = true;
    }
  } else if (
    modalFree &&
    dayStamp - (newState.lastShowdownDayStamp || 0) >= 120 &&
    newState.trainedModels.length > 0 &&
    Math.random() < 0.009
  ) {
    newState.activeRivalShowdown = createRivalShowdownEncounter(newState);
    newState.lastShowdownDayStamp = dayStamp;
    newState.isPaused = true;
  } else if (
    modalFree &&
    dayStamp - (newState.lastCrisisDayStamp || 0) >= 95 &&
    (newState.hardwareInventory.length > 0 || newState.employees.length > 0) &&
    Math.random() < 0.01
  ) {
    newState.activeCrisis = generateStudioCrisis(newState);
    newState.lastCrisisDayStamp = dayStamp;
    newState.isPaused = true;
  }

  // Dynamically replenish freelance gigs
  if (newState.freelanceContracts.length < 4 && Math.random() < 0.25) {
    newState.freelanceContracts.push(generateRandomFreelanceContract(`${newDate.month}_${newDate.day}`));
  }

  // 7. Dynamic Competitor Evolution & Generational Model Releases
  if (newDate.day === 15 && (newDate.month % 2 === 0)) {
    const totalPlayerSubs = newState.products.reduce((s, p) => s + p.activeSubscribers, 0);
    const playerSharePenalty = Math.min(28, totalPlayerSubs / 1200 + (newState.reputation / 12));

    for (const comp of newState.competitors) {
      if (newDate.year >= comp.foundedYear) {
        // Check generational milestone model upgrades
        const roadmap = COMPETITOR_MODEL_TIMELINE[comp.id] || [];
        const milestone = roadmap
          .filter((m) => m.year <= newDate.year)
          .sort((a, b) => b.year - a.year)[0];

        if (milestone && comp.latestModelName !== milestone.modelName) {
          comp.latestModelName = milestone.modelName;
          comp.latestModelScore = Math.max(comp.latestModelScore, milestone.minScore);
          comp.reputation = Math.min(99, comp.reputation + 2);
          comp.posts.unshift({
            id: `cp_${Date.now()}_${comp.id}`,
            date: `${newDate.month}/${newDate.year}`,
            content: `Shipping ${milestone.modelName}: ${milestone.announcement}`,
            likes: 12000 + Math.round(comp.reputation * 180),
          });
          newState.socialFeed.unshift({
            id: `feed_comp_${Date.now()}_${comp.id}`,
            date: newDate,
            author: comp.name,
            handle: `@${comp.name.toLowerCase().replace(/\s+/g, '')}`,
            avatarLetter: comp.name.substring(0, 2).toUpperCase(),
            avatarBg: 'bg-slate-800',
            content: `Launched ${milestone.modelName}! ${milestone.announcement}`,
            tag: 'release',
            likes: 2800 + Math.round(comp.reputation * 40),
            retweets: 820 + Math.round(comp.reputation * 12),
            verified: true,
          });
        } else {
          comp.latestModelScore = Math.min(97, comp.latestModelScore + (comp.strategy === 'research_first' ? 1 : Math.floor(Math.random() * 2) + 1));
          if (Math.random() < 0.35) {
            newState.socialFeed.unshift({
              id: `feed_comp_${Date.now()}_${comp.id}`,
              date: newDate,
              author: comp.name,
              handle: `@${comp.name.toLowerCase().replace(/\s+/g, '')}`,
              avatarLetter: comp.name.substring(0, 2).toUpperCase(),
              avatarBg: 'bg-slate-800',
              content: `${comp.founder}: "Scaling ${comp.latestModelName} efficiency—new benchmark gains across coding and frontier reasoning."`,
              tag: 'news',
              likes: 1200 + Math.round(comp.reputation * 30),
              retweets: 340 + Math.round(comp.reputation * 8),
              verified: true,
            });
          }
        }
        comp.cashMillions = +(comp.cashMillions * 1.04).toFixed(1);
      }
    }

    // Rebalance competitor shares smoothly so market total reflects player encroachment
    const remainingMarket = Math.max(40, 100 - playerSharePenalty);
    const totalRawWeight = newState.competitors.reduce((sum, c) => sum + c.latestModelScore * (c.foundedYear <= newDate.year ? 1 : 0.2), 0) || 1;
    for (const comp of newState.competitors) {
      const weight = comp.latestModelScore * (comp.foundedYear <= newDate.year ? 1 : 0.2);
      comp.marketSharePercent = +((weight / totalRawWeight) * remainingMarket).toFixed(1);
    }
  }

  // Bound feed & notifications so long campaigns stay fast and fit localStorage
  if (newState.notifications.length > 60) {
    newState.notifications = newState.notifications.slice(0, 60);
  }
  if (newState.socialFeed.length > 60) {
    newState.socialFeed = newState.socialFeed.slice(0, 60);
  }

  return syncFinancialEstimates(newState);
}
