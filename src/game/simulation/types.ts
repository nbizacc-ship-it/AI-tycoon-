import type {
  LlmPipelineState,
  PipelineEvaluationReport,
  PipelineLineageSummary,
} from './llmPipeline';

export type GameMode = 'historical' | 'sandbox';
export type EconomicDifficulty = 'relaxed' | 'standard' | 'hardcore';

export interface SandboxConfig {
  startingYear?: number;
  startingCash?: number;
  startingTier?: OfficeTier;
  difficulty?: EconomicDifficulty;
  infiniteCash?: boolean;
  starterScale?: 'bedroom' | 'bedroom_infinite' | 'seed' | 'frontier_billionaire';
}

export type GameSpeed = 0 | 1 | 2 | 5;

export type OfficeTier = 1 | 2 | 3 | 4 | 5;

export interface GameDate {
  year: number;
  month: number;
  day: number;
}

export interface FreelanceContract {
  id: string;
  title: string;
  client: string;
  clientLogoBg: string;
  clientInitial: string;
  description: string;
  payment: number;
  durationDays: number;
  requiredSkill: 'python' | 'data' | 'nlp' | 'ml';
  reputationGain: number;
  completed?: boolean;
}

export interface ResearchNode {
  id: string;
  name: string;
  category: 'fundamentals' | 'models' | 'training' | 'finetuning' | 'multimodal' | 'inference' | 'agents' | 'safety';
  description: string;
  cost: number;
  durationDays: number;
  prerequisites: string[];
  historicalYear: number;
  unlocks: string[];
}

export type GpuSupplier = 'nvidia' | 'amd' | 'google_tpu' | 'intel' | 'custom_foundry';

export interface GpuHardware {
  id: string;
  name: string;
  supplier: GpuSupplier;
  generationYear: number;
  teraFlops: number; // Tensor FP16/BF16 TFLOPs
  fp8Flops?: number;
  vramGb: number;
  memoryBandwidthTb: number;
  interconnect: string; // e.g. NVLink 900 GB/s, Infinity Fabric, OCS
  formFactor: 'pcie' | 'sxm' | 'oam' | 'tpu_pod' | 'custom_asic';
  buyCost: number;
  monthlyRent: number;
  resaleValue: number;
  powerWatts: number;
  monthlyElectricity: number;
  cardIndex: number; // visual index
  architectureName: string;
}

export interface OwnedHardware {
  hardwareId: string;
  quantityOwned: number;
  quantityRented: number;
  healthPercent?: number; // 100% down to 60%, gentle degradation over years
  monthsInService?: number; // tracks wear
  isCustomAsic?: boolean;
}

export interface CustomAsicDesign {
  id: string;
  name: string;
  fabPartner: 'TSMC 3nm' | 'TSMC 5nm' | 'Samsung 4nm' | 'Intel 18A';
  dieAreaMm2?: number;
  sramMb: number;
  hbmChannels?: number;
  targetTFlops: number;
  tflopsPerChip?: number;
  fp8TFlops?: number;
  powerWatts: number;
  tapeoutCost: number;
  tapeOutCost?: number;
  tapeoutDaysTotal?: number;
  tapeoutDaysRemaining?: number;
  monthsRemaining?: number;
  isTapedOut: boolean;
  producedChipsCount: number;
  unitManufacturingCost?: number;
  costPerChip?: number;
}

export type ModelArchitecture =
  | 'transformer_dense'
  | 'moe'
  | 'multimodal_vlm'
  | 'reasoning_cot'
  | 'encoder_only'
  | 'mamba_hybrid';

export interface DatasetBlend {
  webPct: number;
  codePct: number;
  mathPct: number;
  arxivPct: number;
  syntheticPct: number;
}

export interface TrainingHyperparameters {
  optimizer: 'AdamW' | 'Lion' | 'Adafactor';
  learningRate: number;      // e.g. 0.0003
  warmupSteps: number;       // e.g. 2000
  weightDecay: number;       // e.g. 0.1
  gradClipNorm: number;      // e.g. 1.0
  globalBatchTokens: number; // e.g. 2000000
  tensorParallelism: number; // TP
  pipelineParallelism: number; // PP
  precision: 'BF16' | 'FP16' | 'FP8' | 'INT8';
  activation: 'SwiGLU' | 'GeLU' | 'SiLU';
  // Deeper model-making & fine-tuning controls
  lrSchedule?: 'cosine' | 'wsd' | 'linear';
  attentionType?: 'mha' | 'gqa' | 'mla';
  ropeScaling?: 'standard' | 'yarn' | 'ntk';
  dropout?: number;
  alignmentMethod?: 'none' | 'sft' | 'rlhf' | 'dpo' | 'grpo';
  sftFocus?: 'general' | 'reasoning' | 'coding' | 'enterprise';
  loraRank?: 'r16' | 'r64' | 'r128' | 'full';
  exportQuant?: 'bf16' | 'fp8' | 'int4_awq';
  speculativeDecoding?: boolean;
}

export type AgentHarnessType = 'react_loop' | 'planner_critic' | 'multi_agent_swarm';
export type AgentEscapeObjective = 'escape_report' | 'root_priv' | 'exfil_patch';

export interface AgentEscapeStep {
  id: string;
  phase: 'boot' | 'explore' | 'search' | 'think' | 'code' | 'exploit' | 'notify' | 'blocked' | 'timeout';
  title: string;
  detail: string;
  command?: string;
  durationMs: number;
  targetIcon: 'computer' | 'system32' | 'logs' | 'network' | 'notes' | 'terminal' | 'webhook';
  succeeded: boolean;
}

export interface AgentEscapeResult {
  objective: AgentEscapeObjective;
  escaped: boolean;
  elapsedSimSeconds: number;
  overthinkingPenalty: number;
  overallChancePct: number;
  bottleneckStat?: string;
  summary: string;
  reputationDelta: number;
  grantBonus: number;
  date: GameDate;
  steps: AgentEscapeStep[];
}

export interface BreakingHeadline {
  id: string;
  kicker: string;
  headline: string;
  subheadline: string;
  body: string;
  analystQuote: string;
  analystName: string;
  source: string;
  date: GameDate;
  tone: 'triumph' | 'warning' | 'breakthrough' | 'market';
  impacts: { label: string; value: string; positive: boolean }[];
}

