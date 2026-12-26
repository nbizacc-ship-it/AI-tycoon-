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
} from './game/simulation/types';
import { GPU_CATALOG, OFFICE_TIER_DATA, PRODUCT_FEATURES, RESEARCH_TREE } from './game/simulation/constants';
import {
  calculateBulkGpuCost,
  calculateHardwareResaleValue,
  calculateRefurbishCost,
  calculateUpdatedBrandAwareness,
  createBreakingHeadline,
  sanitizePrice,
  syncFinancialEstimates,
} from './game/simulation/rules';
import { createInitialState, tickSimulation } from './game/simulation/engine';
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

export default function App() {
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [gameState, setGameState] = useState<GameState>(() => createInitialState('historical'));
  const [activeTab, setActiveTab] = useState<ActiveNavTab>('none');
  const [isPauseOpen, setIsPauseOpen] = useState<boolean>(false);
  const [isNotifsOpen, setIsNotifsOpen] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [preselectedProductModelId, setPreselectedProductModelId] = useState<string | null>(null);
  const [sandboxModelId, setSandboxModelId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [saveVersion, setSaveVersion] = useState<number>(0);
  const toastTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    if (
      screen !== 'playing' ||
      isPauseOpen ||
      gameState.isGameOver ||
      !!gameState.pendingHeadline ||
      !!sandboxModelId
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
  }, [screen, gameState.speed, isPauseOpen, gameState.isGameOver, gameState.pendingHeadline, sandboxModelId]);

  // Autosave on month rollover, model completion, product count changes, and app backgrounding
  const lastAutosaveKeyRef = useRef<string>('');
  useEffect(() => {
    if (screen !== 'playing' || gameState.isGameOver) return;
    const key = `${gameState.currentDate.year}-${gameState.currentDate.month}|m:${gameState.trainedModels.length}|p:${gameState.products.length}`;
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
        }));
      } else if (e.key === '1') {
        setGameState((prev) => ({ ...prev, speed: 1 }));
      } else if (e.key === '2') {
        setGameState((prev) => ({ ...prev, speed: 2 }));
      } else if (e.key === '5') {
        setGameState((prev) => ({ ...prev, speed: 5 }));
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
      showToast(`Training launched: ${job.modelName}`, 'milestone');
    }
  };

  // Hardware purchase, rent, sell, return, and refurbish (strictly immutable + bulk support)
  const handleBuyHardware = (hardwareId: string, qty: number = 1) => {
    const hwCatalogItem = GPU_CATALOG.find((h) => h.id === hardwareId);
    if (!hwCatalogItem) return;
    const bulk = calculateBulkGpuCost(hwCatalogItem.buyCost, qty);

    let bought = false;
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < bulk.totalCost) return prev;
      bought = true;
      const exists = prev.hardwareInventory.some((h) => h.hardwareId === hardwareId);
      const updatedInventory = exists
        ? prev.hardwareInventory.map((h) =>
            h.hardwareId === hardwareId
              ? {
                  ...h,
                  quantityOwned: h.quantityOwned + bulk.quantity,
                  healthPercent: h.healthPercent ?? 100,
                  monthsInService: h.monthsInService ?? 0,
                }
              : h
          )
        : [
            ...prev.hardwareInventory,
            {
              hardwareId,
              quantityOwned: bulk.quantity,
              quantityRented: 0,
              healthPercent: 100,
              monthsInService: 0,
            },
          ];

      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - bulk.totalCost,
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
      showToast(`Sold ${soldCount}x ${item.name} for $${totalResale.toLocaleString()}.`, 'success');
    }
  };

  const handleReturnRentedHardware = (hardwareId: string, qty: number = 1) => {
    soundManager.playClick();
    setGameState((prev) => {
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
      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        brandAwareness: Math.min(100, prev.brandAwareness + campaign.brandGrowthBonus),
        marketingCampaigns: [...(prev.marketingCampaigns || []), campaign],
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
        cash: prev.infiniteCash ? prev.cash : prev.cash + result.grantBonus,
        reputation: Math.min(100, prev.reputation + result.reputationDelta),
        sandboxRunsCount: (prev.sandboxRunsCount || 0) + 1,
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
    }));
  };

  // Smartphone Interactive handlers
  const handleSendChatMessage = (
    contactId: string,
    text: string,
    replyText?: string,
    cashDelta?: number,
    repDelta?: number
  ) => {
    setGameState((prev) => {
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
        cash: cashDelta ? prev.cash + cashDelta : prev.cash,
        reputation: repDelta ? Math.min(100, Math.max(0, prev.reputation + repDelta)) : prev.reputation,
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
        reputation: Math.min(100, prev.reputation + 1),
      };
    });
  };

  const handleCreateCompanyPost = (post: CompanyPost) => {
    soundManager.playSuccess();
    setGameState((prev) => ({
      ...prev,
      companyPosts: [post, ...(prev.companyPosts || [])],
      brandAwareness: Math.min(100, prev.brandAwareness + 2),
      reputation: Math.min(100, prev.reputation + 1),
    }));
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
      const model = prev.trainedModels.find((m) => m.id === prod.modelId);
      const scoreStr = prod.reviewScore ? `${prod.reviewScore.toFixed(1)}/10` : '8.5/10';

      // NPC AI commentary pool from rival AI executives & journalists
      const npcReactions = [
        {
          id: `feed_npc_sam_${Date.now()}`,
          date: prev.currentDate,
          author: 'Sam Altman',
          handle: '@samaltman',
          avatarLetter: 'SA',
          avatarBg: 'bg-emerald-600',
          content: `Congrats to @${prev.companyName.toLowerCase().replace(/\s+/g, '')} on shipping ${prod.name}! The frontier is moving fast; competition pushes everyone to accelerate.`,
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
          content: `Tech world reacting to ${prod.name}. Early adopters gave it ${scoreStr} stars. Silicon Valley VCs are already sliding into founders' DMs.`,
          tag: 'news' as const,
          likes: 890,
          retweets: 240,
          verified: true,
        },
      ];

      return syncFinancialEstimates({
        ...prev,
        products: [...prev.products, prod],
        brandAwareness: Math.min(100, prev.brandAwareness + Math.round((prod.reviewScore || 8) * 1.5)),
        socialFeed: [...npcReactions, ...prev.socialFeed],
        notifications: [
          {
            id: `notif_prod_${Date.now()}`,
            date: prev.currentDate,
            title: `Product Launched: ${prod.name}`,
            message: `Early adopters gave ${prod.name} a ${scoreStr} review rating! Active subscribers now converting.`,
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
    setGameState((prev) => {
      const newModel = prev.trainedModels.find((m) => m.id === newModelId);
      if (!newModel) return prev;
      const product = prev.products.find((p) => p.id === productId);
      if (!product || product.modelId === newModelId) return prev;
      upgraded = true;

      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        const newScore = Math.min(9.9, +((newModel.benchmarks.overallScore / 10) + 0.5).toFixed(1));
        return {
          ...p,
          modelId: newModelId,
          reviewScore: newScore,
          userRating: Math.min(5.0, +(p.userRating + 0.3).toFixed(1)),
          churnRate: Math.max(0.015, +((p.churnRate || 0.035) * 0.75).toFixed(3)),
        };
      });

      return syncFinancialEstimates({
        ...prev,
        products: updated,
        notifications: [
          {
            id: `notif_upgrade_${Date.now()}`,
            date: prev.currentDate,
            title: 'Model Upgrade Deployed!',
            message: `Upgraded endpoint to ${newModel.name}. Customer churn dropped by 25%!`,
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
      showToast('Product model upgraded! Churn reduced.', 'success');
    }
  };

  const handleFineTuneProductModel = (productId: string) => {
    const cost = 1800;
    let tuned = false;
    setGameState((prev) => {
      if (!prev.infiniteCash && prev.cash < cost) return prev;
      if (!prev.products.some((p) => p.id === productId)) return prev;
      tuned = true;

      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          fineTuneCount: (p.fineTuneCount || 0) + 1,
          userRating: Math.min(5.0, +(p.userRating + 0.2).toFixed(1)),
          churnRate: Math.max(0.012, +((p.churnRate || 0.035) * 0.7).toFixed(3)),
          lastFineTunedDate: prev.currentDate,
        };
      });

      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        products: updated,
        reputation: Math.min(100, prev.reputation + 3),
        notifications: [
          {
            id: `notif_rlhf_${Date.now()}`,
            date: prev.currentDate,
            title: 'Live RLHF/DPO Fine-Tuning Completed',
            message: 'Aligned weights on production conversation feedback. Hallucinations suppressed, user rating boosted!',
            type: 'success' as const,
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 60),
      });
    });
    if (tuned) {
      soundManager.playSuccess();
      triggerHaptic('light');
      showToast('Live RLHF fine-tune complete! +0.2 rating.', 'success');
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

  // VC Fundraising (one-time per round + equity dilution)
  const handleFundraise = (amount: number, equityPct: number, roundId: string = 'seed') => {
    let closed = false;
    setGameState((prev) => {
      const done = prev.completedFundingRounds || [];
      if (done.includes(roundId)) return prev;
      closed = true;
      const nextEquity = Math.max(5, (prev.founderEquityPercent ?? 100) - equityPct);
      return {
        ...prev,
        cash: prev.cash + amount,
        founderEquityPercent: nextEquity,
        completedFundingRounds: [...done, roundId],
        reputation: Math.min(100, prev.reputation + 10),
        notifications: [
          {
            id: `notif_fund_${Date.now()}`,
            date: prev.currentDate,
            title: 'Venture Capital Round Closed!',
            message: `Secured $${amount.toLocaleString()} for ${equityPct}% equity. Founder stake now ${nextEquity}%.`,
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
      showToast(`Raised $${amount.toLocaleString()}! Equity diluted by ${equityPct}%.`, 'milestone');
    } else {
      showToast('This funding round has already been closed.', 'info');
    }
  };

  // Historical event choice (including productivityEffect & infiniteCash safety)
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

      const nextEmployees = prodDelta
        ? prev.employees.map((e) => ({
            ...e,
            productivity: Math.min(100, Math.max(10, e.productivity + prodDelta)),
          }))
        : prev.employees;

      return syncFinancialEstimates({
        ...prev,
        cash: nextCash,
        reputation: nextRep,
        globalProductivityBonus: (prev.globalProductivityBonus ?? 0) + prodDelta,
        employees: nextEmployees,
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
          {/* Top Gaming HUD */}
          <TopHUD
            gameState={gameState}
            onSetSpeed={(s) => setGameState((prev) => ({ ...prev, speed: s }))}
            audioEnabled={audioEnabled}
            onToggleAudio={handleToggleAudio}
            onOpenNotifications={() => setIsNotifsOpen(true)}
            onOpenFinance={() => setActiveTab('finance')}
            onOpenPause={() => setIsPauseOpen(true)}
            unreadNotifsCount={unreadNotifsCount}
          />

          {/* Center 2.5D Isometric World (The Primary Game Viewport) */}
          <main
            className="flex-1 w-full h-full relative overflow-hidden"
            style={{
              paddingTop: 'calc(3.5rem + env(safe-area-inset-top, 0px))',
              paddingBottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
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
            />
          </main>

          {/* Bottom Management Navigation Bar */}
          <BottomNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            showSmartphoneShortcut={gameState.officeTier === 1}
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

          {activeTab === 'market' && (
            <CompetitorsModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
            />
          )}

          {activeTab === 'news' && (
            <NewsFeedModal
              gameState={gameState}
              onClose={() => setActiveTab('none')}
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
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <OfflineIndicator />
    </div>
  );
}
