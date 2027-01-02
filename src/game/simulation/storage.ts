import { GameState, AIProduct, ChatContact } from './types';
import { createInitialState } from './engine';
import { syncFinancialEstimates, sanitizePrice } from './rules';
import { getDaysInMonth } from './features';
import {
  createDefaultAntitrustState,
  createDefaultRetailRegions,
  createDefaultRivalHoldings,
  createDefaultStockExchange,
} from './devicesTycoon';

const STORAGE_KEY_PREFIX = 'ai_tycoon_save_';
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface SaveSummary {
  companyName: string;
  dateLabel: string;
  cashLabel: string;
  tier: number;
  lastSavedAt?: string;
}

function finiteOr(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function normalizeProductRecord(raw: unknown): AIProduct | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<AIProduct>;
  if (!p.id || !p.name) return null;
  return {
    id: String(p.id),
    name: String(p.name),
    category: p.category || 'chatbot',
    modelId: typeof p.modelId === 'string' ? p.modelId : '',
    releaseDate: p.releaseDate || { year: 2019, month: 1, day: 1 },
    hostingMode: p.hostingMode === 'cloud_serverless' ? 'cloud_serverless' : 'self_hosted',
    monetizationChannel:
      p.monetizationChannel === 'enterprise_licensing' || p.monetizationChannel === 'hybrid'
        ? p.monetizationChannel
        : 'd2c_subscription',
    monthlySubscriptionPrice: sanitizePrice(finiteOr(p.monthlySubscriptionPrice, 20), 0, 500, 20),
    apiPricePerMillionTokens: sanitizePrice(finiteOr(p.apiPricePerMillionTokens, 2.5), 0, 100, 2.5),
    enterprisePriceMonthly: sanitizePrice(finiteOr(p.enterprisePriceMonthly, 12500), 0, 500000, 12500),
    enterpriseContracts: Math.max(0, Math.round(finiteOr(p.enterpriseContracts, 0))),
    enterpriseMonthlyRevenue: Math.max(0, finiteOr(p.enterpriseMonthlyRevenue, 0)),
    activeSubscribers: Math.max(0, Math.round(finiteOr(p.activeSubscribers, 0))),
    monthlyApiTokensMillion: Math.max(0, finiteOr(p.monthlyApiTokensMillion, 0)),
    enabledFeatures: Array.isArray(p.enabledFeatures) ? p.enabledFeatures.filter((x) => typeof x === 'string') : [],
    monthlyRevenue: Math.max(0, finiteOr(p.monthlyRevenue, 0)),
    monthlyServerCost: Math.max(0, finiteOr(p.monthlyServerCost, 75)),
    userRating: Math.max(1, Math.min(5, finiteOr(p.userRating, 3.8))),
    reputationImpact: finiteOr(p.reputationImpact, 0),
    reviewScore: typeof p.reviewScore === 'number' && Number.isFinite(p.reviewScore) ? p.reviewScore : undefined,
    reviewSummary: typeof p.reviewSummary === 'string' ? p.reviewSummary : undefined,
    reviews: Array.isArray(p.reviews) ? p.reviews : undefined,
    valueForMoneyScore: typeof p.valueForMoneyScore === 'number' ? p.valueForMoneyScore : undefined,
    churnRate: Math.max(0.005, Math.min(0.65, finiteOr(p.churnRate, 0.035))),
    fineTuneCount: Math.max(0, Math.round(finiteOr(p.fineTuneCount, 0))),
    lastFineTunedDate: p.lastFineTunedDate,
    lastFineTuneDayStamp: typeof p.lastFineTuneDayStamp === 'number' ? p.lastFineTuneDayStamp : 0,
    appliedModelIds: Array.isArray(p.appliedModelIds)
      ? p.appliedModelIds.filter((x) => typeof x === 'string')
      : p.modelId
      ? [String(p.modelId)]
      : [],
    accruedFeatureMaintenance: Math.max(0, finiteOr(p.accruedFeatureMaintenance, 0)),
    claimedDemoEventIds: Array.isArray(p.claimedDemoEventIds) ? p.claimedDemoEventIds : [],
    operationalCostBreakdown: p.operationalCostBreakdown,
  };
}

