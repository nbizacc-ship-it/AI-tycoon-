import { GameState } from './types';
import { createInitialState } from './engine';
import { syncFinancialEstimates } from './rules';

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

export function normalizeGameState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<GameState>;
  if (!parsed.currentDate || typeof parsed.currentDate.year !== 'number') {
    return null;
  }

  const mode = parsed.mode === 'sandbox' ? 'sandbox' : 'historical';
  const defaults = createInitialState(mode);

  const safeDate = {
    year: Math.max(2019, Math.min(2099, Math.round(finiteOr(parsed.currentDate.year, 2019)))),
    month: Math.max(1, Math.min(12, Math.round(finiteOr(parsed.currentDate.month, 1)))),
    day: Math.max(1, Math.min(31, Math.round(finiteOr(parsed.currentDate.day, 1)))),
  };

  const validSpeed = [0, 1, 2, 5].includes(parsed.speed as number) ? (parsed.speed as GameState['speed']) : 1;
  const validTier = Math.max(1, Math.min(5, Math.round(finiteOr(parsed.officeTier, 1)))) as GameState['officeTier'];

  const merged: GameState = {
    ...defaults,
    ...parsed,
    version: 2,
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
    products: Array.isArray(parsed.products) ? parsed.products : [],
    employees: Array.isArray(parsed.employees) ? parsed.employees : [],
    candidatePool: Array.isArray(parsed.candidatePool) && parsed.candidatePool.length > 0 ? parsed.candidatePool : defaults.candidatePool,
    marketingCampaigns: Array.isArray(parsed.marketingCampaigns) ? parsed.marketingCampaigns : [],
    financialHistory: Array.isArray(parsed.financialHistory) ? parsed.financialHistory.slice(0, 24) : [],
    competitors: Array.isArray(parsed.competitors) && parsed.competitors.length > 0 ? parsed.competitors : defaults.competitors,
    socialFeed: Array.isArray(parsed.socialFeed) ? parsed.socialFeed.slice(0, 60) : defaults.socialFeed,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications.slice(0, 60) : defaults.notifications,
    chatContacts: Array.isArray(parsed.chatContacts) && parsed.chatContacts.length > 0 ? parsed.chatContacts : defaults.chatContacts,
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
    isGameOver: !!parsed.isGameOver,
    isPaused: !!parsed.isPaused,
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