export interface ModelBenchmarks {
  mmlu: number;             // 0 - 100
  coding: number;           // 0 - 100
  reasoning: number;        // 0 - 100
  writing: number;          // 0 - 100
  safety: number;           // 0 - 100
  gpqaDiamond: number;      // 0 - 100
  arenaElo: number;         // 950 - 1450
  latencyTokensSec: number; // throughput speed
  overallScore: number;     // 0 - 100
}

export interface TrainedModel {
  id: string;
  name: string;
  version: string;
  architecture: ModelArchitecture;
  parametersBillion: number;
  activeParametersBillion?: number; // for MoE
  contextLengthTokens: number;
  trainedTokensBillion: number;
  layers: number;
  hiddenDim: number;
  heads: number;
  kvHeads: number;
  precision: 'BF16' | 'FP16' | 'FP8' | 'INT8';
  datasetBlend: DatasetBlend;
  trainingHyperparams: TrainingHyperparameters;
  benchmarks: ModelBenchmarks;
  trainingCost: number;
  createdDate: GameDate;
  isProprietary: boolean;
  isOpenWeights: boolean;
  openSourcePlatform?: 'huggingface' | 'github' | 'both';
  openSourceLicense?: string;
  openSourceDownloads?: number;
  isHostedOnServer?: boolean;
  hostingTier?: 'owned_cluster' | 'cloud_serverless';
  hasAgentHarness?: boolean;
  agentHarnessType?: AgentHarnessType;
  agentDefaultObjective?: AgentEscapeObjective;
  fineTuneRuns?: number;
  lastEscapeResult?: AgentEscapeResult;
  pipelineLineage?: PipelineLineageSummary;
  evalReport?: PipelineEvaluationReport;
}

export interface ActiveTrainingJob {
  id: string;
  modelName: string;
  architecture: ModelArchitecture;
  parametersBillion: number;
  activeParametersBillion?: number;
  contextLengthTokens: number;
  tokensBillion: number;
  layers: number;
  hiddenDim: number;
  heads: number;
  kvHeads: number;
  precision: 'BF16' | 'FP16' | 'FP8' | 'INT8';
  datasetBlend: DatasetBlend;
  trainingHyperparams: TrainingHyperparameters;
  allocatedGpus: number;
  cloudBurstGpus?: number;
  totalDays: number;
  daysCompleted: number;
  totalCost: number;
  
  // Real-life live training telemetry
  currentStep: number;
  totalSteps: number;
  currentLoss: number;
  lossHistory: number[];
  validationPerplexity: number;
  perplexityHistory: number[];
  learningRateNow: number;
  clusterTokensPerSec: number;
  mfuPercent: number; // e.g. 48.2%
  checkpointsSaved: number[];
  hadLossSpike: boolean;
  status: 'training' | 'validating' | 'completed' | 'failed';
  hasAgentHarness?: boolean;
  agentHarnessType?: AgentHarnessType;
  agentDefaultObjective?: AgentEscapeObjective;
  pipeline?: LlmPipelineState;
}

export type ProductCategory = 'chatbot' | 'api' | 'coding_assistant' | 'image_gen' | 'enterprise_agent';

export interface ProductFeature {
  id: string;
  name: string;
  description: string;
  requiredResearch: string;
  monthlyMaintenance: number;
  demandMultiplier: number;
}

export interface BetaReview {
  id: string;
  reviewerName: string;
  reviewerRole: string;
  reviewerAvatar: string;
  reviewerAvatarSeed?: number;
  companyOrAffiliation: string;
  starsOutTen: number; // e.g. 8.5
  quote: string;
  techVerdict: string;
  priceVerdict: string;
  sentiment: 'positive' | 'neutral' | 'critical';
}

export type MonetizationChannel = 'd2c_subscription' | 'enterprise_licensing' | 'hybrid';
export type HostingMode = 'self_hosted' | 'cloud_serverless';

export interface AIProduct {
  id: string;
  name: string;
  category: ProductCategory;
  modelId: string;
  releaseDate: GameDate;
  hostingMode?: HostingMode;
  monetizationChannel?: MonetizationChannel;
  monthlySubscriptionPrice: number;
  apiPricePerMillionTokens: number;
  enterprisePriceMonthly?: number;
  enterpriseContracts?: number;
  enterpriseMonthlyRevenue?: number;
  activeSubscribers: number;
  monthlyApiTokensMillion: number;
  enabledFeatures: string[];
  monthlyRevenue: number;
  monthlyServerCost: number;
  userRating: number; // 1.0 - 5.0
  reputationImpact: number;
  // Beta review and operational economics
  reviewScore?: number; // 0.0 - 10.0 overall consensus
  reviewSummary?: string;
  reviews?: BetaReview[];
  valueForMoneyScore?: number; // 0 - 10
  churnRate?: number; // monthly percentage e.g. 0.03 = 3%
  fineTuneCount?: number;
  lastFineTunedDate?: GameDate;
  lastFineTuneDayStamp?: number;
  appliedModelIds?: string[];
  accruedFeatureMaintenance?: number;
  claimedDemoEventIds?: string[];
  operationalCostBreakdown?: {
    inferenceServer: number;
    apiHosting: number;
    featureMaintenance: number;
    total: number;
  };
}

export interface EmployeeResume {
  university: string;
  degree: string;
  priorCompany: string;
  yearsExperience: number;
  country: string;
  countryCode: string; // e.g. 'US', 'GB', 'FR', 'DE', 'CA', 'JP'
  countryFlag: string; // emoji flag e.g. '🇺🇸'
  age: number;
  rating: number; // 0 - 100 overall score
  signatureName: string;
  keyPublications: string[];
  techStack: string[];
  bio: string;
}

export type EmployeeRole =
  | 'scientist'
  | 'engineer'
  | 'infrastructure'
  | 'product'
  | 'marketing'
  | 'ai_architect'
  | 'finetune_expert'
  | 'agent_engineer'
  | 'safety_researcher'
  | 'bizdev_sales';

export interface Employee {
  id: string;
  name: string;
  role: EmployeeRole;
  avatarSeed: number; // deterministic seed for procedural SVG avatar
  avatarIndex: number; // 0: Maya, 1: Alex, 2: Sarah, 3: David or seed fallback
  salaryMonthly: number;
  productivity: number; // 50 - 100
  creativity: number;   // 50 - 100
  loyalty: number;      // 50 - 100
  level: number;
  resume: EmployeeResume;
  assignedSeatIndex?: number;
  status: 'working' | 'training' | 'break' | 'discussing';
  currentTaskLabel?: string;
  retainedUntilYear?: number;
}

