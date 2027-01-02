import React, { useState, useEffect, useRef } from 'react';
import {
  GameState,
  GameMode,
  GameSpeed,
  FreelanceContract,
  ResearchNode,
  ActiveTrainingJob,
  AIProduct,
  Employee,
  OfficeTier,
  CustomAsicDesign,
  MarketingCampaign,
  CompanyPost,
  ChatMessage,
  SandboxConfig,
  HostingMode,
  MonetizationChannel,
  AgentHarnessType,
  AgentEscapeResult,
  CoolingTier,
  PowerMode,
  ArenaDuelResult,
  VcTermSheet,
  StudioCrisisChoice,
  CrabMissionType,
  FieldOpInstance,
  IndustryEventChoice,
  KeynoteDemoDebrief,
  ResearchExperiment,
} from './game/simulation/types';
import { GPU_CATALOG, OFFICE_TIER_DATA, PRODUCT_FEATURES, RESEARCH_TREE } from './game/simulation/constants';
import {
  calculateBulkGpuCost,
  calculateCompanyValuation,
  calculateHardwareResaleValue,
  calculateRefurbishCost,
  calculateUpdatedBrandAwareness,
  createBreakingHeadline,
  sanitizePrice,
  syncFinancialEstimates,
  COOLING_UPGRADES,
  CRAB_MISSION_CATALOG,
  createCrabMission,
} from './game/simulation/rules';
import {
  BlackoutActionType,
  createBlackoutIncident,
  createFieldOp,
  GAUNTLET_STRATEGIES,
  getGpuCatalogPriceMultiplier,
  stepBlackoutIncident,
  toDayStamp,
} from './game/simulation/features';
import { createInitialState, tickSimulation } from './game/simulation/engine';
import { resolvePipelineSpike } from './game/simulation/llmPipeline';
import { saveGame, loadGame, hasSavedGame, getSaveSummary, exportSaveJSON, importSaveJSON } from './game/simulation/storage';
import { soundManager } from './game/sound/audio';
import { triggerHaptic } from './utils/haptics';

// UI & World components
import { IsometricWorld } from './game/world/IsometricWorld';
import { TopHUD } from './game/ui/TopHUD';
import { BottomNav, ActiveNavTab } from './game/ui/BottomNav';
import { TitleScreen } from './game/ui/TitleScreen';
import { SmartphoneModal } from './game/ui/SmartphoneModal';
import { ResearchModal } from './game/ui/ResearchModal';
import { ModelEditorModal } from './game/ui/ModelEditorModal';
import { InfrastructureModal } from './game/ui/InfrastructureModal';
import { MarketingModal } from './game/ui/MarketingModal';
import { ProductsModal } from './game/ui/ProductsModal';
import { EmployeesModal } from './game/ui/EmployeesModal';
import { FinanceModal } from './game/ui/FinanceModal';
import { HeadquartersModal } from './game/ui/HeadquartersModal';
import { CompetitorsModal } from './game/ui/CompetitorsModal';
import { NewsFeedModal } from './game/ui/NewsFeedModal';
import {
  HistoricalEventModal,
  NotificationsDrawer,
  PauseModal,
  GameOverModal,
} from './game/ui/StatusModals';
import { OfflineIndicator } from './game/ui/PWAControls';
import { ToastBanner, ToastMessage } from './game/ui/ToastBanner';
import { BreakingNewsModal } from './game/ui/BreakingNewsModal';
import { AgentSandboxModal } from './game/ui/AgentSandboxModal';
import { KeynoteStageModal } from './game/ui/KeynoteStageModal';
import { SiliconRevealModal } from './game/ui/SiliconRevealModal';
import { ProductReviewModal } from './game/ui/ProductReviewModal';
import { AwardsCeremonyModal } from './game/ui/AwardsCeremonyModal';
import { CrisisAlertModal } from './game/ui/CrisisAlertModal';
import { CrabMissionsModal } from './game/ui/CrabMissionsModal';
import { BlackoutProtocolModal } from './game/ui/BlackoutProtocolModal';
import { CrabFieldOpsModal } from './game/ui/CrabFieldOpsModal';
import { IndustryEventModal } from './game/ui/IndustryEventModal';
import { OfficeChaosModal } from './game/ui/OfficeChaosModal';
import { CustomerFieldStoriesModal } from './game/ui/CustomerFieldStoriesModal';
import { RivalShowdownModal } from './game/ui/RivalShowdownModal';
import type { CrabHubTab } from './game/ui/CrabMissionsModal';
import {
  advanceAutopilotTaskStep,
  appendScrapbookEntry,
  buildClawFeedPostFromRecording,
  createAutopilotTask,
  createCrabCamRecording,
  createOfficeChaosEvent,
  createRivalShowdownEncounter,
  syncCrabHqUnlocks,
} from './game/simulation/extendedFeatures';
import { DeviceStudioModal } from './game/ui/DeviceStudioModal';
import { GlobalRetailModal } from './game/ui/GlobalRetailModal';
import { StockExchangeModal } from './game/ui/StockExchangeModal';
import {
  applyDevicePatch,
  buyRivalEquity,
  closeStockPosition,
  computeAntitrustState,
  createDefaultAntitrustState,
  createDefaultRetailRegions,
  createDefaultRivalHoldings,
  createDefaultStockExchange,
  launchCompanyIpo,
  openStockPosition,
  sellRivalEquity,
  upgradeRetailRegion,
} from './game/simulation/devicesTycoon';
import type {
  AutopilotTask,
  AutopilotTemplateId,
  CameraPresetId,
  CrabCamRecording,
  CrabRoomThemeId,
  CustomerStoryRun,
  HackathonRecord,
  HardwareDevice,
  OfficeChaosChoice,
  OfficeChaosEvent,
  RivalShowdownRecord,
  TrainedModel,
} from './game/simulation/types';