function normalizeChatContact(raw: unknown): ChatContact | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<ChatContact>;
  if (!c.id || !c.name) return null;
  const migratedMessages = Array.isArray(c.messages)
    ? c.messages
    : Array.isArray(c.history)
    ? c.history
    : [];
  return {
    ...c,
    id: String(c.id),
    name: String(c.name),
    role: c.role || '',
    relation: c.relation || c.role || '',
    avatarSeed: finiteOr(c.avatarSeed, 1),
    status: c.status === 'offline' || c.status === 'typing' ? c.status : 'online',
    unread: !!c.unread,
    messages: migratedMessages,
  };
}

export function normalizeGameState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<GameState>;
  if (!parsed.currentDate || typeof parsed.currentDate.year !== 'number') {
    return null;
  }

  const mode = parsed.mode === 'sandbox' ? 'sandbox' : 'historical';
  const defaults = createInitialState(mode);

  // AT-09 & AT-10: Clamp calendar day to exact Gregorian days in that month (including leap years)
  const safeYear = Math.max(2019, Math.min(2099, Math.round(finiteOr(parsed.currentDate.year, 2019))));
  const safeMonth = Math.max(1, Math.min(12, Math.round(finiteOr(parsed.currentDate.month, 1))));
  const maxDayInMonth = getDaysInMonth(safeYear, safeMonth);
  const safeDate = {
    year: safeYear,
    month: safeMonth,
    day: Math.max(1, Math.min(maxDayInMonth, Math.round(finiteOr(parsed.currentDate.day, 1)))),
  };

  const validSpeed = [0, 1, 2, 5].includes(parsed.speed as number) ? (parsed.speed as GameState['speed']) : 1;
  const validTier = Math.max(1, Math.min(5, Math.round(finiteOr(parsed.officeTier, 1)))) as GameState['officeTier'];

  const migratedProducts = Array.isArray(parsed.products)
    ? parsed.products.map(normalizeProductRecord).filter((x): x is AIProduct => x !== null)
    : [];

  const migratedContacts = Array.isArray(parsed.chatContacts) && parsed.chatContacts.length > 0
    ? parsed.chatContacts.map(normalizeChatContact).filter((x): x is ChatContact => x !== null)
    : defaults.chatContacts;

  // AT-08: Preserve ALL active and unclaimed completed crab missions without dropping rewards
  const safeCrabMissions = Array.isArray(parsed.crabMissions) ? parsed.crabMissions : [];

  const merged: GameState = {
    ...defaults,
    ...parsed,
    version: 3,
    mode,
    companyName: typeof parsed.companyName === 'string' && parsed.companyName.trim() ? parsed.companyName : defaults.companyName,
    founderName: typeof parsed.founderName === 'string' && parsed.founderName.trim() ? parsed.founderName : defaults.founderName,
    currentDate: safeDate,
    speed: validSpeed,
    cash: finiteOr(parsed.cash, defaults.cash),
    reputation: Math.max(0, Math.min(100, finiteOr(parsed.reputation, defaults.reputation))),
    brandAwareness: Math.max(0, Math.min(100, finiteOr(parsed.brandAwareness, defaults.brandAwareness))),
    officeTier: validTier,
    infiniteCash: !!parsed.infiniteCash,
    founderEquityPercent: Math.max(5, Math.min(100, finiteOr(parsed.founderEquityPercent, 100))),
    completedFundingRounds: Array.isArray(parsed.completedFundingRounds) ? parsed.completedFundingRounds : [],
    coffeeBoostDaysRemaining: Math.max(0, Math.round(finiteOr(parsed.coffeeBoostDaysRemaining, 0))),
    peakSubscribers: Math.max(0, Math.round(finiteOr(parsed.peakSubscribers, 0))),
    globalProductivityBonus: finiteOr(parsed.globalProductivityBonus, 0),
    marketingMonthlySpend: Math.max(0, finiteOr(parsed.marketingMonthlySpend, 0)),
    freelanceContracts: Array.isArray(parsed.freelanceContracts) ? parsed.freelanceContracts : defaults.freelanceContracts,
    unlockedResearchIds: Array.isArray(parsed.unlockedResearchIds) ? parsed.unlockedResearchIds : defaults.unlockedResearchIds,
    hardwareInventory: Array.isArray(parsed.hardwareInventory) ? parsed.hardwareInventory : [],
    customAsics: Array.isArray(parsed.customAsics) ? parsed.customAsics : [],
    trainedModels: Array.isArray(parsed.trainedModels) ? parsed.trainedModels : [],
    products: migratedProducts,
    employees: Array.isArray(parsed.employees) ? parsed.employees : [],
    candidatePool: Array.isArray(parsed.candidatePool) && parsed.candidatePool.length > 0 ? parsed.candidatePool : defaults.candidatePool,
    marketingCampaigns: Array.isArray(parsed.marketingCampaigns) ? parsed.marketingCampaigns : [],
    financialHistory: Array.isArray(parsed.financialHistory) ? parsed.financialHistory.slice(0, 24) : [],
    competitors: Array.isArray(parsed.competitors) && parsed.competitors.length > 0 ? parsed.competitors : defaults.competitors,
    socialFeed: Array.isArray(parsed.socialFeed) ? parsed.socialFeed.slice(0, 60) : defaults.socialFeed,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications.slice(0, 60) : defaults.notifications,
    chatContacts: migratedContacts.length > 0 ? migratedContacts : defaults.chatContacts,
    reelsFeed: Array.isArray(parsed.reelsFeed) && parsed.reelsFeed.length > 0 ? parsed.reelsFeed : defaults.reelsFeed,
    companyPosts: Array.isArray(parsed.companyPosts) ? parsed.companyPosts : [],
    githubRepos: Array.isArray(parsed.githubRepos) && parsed.githubRepos.length > 0 ? parsed.githubRepos : defaults.githubRepos,
    resolvedEventIds: Array.isArray(parsed.resolvedEventIds) ? parsed.resolvedEventIds : [],
    milestones: {
      ...defaults.milestones,
      ...(parsed.milestones || {}),
    },
    activeContract: parsed.activeContract ?? null,
    activeResearch: parsed.activeResearch ?? null,
    activeTrainingJob: parsed.activeTrainingJob ?? null,
    activeEventModal: parsed.activeEventModal ?? null,
    pendingHeadline: parsed.pendingHeadline ?? null,
    shownHeadlineIds: Array.isArray(parsed.shownHeadlineIds) ? parsed.shownHeadlineIds : [],
    headlineHistory: Array.isArray(parsed.headlineHistory) ? parsed.headlineHistory.slice(0, 30) : [],
    sandboxRunsCount: Math.max(0, Math.round(finiteOr(parsed.sandboxRunsCount, 0))),
    coolingTier:
      parsed.coolingTier === 'airflow' || parsed.coolingTier === 'liquid' ? parsed.coolingTier : 'air',
    powerMode:
      parsed.powerMode === 'eco' || parsed.powerMode === 'overclock' ? parsed.powerMode : 'standard',
    arenaHistory: Array.isArray(parsed.arenaHistory) ? parsed.arenaHistory.slice(0, 20) : [],
    awardTrophies: Array.isArray(parsed.awardTrophies) ? parsed.awardTrophies.slice(0, 40) : [],
    lastAwardYear: Math.round(finiteOr(parsed.lastAwardYear, 0)),
    pendingAwardsCeremony: parsed.pendingAwardsCeremony ?? null,
    activeCrisis: parsed.activeCrisis ?? null,
    lastCrisisDayStamp: Math.round(finiteOr(parsed.lastCrisisDayStamp, 0)),
    crabMissions: safeCrabMissions,
    pendingTapeOutRevealId: typeof parsed.pendingTapeOutRevealId === 'string' ? parsed.pendingTapeOutRevealId : null,
    pitchBonusUsedRounds: Array.isArray(parsed.pitchBonusUsedRounds) ? parsed.pitchBonusUsedRounds : [],
    // Idempotency & Exploit-Resistance State
    claimedSandboxGrants: Array.isArray(parsed.claimedSandboxGrants) ? parsed.claimedSandboxGrants : [],
    answeredChatOptionIds: Array.isArray(parsed.answeredChatOptionIds) ? parsed.answeredChatOptionIds : [],
    rewardedReelIds: Array.isArray(parsed.rewardedReelIds) ? parsed.rewardedReelIds : [],
    lastPostRewardDayStamp: Math.round(finiteOr(parsed.lastPostRewardDayStamp, 0)),
    claimedArenaMatchKeys: Array.isArray(parsed.claimedArenaMatchKeys) ? parsed.claimedArenaMatchKeys : [],
    crabMissionCooldowns: parsed.crabMissionCooldowns && typeof parsed.crabMissionCooldowns === 'object' ? parsed.crabMissionCooldowns : {},
    completedCrabMissionHistory: Array.isArray(parsed.completedCrabMissionHistory) ? parsed.completedCrabMissionHistory.slice(0, 20) : [],
    // Six New Feature States
    activeBlackout: parsed.activeBlackout ?? null,
    blackoutHistory: Array.isArray(parsed.blackoutHistory) ? parsed.blackoutHistory.slice(0, 20) : [],
    lastBlackoutDayStamp: Math.round(finiteOr(parsed.lastBlackoutDayStamp, 0)),
    activeFieldOp: parsed.activeFieldOp ?? null,
    completedFieldOpIds: Array.isArray(parsed.completedFieldOpIds) ? parsed.completedFieldOpIds : [],
    fieldOpHistory: Array.isArray(parsed.fieldOpHistory) ? parsed.fieldOpHistory.slice(0, 20) : [],
    gauntletRecords: Array.isArray(parsed.gauntletRecords) ? parsed.gauntletRecords.slice(0, 30) : [],
    claimedDemoLaunchIds: Array.isArray(parsed.claimedDemoLaunchIds) ? parsed.claimedDemoLaunchIds : [],
    keynoteDemoHistory: Array.isArray(parsed.keynoteDemoHistory) ? parsed.keynoteDemoHistory.slice(0, 20) : [],
    activeExperiment: parsed.activeExperiment ?? null,
    experimentHistory: Array.isArray(parsed.experimentHistory) ? parsed.experimentHistory.slice(0, 30) : [],
    completedExperimentNodeIds: Array.isArray(parsed.completedExperimentNodeIds) ? parsed.completedExperimentNodeIds : [],
    activeIndustryEvent: parsed.activeIndustryEvent ?? null,
    industryEventHistory: Array.isArray(parsed.industryEventHistory) ? parsed.industryEventHistory.slice(0, 40) : [],
    lastIndustryEventDayStamp: Math.round(finiteOr(parsed.lastIndustryEventDayStamp, 0)),
    gpuPriceMultiplier: typeof parsed.gpuPriceMultiplier === 'number' && Number.isFinite(parsed.gpuPriceMultiplier) ? parsed.gpuPriceMultiplier : 1.0,
    gpuPriceMultiplierUntilDayStamp: Math.round(finiteOr(parsed.gpuPriceMultiplierUntilDayStamp, 0)),
    marketPressureMultiplier: typeof parsed.marketPressureMultiplier === 'number' && Number.isFinite(parsed.marketPressureMultiplier) ? parsed.marketPressureMultiplier : 1.0,
    marketPressureUntilDayStamp: Math.round(finiteOr(parsed.marketPressureUntilDayStamp, 0)),
    // Additional Mascot, Social & Emergent Gameplay Systems (Features 7–13)
    autopilotTasks: Array.isArray(parsed.autopilotTasks) ? parsed.autopilotTasks.slice(0, 8) : [],
    autopilotHistory: Array.isArray(parsed.autopilotHistory) ? parsed.autopilotHistory.slice(0, 25) : [],
    crabCamRecordings: Array.isArray(parsed.crabCamRecordings) ? parsed.crabCamRecordings.slice(0, 30) : [],
    clawFeedPosts: Array.isArray(parsed.clawFeedPosts) ? parsed.clawFeedPosts.slice(0, 50) : [],
    rewardedClawFeedSourceIds: Array.isArray(parsed.rewardedClawFeedSourceIds) ? parsed.rewardedClawFeedSourceIds : [],
    crabHq: parsed.crabHq && typeof parsed.crabHq === 'object' ? parsed.crabHq : undefined,
    activeOfficeChaos: parsed.activeOfficeChaos ?? null,
    officeChaosHistory: Array.isArray(parsed.officeChaosHistory) ? parsed.officeChaosHistory.slice(0, 30) : [],
    lastOfficeChaosDayStamp: Math.round(finiteOr(parsed.lastOfficeChaosDayStamp, 0)),
    hackathonRecords: Array.isArray(parsed.hackathonRecords) ? parsed.hackathonRecords.slice(0, 30) : [],
    claimedHackathonIds: Array.isArray(parsed.claimedHackathonIds) ? parsed.claimedHackathonIds : [],
    customerStoryHistory: Array.isArray(parsed.customerStoryHistory) ? parsed.customerStoryHistory.slice(0, 30) : [],
    claimedCustomerStoryIds: Array.isArray(parsed.claimedCustomerStoryIds) ? parsed.claimedCustomerStoryIds : [],
    pendingQualifiedLeads: Math.max(0, Math.round(finiteOr(parsed.pendingQualifiedLeads, 0))),
    activeRivalShowdown: parsed.activeRivalShowdown ?? null,
    rivalShowdownHistory: Array.isArray(parsed.rivalShowdownHistory) ? parsed.rivalShowdownHistory.slice(0, 30) : [],
    resolvedShowdownIds: Array.isArray(parsed.resolvedShowdownIds) ? parsed.resolvedShowdownIds : [],
    lastShowdownDayStamp: Math.round(finiteOr(parsed.lastShowdownDayStamp, 0)),
    // Devices Tycoon Upgrade Pack (backward-compatible round-trip preservation)
    hardwareDevices: Array.isArray(parsed.hardwareDevices) ? parsed.hardwareDevices : [],
    retailRegions:
      Array.isArray(parsed.retailRegions) && parsed.retailRegions.length === 6
        ? parsed.retailRegions
        : createDefaultRetailRegions(),
    stockExchange:
      parsed.stockExchange && typeof parsed.stockExchange === 'object'
        ? {
            ...createDefaultStockExchange(
              typeof parsed.companyName === 'string' ? parsed.companyName : defaults.companyName
            ),
            ...parsed.stockExchange,
            positions: Array.isArray(parsed.stockExchange.positions) ? parsed.stockExchange.positions : [],
            lawsuits: Array.isArray(parsed.stockExchange.lawsuits) ? parsed.stockExchange.lawsuits : [],
            priceHistory: Array.isArray(parsed.stockExchange.priceHistory) && parsed.stockExchange.priceHistory.length > 0
              ? parsed.stockExchange.priceHistory
              : createDefaultStockExchange(defaults.companyName).priceHistory,
            macroHistory: Array.isArray(parsed.stockExchange.macroHistory) && parsed.stockExchange.macroHistory.length > 0
              ? parsed.stockExchange.macroHistory
              : createDefaultStockExchange(defaults.companyName).macroHistory,
          }
        : createDefaultStockExchange(
            typeof parsed.companyName === 'string' ? parsed.companyName : defaults.companyName
          ),
    rivalHoldings:
      parsed.rivalHoldings && typeof parsed.rivalHoldings === 'object' && Object.keys(parsed.rivalHoldings).length > 0
        ? parsed.rivalHoldings
        : createDefaultRivalHoldings(
            Array.isArray(parsed.competitors) && parsed.competitors.length > 0 ? parsed.competitors : defaults.competitors
          ),
    antitrustState:
      parsed.antitrustState && typeof parsed.antitrustState === 'object'
        ? { ...createDefaultAntitrustState(), ...parsed.antitrustState }
        : createDefaultAntitrustState(),
    appVisualThemes:
      parsed.appVisualThemes && typeof parsed.appVisualThemes === 'object' ? parsed.appVisualThemes : {},
    devicePatchesApplied: Math.max(0, Math.round(finiteOr(parsed.devicePatchesApplied, 0))),
    isGameOver: !!parsed.isGameOver,
    isPaused: !!(
      parsed.isPaused &&
      (parsed.activeEventModal ||
        parsed.pendingHeadline ||
        parsed.pendingAwardsCeremony ||
        parsed.pendingTapeOutRevealId ||
        parsed.activeCrisis ||
        parsed.activeBlackout ||
        parsed.activeIndustryEvent ||
        parsed.activeOfficeChaos ||
        parsed.activeRivalShowdown)
    ),
  };

  return syncFinancialEstimates(merged);
}