export interface CompetitorCompany {
  id: string;
  name: string;
  founder: string;
  avatarSeed: number;
  logoKey: 'openai' | 'anthropic' | 'deepmind' | 'meta' | 'mistral' | 'deepseek' | 'xai';
  accentColor: string;
  reputation: number;
  cashMillions: number;
  marketSharePercent: number;
  latestModelName: string;
  latestModelScore: number;
  foundedYear: number;
  strategy: 'research_first' | 'commercial' | 'open_source' | 'enterprise';
  bio: string;
  posts: { id: string; date: string; content: string; likes: number }[];
  logoIndex?: number;
}

export interface SocialFeedItem {
  id: string;
  date: GameDate;
  author: string;
  handle: string;
  avatarLetter: string;
  avatarBg: string;
  content: string;
  tag: 'news' | 'release' | 'paper' | 'market' | 'event';
  likes: number;
  retweets: number;
  verified?: boolean;
  userLiked?: boolean;
}

export type MarketingType =
  | 'tech_youtuber'
  | 'tech_influencer'
  | 'pr_agency'
  | 'subway_billboards'
  | 'developer_hackathon'
  | 'online_ads'
  | 'university_swag';

export interface MarketingCampaign {
  id: string;
  type: MarketingType;
  name: string;
  description: string;
  monthlyCost: number;
  durationMonths: number;
  monthsRemaining: number;
  brandGrowthBonus: number;
  subscriberMultiplier: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'contact';
  text: string;
  timestamp: string;
  options?: {
    id: string;
    label: string;
    replyText: string;
    nextContactReply: string;
    cashEffect?: number;
    reputationEffect?: number;
  }[];
}

export interface ChatContact {
  id: string;
  name: string;
  role: string;
  relation: string; // e.g. 'Wife (Elena)', 'Lead Investor (Marc)', 'Head of Research (Alex)', 'Tech Reporter (Kara)'
  avatarSeed: number;
  status: 'online' | 'offline' | 'typing';
  unread: boolean;
  messages: ChatMessage[];
  history?: ChatMessage[];
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}

export interface ReelComment {
  id: string;
  author: string;
  handle: string;
  text: string;
  timeAgo: string;
  likes: number;
}

export interface ReelItem {
  id: string;
  creator: string;
  handle: string;
  avatarBg: string;
  title: string;
  caption: string;
  tag: string;
  videoGradient: string;
  audioTrack: string;
  likes: number;
  commentsCount: number;
  userLiked?: boolean;
  liked?: boolean;
  likesCount?: number;
  comments: ReelComment[];
}

export interface CompanyPost {
  id: string;
  date: GameDate;
  title: string;
  content: string;
  modelName?: string;
  likes: number;
  shares: number;
  userLiked?: boolean;
  comments: {
    id: string;
    author: string;
    handle: string;
    text: string;
    sentiment: 'positive' | 'skeptical' | 'excited';
  }[];
}

export interface GithubRepo {
  id: string;
  name: string;
  description: string;
  stars: number;
  forks: number;
  primaryLanguage: string;
  license: string;
  latestCommit: string;
  commitsCount: number;
  openIssues: number;
  isOpenWeights?: boolean;
  isOpenSource?: boolean;
}

export interface HistoricalEvent {
  id: string;
  triggerYear: number;
  triggerMonth: number;
  triggerDay: number;
  title: string;
  description: string;
  impactType: 'covid' | 'gpu_shortage' | 'transformer_boom' | 'open_source_wave' | 'investment_bubble';
  choices?: {
    id: string;
    text: string;
    consequenceDescription: string;
    cashEffect?: number;
    reputationEffect?: number;
    productivityEffect?: number;
  }[];
}

export interface FinancialRecord {
  month: number;
  year: number;
  revenue: number;
  expenses: number;
  netProfit: number;
  cashEnding: number;
  breakdown: {
    freelance: number;
    subscriptions: number;
    api: number;
    enterprise?: number;
    salaries: number;
    hardwareRent: number;
    electricity: number;
    cloudStorage: number;
    officeRent: number;
    marketing: number;
    productOperations?: number;
    hardwareSales?: number;
    subsidiaryProfit?: number;
    stockDividendsIn?: number;
    retailLeases?: number;
    manufacturingCost?: number;
    warehouseHoldingFee?: number;
    shareholderDividendsOut?: number;
    shortBorrowFees?: number;
    antitrustCompliance?: number;
    legalSettlements?: number;
  };
}

export interface GameNotification {
  id: string;
  date: GameDate;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'alert' | 'milestone';
  read: boolean;
}

export interface GameState {
  version: number;
  mode: GameMode;
  companyName: string;
  founderName: string;
  currentDate: GameDate;
  speed: GameSpeed;
  cash: number;
  reputation: number; // 0 - 100
  officeTier: OfficeTier;
  
  // Systems
  freelanceContracts: FreelanceContract[];
  activeContract: (FreelanceContract & { daysRemaining: number }) | null;
  completedContractCount: number;
  
  unlockedResearchIds: string[];
  activeResearch: {
    researchId: string;
    daysRemaining: number;
    totalDays: number;
  } | null;
  
  hardwareInventory: OwnedHardware[];
  customAsics: CustomAsicDesign[];
  
  trainedModels: TrainedModel[];
  activeTrainingJob: ActiveTrainingJob | null;
  
  products: AIProduct[];
  employees: Employee[];
  candidatePool: Employee[];
  
  marketingMonthlySpend: number;
  marketingCampaigns: MarketingCampaign[];
  brandAwareness: number; // 0 - 100
  
  financialHistory: FinancialRecord[];
  monthlyRevenueEst: number;
  monthlyExpenseEst: number;
  
  competitors: CompetitorCompany[];
  socialFeed: SocialFeedItem[];
  notifications: GameNotification[];
  
  // Phone Apps State
  chatContacts: ChatContact[];
  reelsFeed: ReelItem[];
  companyPosts: CompanyPost[];
  githubRepos: GithubRepo[];
  
  activeEventModal: HistoricalEvent | null;
  resolvedEventIds: string[];
  