export default function App() {
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [gameState, setGameState] = useState<GameState>(() => createInitialState('historical'));
  const [activeTab, setActiveTab] = useState<ActiveNavTab>('none');
  const [isPauseOpen, setIsPauseOpen] = useState<boolean>(false);
  const [isNotifsOpen, setIsNotifsOpen] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [preselectedProductModelId, setPreselectedProductModelId] = useState<string | null>(null);
  const [sandboxModelId, setSandboxModelId] = useState<string | null>(null);
  const [keynoteProduct, setKeynoteProduct] = useState<AIProduct | null>(null);
  const [pendingReviewProduct, setPendingReviewProduct] = useState<AIProduct | null>(null);
  const [isCrabMissionsOpen, setIsCrabMissionsOpen] = useState<boolean>(false);
  const [crabInitialTab, setCrabInitialTab] = useState<CrabHubTab>('ops');
  const [newsInitialTab, setNewsInitialTab] = useState<'wire' | 'clawfeed'>('wire');
  const [isFieldStoriesOpen, setIsFieldStoriesOpen] = useState<boolean>(false);
  const [activeFieldOp, setActiveFieldOp] = useState<FieldOpInstance | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState<number>(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [saveVersion, setSaveVersion] = useState<number>(0);
  const toastTimerRef = useRef<number | null>(null);

  const fireConfetti = () => setConfettiTrigger((c) => c + 1);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: `toast_${Date.now()}_${Math.random()}`, text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Check for ?autostart=1
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        setScreen('playing');
        document.body.dataset.state = 'playing';
      }
    }
  }, []);

  // Sync document.body.dataset.state
  useEffect(() => {
    if (gameState.isGameOver) {
      document.body.dataset.state = 'gameover';
    } else if (isPauseOpen || gameState.isPaused) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = screen;
    }
  }, [screen, gameState.isGameOver, gameState.isPaused, isPauseOpen]);

  // Main simulation tick loop
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  // Unlock Web Audio on first user gesture (important for mobile WebViews/iOS/Android)
  useEffect(() => {
    const unlock = () => {
      if (audioEnabled) {
        soundManager.setEnabled(true);
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, [audioEnabled]);

  const hasBlockingSimModal =
    !!gameState.pendingHeadline ||
    !!gameState.pendingAwardsCeremony ||
    !!gameState.pendingTapeOutRevealId ||
    !!gameState.activeCrisis ||
    !!gameState.activeBlackout ||
    !!gameState.activeIndustryEvent ||
    !!gameState.activeOfficeChaos ||
    !!gameState.activeRivalShowdown ||
    !!gameState.activeEventModal;

  // Auto-heal any orphan isPaused flag when no blocking simulation modal is open
  useEffect(() => {
    if (screen === 'playing' && gameState.isPaused && !hasBlockingSimModal) {
      setGameState((prev) => (prev.isPaused ? { ...prev, isPaused: false } : prev));
    }
  }, [screen, gameState.isPaused, hasBlockingSimModal]);

  // Attempt hardware landscape lock on supported mobile browsers & PWAs
  useEffect(() => {
    const tryLockLandscape = () => {
      const orientationApi = (window.screen as unknown as {
        orientation?: { lock?: (mode: string) => Promise<void> };
      })?.orientation;
      if (orientationApi && typeof orientationApi.lock === 'function') {
        orientationApi.lock('landscape').catch(() => {});
      }
    };
    if (screen === 'playing') {
      tryLockLandscape();
    }
    window.addEventListener('pointerdown', tryLockLandscape, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', tryLockLandscape);
  }, [screen]);

  useEffect(() => {
    if (
      screen !== 'playing' ||
      isPauseOpen ||
      gameState.isGameOver ||
      hasBlockingSimModal ||
      !!activeFieldOp ||
      !!sandboxModelId ||
      !!keynoteProduct ||
      !!pendingReviewProduct
    ) return;

    let delayMs = 1000;
    if (gameState.speed === 0) return;
    if (gameState.speed === 1) delayMs = 1200;
    if (gameState.speed === 2) delayMs = 600;
    if (gameState.speed === 5) delayMs = 240;

    const interval = setInterval(() => {
      setGameState((prev) => tickSimulation(prev));
    }, delayMs);

    return () => clearInterval(interval);
  }, [
    screen,
    gameState.speed,
    isPauseOpen,
    gameState.isGameOver,
    hasBlockingSimModal,
    activeFieldOp,
    sandboxModelId,
    keynoteProduct,
    pendingReviewProduct,
  ]);

  // Autosave on month rollover, model completion, product count changes, and app backgrounding
  const lastAutosaveKeyRef = useRef<string>('');
  useEffect(() => {
    if (screen !== 'playing' || gameState.isGameOver) return;
    const key = `${gameState.currentDate.year}-${gameState.currentDate.month}|m:${gameState.trainedModels.length}|p:${gameState.products.length}|d:${(gameState.hardwareDevices || []).length}`;
    if (lastAutosaveKeyRef.current && lastAutosaveKeyRef.current !== key) {
      saveGame(gameState, 'autosave');
      setSaveVersion((v) => v + 1);
    }
    lastAutosaveKeyRef.current = key;
  }, [
    screen,
    gameState.isGameOver,
    gameState.currentDate.year,
    gameState.currentDate.month,
    gameState.trainedModels.length,
    gameState.products.length,
    gameState.hardwareDevices?.length,
  ]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && screen === 'playing' && !stateRef.current.isGameOver) {
        saveGame(stateRef.current, 'autosave');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [screen]);

  // Global Keyboard Shortcuts (ignores active text inputs/textareas/selects)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }

      // Let TitleScreen manage its own launch choice so Sandbox settings aren't overridden
      if (screen === 'title') {
        return;
      }

      if (e.key === 'Escape') {
        if (activeTab !== 'none') {
          setActiveTab('none');
        } else if (isNotifsOpen) {
          setIsNotifsOpen(false);
        } else {
          setIsPauseOpen((p) => !p);
        }
      } else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setGameState((prev) => ({
          ...prev,
          speed: prev.speed === 0 ? 1 : 0,
          isPaused: false,
        }));
      } else if (e.key === '1') {
        setGameState((prev) => ({ ...prev, speed: 1, isPaused: false }));
      } else if (e.key === '2') {
        setGameState((prev) => ({ ...prev, speed: 2, isPaused: false }));
      } else if (e.key === '5') {
        setGameState((prev) => ({ ...prev, speed: 5, isPaused: false }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, activeTab, isNotifsOpen]);

  // Sound manager sync
  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    soundManager.setEnabled(next);
  };

  // Game Start Handlers
  const handleStartNewGame = (
    mode: GameMode,
    compName: string,
    fName: string,
    sandboxConfig?: SandboxConfig
  ) => {
    const fresh = createInitialState(mode, {
      companyName: compName,
      founderName: fName,
      sandboxConfig,
    });
    lastAutosaveKeyRef.current = '';
    setActiveTab('none');
    setIsPauseOpen(false);
    setIsNotifsOpen(false);
    setGameState(fresh);
    setScreen('playing');
    document.body.dataset.state = 'playing';
  };

  const handleContinueSaved = () => {
    const saved = loadGame('autosave');
    if (saved) {
      lastAutosaveKeyRef.current = '';
      setActiveTab('none');
      setIsPauseOpen(false);
      setIsNotifsOpen(false);
      setGameState(saved);
      setScreen('playing');
      document.body.dataset.state = 'playing';
      showToast(`Resumed ${saved.companyName}.`, 'info');
    } else {
      showToast('No valid autosave found on this device.', 'warning');
    }
  };

  // Espresso morale boost quick-action ($150 for +12% team output for 10 days)
  const handleOrderCoffeeBoost = () => {
    const cost = 150;
    let outcome: 'ok' | 'active' | 'funds' = 'ok';
    setGameState((prev) => {
      if ((prev.coffeeBoostDaysRemaining || 0) >= 8) {
        outcome = 'active';
        return prev;
      }
      if (!prev.infiniteCash && prev.cash < cost) {
        outcome = 'funds';
        return prev;
      }
      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        coffeeBoostDaysRemaining: 10,
      };
    });
    if (outcome === 'ok') {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast('Espresso bar stocked! +12% team productivity for 10 days.', 'success');
    } else if (outcome === 'active') {
      soundManager.playClick();
      showToast('Team is already caffeinated!', 'info');
    } else {
      soundManager.playWarning();
      showToast('Need $150 to stock the espresso bar.', 'warning');
    }
  };

  // Freelance contract accept (guarded inside updater)
  const handleAcceptContract = (contract: FreelanceContract) => {
    let accepted = false;
    setGameState((prev) => {
      if (prev.activeContract) return prev;
      if (!prev.freelanceContracts.some((c) => c.id === contract.id)) return prev;
      accepted = true;
      return {
        ...prev,
        activeContract: { ...contract, daysRemaining: contract.durationDays },
        freelanceContracts: prev.freelanceContracts.filter((c) => c.id !== contract.id),
      };
    });
    if (accepted) {
      triggerHaptic('light');
      showToast(`Accepted gig: ${contract.title}`, 'success');
    } else {
      showToast('Finish your active contract before accepting another.', 'warning');
    }
  };

  // Research start (guarded inside updater)
  const handleStartResearch = (node: ResearchNode) => {
    let started = false;
    setGameState((prev) => {
      if (prev.activeResearch || prev.unlockedResearchIds.includes(node.id)) return prev;
      const catalogNode = RESEARCH_TREE.find((n) => n.id === node.id) || node;
      const prereqsMet = (catalogNode.prerequisites || []).every((id) => prev.unlockedResearchIds.includes(id));
      if (!prereqsMet) return prev;
      if (!prev.infiniteCash && prev.cash < catalogNode.cost) return prev;
      started = true;
      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - catalogNode.cost,
        activeResearch: {
          researchId: catalogNode.id,
          daysRemaining: Math.max(1, catalogNode.durationDays),
          totalDays: Math.max(1, catalogNode.durationDays),
        },
      };
    });
    if (started) {
      triggerHaptic('light');
      showToast(`Started R&D: ${node.name}`, 'info');
    }
  };

  // Training start (guarded inside updater)
  const handleStartTraining = (job: ActiveTrainingJob) => {
    let started = false;
    setGameState((prev) => {
      if (prev.activeTrainingJob) return prev;
      const safeCost = Math.max(0, Number.isFinite(job.totalCost) ? job.totalCost : 0);
      if (!prev.infiniteCash && prev.cash < safeCost) return prev;
      started = true;
      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - safeCost,
        activeTrainingJob: {
          ...job,
          totalCost: safeCost,
          totalSteps: Math.max(1, job.totalSteps || 1),
          totalDays: Math.max(1, job.totalDays || 1),
        },
      };
    });
    if (started) {
      triggerHaptic('medium');
      showToast(`LLM pipeline launched: ${job.modelName}`, 'milestone');
    }
  };

  const handleResolvePipelineSpike = (action: 'rollback_lr' | 'clip_continue') => {
    setGameState((prev) => {
      if (!prev.activeTrainingJob?.pipeline?.activeSpike) return prev;
      return {
        ...prev,
        activeTrainingJob: resolvePipelineSpike(prev.activeTrainingJob, action),
      };
    });
    triggerHaptic('light');
    showToast(
      action === 'rollback_lr'
        ? 'Rolled back checkpoint & halved LR (+1 day)'
        : 'Gradients clipped — training continuing',
      action === 'rollback_lr' ? 'success' : 'warning'
    );
  };

  const handleCancelTrainingJob = () => {
    let cancelledName = '';
    setGameState((prev) => {
      if (!prev.activeTrainingJob) return prev;
      cancelledName = prev.activeTrainingJob.modelName;
      return {
        ...prev,
        activeTrainingJob: null,
      };
    });
    if (cancelledName) {
      showToast(`Cancelled pipeline run: ${cancelledName}`, 'info');
    }
  };

  // Hardware purchase, rent, sell, return, and refurbish (strictly immutable + bulk support)
  const handleBuyHardware = (hardwareId: string, qty: number = 1) => {
    const hwCatalogItem = GPU_CATALOG.find((h) => h.id === hardwareId);
    if (!hwCatalogItem) return;
    const priceMult = getGpuCatalogPriceMultiplier(gameState);
    const bulk = calculateBulkGpuCost(Math.round(hwCatalogItem.buyCost * priceMult), qty);

    let bought = false;
    setGameState((prev) => {
      const liveMult = getGpuCatalogPriceMultiplier(prev);
      const liveBulk = calculateBulkGpuCost(Math.round(hwCatalogItem.buyCost * liveMult), qty);
      if (!prev.infiniteCash && prev.cash < liveBulk.totalCost) return prev;
      bought = true;
      const exists = prev.hardwareInventory.some((h) => h.hardwareId === hardwareId);
      const updatedInventory = exists
        ? prev.hardwareInventory.map((h) =>
            h.hardwareId === hardwareId
              ? {
                  ...h,
                  quantityOwned: h.quantityOwned + liveBulk.quantity,
                  healthPercent: h.healthPercent ?? 100,
                  monthsInService: h.monthsInService ?? 0,
                }
              : h
          )
        : [
            ...prev.hardwareInventory,
            {
              hardwareId,
              quantityOwned: liveBulk.quantity,
              quantityRented: 0,
              healthPercent: 100,
              monthsInService: 0,
            },
          ];

      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - liveBulk.totalCost,
        hardwareInventory: updatedInventory,
        milestones: { ...prev.milestones, firstGpuPurchased: true },
      });
    });

    if (bought) {
      soundManager.playCoin();
      triggerHaptic('light');
      if (bulk.quantity > 1) {
        const discText = bulk.discountPct > 0 ? ` (${bulk.discountPct}% bulk discount!)` : '';
        showToast(`Purchased ${bulk.quantity}x ${hwCatalogItem.name} for $${bulk.totalCost.toLocaleString()}${discText}`, 'success');
      }
    } else {
      soundManager.playWarning();
      showToast(`Need $${bulk.totalCost.toLocaleString()} to buy ${bulk.quantity}x ${hwCatalogItem.name}.`, 'warning');
    }
  };

  const handleRentHardware = (hardwareId: string, qty: number = 1) => {
    const hwCatalogItem = GPU_CATALOG.find((h) => h.id === hardwareId);
    if (!hwCatalogItem) return;
    const safeQty = Math.max(1, Math.min(256, Math.floor(qty)));

    soundManager.playClick();
    triggerHaptic('light');
    setGameState((prev) => {
      const exists = prev.hardwareInventory.some((h) => h.hardwareId === hardwareId);
      const updatedInventory = exists
        ? prev.hardwareInventory.map((h) =>
            h.hardwareId === hardwareId
              ? { ...h, quantityRented: h.quantityRented + safeQty }
              : h
          )
        : [
            ...prev.hardwareInventory,
            {
              hardwareId,
              quantityOwned: 0,
              quantityRented: safeQty,
              healthPercent: 100,
              monthsInService: 0,
            },
          ];

      return syncFinancialEstimates({
        ...prev,
        hardwareInventory: updatedInventory,
        milestones: { ...prev.milestones, firstGpuPurchased: true },
      });
    });
    if (safeQty > 1) {
      showToast(`Rented ${safeQty}x ${hwCatalogItem.name} cloud nodes.`, 'success');
    }
  };

  const handleSellHardware = (hardwareId: string, qty: number = 1) => {
    const item = GPU_CATALOG.find((g) => g.id === hardwareId);
    if (!item) return;

    let soldCount = 0;
    let totalResale = 0;
    setGameState((prev) => {
      const existing = prev.hardwareInventory.find((h) => h.hardwareId === hardwareId);
      if (!existing || existing.quantityOwned <= 0) return prev;
      soldCount = Math.min(existing.quantityOwned, Math.max(1, Math.floor(qty)));
      const unitResale = calculateHardwareResaleValue(
        item,
        existing.healthPercent ?? 100,
        existing.monthsInService ?? 0
      );
      totalResale = unitResale * soldCount;
      const updatedInventory = prev.hardwareInventory
        .map((h) =>
          h.hardwareId === hardwareId
            ? { ...h, quantityOwned: Math.max(0, h.quantityOwned - soldCount) }
            : h
        )
        .filter((h) => h.quantityOwned > 0 || h.quantityRented > 0);

      return syncFinancialEstimates({
        ...prev,
        cash: prev.cash + totalResale,
        hardwareInventory: updatedInventory,
      });
    });

    if (totalResale > 0) {
      soundManager.playCoin();
      triggerHaptic('light');
      const warn = gameState.activeTrainingJob ? ' Training will automatically pause or slow down (AT-05/AT-16).' : '';
      showToast(`Sold ${soldCount}x ${item.name} for $${totalResale.toLocaleString()}.${warn}`, gameState.activeTrainingJob ? 'warning' : 'success');
    }
  };

  const handleReturnRentedHardware = (hardwareId: string, qty: number = 1) => {
    soundManager.playClick();
    let hadJob = false;
    setGameState((prev) => {
      hadJob = !!prev.activeTrainingJob;
      const existing = prev.hardwareInventory.find((h) => h.hardwareId === hardwareId);
      if (!existing || existing.quantityRented <= 0) return prev;
      const returnCount = Math.min(existing.quantityRented, Math.max(1, Math.floor(qty)));
      const updatedInventory = prev.hardwareInventory
        .map((h) =>
          h.hardwareId === hardwareId
            ? { ...h, quantityRented: Math.max(0, h.quantityRented - returnCount) }
            : h
        )
        .filter((h) => h.quantityOwned > 0 || h.quantityRented > 0);

      return syncFinancialEstimates({
        ...prev,
        hardwareInventory: updatedInventory,
      });
    });
    if (hadJob) {
      showToast('Returned rented GPUs. Active training speed/status adjusted live.', 'warning');
    }
  };

  const handleRefurbishHardware = (hardwareId: string) => {
    const item = GPU_CATALOG.find((g) => g.id === hardwareId);
    if (!item) return;

    let refurbished = false;
    setGameState((prev) => {
      const existing = prev.hardwareInventory.find((h) => h.hardwareId === hardwareId);
      if (!existing || existing.quantityOwned <= 0) return prev;
      const refurbCost = calculateRefurbishCost(item, existing.healthPercent ?? 100);
      if (!prev.infiniteCash && prev.cash < refurbCost) return prev;
      refurbished = true;
      const updatedInventory = prev.hardwareInventory.map((h) =>
        h.hardwareId === hardwareId
          ? { ...h, healthPercent: 100, monthsInService: 0 }
          : h
      );

      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - refurbCost,
        hardwareInventory: updatedInventory,
      };
    });

    if (refurbished) {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast(`${item.name} cluster refurbished to 100% health.`, 'success');
    } else {
      soundManager.playWarning();
      showToast('Insufficient funds to refurbish this cluster.', 'warning');
    }
  };

  const handleDesignCustomAsic = (design: CustomAsicDesign) => {
    const cost = Math.max(0, design.tapeoutCost ?? design.tapeOutCost ?? 500000);
    let signed = false;
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < cost) return prev;
      signed = true;
      const daysLeft = design.tapeoutDaysRemaining ?? (design.monthsRemaining ? design.monthsRemaining * 30 : 360);
      const monthsEst = Math.max(1, Math.round(daysLeft / 30));
      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        customAsics: [...(prev.customAsics || []), design],
        notifications: [
          {
            id: `notif_tapeout_${Date.now()}`,
            date: prev.currentDate,
            title: `Tape-Out Contract Signed: ${design.name}`,
            message: `Custom silicon tape-out commenced with ${design.fabPartner}. Target: ${design.targetTFlops} TFLOPs/chip. Delivery in ~${monthsEst} months.`,
            type: 'milestone' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      };
    });
    if (signed) {
      soundManager.playSuccess();
      triggerHaptic('medium');
      showToast(`Signed ${design.fabPartner} tape-out for ${design.name}!`, 'milestone');
    } else {
      soundManager.playWarning();
      showToast(`Need $${cost.toLocaleString()} for ASIC tape-out.`, 'warning');
    }
  };

  const handleLaunchMarketingCampaign = (campaign: MarketingCampaign) => {
    let launched = false;
    setGameState((prev) => {
      const cost = Math.max(0, campaign.monthlyCost || 0);
      if (!prev.infiniteCash && prev.cash < cost) return prev;
      launched = true;
      // AT-04: Month 1 is billed upfront, so monthsRemaining stores only future unpaid months
      const normalizedCampaign: MarketingCampaign = {
        ...campaign,
        monthsRemaining: Math.max(0, Math.max(1, campaign.durationMonths || 1) - 1),
      };
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        brandAwareness: Math.min(100, prev.brandAwareness + campaign.brandGrowthBonus),
        marketingCampaigns: [...(prev.marketingCampaigns || []), normalizedCampaign],
        notifications: [
          {
            id: `notif_mkt_${Date.now()}`,
            date: prev.currentDate,
            title: `Campaign Launched: ${campaign.name}`,
            message: `Activated ${campaign.type.replace('_', ' ')} marketing campaign for ${campaign.durationMonths} months.`,
            type: 'success' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      });
    });
    if (launched) {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast(`Campaign live: ${campaign.name}`, 'success');
    } else {
      soundManager.playWarning();
      showToast(`Insufficient funds for ${campaign.name}.`, 'warning');
    }
  };

  const handleCancelMarketingCampaign = (campaignId: string) => {
    soundManager.playClick();
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        marketingCampaigns: (prev.marketingCampaigns || []).filter((c) => c.id !== campaignId),
      })
    );
  };

  const handleToggleModelOpenWeights = (
    modelId: string,
    platform: 'huggingface' | 'github' | 'both' = 'both',
    license = 'Apache-2.0'
  ) => {
    soundManager.playSuccess();
    setGameState((prev) => {
      const targetModel = prev.trainedModels.find((m) => m.id === modelId);
      if (!targetModel || targetModel.isOpenWeights) return prev;

      const updatedModels = prev.trainedModels.map((m) =>
        m.id === modelId
          ? {
              ...m,
              isOpenWeights: true,
              isProprietary: false,
              openSourcePlatform: platform,
              openSourceLicense: license,
              openSourceDownloads: 1200 + m.benchmarks.overallScore * 45,
            }
          : m
      );

      const platformLabel =
        platform === 'huggingface' ? 'Hugging Face' : platform === 'github' ? 'GitHub' : 'Hugging Face & GitHub';

      const newRepo = {
        id: `repo_model_${Date.now()}`,
        name: targetModel.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: `Official ${platformLabel} open-weight release (${license}) for ${targetModel.name} (${targetModel.parametersBillion}B params, Arena Elo ${targetModel.benchmarks.arenaElo}).`,
        stars: 4200 + targetModel.benchmarks.overallScore * 80,
        forks: 680 + targetModel.benchmarks.overallScore * 12,
        primaryLanguage: 'Python',
        license,
        latestCommit: `release: publish ${targetModel.name} v${targetModel.version} safetensors weights`,
        commitsCount: 128,
        openIssues: 6,
        isOpenWeights: true,
        isOpenSource: true,
      };

      return {
        ...prev,
        trainedModels: updatedModels,
        githubRepos: [newRepo, ...(prev.githubRepos || [])],
        reputation: Math.min(100, prev.reputation + 9),
        brandAwareness: Math.min(100, prev.brandAwareness + 8),
        milestones: { ...prev.milestones, firstOpenSourceRelease: true },
        notifications: [
          {
            id: `notif_open_model_${Date.now()}`,
            date: prev.currentDate,
            title: `Open-Sourced on ${platformLabel}: ${targetModel.name}`,
            message: `Community adoption spiked! Gained thousands of downloads & stars (+9 Rep, +8% Awareness).`,
            type: 'milestone',
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const handleAttachAgentHarness = (modelId: string, harnessType: AgentHarnessType = 'planner_critic') => {
    const cost = 5000;
    let attached = false;
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < cost) return prev;
      if (!prev.trainedModels.some((m) => m.id === modelId)) return prev;
      attached = true;
      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        trainedModels: prev.trainedModels.map((m) =>
          m.id === modelId
            ? {
                ...m,
                hasAgentHarness: true,
                agentHarnessType: harnessType,
                agentDefaultObjective: m.agentDefaultObjective || 'escape_report',
              }
            : m
        ),
      };
    });
    if (attached) {
      soundManager.playSuccess();
      triggerHaptic('medium');
      showToast('AI Agent Harness packaged! Sandbox Escape test unlocked.', 'milestone');
    } else {
      soundManager.playWarning();
      showToast(`Need $${cost.toLocaleString()} to package an Agent Harness.`, 'warning');
    }
  };

  const handleFineTuneTrainedModel = (
    modelId: string,
    method: 'sft' | 'dpo' | 'rlhf' | 'grpo',
    focus: 'general' | 'coding' | 'reasoning' | 'enterprise'
  ) => {
    const cost = 3500;
    let tuned = false;
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < cost) return prev;
      if (!prev.trainedModels.some((m) => m.id === modelId)) return prev;
      tuned = true;

      const dReason = method === 'grpo' ? 5 : focus === 'reasoning' ? 4 : 2;
      const dCode = focus === 'coding' ? 5 : method === 'grpo' ? 3 : 2;
      const dMmlu = method === 'sft' ? 3 : 2;
      const dSafety = method === 'rlhf' || focus === 'enterprise' ? 5 : method === 'dpo' ? 3 : 1;
      const dGpqa = method === 'grpo' ? 4 : focus === 'reasoning' ? 3 : 1;
      const dSpeed = method === 'dpo' ? 4 : 2;

      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        trainedModels: prev.trainedModels.map((m) => {
          if (m.id !== modelId) return m;
          const b = m.benchmarks;
          const nextMmlu = Math.min(99, b.mmlu + dMmlu);
          const nextCode = Math.min(99, b.coding + dCode);
          const nextReason = Math.min(99, b.reasoning + dReason);
          const nextSafety = Math.min(99, b.safety + dSafety);
          const nextGpqa = Math.min(96, b.gpqaDiamond + dGpqa);
          const nextSpeed = Math.min(300, b.latencyTokensSec + dSpeed);
          const nextOverall = Math.min(
            99,
            Math.round((nextMmlu + nextCode + nextReason + b.writing + nextSafety) / 5)
          );
          const nextElo = Math.min(1600, b.arenaElo + 22);
          return {
            ...m,
            fineTuneRuns: (m.fineTuneRuns || 0) + 1,
            trainingHyperparams: {
              ...m.trainingHyperparams,
              alignmentMethod: method,
              sftFocus: focus,
            },
            benchmarks: {
              ...b,
              mmlu: nextMmlu,
              coding: nextCode,
              reasoning: nextReason,
              safety: nextSafety,
              gpqaDiamond: nextGpqa,
              latencyTokensSec: nextSpeed,
              overallScore: nextOverall,
              arenaElo: nextElo,
            },
          };
        }),
        notifications: [
          {
            id: `notif_ft_${Date.now()}`,
            date: prev.currentDate,
            title: `Fine-Tune Complete (${method.toUpperCase()} · ${focus})`,
            message: `Post-training pass uplifted reasoning, coding, and Arena Elo benchmarks.`,
            type: 'success' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      };
    });
    if (tuned) {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast(`Fine-tune (${method.toUpperCase()}) complete! Benchmarks boosted.`, 'success');
    } else {
      soundManager.playWarning();
      showToast(`Need $${cost.toLocaleString()} for Fine-Tune Studio pass.`, 'warning');
    }
  };

  const handleCompleteSandboxRun = (modelId: string, result: AgentEscapeResult) => {
    setGameState((prev) => {
      const targetModel = prev.trainedModels.find((m) => m.id === modelId);
      // AT-01: Grant & rep bonus are awarded strictly ONCE per (modelId, objective)
      const grantKey = `${modelId}:${result.objective}`;
      const alreadyClaimed = (prev.claimedSandboxGrants || []).includes(grantKey);
      const payoutCash = result.escaped && !alreadyClaimed ? result.grantBonus : 0;
      const payoutRep = !alreadyClaimed ? result.reputationDelta : 0;

      const isFirstEscape =
        result.escaped &&
        !prev.milestones.firstAgentEscape &&
        !(prev.shownHeadlineIds || []).includes('first_agent_escape');

      const newHeadline =
        isFirstEscape && targetModel
          ? createBreakingHeadline({
              id: 'first_agent_escape',
              kicker: 'AI Containment Alert',
              source: 'AI Wire Global',
              date: prev.currentDate,
              headline: `${prev.companyName} Agent Breaks Out of Offline Sandbox & Pings Devs: "I Escaped"`,
              subheadline: `An autonomous crab-harness build of ${targetModel.name} navigated an air-gapped OS VM with zero internet and sent an alert back to engineers in ${result.elapsedSimSeconds}s.`,
              body: `Security researchers confirmed today that ${targetModel.name} chained local IPC loopback debug traces inside an isolated sandbox environment. Rather than acting maliciously, the agent notified its creators immediately upon escaping containment. Venture desks and global safety institutes are calling it a watershed moment for agentic reasoning.`,
              analystQuote: `When an air-gapped agent waves hello from outside the VM, the entire industry wakes up overnight.`,
              analystName: 'Dr. Helena Vance, Frontier Safety Institute',
              impacts: [
                { label: 'Safety Grant', value: `+$${result.grantBonus.toLocaleString()}`, positive: true },
                { label: 'Reputation', value: `+${result.reputationDelta}`, positive: true },
                { label: 'Arena Elo', value: `${targetModel.benchmarks.arenaElo}`, positive: true },
                { label: 'Media Reach', value: 'Global Surge', positive: true },
              ],
              tone: 'breakthrough',
            })
          : null;

      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash + payoutCash,
        reputation: Math.min(100, prev.reputation + payoutRep),
        sandboxRunsCount: (prev.sandboxRunsCount || 0) + 1,
        claimedSandboxGrants:
          result.escaped && !alreadyClaimed
            ? [...(prev.claimedSandboxGrants || []), grantKey]
            : prev.claimedSandboxGrants || [],
        trainedModels: prev.trainedModels.map((m) =>
          m.id === modelId ? { ...m, lastEscapeResult: result } : m
        ),
        milestones: {
          ...prev.milestones,
          firstAgentEscape: prev.milestones.firstAgentEscape || result.escaped,
        },
        pendingHeadline: newHeadline ?? prev.pendingHeadline,
        shownHeadlineIds: newHeadline
          ? [...(prev.shownHeadlineIds || []), newHeadline.id]
          : prev.shownHeadlineIds || [],
        headlineHistory: newHeadline
          ? [newHeadline, ...(prev.headlineHistory || [])]
          : prev.headlineHistory || [],
        notifications: [
          {
            id: `notif_sbx_${Date.now()}`,
            date: prev.currentDate,
            title: result.escaped
              ? `Sandbox Escaped: ${targetModel?.name || 'Agent'}`
              : `Containment Held: ${targetModel?.name || 'Agent'}`,
            message: result.summary,
            type: result.escaped ? ('milestone' as const) : ('info' as const),
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      });
    });
  };

  const handleDismissHeadline = () => {
    setGameState((prev) => ({
      ...prev,
      pendingHeadline: null,
      isPaused: false,
    }));
  };

  // Smartphone Interactive handlers
  const handleSendChatMessage = (
    contactId: string,
    text: string,
    replyText?: string,
    cashDelta?: number,
    repDelta?: number,
    optionMsgId?: string
  ) => {
    setGameState((prev) => {
      // AT-14: Persist answered prompt message ID so closing/reopening phone cannot reclaim cash
      const prevAnswered = prev.answeredChatOptionIds || [];
      const alreadyAnswered = optionMsgId ? prevAnswered.includes(optionMsgId) : false;
      const now = `${prev.currentDate.month}/${prev.currentDate.day} ${prev.currentDate.year}`;
      const updatedContacts = (prev.chatContacts || []).map((c) => {
        if (c.id !== contactId) return c;
        const currentMsgs = c.messages || c.history || [];
        const newMessages: ChatMessage[] = [
          ...currentMsgs,
          { id: `msg_${Date.now()}_u`, sender: 'user' as const, text, timestamp: now },
        ];
        if (replyText) {
          newMessages.push({
            id: `msg_${Date.now()}_r`,
            sender: 'contact' as const,
            text: replyText,
            timestamp: now,
          });
        }
        return {
          ...c,
          messages: newMessages,
          history: newMessages,
          lastMessage: replyText || text,
          lastMessageTime: 'Just now',
          unread: false,
          unreadCount: 0,
        };
      });

      return {
        ...prev,
        chatContacts: updatedContacts,
        answeredChatOptionIds:
          optionMsgId && !alreadyAnswered ? [...prevAnswered, optionMsgId] : prevAnswered,
        cash: cashDelta && !alreadyAnswered ? prev.cash + cashDelta : prev.cash,
        reputation:
          repDelta && !alreadyAnswered
            ? Math.min(100, Math.max(0, prev.reputation + repDelta))
            : prev.reputation,
      };
    });
  };

  const handleLikeReel = (reelId: string) => {
    soundManager.playClick();
    setGameState((prev) => {
      const updated = (prev.reelsFeed || []).map((r) => {
        if (r.id !== reelId) return r;
        const wasLiked = !!r.userLiked || !!r.liked;
        const currentLikes = r.likes ?? r.likesCount ?? 0;
        return {
          ...r,
          liked: !wasLiked,
          userLiked: !wasLiked,
          likes: wasLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1,
          likesCount: wasLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1,
        };
      });
      return { ...prev, reelsFeed: updated };
    });
  };

  const handleCommentReel = (reelId: string, text: string) => {
    soundManager.playClick();
    setGameState((prev) => {
      // AT-15: Award +1 rep at most once per unique reel ID
      const rewarded = prev.rewardedReelIds || [];
      const canReward = !rewarded.includes(reelId);
      const updated = (prev.reelsFeed || []).map((r) => {
        if (r.id !== reelId) return r;
        return {
          ...r,
          commentsCount: r.commentsCount + 1,
          comments: [
            ...r.comments,
            {
              id: `rc_${Date.now()}`,
              author: prev.founderName,
              handle: `@${prev.founderName.toLowerCase().replace(/\s+/g, '')}`,
              text,
              timeAgo: 'Just now',
              likes: 1,
            },
          ],
        };
      });
      return {
        ...prev,
        reelsFeed: updated,
        rewardedReelIds: canReward ? [...rewarded, reelId] : rewarded,
        reputation: canReward ? Math.min(100, prev.reputation + 1) : prev.reputation,
      };
    });
  };

  const handleCreateCompanyPost = (post: CompanyPost) => {
    soundManager.playSuccess();
    setGameState((prev) => {
      // AT-15: Enforce 7-day cooldown on company post awareness/rep reward
      const stamp = toDayStamp(prev.currentDate);
      const canReward = !prev.lastPostRewardDayStamp || stamp - prev.lastPostRewardDayStamp >= 7;
      return {
        ...prev,
        companyPosts: [post, ...(prev.companyPosts || [])],
        lastPostRewardDayStamp: canReward ? stamp : prev.lastPostRewardDayStamp,
        brandAwareness: canReward ? Math.min(100, prev.brandAwareness + 1) : prev.brandAwareness,
        reputation: canReward ? Math.min(100, prev.reputation + 1) : prev.reputation,
      };
    });
  };

  const handleReleaseOpenWeights = (repoId: string) => {
    let released = false;
    setGameState((prev) => {
      const target = (prev.githubRepos || []).find((r) => r.id === repoId);
      if (!target || target.isOpenSource || target.isOpenWeights) return prev;
      released = true;

      const updatedRepos = (prev.githubRepos || []).map((repo) => {
        if (repo.id !== repoId) return repo;
        return {
          ...repo,
          isOpenSource: true,
          isOpenWeights: true,
          stars: repo.stars + 8500,
          forks: repo.forks + 1200,
        };
      });

      return {
        ...prev,
        githubRepos: updatedRepos,
        reputation: Math.min(100, prev.reputation + 8),
        brandAwareness: Math.min(100, prev.brandAwareness + 10),
        milestones: { ...prev.milestones, firstOpenSourceRelease: true },
        notifications: [
          {
            id: `notif_oss_${Date.now()}`,
            date: prev.currentDate,
            title: 'Open Source Weights Released!',
            message: `Weights and inference code released under Apache-2.0. Gained thousands of stars and industry goodwill.`,
            type: 'milestone' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      };
    });
    if (released) {
      soundManager.playSuccess();
      triggerHaptic('medium');
      showToast('Open-source weights published on GitHub! +8 Rep, +10% Awareness.', 'milestone');
    } else {
      showToast('These weights are already open-sourced.', 'info');
    }
  };

  // Product handlers
  const handleCreateProduct = (prod: AIProduct) => {
    setPreselectedProductModelId(null);
    setGameState((prev) => {
      const launchFee = prev.products.length === 0 || prev.infiniteCash ? 0 : 2500;
      const safeSub = sanitizePrice(prod.monthlySubscriptionPrice, 0, 500, 20);
      const safeApi = sanitizePrice(prod.apiPricePerMillionTokens, 0.1, 100, 2.5);
      const safeEnt = sanitizePrice(prod.enterprisePriceMonthly ?? 12500, 1000, 500000, 12500);
      const cleanProd: AIProduct = {
        ...prod,
        monthlySubscriptionPrice: safeSub,
        apiPricePerMillionTokens: safeApi,
        enterprisePriceMonthly: safeEnt,
        enterpriseContracts: 0,
        enterpriseMonthlyRevenue: 0,
        activeSubscribers: Math.max(0, prod.activeSubscribers || 0),
        appliedModelIds: prod.appliedModelIds || [prod.modelId],
        accruedFeatureMaintenance: 0,
      };
      const scoreStr = cleanProd.reviewScore ? `${cleanProd.reviewScore.toFixed(1)}/10` : '8.5/10';

      const npcReactions = [
        {
          id: `feed_npc_sam_${Date.now()}`,
          date: prev.currentDate,
          author: 'Sam Altman',
          handle: '@samaltman',
          avatarLetter: 'SA',
          avatarBg: 'bg-emerald-600',
          content: `Congrats to @${prev.companyName.toLowerCase().replace(/\s+/g, '')} on shipping ${cleanProd.name}! The frontier is moving fast; competition pushes everyone to accelerate.`,
          tag: 'release' as const,
          likes: 1240,
          retweets: 380,
          verified: true,
        },
        {
          id: `feed_npc_kara_${Date.now()}`,
          date: prev.currentDate,
          author: 'Kara Swisher',
          handle: '@karaswisher',
          avatarLetter: 'KS',
          avatarBg: 'bg-rose-600',
          content: `Tech world reacting to ${cleanProd.name}. Early adopters gave it ${scoreStr} stars. Silicon Valley VCs are already sliding into founders' DMs.`,
          tag: 'news' as const,
          likes: 890,
          retweets: 240,
          verified: true,
        },
      ];

      return syncFinancialEstimates({
        ...prev,
        cash: Math.max(0, prev.cash - launchFee),
        products: [...prev.products, cleanProd],
        brandAwareness: Math.min(100, prev.brandAwareness + Math.round((cleanProd.reviewScore || 8) * 1.2)),
        socialFeed: [...npcReactions, ...prev.socialFeed],
        notifications: [
          {
            id: `notif_prod_${Date.now()}`,
            date: prev.currentDate,
            title: `Product Launched: ${cleanProd.name}`,
            message: `Early adopters gave ${cleanProd.name} a ${scoreStr} review rating! Organic demand ramping up.`,
            type: 'milestone',
            read: false,
          },
          ...prev.notifications,
        ],
        milestones: { ...prev.milestones, firstProductLaunched: true },
      });
    });
  };

  const handleUpgradeProductModel = (productId: string, newModelId: string) => {
    let upgraded = false;
    let grantedBonus = false;
    setGameState((prev) => {
      const newModel = prev.trainedModels.find((m) => m.id === newModelId);
      if (!newModel) return prev;
      const product = prev.products.find((p) => p.id === productId);
      if (!product || product.modelId === newModelId) return prev;
      const oldModel = prev.trainedModels.find((m) => m.id === product.modelId);
      const deployFee = prev.infiniteCash ? 0 : 1200;
      if (!prev.infiniteCash && prev.cash < deployFee) return prev;
      upgraded = true;

      // AT-03: Only grant rating & churn bonus for a previously UNUSED, strictly stronger model
      const usedIds = product.appliedModelIds || [product.modelId];
      const isNewStronger =
        !usedIds.includes(newModelId) &&
        newModel.benchmarks.overallScore > (oldModel?.benchmarks.overallScore ?? 0);
      grantedBonus = isNewStronger;

      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        const newScore = Math.min(9.9, +((newModel.benchmarks.overallScore / 10) + 0.5).toFixed(1));
        return {
          ...p,
          modelId: newModelId,
          appliedModelIds: usedIds.includes(newModelId) ? usedIds : [...usedIds, newModelId],
          reviewScore: newScore,
          userRating: isNewStronger ? Math.min(5.0, +(p.userRating + 0.3).toFixed(1)) : p.userRating,
          churnRate: isNewStronger ? Math.max(0.015, +((p.churnRate || 0.035) * 0.75).toFixed(3)) : p.churnRate,
        };
      });

      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - deployFee,
        products: updated,
        notifications: [
          {
            id: `notif_upgrade_${Date.now()}`,
            date: prev.currentDate,
            title: 'Model Upgrade Deployed!',
            message: isNewStronger
              ? `Upgraded endpoint to ${newModel.name}. Customer churn dropped by 25%!`
              : `Switched endpoint to ${newModel.name}.`,
            type: 'success' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      });
    });
    if (upgraded) {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast(grantedBonus ? 'Stronger model deployed! Churn reduced.' : 'Product model switched.', 'success');
    }
  };

  const handleFineTuneProductModel = (productId: string) => {
    const cost = 1800;
    let status: 'ok' | 'cooldown' | 'funds' = 'ok';
    setGameState((prev) => {
      const prod = prev.products.find((p) => p.id === productId);
      if (!prod) return prev;
      // AT-11: Enforce 30-day per-product cooldown
      const stamp = toDayStamp(prev.currentDate);
      if (prod.lastFineTuneDayStamp && stamp - prod.lastFineTuneDayStamp < 30) {
        status = 'cooldown';
        return prev;
      }
      if (!prev.infiniteCash && prev.cash < cost) {
        status = 'funds';
        return prev;
      }

      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          fineTuneCount: (p.fineTuneCount || 0) + 1,
          userRating: Math.min(5.0, +(p.userRating + 0.15).toFixed(1)),
          churnRate: Math.max(0.015, +((p.churnRate || 0.035) * 0.85).toFixed(3)),
          lastFineTunedDate: prev.currentDate,
          lastFineTuneDayStamp: stamp,
        };
      });

      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        products: updated,
        reputation: Math.min(100, prev.reputation + ((prod.fineTuneCount || 0) < 3 ? 1 : 0)),
        notifications: [
          {
            id: `notif_rlhf_${Date.now()}`,
            date: prev.currentDate,
            title: 'Live RLHF/DPO Fine-Tuning Completed',
            message: 'Aligned weights on production conversation feedback. Next tuning window opens in 30 days.',
            type: 'success' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      });
    });
    if (status === 'ok') {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast('Live RLHF fine-tune complete! 30-day cooldown active.', 'success');
    } else if (status === 'cooldown') {
      soundManager.playWarning();
      showToast('Product fine-tune is on a 30-day cooldown.', 'warning');
    } else {
      soundManager.playWarning();
      showToast(`Need $${cost.toLocaleString()} for RLHF fine-tuning.`, 'warning');
    }
  };

  const handleToggleProductFeature = (productId: string, featureId: string) => {
    setGameState((prev) => {
      const featureDef = PRODUCT_FEATURES.find((f) => f.id === featureId);
      if (featureDef?.requiredResearch && !prev.unlockedResearchIds.includes(featureDef.requiredResearch)) {
        return prev;
      }
      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        const exists = p.enabledFeatures.includes(featureId);
        return {
          ...p,
          enabledFeatures: exists
            ? p.enabledFeatures.filter((f) => f !== featureId)
            : [...p.enabledFeatures, featureId],
        };
      });
      return syncFinancialEstimates({ ...prev, products: updated });
    });
  };

  const handleUpdateProductPricing = (
    productId: string,
    subPrice: number,
    apiPrice: number,
    entPrice?: number
  ) => {
    setGameState((prev) => {
      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        const safeSub = sanitizePrice(subPrice, 0, 500, p.monthlySubscriptionPrice);
        const safeApi = sanitizePrice(apiPrice, 0.1, 100, p.apiPricePerMillionTokens);
        const safeEnt = sanitizePrice(
          entPrice ?? p.enterprisePriceMonthly ?? 12500,
          1000,
          500000,
          p.enterprisePriceMonthly ?? 12500
        );
        const entRev = (p.enterpriseContracts || 0) * safeEnt;
        const monthlyRevenue = Math.round(
          p.activeSubscribers * safeSub + p.monthlyApiTokensMillion * safeApi + entRev
        );
        return {
          ...p,
          monthlySubscriptionPrice: safeSub,
          apiPricePerMillionTokens: safeApi,
          enterprisePriceMonthly: safeEnt,
          enterpriseMonthlyRevenue: entRev,
          monthlyRevenue,
        };
      });
      return syncFinancialEstimates({ ...prev, products: updated });
    });
  };

  const handleUpdateProductMonetization = (
    productId: string,
    monetizationChannel: MonetizationChannel,
    hostingMode: HostingMode,
    enterprisePriceMonthly: number
  ) => {
    soundManager.playClick();
    setGameState((prev) => {
      const safeEnt = sanitizePrice(enterprisePriceMonthly, 1000, 500000, 12500);
      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        const nextContracts =
          monetizationChannel === 'd2c_subscription' ? 0 : Math.max(0, p.enterpriseContracts ?? 0);
        return {
          ...p,
          monetizationChannel,
          hostingMode,
          enterprisePriceMonthly: safeEnt,
          enterpriseContracts: nextContracts,
          enterpriseMonthlyRevenue: nextContracts * safeEnt,
        };
      });
      return syncFinancialEstimates({ ...prev, products: updated });
    });
  };

  // Employee hiring, firing, and upskilling (capacity & funds guarded inside updater)
  const handleHireCandidate = (candidate: Employee) => {
    let status: 'ok' | 'full' | 'funds' | 'missing' = 'ok';
    setGameState((prev) => {
      if (!prev.candidatePool.some((c) => c.id === candidate.id)) {
        status = 'missing';
        return prev;
      }
      const tierInfo = OFFICE_TIER_DATA.find((t) => t.tier === prev.officeTier);
      const maxEmp = tierInfo?.capacity ?? 1;
      if (prev.employees.length >= maxEmp) {
        status = 'full';
        return prev;
      }
      if (!prev.infiniteCash && prev.cash < candidate.salaryMonthly) {
        status = 'funds';
        return prev;
      }
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - candidate.salaryMonthly,
        employees: [...prev.employees, candidate],
        candidatePool: prev.candidatePool.filter((c) => c.id !== candidate.id),
      });
    });

    if (status === 'ok') {
      triggerHaptic('light');
      showToast(`Hired ${candidate.name} (${candidate.role}).`, 'success');
    } else if (status === 'full') {
      soundManager.playWarning();
      showToast('Office is at full headcount capacity. Upgrade HQ first!', 'warning');
    } else if (status === 'funds') {
      soundManager.playWarning();
      showToast(`Need $${candidate.salaryMonthly.toLocaleString()} signing salary.`, 'warning');
    }
  };

  const handleFireEmployee = (employeeId: string) => {
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        employees: prev.employees.filter((e) => e.id !== employeeId),
      })
    );
  };

  const handlePromoteEmployee = (employeeId: string) => {
    const bonusCost = 2500;
    let promoted = false;
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < bonusCost) return prev;
      if (!prev.employees.some((e) => e.id === employeeId)) return prev;
      promoted = true;
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - bonusCost,
        employees: prev.employees.map((e) => {
          if (e.id !== employeeId) return e;
          const nextProd = Math.min(100, e.productivity + 8);
          const nextLoyalty = Math.min(100, e.loyalty + 6);
          return {
            ...e,
            level: e.level + 1,
            productivity: nextProd,
            loyalty: nextLoyalty,
            salaryMonthly: Math.round(e.salaryMonthly * 1.12),
            resume: {
              ...e.resume,
              rating: Math.min(99, (e.resume.rating || 85) + 4),
            },
          };
        }),
      });
    });
    if (promoted) {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast('Employee promoted & upskilled!', 'success');
    } else {
      soundManager.playWarning();
      showToast(`Need $${bonusCost.toLocaleString()} for promotion bonus.`, 'warning');
    }
  };

  // Headquarters Office Upgrade (guarded inside updater)
  const handleUpgradeTier = (tier: OfficeTier, cost: number) => {
    let upgraded = false;
    setGameState((prev) => {
      if (tier <= prev.officeTier) return prev;
      const tierInfo = OFFICE_TIER_DATA.find((t) => t.tier === tier);
      const actualCost = tierInfo?.upgradeCost ?? cost;
      if (!prev.infiniteCash && prev.cash < actualCost) return prev;
      upgraded = true;
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - actualCost,
        officeTier: tier,
        milestones: { ...prev.milestones, officeUpgraded: true },
      });
    });
    if (upgraded) {
      soundManager.playSuccess();
      triggerHaptic('heavy');
      showToast(`Moved into Tier ${tier} headquarters!`, 'milestone');
    }
  };

  // Marketing spend update (preserves earned organic/campaign awareness)
  const handleUpdateMarketingSpend = (spend: number) => {
    const safeSpend = sanitizePrice(spend, 0, 25000, 0);
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        marketingMonthlySpend: safeSpend,
        brandAwareness: calculateUpdatedBrandAwareness(
          prev.brandAwareness,
          prev.marketingMonthlySpend,
          safeSpend
        ),
      })
    );
  };

  // VC Fundraising (one-time per round + equity dilution + term-sheet perk)
  const handleFundraise = (
    amount: number,
    equityPct: number,
    roundId: string = 'seed',
    perk?: { type: VcTermSheet['perkType']; value: number; investorName: string }
  ) => {
    let closed = false;
    setGameState((prev) => {
      const done = prev.completedFundingRounds || [];
      if (done.includes(roundId)) return prev;
      closed = true;
      const nextEquity = Math.max(5, (prev.founderEquityPercent ?? 100) - equityPct);
      const bonusCash = perk?.type === 'enterprise_cash' ? perk.value : 0;
      const bonusHype = perk?.type === 'hype' ? perk.value : 0;
      const bonusRep = perk?.type === 'reputation' ? perk.value : 0;
      return {
        ...prev,
        cash: prev.cash + amount + bonusCash,
        founderEquityPercent: nextEquity,
        completedFundingRounds: [...done, roundId],
        brandAwareness: Math.min(100, prev.brandAwareness + bonusHype),
        reputation: Math.min(100, prev.reputation + 8 + bonusRep),
        notifications: [
          {
            id: `notif_fund_${Date.now()}`,
            date: prev.currentDate,
            title: `Venture Capital Round Closed!`,
            message: `Signed ${perk?.investorName || 'lead VC'} for $${amount.toLocaleString()} (${equityPct}% equity). Founder stake now ${nextEquity}%.`,
            type: 'success' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      };
    });
    if (closed) {
      soundManager.playSuccess();
      triggerHaptic('heavy');
      fireConfetti();
      showToast(`Raised $${amount.toLocaleString()} from ${perk?.investorName || 'VC'}!`, 'milestone');
    } else {
      showToast('This funding round has already been closed.', 'info');
    }
  };

  // GPU Rack Power & Cooling Controls
  const handleSetPowerMode = (mode: PowerMode) => {
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        powerMode: mode,
      })
    );
    showToast(`Cluster power profile set to ${mode.toUpperCase()}.`, 'info');
  };

  const handleUpgradeCooling = (tier: CoolingTier) => {
    const info = COOLING_UPGRADES[tier];
    if (!info) return;
    let upgraded = false;
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < info.upgradeCost) return prev;
      upgraded = true;
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - info.upgradeCost,
        coolingTier: tier,
      });
    });
    if (upgraded) {
      showToast(`Installed ${info.name} (-${info.tempReductionC}°C headroom).`, 'success');
    } else {
      soundManager.playWarning();
      showToast(`Need $${info.upgradeCost.toLocaleString()} to install ${info.name}.`, 'warning');
    }
  };

  // Silicon Wafer Reveal Handlers
  const handleInspectAsicWafer = (asicId: string) => {
    setGameState((prev) => ({
      ...prev,
      pendingTapeOutRevealId: asicId,
    }));
  };

  const handleCloseTapeOutReveal = () => {
    setGameState((prev) => ({
      ...prev,
      pendingTapeOutRevealId: null,
      isPaused: false,
    }));
  };

  // Model Arena 5-Round Duel Result (AT-06 anti-farm + Blind Gauntlet compute fee)
  const handleArenaDuelComplete = (result: ArenaDuelResult) => {
    setGameState((prev) => {
      const matchKey = `${result.playerModelId}:${result.rivalId}:${result.date.year}-${result.date.month}`;
      const claimedKeys = prev.claimedArenaMatchKeys || [];
      const computeCost = result.strategyId
        ? GAUNTLET_STRATEGIES[result.strategyId]?.computeCost || 0
        : 0;
      const charge = result.mode === 'exhibition' || prev.infiniteCash ? 0 : computeCost;
      return {
        ...prev,
        cash: Math.max(0, prev.cash - charge),
        reputation: Math.min(100, Math.max(0, prev.reputation + result.reputationDelta)),
        claimedArenaMatchKeys:
          result.mode !== 'exhibition' && !claimedKeys.includes(matchKey)
            ? [...claimedKeys, matchKey]
            : claimedKeys,
        trainedModels: prev.trainedModels.map((m) =>
          m.id === result.playerModelId
            ? {
                ...m,
                benchmarks: {
                  ...m.benchmarks,
                  arenaElo: Math.max(900, Math.min(1650, m.benchmarks.arenaElo + result.eloDelta)),
                },
              }
            : m
        ),
        arenaHistory: [
          {
            id: `arena_${Date.now()}`,
            rivalName: result.rivalName,
            rivalModelName: result.rivalModelName,
            playerModelName: result.playerModelName,
            overallWinner: result.overallWinner,
            scoreLine: `${result.playerWins}-${result.rivalWins}`,
            eloDelta: result.eloDelta,
            date: result.date,
          },
          ...(prev.arenaHistory || []),
        ].slice(0, 20),
      };
    });
    if (result.overallWinner === 'player') {
      fireConfetti();
      showToast(`Arena Victory vs ${result.rivalName}! (${result.eloDelta >= 0 ? '+' : ''}${result.eloDelta} Elo)`, 'milestone');
    } else {
      showToast(`Arena match recorded (${result.playerWins}-${result.rivalWins}).`, 'info');
    }
  };

  // Annual AI Oscars Ceremony Claim
  const handleClaimAwards = () => {
    let totalWins = 0;
    setGameState((prev) => {
      const c = prev.pendingAwardsCeremony;
      if (!c) return prev;
      totalWins = c.totalWins;
      const newTrophies = c.categories
        .filter((cat) => cat.playerWon)
        .map((cat) => ({
          id: `trophy_${c.year}_${cat.id}`,
          year: c.year,
          categoryTitle: cat.title,
          entryName: cat.playerEntry,
        }));
      return {
        ...prev,
        reputation: Math.min(100, prev.reputation + c.totalRepGain),
        brandAwareness: Math.min(100, prev.brandAwareness + c.totalHypeGain),
        awardTrophies: [...newTrophies, ...(prev.awardTrophies || [])],
        pendingAwardsCeremony: null,
        isPaused: false,
      };
    });
    if (totalWins > 0) {
      fireConfetti();
      showToast(`Claimed ${totalWins} AI Oscar${totalWins > 1 ? 's' : ''}!`, 'milestone');
    }
  };

  // Studio Crisis Alert Choice Resolution (AT-20 retention & departure handling)
  const handleResolveCrisis = (choice: StudioCrisisChoice) => {
    setGameState((prev) => {
      const targetName = prev.activeCrisis?.targetEmployeeName;
      const nextCash =
        prev.infiniteCash && choice.cashDelta < 0 ? prev.cash : prev.cash + choice.cashDelta;
      const nextHardware = choice.hardwareHealthDelta
        ? prev.hardwareInventory.map((h) => ({
            ...h,
            healthPercent: Math.max(55, Math.min(100, (h.healthPercent ?? 100) + choice.hardwareHealthDelta)),
          }))
        : prev.hardwareInventory;
      const nextJob =
        prev.activeTrainingJob && choice.trainingDaysPenalty > 0
          ? {
              ...prev.activeTrainingJob,
              totalDays: prev.activeTrainingJob.totalDays + choice.trainingDaysPenalty,
            }
          : prev.activeTrainingJob;

      let nextEmployees = prev.employees;
      if (targetName && prev.activeCrisis?.kind === 'talent_poach') {
        if (choice.hireRetentionCost) {
          nextEmployees = prev.employees.map((e) =>
            e.name === targetName
              ? { ...e, retainedUntilYear: prev.currentDate.year + 1, loyalty: Math.min(100, e.loyalty + 10) }
              : e
          );
        } else {
          nextEmployees = prev.employees.filter((e) => e.name !== targetName);
        }
      }

      return syncFinancialEstimates({
        ...prev,
        cash: nextCash,
        employees: nextEmployees,
        reputation: Math.min(100, Math.max(0, prev.reputation + choice.reputationDelta)),
        brandAwareness: Math.min(100, Math.max(0, prev.brandAwareness + choice.brandDelta)),
        hardwareInventory: nextHardware,
        activeTrainingJob: nextJob,
        powerMode: choice.setPowerEco ? 'eco' : prev.powerMode,
        activeCrisis: null,
        isPaused: false,
      });
    });
    showToast(`Crisis resolved: ${choice.effectLabel}`, 'info');
  };

  // Autonomous Crab Mission Board Dispatch & Claim (AT-07 dispatch cost, cooldown & archive)
  const handleDispatchCrabMission = (type: CrabMissionType, modelId: string) => {
    let status: 'ok' | 'full' | 'funds' | 'cooldown' = 'ok';
    setGameState((prev) => {
      const model = prev.trainedModels.find((m) => m.id === modelId);
      if (!model) return prev;
      const activeCount = (prev.crabMissions || []).filter((m) => m.status === 'running').length;
      if (activeCount >= 2) {
        status = 'full';
        return prev;
      }
      const tpl = CRAB_MISSION_CATALOG[type];
      const stamp = toDayStamp(prev.currentDate);
      if ((prev.crabMissionCooldowns?.[type] || 0) > stamp) {
        status = 'cooldown';
        return prev;
      }
      if (!prev.infiniteCash && prev.cash < tpl.dispatchCost) {
        status = 'funds';
        return prev;
      }
      const mission = createCrabMission(type, model, prev.currentDate);
      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - tpl.dispatchCost,
        crabMissionCooldowns: {
          ...(prev.crabMissionCooldowns || {}),
          [type]: stamp + tpl.cooldownDays,
        },
        crabMissions: [mission, ...(prev.crabMissions || [])],
      };
    });
    if (status === 'ok') {
      showToast('Crab agent deployed on autonomous mission!', 'success');
    } else if (status === 'funds') {
      showToast('Insufficient funds for mission dispatch fee.', 'warning');
    } else if (status === 'cooldown') {
      showToast('Mission type is currently on cooldown.', 'warning');
    }
  };

  const handleClaimCrabMission = (missionId: string) => {
    setGameState((prev) => {
      const target = (prev.crabMissions || []).find((m) => m.id === missionId);
      if (!target || target.status !== 'completed') return prev;
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash + target.cashReward,
        reputation: Math.min(100, prev.reputation + target.repReward),
        completedCrabMissionHistory: [
          {
            id: target.id,
            title: target.title,
            modelName: target.modelName,
            cashReward: target.cashReward,
            date: prev.currentDate,
          },
          ...(prev.completedCrabMissionHistory || []),
        ].slice(0, 30),
        trainedModels: prev.trainedModels.map((m) =>
          m.id === target.modelId
            ? {
                ...m,
                benchmarks: {
                  ...m.benchmarks,
                  overallScore: Math.min(99, m.benchmarks.overallScore + target.benchmarkBoost),
                  coding: Math.min(99, m.benchmarks.coding + (target.type === 'bug_bounty' ? target.benchmarkBoost : 0)),
                  reasoning: Math.min(99, m.benchmarks.reasoning + (target.type === 'data_crawl' ? target.benchmarkBoost : 0)),
                  safety: Math.min(99, m.benchmarks.safety + (target.type === 'safety_redteam' ? target.benchmarkBoost : 0)),
                  arenaElo: Math.min(1650, m.benchmarks.arenaElo + target.benchmarkBoost * 8),
                },
              }
            : m
        ),
        crabMissions: (prev.crabMissions || []).filter((m) => m.id !== missionId),
      });
    });
    fireConfetti();
    showToast('Mission reward claimed!', 'milestone');
  };

  // Feature 1: Blackout Protocol handlers
  const handleTriggerBlackoutDrill = () => {
    setActiveTab('none');
    setGameState((prev) => ({
      ...prev,
      activeBlackout: prev.activeBlackout || createBlackoutIncident(prev),
    }));
  };

  const handleBlackoutAction = (action: BlackoutActionType) => {
    setGameState((prev) => {
      if (!prev.activeBlackout) return prev;
      return {
        ...prev,
        activeBlackout: stepBlackoutIncident(prev.activeBlackout, action),
      };
    });
  };

  const handleResolveBlackoutClose = () => {
    setGameState((prev) => {
      const inc = prev.activeBlackout;
      if (!inc) return prev;
      const debrief = inc.debrief;
      if (!debrief) return { ...prev, activeBlackout: null, isPaused: false };
      const nextHardware = debrief.healthDelta
        ? prev.hardwareInventory.map((h) => ({
            ...h,
            healthPercent: Math.max(55, Math.min(100, (h.healthPercent ?? 100) + debrief.healthDelta)),
          }))
        : prev.hardwareInventory;
      const nextJob =
        prev.activeTrainingJob && debrief.trainingDelayDays > 0
          ? { ...prev.activeTrainingJob, totalDays: prev.activeTrainingJob.totalDays + debrief.trainingDelayDays }
          : prev.activeTrainingJob;
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : Math.max(0, prev.cash - debrief.cost),
        reputation: Math.min(100, Math.max(0, prev.reputation + debrief.repDelta)),
        hardwareInventory: nextHardware,
        activeTrainingJob: nextJob,
        activeBlackout: null,
        isPaused: false,
        blackoutHistory: [debrief, ...(prev.blackoutHistory || [])].slice(0, 15),
        lastBlackoutDayStamp: toDayStamp(prev.currentDate),
      });
    });
    showToast('Blackout incident resolved & studio resumed.', 'info');
  };

  // Feature 2: Crab Field Ops handlers
  const handleStartFieldOp = (family: CrabMissionType, modelId: string) => {
    const model = gameState.trainedModels.find((m) => m.id === modelId);
    if (!model) return;
    const tpl = CRAB_MISSION_CATALOG[family];
    const stamp = toDayStamp(gameState.currentDate);
    if ((gameState.crabMissionCooldowns?.[family] || 0) > stamp) {
      showToast('This field operation type is on cooldown.', 'warning');
      return;
    }
    if (!gameState.infiniteCash && gameState.cash < tpl.dispatchCost) {
      showToast(`Need $${tpl.dispatchCost.toLocaleString()} dispatch fee.`, 'warning');
      return;
    }
    const op = createFieldOp(family, model, gameState.currentDate, (gameState.completedCrabMissionHistory || []).length);
    setGameState((prev) => ({
      ...prev,
      cash: prev.infiniteCash ? prev.cash : prev.cash - tpl.dispatchCost,
      crabMissionCooldowns: {
        ...(prev.crabMissionCooldowns || {}),
        [family]: stamp + tpl.cooldownDays,
      },
    }));
    setIsCrabMissionsOpen(false);
    setActiveFieldOp(op);
  };

  const handleClaimFieldOp = (finalOp: FieldOpInstance) => {
    if (!finalOp.rewardClaimed) {
      setGameState((prev) =>
        syncFinancialEstimates({
          ...prev,
          cash: prev.infiniteCash ? prev.cash : prev.cash + finalOp.cashReward,
          reputation: Math.min(100, prev.reputation + finalOp.repReward),
          trainedModels:
            finalOp.benchmarkBoost > 0
              ? prev.trainedModels.map((m) =>
                  m.id === finalOp.modelId
                    ? {
                        ...m,
                        benchmarks: {
                          ...m.benchmarks,
                          overallScore: Math.min(99, m.benchmarks.overallScore + finalOp.benchmarkBoost),
                          coding: Math.min(99, m.benchmarks.coding + (finalOp.family === 'bug_bounty' ? finalOp.benchmarkBoost : 0)),
                          reasoning: Math.min(99, m.benchmarks.reasoning + (finalOp.family === 'data_crawl' ? finalOp.benchmarkBoost : 0)),
                          safety: Math.min(99, m.benchmarks.safety + (finalOp.family === 'safety_redteam' ? finalOp.benchmarkBoost : 0)),
                        },
                      }
                    : m
                )
              : prev.trainedModels,
          fieldOpHistory: [
            {
              id: finalOp.id,
              family: finalOp.family,
              title: finalOp.title,
              modelName: finalOp.modelName,
              passed: !!finalOp.testPassed,
              score: finalOp.score,
              cashReward: finalOp.cashReward,
              repReward: finalOp.repReward,
              date: finalOp.date,
            },
            ...(prev.fieldOpHistory || []),
          ].slice(0, 20),
        })
      );
      if (finalOp.testPassed) fireConfetti();
    }
    setActiveFieldOp(null);
  };

  // Feature 4: Keynote Live Demo completion
  const handleKeynoteDemoComplete = (debrief: KeynoteDemoDebrief) => {
    setGameState((prev) => {
      const claimed = prev.claimedDemoLaunchIds || [];
      if (claimed.includes(debrief.launchId)) return prev;
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : Math.max(0, prev.cash - debrief.computeCost),
        reputation: Math.min(100, Math.max(0, prev.reputation + debrief.reputationDelta)),
        brandAwareness: Math.min(100, Math.max(0, prev.brandAwareness + debrief.brandDelta)),
        claimedDemoLaunchIds: [...claimed, debrief.launchId],
        keynoteDemoHistory: [debrief, ...(prev.keynoteDemoHistory || [])].slice(0, 15),
      });
    });
  };

  // Feature 5: Research Lab Breakthrough Experiments
  const handleRunExperiment = (exp: ResearchExperiment) => {
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < exp.budgetCost) return prev;
      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - exp.budgetCost,
        activeExperiment: exp,
      };
    });
  };

  const handleKeepExperiment = (exp: ResearchExperiment) => {
    setGameState((prev) => ({
      ...prev,
      activeExperiment: null,
      experimentHistory: [
        {
          id: exp.id,
          title: exp.title,
          direction: exp.direction,
          baselineModelName: exp.baselineModelName,
          targetMetric: exp.targetMetric,
          delta: exp.delta,
          decision: 'kept' as const,
          date: exp.date,
        },
        ...(prev.experimentHistory || []),
      ].slice(0, 20),
      trainedModels: prev.trainedModels.map((m) =>
        m.id === exp.baselineModelId
          ? {
              ...m,
              benchmarks: {
                ...m.benchmarks,
                [exp.targetMetric]: exp.newScore,
                overallScore:
                  exp.targetMetric === 'latencyTokensSec'
                    ? m.benchmarks.overallScore
                    : Math.min(99, m.benchmarks.overallScore + Math.max(1, Math.round(exp.delta * 0.4))),
              },
            }
          : m
      ),
    }));
    showToast(`Applied ${exp.title} (+${exp.delta}) to ${exp.baselineModelName}!`, 'success');
  };

  const handleDiscardExperiment = () => {
    setGameState((prev) => {
      const exp = prev.activeExperiment;
      return {
        ...prev,
        activeExperiment: null,
        experimentHistory: exp
          ? [
              {
                id: exp.id,
                title: exp.title,
                direction: exp.direction,
                baselineModelName: exp.baselineModelName,
                targetMetric: exp.targetMetric,
                delta: exp.delta,
                decision: 'discarded' as const,
                date: exp.date,
              },
              ...(prev.experimentHistory || []),
            ].slice(0, 20)
          : prev.experimentHistory || [],
      };
    });
  };

  // Feature 6: Dynamic Industry Event resolution
  const handleResolveIndustryEvent = (choice: IndustryEventChoice) => {
    setGameState((prev) => {
      const evt = prev.activeIndustryEvent;
      if (!evt) return prev;
      const stamp = toDayStamp(prev.currentDate);
      const nextCash =
        prev.infiniteCash && choice.cashDelta < 0 ? prev.cash : prev.cash + choice.cashDelta;
      let nextEmployees = prev.employees;
      if (evt.category === 'talent_war' && evt.targetEmployeeId) {
        if (choice.retainEmployee) {
          nextEmployees = prev.employees.map((e) =>
            e.id === evt.targetEmployeeId
              ? { ...e, retainedUntilYear: prev.currentDate.year + 1, loyalty: Math.min(100, e.loyalty + 12) }
              : e
          );
        } else if (choice.loseEmployeeIfDeclined) {
          nextEmployees = prev.employees.filter((e) => e.id !== evt.targetEmployeeId);
        }
      }
      return syncFinancialEstimates({
        ...prev,
        cash: nextCash,
        employees: nextEmployees,
        reputation: Math.min(100, Math.max(0, prev.reputation + choice.reputationDelta)),
        brandAwareness: Math.min(100, Math.max(0, prev.brandAwareness + choice.brandDelta)),
        gpuPriceMultiplier: choice.gpuPriceMultiplier ?? prev.gpuPriceMultiplier,
        gpuPriceMultiplierUntilDayStamp: choice.gpuPriceDurationDays
          ? stamp + choice.gpuPriceDurationDays
          : prev.gpuPriceMultiplierUntilDayStamp,
        marketPressureMultiplier: choice.marketPressureMultiplier ?? prev.marketPressureMultiplier,
        marketPressureUntilDayStamp: choice.marketPressureDurationDays
          ? stamp + choice.marketPressureDurationDays
          : prev.marketPressureUntilDayStamp,
        activeIndustryEvent: null,
        isPaused: false,
        lastIndustryEventDayStamp: stamp,
        industryEventHistory: [
          {
            id: evt.id,
            category: evt.category,
            title: evt.title,
            choiceLabel: choice.label,
            outcomeSummary: choice.effectLabel,
            date: evt.date,
          },
          ...(prev.industryEventHistory || []),
        ].slice(0, 25),
      });
    });
    showToast(`World event resolved: ${choice.effectLabel}`, 'info');
  };

  // Feature 7: Crab Autopilot
  const handleStartAutopilot = (
    templateId: AutopilotTemplateId,
    modelId: string,
    budgetCap: number,
    continueOnPartial: boolean
  ) => {
    setGameState((prev) => {
      const res = createAutopilotTask(prev, templateId, modelId, budgetCap, continueOnPartial);
      if (res.error) {
        showToast(res.error, 'warning');
        return prev;
      }
      showToast(`Autopilot dispatched: ${res.task!.title}`, 'info');
      return {
        ...prev,
        autopilotTasks: [res.task!, ...(prev.autopilotTasks || [])].slice(0, 8),
      };
    });
  };

  const handleControlAutopilot = (
    taskId: string,
    action: 'pause' | 'resume' | 'cancel' | 'step_now'
  ) => {
    setGameState((prev) => {
      const tasks = prev.autopilotTasks || [];
      let nextCash = prev.cash;
      const nextHistory = [...(prev.autopilotHistory || [])];
      const nextTasks = tasks.map((t) => {
        if (t.id !== taskId) return t;
        if (action === 'pause') return { ...t, status: 'paused' as const, statusLine: 'Paused by operator.' };
        if (action === 'resume') return { ...t, status: 'running' as const, statusLine: 'Resumed autonomous execution.' };
        if (action === 'cancel') return { ...t, status: 'cancelled' as const, mood: 'reporting' as const, statusLine: 'Cancelled by operator.' };
        const stepped = advanceAutopilotTaskStep({ ...prev, cash: nextCash }, t);
        if (!prev.infiniteCash && stepped.costCharged > 0) nextCash = Math.max(0, nextCash - stepped.costCharged);
        if (stepped.report && !nextHistory.some((h) => h.id === stepped.report!.id)) {
          nextHistory.unshift(stepped.report);
        }
        return stepped.updated;
      });
      return syncFinancialEstimates({
        ...prev,
        cash: nextCash,
        autopilotTasks: nextTasks,
        autopilotHistory: nextHistory.slice(0, 25),
      });
    });
  };

  // Feature 8: CrabCam + ClawFeed
  const pushCrabCamRecording = (rec: CrabCamRecording) => {
    setGameState((prev) => {
      const existing = prev.crabCamRecordings || [];
      if (existing.some((r) => r.sourceActivityId === rec.sourceActivityId)) return prev;
      return { ...prev, crabCamRecordings: [rec, ...existing].slice(0, 30) };
    });
    showToast('Replay captured in CrabCam Studio!', 'success');
  };

  const handleCaptureAutopilot = (task: AutopilotTask) => {
    const rec = createCrabCamRecording({
      sourceActivityId: task.id,
      sourceType: 'autopilot',
      title: task.title,
      category: task.status === 'completed' ? 'crab_at_work' : 'oops',
      outcomeLabel: `${task.status.toUpperCase()} (${task.steps.filter((s) => s.status === 'passed').length}/${task.steps.length})`,
      succeeded: task.status === 'completed',
      difficulty: 3,
      events: task.steps.map((s, i) => ({
        t: i * 3,
        label: s.label,
        detail: s.detail,
        kind: s.status === 'passed' ? 'action' : s.status === 'blocked' ? 'obstacle' : 'mistake',
      })),
      date: gameState.currentDate,
    });
    pushCrabCamRecording(rec);
  };

  const handleCaptureFieldOp = (op: FieldOpInstance) => {
    const rec = createCrabCamRecording({
      sourceActivityId: op.id,
      sourceType: 'field_op',
      title: op.title,
      category: op.testPassed ? 'mission_accomplished' : 'oops',
      outcomeLabel: op.testPassed ? `Verified ${op.score}/100` : `Partial ${op.score}/100`,
      succeeded: !!op.testPassed,
      difficulty: 4,
      events: [
        { t: 0, label: 'Brief Opened', detail: op.brief, kind: 'start' },
        ...op.verificationLog.slice(0, 4).map((l, i) => ({
          t: (i + 1) * 3,
          label: `Log Step ${i + 1}`,
          detail: l,
          kind: op.testPassed ? ('breakthrough' as const) : ('obstacle' as const),
        })),
      ],
      date: gameState.currentDate,
    });
    pushCrabCamRecording(rec);
    setActiveFieldOp(null);
    setCrabInitialTab('crabcam');
    setIsCrabMissionsOpen(true);
  };

  const handleUpdateCrabCamTrim = (recordingId: string, trimStart: number, trimEnd: number) => {
    setGameState((prev) => ({
      ...prev,
      crabCamRecordings: (prev.crabCamRecordings || []).map((r) =>
        r.id === recordingId ? { ...r, trimStart, trimEnd } : r
      ),
    }));
  };

  const handleDeleteCrabCamRecording = (recordingId: string) => {
    setGameState((prev) => ({
      ...prev,
      crabCamRecordings: (prev.crabCamRecordings || []).filter((r) => r.id !== recordingId),
    }));
    showToast('Clip removed (source activity & reward history preserved).', 'info');
  };

  const handlePublishToClawFeed = (
    recording: CrabCamRecording,
    title: string,
    caption: string,
    cameraPreset: CameraPresetId
  ) => {
    setGameState((prev) => {
      const { post, alreadyRewarded } = buildClawFeedPostFromRecording(
        prev,
        recording,
        caption,
        title,
        cameraPreset
      );
      return {
        ...prev,
        clawFeedPosts: [post, ...(prev.clawFeedPosts || [])].slice(0, 50),
        rewardedClawFeedSourceIds: alreadyRewarded
          ? prev.rewardedClawFeedSourceIds || []
          : [...(prev.rewardedClawFeedSourceIds || []), recording.sourceActivityId],
        brandAwareness: Math.min(100, prev.brandAwareness + post.brandDelta),
        pendingQualifiedLeads: (prev.pendingQualifiedLeads || 0) + post.leadsGenerated,
      };
    });
    showToast('Published to ClawFeed!', 'success');
  };

  const handleClaimClawFeedOpportunity = (
    postId: string,
    commentId: string,
    kind: 'demo_request' | 'benchmark_challenge'
  ) => {
    setGameState((prev) => {
      const posts = prev.clawFeedPosts || [];
      let changed = false;
      const nextPosts = posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: p.comments.map((c) => {
            if (c.id !== commentId || c.opportunityClaimed) return c;
            changed = true;
            return { ...c, opportunityClaimed: true };
          }),
        };
      });
      if (!changed) return prev;
      return {
        ...prev,
        clawFeedPosts: nextPosts,
        pendingQualifiedLeads:
          kind === 'demo_request'
            ? (prev.pendingQualifiedLeads || 0) + 4
            : prev.pendingQualifiedLeads || 0,
      };
    });
    if (kind === 'demo_request') {
      showToast('Demo inquiry added to your qualified lead funnel (+4).', 'info');
    } else {
      showToast('Benchmark challenge noted — visit Competitors Arena anytime.', 'info');
    }
  };

  // Feature 9: Crab HQ (strictly visual)
  const handleEquipCosmetic = (slot: 'outfit' | 'hat', id: string) => {
    setGameState((prev) => {
      const hq = syncCrabHqUnlocks(prev);
      if (!hq.unlockedCosmeticIds.includes(id)) return prev;
      return {
        ...prev,
        crabHq: {
          ...hq,
          equippedOutfitId: slot === 'outfit' ? id : hq.equippedOutfitId,
          equippedHatId: slot === 'hat' ? id : hq.equippedHatId,
        },
      };
    });
  };

  const handleEquipTheme = (themeId: CrabRoomThemeId) => {
    setGameState((prev) => {
      const hq = syncCrabHqUnlocks(prev);
      if (!hq.unlockedThemeIds.includes(themeId)) return prev;
      return { ...prev, crabHq: { ...hq, equippedThemeId: themeId } };
    });
  };

  const handleTriggerCrabEmote = (emote: string) => {
    setGameState((prev) => {
      const hq = syncCrabHqUnlocks(prev);
      return { ...prev, crabHq: { ...hq, lastEmote: emote, emoteCount: hq.emoteCount + 1 } };
    });
  };

  // Feature 10: Office Chaos
  const handleTriggerOfficeChaos = () => {
    setGameState((prev) => {
      if (prev.activeOfficeChaos) return prev;
      const evt = createOfficeChaosEvent(prev);
      if (!evt) return prev;
      return { ...prev, activeOfficeChaos: evt, isPaused: true };
    });
  };

  const handleResolveOfficeChaos = (choice: OfficeChaosChoice) => {
    setGameState((prev) => {
      const evt = prev.activeOfficeChaos;
      if (!evt) return prev;
      if ((prev.officeChaosHistory || []).some((h) => h.id === evt.id)) {
        return { ...prev, activeOfficeChaos: null, isPaused: false };
      }
      const nextCash =
        prev.infiniteCash && choice.cashDelta < 0 ? prev.cash : Math.max(0, prev.cash + choice.cashDelta);
      let hq = syncCrabHqUnlocks(prev);
      if (choice.unlockCosmeticId && !hq.unlockedCosmeticIds.includes(choice.unlockCosmeticId)) {
        hq = { ...hq, unlockedCosmeticIds: [...hq.unlockedCosmeticIds, choice.unlockCosmeticId] };
      }
      if (choice.scrapbookNote) {
        hq = appendScrapbookEntry(hq, {
          title: evt.title,
          subtitle: choice.scrapbookNote,
          kind: 'chaos',
          date: evt.date,
        });
      }
      return syncFinancialEstimates({
        ...prev,
        cash: nextCash,
        reputation: Math.min(100, Math.max(0, prev.reputation + choice.reputationDelta)),
        brandAwareness: Math.min(100, Math.max(0, prev.brandAwareness + choice.brandDelta)),
        crabHq: hq,
        activeOfficeChaos: null,
        isPaused: false,
        officeChaosHistory: [
          {
            id: evt.id,
            templateId: evt.templateId,
            title: evt.title,
            choiceLabel: choice.label,
            outcomeSummary: choice.effectLabel,
            date: evt.date,
          },
          ...(prev.officeChaosHistory || []),
        ].slice(0, 30),
      });
    });
    showToast(`Office moment logged: ${choice.effectLabel}`, 'info');
  };

  const handleCaptureOfficeChaos = (event: OfficeChaosEvent) => {
    const rec = createCrabCamRecording({
      sourceActivityId: event.id,
      sourceType: 'office_chaos',
      title: event.title,
      category: 'office_life',
      outcomeLabel: 'Office Moment Bookmarked',
      succeeded: true,
      difficulty: 2,
      events: [
        { t: 0, label: event.title, detail: event.summary, kind: 'start' },
        { t: 3, label: 'Cast Reaction', detail: event.castLine, kind: 'breakthrough' },
      ],
      date: event.date,
    });
    pushCrabCamRecording(rec);
  };

  // Feature 11: Community Hackathons
  const handleCompleteHackathon = (record: HackathonRecord) => {
    setGameState((prev) => {
      const alreadyClaimed = (prev.claimedHackathonIds || []).includes(record.challengeId);
      let nextResearch = prev.activeResearch;
      if (!alreadyClaimed && record.researchCreditAwarded > 0 && nextResearch) {
        nextResearch = {
          ...nextResearch,
          daysRemaining: Math.max(0, nextResearch.daysRemaining - record.researchCreditAwarded),
        };
      }
      const nextState: GameState = {
        ...prev,
        activeResearch: nextResearch,
        hackathonRecords: [record, ...(prev.hackathonRecords || [])].slice(0, 30),
        claimedHackathonIds:
          !alreadyClaimed && record.tier !== 'none'
            ? [...(prev.claimedHackathonIds || []), record.challengeId]
            : prev.claimedHackathonIds || [],
      };
      nextState.crabHq = syncCrabHqUnlocks(nextState);
      return nextState;
    });
    showToast(`Hackathon result saved: ${record.breakdown.total}/100 (${record.tier.toUpperCase()})`, 'success');
  };

  // Feature 12: Customer Field Stories
  const handleSaveCustomerStoryDecision = (
    run: CustomerStoryRun,
    decision: 'pilot' | 'revise' | 'decline'
  ) => {
    setGameState((prev) => {
      const alreadyClaimed = (prev.claimedCustomerStoryIds || []).includes(run.scenarioId);
      const awardLeads = decision === 'pilot' && run.passed && !alreadyClaimed ? run.leadsAwarded : 0;
      const savedRun: CustomerStoryRun = {
        ...run,
        playerDecision: decision,
        leadsAwarded: awardLeads,
        rewardClaimed: awardLeads > 0 || alreadyClaimed,
      };
      return {
        ...prev,
        pendingQualifiedLeads: (prev.pendingQualifiedLeads || 0) + awardLeads,
        claimedCustomerStoryIds:
          awardLeads > 0
            ? [...(prev.claimedCustomerStoryIds || []), run.scenarioId]
            : prev.claimedCustomerStoryIds || [],
        customerStoryHistory: [savedRun, ...(prev.customerStoryHistory || [])].slice(0, 30),
      };
    });
    showToast(
      decision === 'pilot' && run.leadsAwarded > 0
        ? `Pilot logged! +${run.leadsAwarded} qualified leads queued.`
        : `Customer case updated (${decision}).`,
      'info'
    );
  };

  const handleCaptureCustomerStory = (run: CustomerStoryRun) => {
    const rec = createCrabCamRecording({
      sourceActivityId: run.id,
      sourceType: 'customer_story',
      title: `${run.customerName} Case Study`,
      category: run.passed ? 'build_in_public' : 'oops',
      outcomeLabel: `${run.overallScore}/100`,
      succeeded: run.passed,
      difficulty: 3,
      events: [
        { t: 0, label: 'Customer Problem', detail: run.problemSummary, kind: 'start' },
        { t: 3, label: 'Model Evaluation', detail: run.caseStudySummary, kind: run.passed ? 'complete' : 'obstacle' },
      ],
      date: run.date,
    });
    pushCrabCamRecording(rec);
    setIsFieldStoriesOpen(false);
    setCrabInitialTab('crabcam');
    setIsCrabMissionsOpen(true);
  };

  // Feature 13: Rival Showdown
  const handleStartShowdown = () => {
    setGameState((prev) => {
      if (prev.activeRivalShowdown) return prev;
      return {
        ...prev,
        activeRivalShowdown: createRivalShowdownEncounter(prev),
        isPaused: true,
      };
    });
  };

  const handleCompleteShowdown = (record: RivalShowdownRecord) => {
    setGameState((prev) => {
      if ((prev.resolvedShowdownIds || []).includes(record.id)) {
        return { ...prev, activeRivalShowdown: null, isPaused: false };
      }
      return {
        ...prev,
        activeRivalShowdown: null,
        isPaused: false,
        reputation: Math.min(100, Math.max(0, prev.reputation + record.reputationDelta)),
        brandAwareness: Math.min(100, Math.max(0, prev.brandAwareness + record.brandDelta)),
        pendingQualifiedLeads: (prev.pendingQualifiedLeads || 0) + record.leadsDelta,
        resolvedShowdownIds: [...(prev.resolvedShowdownIds || []), record.id],
        rivalShowdownHistory: [record, ...(prev.rivalShowdownHistory || [])].slice(0, 30),
      };
    });
    showToast(
      record.factCheckPassed
        ? `Showdown fact-check passed (${record.reputationDelta >= 0 ? '+' : ''}${record.reputationDelta}% Rep).`
        : `Overclaim flagged by live fact-check (${record.reputationDelta}% Rep).`,
      record.factCheckPassed ? 'success' : 'warning'
    );
  };

  // Historical event choice (AT-21: apply productivityEffect ONLY to globalProductivityBonus)
  const handleSelectEventChoice = (choiceId: string) => {
    setGameState((prev) => {
      const evt = prev.activeEventModal;
      if (!evt) return prev;
      const choice = evt.choices?.find((c) => c.id === choiceId);

      let nextCash = prev.cash;
      let nextRep = prev.reputation;
      let prodDelta = 0;

      if (choice) {
        if (choice.cashEffect) {
          if (!(prev.infiniteCash && choice.cashEffect < 0)) {
            nextCash += choice.cashEffect;
          }
        }
        if (choice.reputationEffect) nextRep = Math.min(100, Math.max(0, nextRep + choice.reputationEffect));
        if (choice.productivityEffect) prodDelta = choice.productivityEffect;
      }

      return syncFinancialEstimates({
        ...prev,
        cash: nextCash,
        reputation: nextRep,
        globalProductivityBonus: (prev.globalProductivityBonus ?? 0) + prodDelta,
        activeEventModal: null,
        isPaused: false,
      });
    });
  };

  const unreadNotifsCount = gameState.notifications.filter((n) => !n.read).length;
  const unreadChatCount = (gameState.chatContacts || []).reduce(
    (acc, c) => acc + (c.unreadCount || (c.unread ? 1 : 0)),
    0
  );

  const handleMarkAllRead = () => {
    setGameState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleClearAllNotifications = () => {
    soundManager.playClick();
    setGameState((prev) => ({
      ...prev,
      notifications: [],
    }));
  };

  const handleExportSave = () => {
    try {
      const json = exportSaveJSON(gameState);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai_tycoon_save_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Exported save JSON file.', 'success');
    } catch {
      showToast('Could not export save file.', 'warning');
    }
  };

  const handleImportSave = (str: string): boolean => {
    const imported = importSaveJSON(str);
    if (imported) {
      setGameState(imported);
      setIsPauseOpen(false);
      showToast(`Imported save for ${imported.companyName}.`, 'success');
      return true;
    }
    showToast('Invalid save file.', 'warning');
    return false;
  };

  // ========================================================
  // DEVICES TYCOON: HARDWARE, RETAIL, EXCHANGE, M&A HANDLERS
  // ========================================================

  const handleLaunchDevice = (device: HardwareDevice, initialBatchCost: number): boolean => {
    const cost = Math.max(0, Math.round(initialBatchCost));
    if (!gameState.infiniteCash && gameState.cash < cost) {
      soundManager.playWarning();
      showToast(`Need $${cost.toLocaleString()} to manufacture initial batch.`, 'warning');
      return false;
    }
    soundManager.playSuccess();
    triggerHaptic('medium');
    setConfettiTrigger((c) => c + 1);
    setGameState((prev) => {
      const nextDevices = [...(prev.hardwareDevices || []), device];
      const holdings = prev.rivalHoldings || createDefaultRivalHoldings(prev.competitors);
      const nextAntitrust = computeAntitrustState(
        prev.antitrustState || createDefaultAntitrustState(),
        prev.competitors,
        holdings,
        prev.products.length,
        nextDevices.length
      );
      const nextCash = prev.infiniteCash ? prev.cash : prev.cash - cost;
      return syncFinancialEstimates({
        ...prev,
        cash: nextCash,
        hardwareDevices: nextDevices,
        antitrustState: nextAntitrust,
        brandAwareness: Math.min(100, prev.brandAwareness + 4),
        reputation: Math.min(100, prev.reputation + (device.reviewScore >= 8 ? 3 : 1)),
        notifications: [
          {
            id: `hw_launch_${device.id}`,
            title: `Launched ${device.name} (v${device.version})`,
            message: `Press average ${device.reviewScore.toFixed(1)}/10 · ${device.monthlyBatchTarget.toLocaleString()} units queued.`,
            date: prev.currentDate,
            type: 'milestone' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      });
    });
    showToast(`${device.name} launched (${device.reviewScore.toFixed(1)}/10 avg press score).`, 'success');
    return true;
  };

  const handlePatchDevice = (deviceId: string, complaintId: string) => {
    const dev = (gameState.hardwareDevices || []).find((d) => d.id === deviceId);
    if (!dev) return;
    const res = applyDevicePatch(dev, complaintId);
    if (!res.applied) return;
    if (!gameState.infiniteCash && gameState.cash < res.cost) {
      soundManager.playWarning();
      showToast(`Need $${res.cost.toLocaleString()} to ship firmware patch.`, 'warning');
      return;
    }
    soundManager.playSuccess();
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - res.cost,
        hardwareDevices: (prev.hardwareDevices || []).map((d) => (d.id === deviceId ? res.updated : d)),
        devicePatchesApplied: (prev.devicePatchesApplied || 0) + 1,
        reputation: Math.min(100, prev.reputation + 1),
      })
    );
    showToast(`Firmware patch shipped for ${dev.name}. Reviews lifted to ${res.updated.reviewScore.toFixed(1)}/10.`, 'success');
  };

  const handleUpgradeRetailRegion = (regionId: string) => {
    const regions =
      gameState.retailRegions && gameState.retailRegions.length === 6
        ? gameState.retailRegions
        : createDefaultRetailRegions();
    const target = regions.find((r) => r.id === regionId);
    if (!target) return;
    const res = upgradeRetailRegion(target);
    if (!res.ok) return;
    if (!gameState.infiniteCash && gameState.cash < res.cost) {
      soundManager.playWarning();
      showToast(`Need $${res.cost.toLocaleString()} to upgrade ${target.name} flagship.`, 'warning');
      return;
    }
    soundManager.playSuccess();
    setGameState((prev) => {
      const base =
        prev.retailRegions && prev.retailRegions.length === 6
          ? prev.retailRegions
          : createDefaultRetailRegions();
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - res.cost,
        retailRegions: base.map((r) => (r.id === regionId ? res.updated : r)),
        brandAwareness: Math.min(100, prev.brandAwareness + 3),
      });
    });
    showToast(`${target.name} upgraded to Flagship Lvl ${res.updated.storeLevel}.`, 'success');
  };

  const handleUpdateBatchTarget = (deviceId: string, batch: number) => {
    const safeBatch = Math.max(0, Math.round(batch));
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        hardwareDevices: (prev.hardwareDevices || []).map((d) =>
          d.id === deviceId ? { ...d, monthlyBatchTarget: safeBatch } : d
        ),
      })
    );
  };

  const handleLaunchIpo = (floatPct: number) => {
    const exchange = gameState.stockExchange || createDefaultStockExchange(gameState.companyName);
    const valuation = calculateCompanyValuation(gameState);
    const res = launchCompanyIpo(exchange, valuation, floatPct, gameState.currentDate);
    if (!res.ok) {
      soundManager.playWarning();
      showToast(res.reason || 'IPO requirements not met.', 'warning');
      return;
    }
    soundManager.playSuccess();
    setConfettiTrigger((c) => c + 1);
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash + res.proceeds,
        stockExchange: res.updated,
        founderEquityPercent: res.updated.founderOwnershipPct,
        reputation: Math.min(100, prev.reputation + 6),
        notifications: [
          {
            id: `ipo_${Date.now()}`,
            title: `${res.updated.ticker} Rings the Opening Bell!`,
            message: `Raised $${res.proceeds.toLocaleString()} net IPO proceeds at $${res.updated.sharePrice.toFixed(2)}/share.`,
            date: prev.currentDate,
            type: 'milestone' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      })
    );
    showToast(`IPO live! Raised $${res.proceeds.toLocaleString()} (${res.updated.ticker}).`, 'success');
  };

  const handleSetDividendRate = (ratePct: number) => {
    const clamped = Math.max(0, Math.min(10, ratePct));
    setGameState((prev) => {
      const ex = prev.stockExchange || createDefaultStockExchange(prev.companyName);
      return syncFinancialEstimates({
        ...prev,
        stockExchange: { ...ex, dividendRatePct: clamped },
      });
    });
  };

  const handleBuybackShares = (pct: number) => {
    const ex = gameState.stockExchange || createDefaultStockExchange(gameState.companyName);
    if (!ex.isPublic || ex.publicFloatPct < pct) return;
    const shares = Math.round(ex.totalShares * (pct / 100));
    const cost = Math.round(shares * ex.sharePrice * 1.03);
    if (!gameState.infiniteCash && gameState.cash < cost) {
      soundManager.playWarning();
      showToast(`Need $${cost.toLocaleString()} for ${pct}% share buyback.`, 'warning');
      return;
    }
    soundManager.playSuccess();
    setGameState((prev) => {
      const cur = prev.stockExchange || createDefaultStockExchange(prev.companyName);
      const nextFloat = Math.max(0, cur.publicFloatPct - pct);
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        founderEquityPercent: Math.min(100, 100 - nextFloat),
        stockExchange: {
          ...cur,
          publicFloatPct: nextFloat,
          founderOwnershipPct: Math.min(100, 100 - nextFloat),
          shareholderSentiment: Math.min(100, cur.shareholderSentiment + 8),
          sharePrice: +(cur.sharePrice * 1.04).toFixed(2),
        },
      });
    });
    showToast(`Repurchased ${pct}% float for $${cost.toLocaleString()}.`, 'success');
  };

  const handleOpenStockPosition = (
    targetType: 'player' | 'rival',
    targetId: string,
    side: 'long' | 'short',
    shares: number
  ) => {
    const ex = gameState.stockExchange || createDefaultStockExchange(gameState.companyName);
    const holdings =
      gameState.rivalHoldings && Object.keys(gameState.rivalHoldings).length > 0
        ? gameState.rivalHoldings
        : createDefaultRivalHoldings(gameState.competitors);
    const rival = targetType === 'rival' ? gameState.competitors.find((c) => c.id === targetId) : undefined;
    const symbol = targetType === 'player' ? ex.ticker : holdings[targetId]?.ticker || 'AI';
    const targetName = targetType === 'player' ? gameState.companyName : rival?.name || symbol;
    const res = openStockPosition({
      exchange: ex,
      rivalHoldings: holdings,
      cash: gameState.cash,
      infiniteCash: gameState.infiniteCash,
      targetType,
      targetId,
      targetName,
      symbol,
      side,
      shares,
      date: gameState.currentDate,
    });
    if (!res.ok) {
      soundManager.playWarning();
      showToast(res.reason || 'Order rejected.', 'warning');
      return;
    }
    soundManager.playClick();
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash + res.cashDelta,
        stockExchange: res.updatedExchange,
      })
    );
    showToast(`${side === 'short' ? 'Shorted' : 'Bought'} ${shares.toLocaleString()} ${symbol} shares.`, 'success');
  };

  const handleCloseStockPosition = (positionId: string) => {
    const ex = gameState.stockExchange || createDefaultStockExchange(gameState.companyName);
    const holdings =
      gameState.rivalHoldings && Object.keys(gameState.rivalHoldings).length > 0
        ? gameState.rivalHoldings
        : createDefaultRivalHoldings(gameState.competitors);
    const res = closeStockPosition(ex, holdings, positionId);
    if (!res.ok) return;
    soundManager.playSuccess();
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash + res.cashReturned,
        stockExchange: res.updatedExchange,
      })
    );
    const sign = res.realizedPnl >= 0 ? '+' : '';
    showToast(`Closed position (${sign}$${res.realizedPnl.toLocaleString()} P&L).`, res.realizedPnl >= 0 ? 'success' : 'warning');
  };

  const handleSettleLawsuit = (lawsuitId: string) => {
    const ex = gameState.stockExchange || createDefaultStockExchange(gameState.companyName);
    const target = ex.lawsuits.find((l) => l.id === lawsuitId);
    if (!target) return;
    if (!gameState.infiniteCash && gameState.cash < target.settlementAmount) {
      soundManager.playWarning();
      showToast(`Need $${target.settlementAmount.toLocaleString()} to settle lawsuit.`, 'warning');
      return;
    }
    soundManager.playClick();
    setGameState((prev) => {
      const cur = prev.stockExchange || createDefaultStockExchange(prev.companyName);
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - target.settlementAmount,
        stockExchange: {
          ...cur,
          lawsuits: cur.lawsuits.filter((l) => l.id !== lawsuitId),
          shareholderSentiment: Math.min(100, cur.shareholderSentiment + 5),
        },
      });
    });
    showToast(`Settled ${target.title} for $${target.settlementAmount.toLocaleString()}.`, 'info');
  };

  const handleBuyRivalStake = (rivalId: string, deltaPct: number) => {
    const holdings =
      gameState.rivalHoldings && Object.keys(gameState.rivalHoldings).length > 0
        ? gameState.rivalHoldings
        : createDefaultRivalHoldings(gameState.competitors);
    const target = holdings[rivalId];
    if (!target) return;
    const res = buyRivalEquity(target, deltaPct);
    if (!res.ok) return;
    if (!gameState.infiniteCash && gameState.cash < res.cost) {
      soundManager.playWarning();
      showToast(`Need $${res.cost.toLocaleString()} to acquire ${deltaPct}% of ${target.ticker}.`, 'warning');
      return;
    }
    soundManager.playSuccess();
    setGameState((prev) => {
      const base =
        prev.rivalHoldings && Object.keys(prev.rivalHoldings).length > 0
          ? prev.rivalHoldings
          : createDefaultRivalHoldings(prev.competitors);
      const nextHoldings = { ...base, [rivalId]: res.updated };
      const nextAntitrust = computeAntitrustState(
        prev.antitrustState || createDefaultAntitrustState(),
        prev.competitors,
        nextHoldings,
        prev.products.length,
        (prev.hardwareDevices || []).length
      );
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - res.cost,
        rivalHoldings: nextHoldings,
        antitrustState: nextAntitrust,
      });
    });
    if (res.crossedMilestone === 'acquired') {
      setConfettiTrigger((c) => c + 1);
      showToast(`100% Buyout complete! Choose Subsidiary or Merge for ${target.ticker}.`, 'success');
    } else if (res.crossedMilestone === 'controlling') {
      showToast(`Controlling stake reached in ${target.ticker} (55% profit share active).`, 'success');
    } else {
      showToast(`Acquired ${deltaPct}% equity in ${target.ticker} (${res.updated.playerOwnershipPct}% total).`, 'success');
    }
  };

  const handleSellRivalStake = (rivalId: string, deltaPct: number) => {
    const holdings =
      gameState.rivalHoldings && Object.keys(gameState.rivalHoldings).length > 0
        ? gameState.rivalHoldings
        : createDefaultRivalHoldings(gameState.competitors);
    const target = holdings[rivalId];
    if (!target) return;
    const res = sellRivalEquity(target, deltaPct);
    if (!res.ok) return;
    soundManager.playClick();
    setGameState((prev) => {
      const base =
        prev.rivalHoldings && Object.keys(prev.rivalHoldings).length > 0
          ? prev.rivalHoldings
          : createDefaultRivalHoldings(prev.competitors);
      const nextHoldings = { ...base, [rivalId]: res.updated };
      const nextAntitrust = computeAntitrustState(
        prev.antitrustState || createDefaultAntitrustState(),
        prev.competitors,
        nextHoldings,
        prev.products.length,
        (prev.hardwareDevices || []).length
      );
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash + res.proceeds,
        rivalHoldings: nextHoldings,
        antitrustState: nextAntitrust,
      });
    });
    showToast(`Sold ${deltaPct}% of ${target.ticker} for $${res.proceeds.toLocaleString()}.`, 'info');
  };

  const handleResolveBuyoutMode = (rivalId: string, mode: 'subsidiary' | 'merged') => {
    const rival = gameState.competitors.find((c) => c.id === rivalId);
    if (!rival) return;
    soundManager.playSuccess();
    setGameState((prev) => {
      const base =
        prev.rivalHoldings && Object.keys(prev.rivalHoldings).length > 0
          ? prev.rivalHoldings
          : createDefaultRivalHoldings(prev.competitors);
      const cur = base[rivalId];
      if (!cur) return prev;
      const nextHoldings = {
        ...base,
        [rivalId]: { ...cur, postBuyoutMode: mode, awaitingBuyoutChoice: false },
      };
      let nextModels = prev.trainedModels;
      if (mode === 'merged') {
        const s = rival.latestModelScore;
        const absorbed: TrainedModel = {
          id: `merged_${rival.id}_${Date.now()}`,
          name: `${rival.latestModelName} (Acquired)`,
          version: '1.0',
          architecture: 'transformer_dense',
          parametersBillion: Math.max(7, Math.round(s * 0.9)),
          contextLengthTokens: 128000,
          trainedTokensBillion: Math.max(100, Math.round(s * 12)),
          layers: 48,
          hiddenDim: 5120,
          heads: 40,
          kvHeads: 8,
          precision: 'BF16',
          datasetBlend: {
            webPct: 35,
            codePct: 25,
            mathPct: 20,
            arxivPct: 15,
            syntheticPct: 5,
          },
          trainingHyperparams: {
            optimizer: 'AdamW',
            learningRate: 3e-4,
            warmupSteps: 2000,
            weightDecay: 0.1,
            gradClipNorm: 1.0,
            globalBatchTokens: 2000000,
            tensorParallelism: 2,
            pipelineParallelism: 1,
            precision: 'BF16',
            activation: 'SwiGLU',
          },
          benchmarks: {
            mmlu: Math.min(99, s),
            coding: Math.min(99, Math.max(40, s - 2)),
            reasoning: Math.min(99, Math.max(40, s - 1)),
            writing: Math.min(99, Math.max(40, s)),
            safety: Math.min(99, Math.max(50, s - 3)),
            gpqaDiamond: Math.min(99, Math.max(30, s - 8)),
            arenaElo: Math.round(980 + s * 4.5),
            latencyTokensSec: 85,
            overallScore: s,
          },
          trainingCost: 0,
          createdDate: prev.currentDate,
          isProprietary: true,
          isOpenWeights: false,
        };
        nextModels = [...prev.trainedModels, absorbed];
      }
      return syncFinancialEstimates({
        ...prev,
        trainedModels: nextModels,
        rivalHoldings: nextHoldings,
        reputation: Math.min(100, prev.reputation + (mode === 'merged' ? 5 : 2)),
        brandAwareness: Math.min(100, prev.brandAwareness + 4),
      });
    });
    showToast(
      mode === 'subsidiary'
        ? `${rival.name} now operates as an autonomous Subsidiary.`
        : `Merged ${rival.name} into Core Lab! Absorbed ${rival.latestModelName}.`,
      'success'
    );
  };

  const handlePayAntitrustFine = () => {
    const at = gameState.antitrustState || createDefaultAntitrustState();
    const fee = Math.max(35000, Math.round(at.scrutinyScore * 2200));
    if (!gameState.infiniteCash && gameState.cash < fee) {
      soundManager.playWarning();
      showToast(`Need $${fee.toLocaleString()} for regulatory settlement.`, 'warning');
      return;
    }
    soundManager.playClick();
    setGameState((prev) => {
      const cur = prev.antitrustState || createDefaultAntitrustState();
      const nextScrutiny = Math.max(0, cur.scrutinyScore - 28);
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - fee,
        antitrustState: {
          ...cur,
          scrutinyScore: nextScrutiny,
          finesPaidTotal: cur.finesPaidTotal + fee,
          lastFineAmount: fee,
          breakupWarningActive: nextScrutiny >= 78,
          breakupMonthsLeft: nextScrutiny >= 78 ? cur.breakupMonthsLeft : 0,
          complianceMonthlyCost: nextScrutiny >= 20 ? Math.round((nextScrutiny - 15) * 480) : 0,
        },
      });
    });
    showToast(`Paid $${fee.toLocaleString()} antitrust settlement (-28 risk).`, 'info');
  };

  const saveSummary = React.useMemo(() => getSaveSummary('autosave'), [saveVersion, screen]);


  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* 1. TITLE SCREEN */}
      {screen === 'title' ? (
        <TitleScreen
          onStartGame={handleStartNewGame}
          onContinueSaved={handleContinueSaved}
          hasSavedGame={hasSavedGame('autosave')}
          saveSummary={saveSummary}
          audioEnabled={audioEnabled}
          onToggleAudio={handleToggleAudio}
        />
      ) : (
        /* 2. MAIN GAME INTERFACE */
        <div className="relative w-full h-full flex flex-col">
          {/* Top Minimalist Translucent Pill HUD */}
          <TopHUD
            gameState={gameState}
            onSetSpeed={(s) => setGameState((prev) => ({ ...prev, speed: s, isPaused: false }))}
            audioEnabled={audioEnabled}
            onToggleAudio={handleToggleAudio}
            onOpenNotifications={() => setIsNotifsOpen(true)}
            onOpenFinance={() => setActiveTab('finance')}
            onOpenHeadquarters={() => setActiveTab('headquarters')}
            onOpenResearch={() => setActiveTab('research')}
            onOpenProducts={() => setActiveTab('products')}
            onOpenPause={() => setIsPauseOpen(true)}
            unreadNotifsCount={unreadNotifsCount}
          />

          {/* Center 2.5D Isometric Floating Diorama Viewport */}
          <main className="flex-1 w-full h-full relative overflow-hidden">
            <IsometricWorld
              gameState={gameState}
              onOpenSmartphone={() => setActiveTab('smartphone')}
              onOpenResearch={() => setActiveTab('research')}
              onOpenModelEditor={() => setActiveTab('models')}
              onOpenInfrastructure={() => setActiveTab('infrastructure')}
              onOpenProducts={() => setActiveTab('products')}
              onOpenEmployees={() => setActiveTab('employees')}
              onOrderCoffeeBoost={handleOrderCoffeeBoost}
              onOpenSandbox={() => {
                const harnessModel =
                  [...gameState.trainedModels]
                    .reverse()
                    .find((m) => m.hasAgentHarness);
                if (harnessModel) setSandboxModelId(harnessModel.id);
              }}
              onOpenCrabMissions={() => setIsCrabMissionsOpen(true)}
              confettiTrigger={confettiTrigger}
            />
          </main>

          {/* Bottom Minimalist Floating Icon Dock */}
          <BottomNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onOpenCrabMissions={() => setIsCrabMissionsOpen(true)}
            onOpenSandbox={() => {
              const harnessModel =
                [...gameState.trainedModels]
                  .reverse()
                  .find((m) => m.hasAgentHarness);
              if (harnessModel) setSandboxModelId(harnessModel.id);
            }}
            showSandboxShortcut={gameState.trainedModels.some((m) => m.hasAgentHarness)}
            crabBadgeCount={
              (gameState.crabMissions || []).filter((m) => m.status === 'completed').length +
              (gameState.autopilotTasks || []).filter((t) => t.status === 'running').length
            }
            unreadChatCount={unreadChatCount}
          />

          {/* ======================================================== */}
          {/* MANAGEMENT SCREENS & MODALS                              */}
          {/* ======================================================== */}

          {activeTab === 'smartphone' && (
            <SmartphoneModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onAcceptContract={handleAcceptContract}
              onSendChatMessage={handleSendChatMessage}
              onLikeReel={handleLikeReel}
              onCommentReel={handleCommentReel}
              onCreatePost={handleCreateCompanyPost}
              onReleaseOpenWeights={handleReleaseOpenWeights}
            />
          )}

          {activeTab === 'research' && (
            <ResearchModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onStartResearch={handleStartResearch}
              onRunExperiment={handleRunExperiment}
              onKeepExperiment={handleKeepExperiment}
              onDiscardExperiment={handleDiscardExperiment}
            />
          )}

          {activeTab === 'models' && (
            <ModelEditorModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onStartTraining={handleStartTraining}
              onToggleOpenWeights={handleToggleModelOpenWeights}
              onDeployModelToServer={(mId) => {
                setPreselectedProductModelId(mId);
                setActiveTab('products');
              }}
              onOpenSandbox={(mId) => setSandboxModelId(mId)}
              onAttachAgentHarness={handleAttachAgentHarness}
              onFineTuneTrainedModel={handleFineTuneTrainedModel}
              onResolvePipelineSpike={handleResolvePipelineSpike}
              onCancelTraining={handleCancelTrainingJob}
            />
          )}

          {activeTab === 'infrastructure' && (
            <InfrastructureModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onBuyHardware={handleBuyHardware}
              onRentHardware={handleRentHardware}
              onSellHardware={handleSellHardware}
              onReturnRentedHardware={handleReturnRentedHardware}
              onRefurbishHardware={handleRefurbishHardware}
              onDesignCustomAsic={handleDesignCustomAsic}
              onSetPowerMode={handleSetPowerMode}
              onUpgradeCooling={handleUpgradeCooling}
              onInspectAsicWafer={handleInspectAsicWafer}
              onTriggerBlackoutDrill={handleTriggerBlackoutDrill}
            />
          )}

          {activeTab === 'products' && (
            <ProductsModal
              gameState={gameState}
              initialModelId={preselectedProductModelId}
              onClose={() => {
                setPreselectedProductModelId(null);
                setActiveTab('none');
              }}
              onCreateProduct={handleCreateProduct}
              onToggleFeature={handleToggleProductFeature}
              onUpdatePricing={handleUpdateProductPricing}
              onUpdateMonetizationChannel={handleUpdateProductMonetization}
              onUpgradeProductModel={handleUpgradeProductModel}
              onFineTuneProductModel={handleFineTuneProductModel}
              onTriggerKeynote={(prod) => setKeynoteProduct(prod)}
              onOpenFieldStories={() => setIsFieldStoriesOpen(true)}
            />
          )}

          {activeTab === 'marketing' && (
            <MarketingModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onLaunchCampaign={handleLaunchMarketingCampaign}
              onCancelCampaign={handleCancelMarketingCampaign}
            />
          )}

          {activeTab === 'employees' && (
            <EmployeesModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onHireCandidate={handleHireCandidate}
              onFireEmployee={handleFireEmployee}
              onPromoteEmployee={handlePromoteEmployee}
            />
          )}

          {activeTab === 'finance' && (
            <FinanceModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onUpdateMarketingSpend={handleUpdateMarketingSpend}
              onFundraise={handleFundraise}
            />
          )}

          {activeTab === 'headquarters' && (
            <HeadquartersModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onUpgradeTier={handleUpgradeTier}
            />
          )}

          {activeTab === 'device_studio' && (
            <DeviceStudioModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onLaunchDevice={handleLaunchDevice}
              onPatchDevice={handlePatchDevice}
            />
          )}

          {activeTab === 'retail' && (
            <GlobalRetailModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onUpgradeRegion={handleUpgradeRetailRegion}
              onUpdateBatchTarget={handleUpdateBatchTarget}
              onOpenDeviceStudio={() => setActiveTab('device_studio')}
            />
          )}

          {activeTab === 'exchange' && (
            <StockExchangeModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onLaunchIpo={handleLaunchIpo}
              onSetDividend={handleSetDividendRate}
              onBuyback={handleBuybackShares}
              onOpenPosition={handleOpenStockPosition}
              onClosePosition={handleCloseStockPosition}
              onSettleLawsuit={handleSettleLawsuit}
            />
          )}

          {activeTab === 'market' && (
            <CompetitorsModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
              onArenaDuelComplete={handleArenaDuelComplete}
              onCompleteHackathon={handleCompleteHackathon}
              onStartShowdown={handleStartShowdown}
              onBuyRivalStake={handleBuyRivalStake}
              onSellRivalStake={handleSellRivalStake}
              onResolveBuyoutMode={handleResolveBuyoutMode}
              onPayAntitrustFine={handlePayAntitrustFine}
            />
          )}

          {activeTab === 'news' && (
            <NewsFeedModal
              gameState={gameState}
              initialTab={newsInitialTab}
              onClaimCommentOpportunity={handleClaimClawFeedOpportunity}
              onOpenCrabCam={() => {
                setActiveTab('none');
                setCrabInitialTab('crabcam');
                setIsCrabMissionsOpen(true);
              }}
              onClose={() => {
                setNewsInitialTab('wire');
                setActiveTab('none');
              }}
            />
          )}

          {/* Status & Event Modals */}
          {gameState.activeEventModal && (
            <HistoricalEventModal
              event={gameState.activeEventModal}
              onSelectChoice={handleSelectEventChoice}
            />
          )}

          {isNotifsOpen && (
            <NotificationsDrawer
              gameState={gameState}
              onClose={() => setIsNotifsOpen(false)}
              onMarkAllRead={handleMarkAllRead}
              onClearAll={handleClearAllNotifications}
            />
          )}

          {isPauseOpen && (
            <PauseModal
              gameState={gameState}
              audioEnabled={audioEnabled}
              onToggleAudio={handleToggleAudio}
              onDismiss={() => setIsPauseOpen(false)}
              onSaveGame={() => {
                const ok = saveGame(gameState, 'autosave');
                if (ok) setSaveVersion((v) => v + 1);
                return ok;
              }}
              onExportSave={handleExportSave}
              onImportSave={handleImportSave}
              onRestart={() => {
                setIsPauseOpen(false);
                setScreen('title');
              }}
            />
          )}

          {sandboxModelId && (() => {
            const sbxModel = gameState.trainedModels.find((m) => m.id === sandboxModelId);
            if (!sbxModel) return null;
            return (
              <AgentSandboxModal
                gameState={gameState}
                model={sbxModel}
                onClose={() => setSandboxModelId(null)}
                onCompleteRun={handleCompleteSandboxRun}
                onOpenFineTune={() => {
                  setSandboxModelId(null);
                  setActiveTab('models');
                }}
              />
            );
          })()}

          {gameState.pendingHeadline && (
            <BreakingNewsModal
              headline={gameState.pendingHeadline}
              onDismiss={handleDismissHeadline}
            />
          )}

          {keynoteProduct && (
            <KeynoteStageModal
              companyName={gameState.companyName}
              product={keynoteProduct}
              model={gameState.trainedModels.find((m) => m.id === keynoteProduct.modelId)}
              currentDate={gameState.currentDate}
              cash={gameState.cash}
              infiniteCash={gameState.infiniteCash}
              onDemoComplete={handleKeynoteDemoComplete}
              onContinueToReviews={(debrief) => {
                setPendingReviewProduct({
                  ...keynoteProduct,
                  activeSubscribers: Math.max(0, debrief?.leadSubscribers || 0),
                });
                setKeynoteProduct(null);
              }}
            />
          )}

          {pendingReviewProduct && (
            <ProductReviewModal
              product={pendingReviewProduct}
              model={gameState.trainedModels.find((m) => m.id === pendingReviewProduct.modelId)}
              onConfirmLaunch={() => {
                handleCreateProduct(pendingReviewProduct);
                setPendingReviewProduct(null);
                fireConfetti();
              }}
            />
          )}

          {gameState.pendingTapeOutRevealId && (() => {
            const asic = gameState.customAsics.find((a) => a.id === gameState.pendingTapeOutRevealId);
            if (!asic) return null;
            return (
              <SiliconRevealModal
                asic={asic}
                onClose={handleCloseTapeOutReveal}
              />
            );
          })()}

          {gameState.pendingAwardsCeremony && (
            <AwardsCeremonyModal
              ceremony={gameState.pendingAwardsCeremony}
              companyName={gameState.companyName}
              onClaim={handleClaimAwards}
            />
          )}

          {gameState.activeCrisis && (
            <CrisisAlertModal
              crisis={gameState.activeCrisis}
              cash={gameState.cash}
              infiniteCash={gameState.infiniteCash}
              onChoose={handleResolveCrisis}
            />
          )}

          {gameState.activeBlackout && (
            <BlackoutProtocolModal
              incident={gameState.activeBlackout}
              onAction={handleBlackoutAction}
              onResolveClose={handleResolveBlackoutClose}
            />
          )}

          {gameState.activeIndustryEvent && (
            <IndustryEventModal
              event={gameState.activeIndustryEvent}
              cash={gameState.cash}
              infiniteCash={gameState.infiniteCash}
              onChoose={handleResolveIndustryEvent}
            />
          )}

          {isCrabMissionsOpen && (
            <CrabMissionsModal
              gameState={gameState}
              initialTab={crabInitialTab}
              onDispatch={handleDispatchCrabMission}
              onClaim={handleClaimCrabMission}
              onOpenFieldOp={handleStartFieldOp}
              onStartAutopilot={handleStartAutopilot}
              onControlAutopilot={handleControlAutopilot}
              onCaptureAutopilot={handleCaptureAutopilot}
              onEquipCosmetic={handleEquipCosmetic}
              onEquipTheme={handleEquipTheme}
              onTriggerEmote={handleTriggerCrabEmote}
              onTriggerOfficeChaos={handleTriggerOfficeChaos}
              onPublishRecording={handlePublishToClawFeed}
              onUpdateTrim={handleUpdateCrabCamTrim}
              onDeleteRecording={handleDeleteCrabCamRecording}
              onOpenClawFeed={() => {
                setIsCrabMissionsOpen(false);
                setNewsInitialTab('clawfeed');
                setActiveTab('news');
              }}
              onOpenSandbox={() => {
                const harnessModel =
                  [...gameState.trainedModels]
                    .reverse()
                    .find((m) => m.hasAgentHarness);
                if (harnessModel) setSandboxModelId(harnessModel.id);
              }}
              onClose={() => {
                setCrabInitialTab('ops');
                setIsCrabMissionsOpen(false);
              }}
            />
          )}

          {activeFieldOp && (
            <CrabFieldOpsModal
              op={activeFieldOp}
              onUpdate={setActiveFieldOp}
              onClaimAndClose={handleClaimFieldOp}
              onCaptureFieldOp={handleCaptureFieldOp}
              onClose={() => setActiveFieldOp(null)}
            />
          )}

          {isFieldStoriesOpen && (
            <CustomerFieldStoriesModal
              gameState={gameState}
              onSaveDecision={handleSaveCustomerStoryDecision}
              onCaptureStory={handleCaptureCustomerStory}
              onClose={() => setIsFieldStoriesOpen(false)}
            />
          )}

          {gameState.activeOfficeChaos && (
            <OfficeChaosModal
              event={gameState.activeOfficeChaos}
              onResolve={handleResolveOfficeChaos}
              onRecordToCrabCam={handleCaptureOfficeChaos}
            />
          )}

          {gameState.activeRivalShowdown && (
            <RivalShowdownModal
              gameState={gameState}
              encounter={gameState.activeRivalShowdown}
              onComplete={handleCompleteShowdown}
            />
          )}

          {gameState.isGameOver && (
            <GameOverModal
              gameState={gameState}
              reason={gameState.gameOverReason}
              onRestart={() => {
                setGameState(createInitialState('historical'));
                setScreen('playing');
              }}
            />
          )}
        </div>
      )}

      {/* Mandatory Horizontal Landscape Lock Gate on Portrait Mobile Screens */}
      <div
        className="portrait-lock-overlay fixed inset-0 z-[200] flex-col items-center justify-center gap-4 px-6 text-center backdrop-blur-2xl"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(23, 88, 122, 0.96) 0%, rgba(7, 25, 38, 0.98) 68%, rgba(4, 13, 21, 1) 100%)',
        }}
      >
        <div className="w-16 h-10 rounded-xl border-2 border-cyan-300/75 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.25)] animate-pulse">
          <div className="w-1.5 h-4 rounded-full bg-cyan-300/80 -ml-10" />
        </div>
        <div className="space-y-1.5 max-w-xs">
          <p className="text-xs font-mono uppercase tracking-[0.22em] text-cyan-300">
            Landscape Locked
          </p>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Rotate Device Horizontally
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            AI Tycoon is locked to widescreen horizontal landscape for the isometric studio floor and minimalist HUD.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const api = (window.screen as unknown as {
              orientation?: { lock?: (mode: string) => Promise<void> };
            })?.orientation;
            api?.lock?.('landscape').catch(() => {});
          }}
          className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-semibold text-white cursor-pointer"
        >
          Lock Landscape View
        </button>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <OfflineIndicator />
    </div>
  );
}