export function saveGame(state: GameState, slot: string = 'autosave'): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const payload: GameState = {
      ...state,
      notifications: (state.notifications || []).slice(0, 60),
      socialFeed: (state.socialFeed || []).slice(0, 60),
      lastSavedAt: new Date().toISOString(),
    };
    const serialized = JSON.stringify(payload);
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${slot}`, serialized);
    return true;
  } catch (e) {
    console.error('Failed to save game:', e);
    return false;
  }
}

export function loadGame(slot: string = 'autosave'): GameState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${slot}`);
    if (!raw) return null;
    return normalizeGameState(JSON.parse(raw));
  } catch (e) {
    console.error('Failed to load game:', e);
    return null;
  }
}

export function hasSavedGame(slot: string = 'autosave'): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(`${STORAGE_KEY_PREFIX}${slot}`) !== null;
  } catch {
    return false;
  }
}

export function getSaveSummary(slot: string = 'autosave'): SaveSummary | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${slot}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || !parsed.currentDate) return null;
    const mIdx = Math.max(0, Math.min(11, (parsed.currentDate.month || 1) - 1));
    const cash = finiteOr(parsed.cash, 0);
    const cashLabel = parsed.infiniteCash
      ? '$∞'
      : Math.abs(cash) >= 1e9
      ? `$${(cash / 1e9).toFixed(2)}B`
      : Math.abs(cash) >= 1e6
      ? `$${(cash / 1e6).toFixed(2)}M`
      : Math.abs(cash) >= 1e3
      ? `$${(cash / 1e3).toFixed(1)}k`
      : `$${Math.round(cash)}`;
    return {
      companyName: parsed.companyName || 'Apex AI',
      dateLabel: `${MONTH_SHORT[mIdx]} ${parsed.currentDate.year}`,
      cashLabel,
      tier: parsed.officeTier || 1,
      lastSavedAt: parsed.lastSavedAt,
    };
  } catch {
    return null;
  }
}

export function deleteSavedGame(slot: string = 'autosave'): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${slot}`);
  } catch {}
}

export function exportSaveJSON(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSaveJSON(jsonString: string): GameState | null {
  try {
    const parsed = JSON.parse(jsonString);
    return normalizeGameState(parsed);
  } catch (e) {
    console.error('Invalid save JSON:', e);
    return null;
  }
}