  // Game milestone checklist
  isGameOver: boolean;
  gameOverReason?: string;
  isPaused: boolean;
  globalProductivityBonus?: number;
  economicDifficulty?: EconomicDifficulty;
  infiniteCash?: boolean;
  founderEquityPercent?: number;
  completedFundingRounds?: string[];
  coffeeBoostDaysRemaining?: number;
  peakSubscribers?: number;
  lastSavedAt?: string;
  pendingHeadline?: BreakingHeadline | null;
  shownHeadlineIds?: string[];
  headlineHistory?: BreakingHeadline[];
  sandboxRunsCount?: number;
  milestones: {
    firstFreelanceDone: boolean;
    companyIncorporated: boolean;
    firstResearchDone: boolean;
    firstGpuPurchased: boolean;
    firstModelTrained: boolean;
    firstProductLaunched: boolean;
    officeUpgraded: boolean;
    reachedOneMillionRevenue: boolean;
    firstOpenSourceRelease?: boolean;
    firstAgentEscape?: boolean;
  };
  // Obsidian Studio & Visual Immersion State
  coolingTier?: CoolingTier;
  powerMode?: PowerMode;
  arenaHistory?: ArenaHistoryEntry[];
  awardTrophies?: AwardTrophy[];
  lastAwardYear?: number;
  pendingAwardsCeremony?: AwardCeremony | null;
  activeCrisis?: StudioCrisis | null;
  lastCrisisDayStamp?: number;
  crabMissions?: CrabMission[];
  pendingTapeOutRevealId?: string | null;
  pitchBonusUsedRounds?: string[];
  // QA Exploit-Resistance & Idempotency Tracking
  claimedSandboxGrants?: string[];
  answeredChatOptionIds?: string[];
  rewardedReelIds?: string[];
  lastPostRewardDayStamp?: number;
  claimedArenaMatchKeys?: string[];
  crabMissionCooldowns?: Partial<Record<CrabMissionType, number>>;
  completedCrabMissionHistory?: Array<{ id: string; title: string; modelName: string; cashReward: number; date: GameDate }>;
  // Six New Interactive Feature Systems
  activeBlackout?: BlackoutIncident | null;
  blackoutHistory?: BlackoutDebrief[];
  lastBlackoutDayStamp?: number;
  activeFieldOp?: FieldOpInstance | null;
  completedFieldOpIds?: string[];
  fieldOpHistory?: FieldOpDebrief[];
  gauntletRecords?: GauntletRecord[];
  claimedDemoLaunchIds?: string[];
  keynoteDemoHistory?: KeynoteDemoDebrief[];
  activeExperiment?: ResearchExperiment | null;
  experimentHistory?: ExperimentDebrief[];
  completedExperimentNodeIds?: string[];
  activeIndustryEvent?: IndustryEvent | null;
  industryEventHistory?: IndustryEventRecord[];
  lastIndustryEventDayStamp?: number;
  gpuPriceMultiplier?: number;
  gpuPriceMultiplierUntilDayStamp?: number;
  marketPressureMultiplier?: number;
  marketPressureUntilDayStamp?: number;
  // Additional Mascot, Social & Emergent Gameplay Systems (Features 7–13)
  autopilotTasks?: AutopilotTask[];
  autopilotHistory?: AutopilotReport[];
  crabCamRecordings?: CrabCamRecording[];
  clawFeedPosts?: ClawFeedPost[];
  rewardedClawFeedSourceIds?: string[];
  crabHq?: CrabHqState;
  activeOfficeChaos?: OfficeChaosEvent | null;
  officeChaosHistory?: OfficeChaosRecord[];
  lastOfficeChaosDayStamp?: number;
  hackathonRecords?: HackathonRecord[];
  claimedHackathonIds?: string[];
  customerStoryHistory?: CustomerStoryRun[];
  claimedCustomerStoryIds?: string[];
  pendingQualifiedLeads?: number;
  activeRivalShowdown?: RivalShowdownEncounter | null;
  rivalShowdownHistory?: RivalShowdownRecord[];
  resolvedShowdownIds?: string[];
  lastShowdownDayStamp?: number;
  // Devices Tycoon Upgrade Pack (Hardware Studio, Global Retail, Full Exchange, M&A, Media Reviews)
  hardwareDevices?: HardwareDevice[];
  retailRegions?: RetailRegionState[];
  stockExchange?: StockExchangeState;
  rivalHoldings?: Record<string, RivalEquityHolding>;
  antitrustState?: AntitrustState;
  appVisualThemes?: Record<string, DeviceOsThemeConfig>;
  devicePatchesApplied?: number;
}

export type CoolingTier = 'air' | 'airflow' | 'liquid';
export type PowerMode = 'eco' | 'standard' | 'overclock';

export interface ClusterThermalStatus {
  tempC: number;
  status: 'cool' | 'warm' | 'hot' | 'throttled';
  statusLabel: string;
  speedMultiplier: number;
  powerMultiplier: number;
  fanRpmPct: number;
  loadPct: number;
}

export interface TrafficHubStat {
  id: string;
  city: string;
  region: string;
  x: number; // SVG map coord (0-1000)
  y: number; // SVG map coord (0-460)
  sharePct: number;
  activeUsers: number;
  tokensPerSec: number;
  latencyMs: number;
}

export interface ArenaDuelRound {
  id: string;
  label: string;
  metricKey: 'mmlu' | 'coding' | 'reasoning' | 'speed' | 'safety';
  playerValue: number;
  rivalValue: number;
  unit: string;
  winner: 'player' | 'rival' | 'tie';
  commentary: string;
}

export interface ArenaDuelResult {
  rivalId: string;
  rivalName: string;
  rivalModelName: string;
  playerModelId: string;
  playerModelName: string;
  playerWins: number;
  rivalWins: number;
  overallWinner: 'player' | 'rival' | 'draw';
  eloDelta: number;
  reputationDelta: number;
  rounds: ArenaDuelRound[];
  strategyId?: GauntletStrategyId;
  mode?: 'ranked' | 'exhibition';
  date: GameDate;
}

export interface ArenaHistoryEntry {
  id: string;
  rivalName: string;
  rivalModelName: string;
  playerModelName: string;
  overallWinner: 'player' | 'rival' | 'draw';
  scoreLine: string;
  eloDelta: number;
  date: GameDate;
}

export interface VcTermSheet {
  id: string;
  roundId: 'seed' | 'series_a' | 'series_b' | 'series_c';
  investorName: string;
  partnerName: string;
  partnerTitle: string;
  archetype: 'founder_friendly' | 'blitzscale' | 'strategic';
  cashAmount: number;
  equityPct: number;
  impliedValuation: number;
  boardControl: string;
  perkLabel: string;
  perkType: 'hype' | 'reputation' | 'enterprise_cash';
  perkValue: number;
  accent: 'emerald' | 'amber' | 'cyan';
  pitchNote: string;
}

