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
}
