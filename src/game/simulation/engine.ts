import {
  GameState,
  GameMode,
  GameDate,
  Employee,
  TrainedModel,
  ActiveTrainingJob,
  GameNotification,
  SocialFeedItem,
  EmployeeResume,
  SandboxConfig,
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
} from './rules';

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
  const roles: Employee['role'][] = ['scientist', 'engineer', 'infrastructure', 'product', 'marketing'];
  const role = roles[(seed * 3) % roles.length];
  
  const baseSalary =
    role === 'scientist' ? 9800 :
    role === 'engineer' ? 8500 :
    role === 'infrastructure' ? 8000 :
    role === 'product' ? 7500 : 6200;
  
  const yearDiff = Math.max(0, year - 2019);
  const salary = Math.round(baseSalary * (1 + yearDiff * 0.08));

  const productivity = 68 + ((seed * 13) % 28);
  const creativity = 62 + ((seed * 17) % 34);
  const loyalty = 72 + ((seed * 19) % 24);
  const avatarIndex = (seed * 2) % 4; // 0, 1, 2, 3

  const country = COUNTRIES[seed % COUNTRIES.length];
  const experienceYears = 3 + (seed % 9);
  const age = 21 + (seed % 14);
  const rating = Math.min(99, Math.max(72, Math.round((productivity * 0.4) + (creativity * 0.35) + (loyalty * 0.25))));

  const detailedBios = [
    `Senior ${role} with a deep specialization in frontier distributed cluster training, kernel fusion, and alignment infrastructure. Prior to joining the talent market, spent ${experienceYears} years at ${PRIOR_COMPANIES[(seed * 3) % PRIOR_COMPANIES.length]} co-authoring scalable training runs and low-latency inference runtimes. Passionate about reproducible foundation research and algorithmic efficiency.`,
    `Accomplished ${role} holding a ${role === 'scientist' ? 'Ph.D.' : 'Master\'s'} from ${UNIVERSITIES[seed % UNIVERSITIES.length]}. Built production-grade high-throughput token pipelines and automated RLHF/DPO evaluation harnesses. Known across the open-source community for authoring clean, modular PyTorch kernels and rigorous benchmark reproducibility.`,
    `Frontier AI ${role} focused on multimodal reasoning, tensor parallelism, and extreme-scale context windows. Scaled GPU clusters from 64 nodes to 4,096 GPUs with zero uncaught gradient NaN explosions. Dedicated to clean systems architecture and high-velocity engineering execution.`,
  ];

  const resume: EmployeeResume = {
    university: UNIVERSITIES[seed % UNIVERSITIES.length],
    degree: role === 'scientist' ? 'Ph.D. in Computer Science (Machine Learning)' : 'M.S. in Electrical Engineering & Computer Science',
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
    generateCandidate(12, startYear),
    generateCandidate(34, startYear),
    generateCandidate(56, startYear),
    generateCandidate(78, startYear),
  ];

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

    milestones: {
      firstFreelanceDone: mode === 'sandbox',
      companyIncorporated: mode === 'sandbox',
      firstResearchDone: mode === 'sandbox',
      firstGpuPurchased: mode === 'sandbox',
      firstModelTrained: false,
      firstProductLaunched: false,
      officeUpgraded: mode === 'sandbox' && startingTier > 1,
      reachedOneMillionRevenue: false,
    },

    isGameOver: false,
    isPaused: false,
    ...stateOverrides,
  };

  return syncFinancialEstimates(baseState);
}