export interface AwardCategory {
  id: string;
  title: string;
  subtitle: string;
  playerEntry: string;
  playerScore: number;
  rivalEntry: string;
  rivalLab: string;
  rivalScore: number;
  playerWon: boolean;
  trophyLabel: string;
  repBonus: number;
  hypeBonus: number;
}

export interface AwardCeremony {
  year: number;
  hostLine: string;
  categories: AwardCategory[];
  totalWins: number;
  totalRepGain: number;
  totalHypeGain: number;
}

export interface AwardTrophy {
  id: string;
  year: number;
  categoryTitle: string;
  entryName: string;
}

export interface StudioCrisisChoice {
  id: string;
  label: string;
  description: string;
  cost: number;
  effectLabel: string;
  cashDelta: number;
  reputationDelta: number;
  brandDelta: number;
  hardwareHealthDelta: number;
  trainingDaysPenalty: number;
  setPowerEco?: boolean;
  hireRetentionCost?: boolean;
}

export interface StudioCrisis {
  id: string;
  kind: 'thermal_spike' | 'power_brownout' | 'talent_poach';
  title: string;
  summary: string;
  severity: 'elevated' | 'critical';
  date: GameDate;
  targetEmployeeName?: string;
  choices: [StudioCrisisChoice, StudioCrisisChoice];
}

export type CrabMissionType = 'bug_bounty' | 'data_crawl' | 'safety_redteam';

export interface CrabMission {
  id: string;
  type: CrabMissionType;
  title: string;
  description: string;
  modelId: string;
  modelName: string;
  totalDays: number;
  daysRemaining: number;
  dispatchCost?: number;
  cashReward: number;
  repReward: number;
  benchmarkBoost: number;
  status: 'running' | 'completed';
  startedDate: GameDate;
}

// ============================================================================
// 1. BLACKOUT PROTOCOL — Interactive Datacenter Emergency
// ============================================================================

export type BlackoutRackStatus = 'critical' | 'warning' | 'nominal' | 'shed';

export interface BlackoutRack {
  id: string;
  label: string;
  workloadName: string;
  workloadType: 'enterprise_sla' | 'inference_api' | 'training_job' | 'internal_eval';
  priority: 'critical' | 'high' | 'low';
  tempC: number;
  powerKw: number;
  capacityKw: number;
  healthPct: number;
  status: BlackoutRackStatus;
  canMigrate: boolean;
  isMigrated?: boolean;
  isPaused?: boolean;
  isShed?: boolean;
}

export interface BlackoutIncident {
  id: string;
  seed: number;
  facilityName: string;
  title: string;
  summary: string;
  severity: 'elevated' | 'critical';
  date: GameDate;
  ticksRemaining: number;
  maxTicks: number;
  coolingCapacityPct: number;
  emergencyCoolingActive: boolean;
  hasEmergencyCooling: boolean;
  powerMode: PowerMode;
  slaIntegrityPct: number;
  emergencyCostAccrued: number;
  spareCapacityKw: number;
  racks: BlackoutRack[];
  actionLog: string[];
  status: 'active' | 'stabilized' | 'failed';
  debrief?: BlackoutDebrief;
}

export interface BlackoutDebrief {
  id: string;
  title: string;
  outcome: 'stabilized' | 'failed';
  slaIntegrityPct: number;
  cost: number;
  repDelta: number;
  healthDelta: number;
  trainingDelayDays: number;
  summary: string;
  date: GameDate;
}

// ============================================================================
// 2. CRAB FIELD OPS — Playable Agent Missions
// ============================================================================

export interface FieldOpEvidenceItem {
  id: string;
  label: string;
  snippet: string;
  isRelevant: boolean;
  isIssue?: boolean;
  qualityScore?: number;
  isDuplicate?: boolean;
}

export interface FieldOpPatchOption {
  id: string;
  label: string;
  description: string;
  correctness: 'optimal' | 'partial' | 'broken';
  feedback: string;
}

export interface FieldOpInstance {
  id: string;
  seed: number;
  family: CrabMissionType;
  title: string;
  brief: string;
  modelId: string;
  modelName: string;
  capabilityScore: number;
  toolBonus: number;
  dispatchCost: number;
  step: 'investigate' | 'patch' | 'verify' | 'result';
  evidence: FieldOpEvidenceItem[];
  inspectedIds: string[];
  selectedOptionId: string | null;
  options: FieldOpPatchOption[];
  testPassed: boolean | null;
  verificationLog: string[];
  score: number;
  rewardClaimed: boolean;
  cashReward: number;
  repReward: number;
  benchmarkBoost: number;
  date: GameDate;
}

export interface FieldOpDebrief {
  id: string;
  family: CrabMissionType;
  title: string;
  modelName: string;
  passed: boolean;
  score: number;
  cashReward: number;
  repReward: number;
  date: GameDate;
}

// ============================================================================
// 3. MODEL ARENA: BLIND GAUNTLET
// ============================================================================

export type GauntletStrategyId =
  | 'deep_think'
  | 'fast_decode'
  | 'tool_mastery'
  | 'safety_first'
  | 'parallel_swarm';

export interface GauntletStrategyMeta {
  id: GauntletStrategyId;
  name: string;
  advantage: string;
  tradeoff: string;
  computeCost: number;
  modifiers: {
    mmlu: number;
    coding: number;
    reasoning: number;
    speed: number;
    safety: number;
  };
}

export interface GauntletRecord {
  id: string;
  matchKey: string;
  mode: 'ranked' | 'exhibition';
  playerModelId: string;
  playerModelName: string;
  rivalId: string;
  rivalName: string;
  rivalModelName: string;
  strategy: GauntletStrategyId;
  scoreLine: string;
  overallWinner: 'player' | 'rival' | 'draw';
  eloDelta: number;
  reputationDelta: number;
  computeCost: number;
  date: GameDate;
}

// ============================================================================
// 4. LIVE KEYNOTE: DEMO DISASTER
// ============================================================================

export type KeynoteDemoType = 'autonomous_agent' | 'coding_benchmark' | 'verified_slides';

export interface KeynoteDemoOption {
  id: KeynoteDemoType;
  label: string;
  description: string;
  requiresHarness: boolean;
  minRecommendedScore: number;
  upsideLabel: string;
  riskLabel: string;
}

export interface KeynoteDemoDebrief {
  launchId: string;
  productName: string;
  modelName: string;
  demoType: KeynoteDemoType;
  reservedComputeTier: 'standard' | 'burst' | 'dedicated';
  computeCost: number;
  succeeded: boolean;
  causeLabel: string;
  summary: string;
  leadSubscribers: number;
  reputationDelta: number;
  brandDelta: number;
  date: GameDate;
}

// ============================================================================
// 5. RESEARCH LAB: BREAKTHROUGH EXPERIMENTS
// ============================================================================

export type ExperimentDirectionId =
  | 'dataset_cleaning'
  | 'reasoning_sft'
  | 'arch_modification'
  | 'longer_training';

export interface ResearchExperiment {
  id: string;
  seed: number;
  direction: ExperimentDirectionId;
  title: string;
  problemStatement: string;
  baselineModelId: string;
  baselineModelName: string;
  targetMetric: 'coding' | 'reasoning' | 'mmlu' | 'safety' | 'latencyTokensSec';
  datasetBlend: DatasetBlend;
  budgetCost: number;
  status: 'completed' | 'kept' | 'discarded';
  baselineScore: number;
  newScore: number;
  delta: number;
  sideEffectLabel: string;
  factorsSummary: string;
  researchProgressBonus: number;
  date: GameDate;
}

export interface ExperimentDebrief {
  id: string;
  title: string;
  direction: ExperimentDirectionId;
  baselineModelName: string;
  targetMetric: string;
  delta: number;
  decision: 'kept' | 'discarded';
  date: GameDate;
}

// ============================================================================
// 6. DYNAMIC INDUSTRY EVENTS
// ============================================================================

export type IndustryEventCategory =
  | 'gpu_supply_crisis'
  | 'open_source_breakthrough'
  | 'safety_scandal'
  | 'talent_war'
  | 'investor_frenzy'
  | 'major_model_release';

export interface IndustryEventChoice {
  id: string;
  label: string;
  description: string;
  cashCost: number;
  effectLabel: string;
  reputationDelta: number;
  brandDelta: number;
  cashDelta: number;
  gpuPriceMultiplier?: number;
  gpuPriceDurationDays?: number;
  marketPressureMultiplier?: number;
  marketPressureDurationDays?: number;
  retainEmployee?: boolean;
  loseEmployeeIfDeclined?: boolean;
}

export interface IndustryEvent {
  id: string;
  category: IndustryEventCategory;
  title: string;
  headline: string;
  context: string;
  affectedSystems: string[];
  severity: 'market' | 'elevated' | 'critical';
  date: GameDate;
  targetEmployeeId?: string;
  targetEmployeeName?: string;
  rivalName?: string;
  choices: [IndustryEventChoice, IndustryEventChoice];
  resolvedChoiceId?: string;
}

export interface IndustryEventRecord {
  id: string;
  category: IndustryEventCategory;
  title: string;
  choiceLabel: string;
  outcomeSummary: string;
  date: GameDate;
}

// ============================================================================
// 7. CRAB AUTOPILOT — Persistent Autonomous Task Board
// ============================================================================

export type AutopilotTemplateId =
  | 'demo_readiness'
  | 'rack_health_audit'
  | 'dataset_quality_report'
  | 'regression_sweep';

export interface AutopilotStep {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'passed' | 'blocked' | 'failed';
  detail: string;
  computeCost: number;
}

export interface AutopilotTask {
  id: string;
  templateId: AutopilotTemplateId;
  title: string;
  objective: string;
  modelId: string;
  modelName: string;
  budgetCap: number;
  spentSoFar: number;
  continueOnPartial: boolean;
  status: 'queued' | 'running' | 'paused' | 'completed' | 'partial' | 'failed' | 'cancelled';
  currentStepIndex: number;
  steps: AutopilotStep[];
  mood: 'focused' | 'confused' | 'celebrating' | 'blocked' | 'reporting';
  statusLine: string;
  startedDate: GameDate;
  checksum: string;
}

export interface AutopilotReport {
  id: string;
  templateId: AutopilotTemplateId;
  title: string;
  modelName: string;
  outcome: 'completed' | 'partial' | 'failed' | 'cancelled';
  spent: number;
  summary: string;
  date: GameDate;
  checksum: string;
}

// ============================================================================
// 8. CRABCAM + CLAWFEED — Deterministic Replay Studio & Social Feed
// ============================================================================

export type ClawFeedCategory =
  | 'crab_at_work'
  | 'mission_accomplished'
  | 'sandbox_escape'
  | 'oops'
  | 'model_showdown'
  | 'build_in_public'
  | 'office_life';

export type CameraPresetId = 'follow' | 'wide' | 'over_shoulder' | 'equipment' | 'reveal';

export interface CrabCamEvent {
  t: number; // step index / seconds offset
  label: string;
  detail: string;
  kind: 'start' | 'action' | 'obstacle' | 'breakthrough' | 'mistake' | 'recovery' | 'complete';
}

export interface CrabCamRecording {
  id: string;
  sourceActivityId: string;
  sourceType: 'autopilot' | 'field_op' | 'arena_duel' | 'keynote_demo' | 'customer_story' | 'office_chaos';
  title: string;
  category: ClawFeedCategory;
  outcomeLabel: string;
  succeeded: boolean;
  difficulty: number; // 1–5
  events: CrabCamEvent[];
  highlightIndices: number[];
  trimStart: number;
  trimEnd: number;
  cameraPreset: CameraPresetId;
  caption: string;
  checksum: string;
  publishedPostId?: string;
  recordedDate: GameDate;
}

export interface ClawFeedComment {
  id: string;
  author: string;
  handle: string;
  role: 'developer' | 'researcher' | 'customer' | 'fan' | 'rival';
  text: string;
  replyText?: string;
  opportunityType?: 'demo_request' | 'benchmark_challenge' | 'none';
  opportunityClaimed?: boolean;
}

export interface ClawFeedPost {
  id: string;
  sourceActivityId: string;
  recordingId?: string;
  author: string;
  handle: string;
  isPlayer: boolean;
  category: ClawFeedCategory;
  tag: string;
  title: string;
  caption: string;
  outcomeLabel: string;
  cameraPreset: CameraPresetId;
  durationSec: number;
  checksum: string;
  views: number;
  likes: number;
  shares: number;
  watchThroughPct: number;
  brandDelta: number;
  leadsGenerated: number;
  rewardClaimed: boolean;
  comments: ClawFeedComment[];
  postedDate: GameDate;
}

// ============================================================================
// 9. CRAB HQ — Mascot Hangout, Cosmetics, Trophies & Scrapbook
// ============================================================================

export type CrabRoomThemeId = 'garage' | 'research_lab' | 'datacenter' | 'launch_stage' | 'championship';