export function advanceDate(date: GameDate): { newDate: GameDate; isNewMonth: boolean; isNewYear: boolean } {
  let { year, month, day } = date;
  day += 1;
  let isNewMonth = false;
  let isNewYear = false;

  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const maxDays = daysInMonth[month - 1];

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

  const newState: GameState = JSON.parse(JSON.stringify(state));
  const { newDate, isNewMonth } = advanceDate(newState.currentDate);
  newState.currentDate = newDate;

  const teamMods = calculateTeamModifiers(newState.employees, newState.globalProductivityBonus ?? 0);

  // 1. Progress Freelance Contract
  if (newState.activeContract) {
    newState.activeContract.daysRemaining -= 1;
    if (newState.activeContract.daysRemaining <= 0) {
      const reward = newState.activeContract.payment;
      const rep = newState.activeContract.reputationGain;
      newState.cash += reward;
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

  // 3. Progress Active Real-Life Training Job
  if (newState.activeTrainingJob) {
    const job = newState.activeTrainingJob;
    job.daysCompleted += 1;

    // Advance steps realistically based on throughput
    const stepsPerDay = Math.round(job.totalSteps / Math.max(1, job.totalDays));
    job.currentStep = Math.min(job.totalSteps, job.currentStep + stepsPerDay);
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

    if (job.daysCompleted >= job.totalDays || job.currentStep >= job.totalSteps) {
      // Benchmark evaluation incorporating globalProductivityBonus
      const researchers = newState.employees.filter((e) => e.role === 'scientist');
      const bonus = newState.globalProductivityBonus ?? 0;
      const avgSkill = researchers.length > 0
        ? researchers.reduce((a, b) => a + Math.min(110, b.productivity + bonus), 0) / researchers.length
        : Math.min(100, 72 + bonus);

      const benchmarks = calculateBenchmarkScores(
        job.parametersBillion,
        job.tokensBillion,
        job.architecture,
        job.datasetBlend,
        job.trainingHyperparams,
        newState.unlockedResearchIds,
        researchers.length,
        avgSkill
      );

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
      };

      newState.trainedModels.push(newModel);
      newState.milestones.firstModelTrained = true;
      newState.reputation = Math.min(100, newState.reputation + Math.round(benchmarks.overallScore / 9));

      newState.notifications.unshift({
        id: `notif_train_done_${Date.now()}`,
        date: newDate,
        title: `Model Training Complete: ${job.modelName}`,
        message: `Final Loss: ${job.currentLoss} (PPL: ${job.validationPerplexity}). Evaluation Suite: MMLU ${benchmarks.mmlu}%, Code ${benchmarks.coding}%, Arena Elo ${benchmarks.arenaElo}. Ready for production deployment!`,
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
        content: `Unveiling ${job.modelName} (${job.parametersBillion}B params, ${job.architecture}, trained on ${job.tokensBillion}B tokens). Benchmarked at ${benchmarks.overallScore}/100 and ${benchmarks.arenaElo} Arena Elo!`,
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
  for (const prod of newState.products) {
    const model = newState.trainedModels.find((m) => m.id === prod.modelId);
    const economics = calculateProductEconomics(prod, model, newState.brandAwareness, {
      demandMultiplier: teamMods.productDemandMultiplier,
      churnReductionFactor: teamMods.churnReductionFactor,
      infraCostMultiplier: teamMods.infraCostMultiplier,
    });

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
      prod.activeSubscribers = Math.max(5, prod.activeSubscribers + finalChange);
    } else {
      prod.activeSubscribers = Math.max(0, prod.activeSubscribers);
    }

    // Enterprise B2B licensing contract acquisition
    if (channel === 'enterprise_licensing' || channel === 'hybrid') {
      const targetDeals = economics.enterpriseContractsTarget;
      const currentDeals = prod.enterpriseContracts || 0;
      if (currentDeals < targetDeals && Math.random() < 0.08 * marketingMultiplier) {
        prod.enterpriseContracts = currentDeals + 1;
      }
      const entPrice = prod.enterprisePriceMonthly || 8500;
      prod.enterpriseMonthlyRevenue = (prod.enterpriseContracts || 0) * entPrice;
    } else {
      prod.enterpriseMonthlyRevenue = 0;
    }

    prod.monthlyApiTokensMillion = +(
      economics.tokensMillion *
      (Math.max(prod.activeSubscribers, 10) / Math.max(economics.subscribers, 10))
    ).toFixed(1);

    prod.monthlyServerCost = economics.monthlyServerCost;
    prod.operationalCostBreakdown = economics.operationalBreakdown;
    prod.monthlyRevenue = Math.round(
      (prod.activeSubscribers * prod.monthlySubscriptionPrice) +
      (prod.monthlyApiTokensMillion * prod.apiPricePerMillionTokens) +
      (prod.enterpriseMonthlyRevenue || 0)
    );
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

  // 6. Monthly Financial Reconciliation
  if (isNewMonth) {
    const fin = calculateMonthlyFinances(newState);
    if (newState.infiniteCash) {
      newState.cash = Math.max(999999999999, newState.cash);
    } else {
      newState.cash += fin.netProfit;
    }
    newState.monthlyRevenueEst = fin.totalRevenue;
    newState.monthlyExpenseEst = fin.totalExpenses;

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

    if (fin.totalRevenue >= 1000000) {
      newState.milestones.reachedOneMillionRevenue = true;
    }

    // Refresh candidate pool each month with full resumes
    newState.candidatePool = [
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 1, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 2, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 3, newDate.year),
      generateCandidate(newDate.year * 100 + newDate.month * 10 + 4, newDate.year),
    ];

    if (newState.officeTier <= 2) {
      newState.freelanceContracts = [...FREELANCE_CONTRACTS];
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

    // Progress Marketing Campaigns
    const activeCampaigns = [];
    for (const camp of newState.marketingCampaigns) {
      camp.monthsRemaining -= 1;
      newState.brandAwareness = Math.min(100, newState.brandAwareness + camp.brandGrowthBonus);
      if (camp.monthsRemaining > 0) {
        activeCampaigns.push(camp);
      } else {
        newState.notifications.unshift({
          id: `notif_camp_end_${Date.now()}`,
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

  return syncFinancialEstimates(newState);
}