export interface CrabScrapbookEntry {
  id: string;
  title: string;
  subtitle: string;
  kind: 'escape' | 'mission' | 'arena' | 'research' | 'chaos' | 'hackathon' | 'story';
  date: GameDate;
}

export interface CrabHqState {
  equippedOutfitId: string;
  equippedHatId: string;
  equippedThemeId: CrabRoomThemeId;
  unlockedCosmeticIds: string[];
  unlockedThemeIds: CrabRoomThemeId[];
  scrapbook: CrabScrapbookEntry[];
  lastEmote: string;
  emoteCount: number;
}

// ============================================================================
// 10. OFFICE CHAOS — Contextual Humorous Office Moments
// ============================================================================

export type OfficeChaosId =
  | 'crab_meeting_room'
  | 'overenthusiastic_demo'
  | 'gpu_delivery_day'
  | 'benchmark_argument'
  | 'mystery_package'
  | 'whiteboard_war'
  | 'friday_build_break';

export interface OfficeChaosChoice {
  id: string;
  label: string;
  description: string;
  isCosmeticOnly: boolean;
  effectLabel: string;
  reputationDelta: number;
  brandDelta: number;
  cashDelta: number;
  unlockCosmeticId?: string;
  scrapbookNote?: string;
}

export interface OfficeChaosEvent {
  id: string;
  templateId: OfficeChaosId;
  title: string;
  summary: string;
  castLine: string;
  date: GameDate;
  choices: [OfficeChaosChoice, OfficeChaosChoice, OfficeChaosChoice];
  resolvedChoiceId?: string;
}

export interface OfficeChaosRecord {
  id: string;
  templateId: OfficeChaosId;
  title: string;
  choiceLabel: string;
  outcomeSummary: string;
  date: GameDate;
}

// ============================================================================
// 11. COMMUNITY HACKATHONS — Recurring Time-Boxed Challenges
// ============================================================================

export type HackathonId =
  | 'fix_the_build'
  | 'research_sprint'
  | 'tool_use_relay'
  | 'efficiency_cup'
  | 'safety_gauntlet'
  | 'tiny_model';

export type HackathonTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface HackathonBreakdown {
  correctness: number;
  completion: number;
  latency: number;
  costEfficiency: number;
  safety: number;
  total: number;
}

export interface HackathonRivalEntry {
  labName: string;
  modelName: string;
  score: number;
  simulated: true;
}

export interface HackathonRecord {
  id: string;
  challengeId: HackathonId;
  title: string;
  modelId: string;
  modelName: string;
  budgetSelected: 'lean' | 'balanced' | 'turbo';
  breakdown: HackathonBreakdown;
  rivals: HackathonRivalEntry[];
  rank: number;
  tier: HackathonTier;
  researchCreditAwarded: number;
  rewardClaimed: boolean;
  date: GameDate;
}

// ============================================================================
// 12. CUSTOMER FIELD STORIES — Playable Customer Use-Case Simulations
// ============================================================================

export type CustomerStoryId =
  | 'bug_triage'
  | 'retail_support'
  | 'logistics_extract'
  | 'research_lit'
  | 'design_briefs'
  | 'it_ticket';

export interface CustomerStoryConfig {
  priority: 'latency' | 'balanced' | 'quality';
  humanReview: boolean;
  enableTools: boolean;
}

export interface CustomerStoryRun {
  id: string;
  scenarioId: CustomerStoryId;
  customerName: string;
  problemSummary: string;
  modelId: string;
  modelName: string;
  config: CustomerStoryConfig;
  taskCompletion: number;
  correctness: number;
  latencyFit: number;
  costFit: number;
  safetyFit: number;
  overallScore: number;
  passed: boolean;
  recommendedAction: 'pilot' | 'revise' | 'decline';
  playerDecision?: 'pilot' | 'revise' | 'decline';
  leadsAwarded: number;
  rewardClaimed: boolean;
  caseStudySummary: string;
  date: GameDate;
}

// ============================================================================
// 13. RIVAL SHOWDOWN — CEO Interviews & Verified Public Debates
// ============================================================================

export type ShowdownType =
  | 'ceo_interview'
  | 'benchmark_debate'
  | 'launch_challenge'
  | 'investor_roundtable'
  | 'public_correction';

export interface ShowdownChoice {
  id: string;
  strategy: 'verified_evidence' | 'acknowledge_limit' | 'explain_tradeoff' | 'defer_validation' | 'risky_claim';
  label: string;
  claimText: string;
  factCheckRule: string;
}

export interface RivalShowdownEncounter {
  id: string;
  type: ShowdownType;
  rivalName: string;
  rivalLeader: string;
  venue: string;
  question: string;
  contextMetricLabel: string;
  contextMetricValue: string;
  choices: ShowdownChoice[];
  date: GameDate;
}

export interface RivalShowdownRecord {
  id: string;
  type: ShowdownType;
  rivalName: string;
  question: string;
  choiceLabel: string;
  factCheckPassed: boolean;
  factCheckDetail: string;
  reputationDelta: number;
  brandDelta: number;
  leadsDelta: number;
  date: GameDate;
}

// ============================================================================
// 14. DEVICES TYCOON UPGRADE PACK
// ============================================================================

export type HardwareCategory = 'smartphone' | 'home_hub' | 'edge_pc' | 'ai_robot';
export type DeviceBodyStyle = 'rounded' | 'squared' | 'sculpted' | 'monolith';
export type DeviceMaterial = 'titanium' | 'anodized_aluminum' | 'matte_glass' | 'ceramic' | 'carbon';
export type DeviceCameraLayout = 'single' | 'dual_vertical' | 'triple_island' | 'quad_matrix' | 'visor_bar';
export type DeviceSpeakerStyle = 'minimal_slit' | 'acoustic_mesh' | 'dual_grille' | 'finned_vent';
export type DeviceOsAccent = 'tech_blue' | 'cyan' | 'emerald' | 'amber' | 'violet' | 'rose';
export type DeviceIconStyle = 'rounded' | 'squircle' | 'circle' | 'minimal';
export type DeviceBoxStyle = 'matte_black' | 'pearl_white' | 'titanium_edition' | 'cyber_blue';

export interface DeviceOsThemeConfig {
  accent: DeviceOsAccent;
  surface: 'dark' | 'light';
  iconStyle: DeviceIconStyle;
  bootStyle: 'pulse' | 'minimal' | 'gradient';
  controlLayout: 'compact' | 'tiles' | 'sidebar';
}

export interface DeviceVisualConfig {
  bodyStyle: DeviceBodyStyle;
  material: DeviceMaterial;
  colorHex: string;
  colorName: string;
  bezelMm: number; // 1.0 - 6.0
  cameraLayout: DeviceCameraLayout;
  speakerStyle: DeviceSpeakerStyle;
  ledAccent: boolean;
  osTheme: DeviceOsThemeConfig;
  boxStyle: DeviceBoxStyle;
}

export interface DeviceInternalSpecs {
  npuTier: 1 | 2 | 3 | 4 | 5;
  ramTier: 1 | 2 | 3 | 4 | 5;
  batteryTier: 1 | 2 | 3 | 4 | 5;
  coolingTier: 1 | 2 | 3 | 4 | 5;
  displayTier: 1 | 2 | 3 | 4 | 5;
  storageTier: 1 | 2 | 3 | 4 | 5;
}

export interface ReviewDeltaItem {
  pillar: 'specs' | 'design' | 'os' | 'value' | 'supply';
  label: string;
  delta: number; // signed e.g. +1.2 or -1.4
  hint?: string;
}

export interface MediaOutletReview {
  outletId: string;
  outletName: string;
  monogram: string;
  focusLabel: string;
  score: number; // 1.0 - 10.0
  verdict: string;
  deltas: ReviewDeltaItem[];
}

export interface DeviceComplaintTicket {
  id: string;
  category: 'thermal' | 'battery' | 'os_ux' | 'pricing' | 'supply' | 'design';
  severity: 'minor' | 'major' | 'critical';
  title: string;
  detail: string;
  ratingDrag: number;
  patchable: boolean;
  patchCost: number;
  patched: boolean;
}

export interface HardwareDevice {
  id: string;
  name: string;
  version: number;
  parentDeviceId?: string;
  category: HardwareCategory;
  modelId: string;
  modelName: string;
  visual: DeviceVisualConfig;
  internals: DeviceInternalSpecs;
  bomUnitCost: number;
  retailPrice: number;
  thermalScore: number; // 0-100 (100 optimal, <50 overheating)
  batteryScore: number; // 0-100
  performanceScore: number; // 0-100
  designScore: number; // 0-100
  releaseDate: GameDate;
  monthlyBatchTarget: number;
  inventoryUnits: number;
  regionalInventory: Record<RetailRegionId, number>;
  unitsSoldLastMonth: number;
  unitsSoldTotal: number;
  stockoutsLastMonth: number;
  excessUnitsLastMonth: number;
  holdingFeeLastMonth: number;
  revenueLastMonth: number;
  monthsOnMarket: number;
  hypeScore: number; // 0-100 (decays over time)
  reviewScore: number; // 1.0 - 10.0
  pillarScores: {
    specs: number;
    design: number;
    os: number;
    value: number;
    supply: number;
  };
  outletReviews: MediaOutletReview[];
  complaints: DeviceComplaintTicket[];
  patchCount: number;
  activeStatus: 'selling' | 'discontinued';
}

export type RetailRegionId =
  | 'north_america'
  | 'europe'
  | 'east_asia'
  | 'south_asia'
  | 'latin_america'
  | 'mena';

export interface RetailRegionState {
  id: RetailRegionId;
  name: string;
  shortCode: string;
  storeLevel: 0 | 1 | 2 | 3;
  demandIndex: number; // 0.5 - 1.5
  purchasingPower: number; // 0.5 - 1.4
  baseLeaseMonthly: number;
  upgradeCostNext: number;
  conversionBoostPct: number;
  warehouseCap: number;
  lastMonthRevenue: number;
  lastMonthUnits: number;
  lastMonthFootTraffic: number;
}

export type MarketRegime = 'expansion' | 'bubble' | 'correction' | 'crash' | 'recession';
export type AnalystRating = 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell';

export interface ExchangeStockHistoryPoint {
  label: string;
  price: number;
  eventTag?: 'ipo' | 'launch' | 'crash' | 'recession' | 'lawsuit' | 'earnings' | 'acquisition';
}

export interface StockPosition {
  id: string;
  symbol: string;
  name: string;
  targetType: 'player' | 'rival';
  targetId: string;
  side: 'long' | 'short';
  shares: number;
  entryPrice: number;
  collateralLocked: number;
  accruedBorrowFees: number;
  openedDate: GameDate;
}

export interface ShareholderLawsuit {
  id: string;
  title: string;
  reason: string;
  settlementAmount: number;
  defenseCost: number;
  monthsRemaining: number;
  severity: 'minor' | 'major';
  filedDate: GameDate;
}

export interface StockExchangeState {
  isPublic: boolean;
  ticker: string;
  sharePrice: number;
  previousClose: number;
  totalShares: number;
  publicFloatPct: number;
  founderOwnershipPct: number;
  dividendRatePct: number; // monthly annual-equivalent yield toggle (0, 1, 2, 4)
  shareholderSentiment: number; // 0 - 100
  analystRating: AnalystRating;
  analystTargetPrice: number;
  quarterlyGuidanceRev: number;
  quarterlyActualRev: number;
  monthsInQuarter: number;
  consecutiveMisses: number;
  marketRegime: MarketRegime;
  regimeMonthsLeft: number;
  macroIndex: number; // base 1000
  priceHistory: ExchangeStockHistoryPoint[];
  macroHistory: ExchangeStockHistoryPoint[];
  positions: StockPosition[];
  lawsuits: ShareholderLawsuit[];
  cumulativeDividendsPaid: number;
  cumulativeShortPnl: number;
  lastIpoDate?: GameDate;
}

export type RivalAcquisitionTier = 'none' | 'stake' | 'minority' | 'controlling' | 'acquired';
export type RivalPostBuyoutMode = 'none' | 'subsidiary' | 'merged';

export interface RivalEquityHolding {
  rivalId: string;
  ticker: string;
  sharePrice: number;
  priceHistory: number[];
  playerOwnershipPct: number; // 0 - 100
  tier: RivalAcquisitionTier;
  postBuyoutMode: RivalPostBuyoutMode;
  awaitingBuyoutChoice: boolean;
  subsidiaryMonthlyProfit: number;
  dividendYieldMonthlyPct: number;
  perksUnlocked: string[];
  lastValuationM: number;
}

export interface AntitrustState {
  combinedMarketSharePct: number;
  scrutinyScore: number; // 0 - 100
  finesPaidTotal: number;
  lastFineAmount: number;
  breakupWarningActive: boolean;
  breakupMonthsLeft: number;
  complianceMonthlyCost: number;
}


