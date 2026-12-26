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
} from './game/simulation/types';
import { GPU_CATALOG } from './game/simulation/constants';
import { calculateHardwareResaleValue, calculateRefurbishCost, syncFinancialEstimates } from './game/simulation/rules';
import { createInitialState, tickSimulation } from './game/simulation/engine';
import { saveGame, loadGame, hasSavedGame, exportSaveJSON, importSaveJSON } from './game/simulation/storage';
import { soundManager } from './game/sound/audio';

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

export default function App() {
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [gameState, setGameState] = useState<GameState>(() => createInitialState('historical'));
  const [activeTab, setActiveTab] = useState<ActiveNavTab>('none');
  const [isPauseOpen, setIsPauseOpen] = useState<boolean>(false);
  const [isNotifsOpen, setIsNotifsOpen] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [preselectedProductModelId, setPreselectedProductModelId] = useState<string | null>(null);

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

  useEffect(() => {
    if (screen !== 'playing') return;

    let delayMs = 1000;
    if (gameState.speed === 0) return;
    if (gameState.speed === 1) delayMs = 1200;
    if (gameState.speed === 2) delayMs = 600;
    if (gameState.speed === 5) delayMs = 240;

    const interval = setInterval(() => {
      setGameState((prev) => tickSimulation(prev));
    }, delayMs);

    return () => clearInterval(interval);
  }, [screen, gameState.speed]);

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

      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartNewGame('historical', 'Apex AI', 'Solo Founder');
        }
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
    setGameState(fresh);
    setScreen('playing');
    document.body.dataset.state = 'playing';
  };

  const handleContinueSaved = () => {
    const saved = loadGame('autosave');
    if (saved) {
      setGameState(saved);
      setScreen('playing');
      document.body.dataset.state = 'playing';
    }
  };

  // Freelance contract accept
  const handleAcceptContract = (contract: FreelanceContract) => {
    setGameState((prev) => ({
      ...prev,
      activeContract: { ...contract, daysRemaining: contract.durationDays },
      freelanceContracts: prev.freelanceContracts.filter((c) => c.id !== contract.id),
    }));
  };

  // Research start
  const handleStartResearch = (node: ResearchNode) => {
    setGameState((prev) => ({
      ...prev,
      cash: prev.infiniteCash ? prev.cash : prev.cash - node.cost,
      activeResearch: {
        researchId: node.id,
        daysRemaining: node.durationDays,
        totalDays: node.durationDays,
      },
    }));
  };

  // Training start
  const handleStartTraining = (job: ActiveTrainingJob) => {
    setGameState((prev) => ({
      ...prev,
      cash: prev.infiniteCash ? prev.cash : prev.cash - job.totalCost,
      activeTrainingJob: job,
    }));
  };

  // Hardware purchase, rent, sell, return, and refurbish
  const handleBuyHardware = (hardwareId: string) => {
    const hwCatalogItem = GPU_CATALOG.find((h) => h.id === hardwareId);
    if (!hwCatalogItem || (!gameState.infiniteCash && gameState.cash < hwCatalogItem.buyCost)) return;
    soundManager.playCoin();

    setGameState((prev) => {
      const existing = prev.hardwareInventory.find((h) => h.hardwareId === hardwareId);
      const updatedInventory = [...prev.hardwareInventory];
      if (existing) {
        existing.quantityOwned += 1;
        existing.healthPercent = existing.healthPercent ?? 100;
        existing.monthsInService = existing.monthsInService ?? 0;
      } else {
        updatedInventory.push({
          hardwareId,
          quantityOwned: 1,
          quantityRented: 0,
          healthPercent: 100,
          monthsInService: 0,
        });
      }

      return syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - hwCatalogItem.buyCost,
        hardwareInventory: updatedInventory,
        milestones: { ...prev.milestones, firstGpuPurchased: true },
      });
    });
  };

  const handleRentHardware = (hardwareId: string) => {
    soundManager.playClick();
    setGameState((prev) => {
      const existing = prev.hardwareInventory.find((h) => h.hardwareId === hardwareId);
      let updatedInventory = [...prev.hardwareInventory];
      if (existing) {
        existing.quantityRented += 1;
      } else {
        updatedInventory.push({
          hardwareId,
          quantityOwned: 0,
          quantityRented: 1,
          healthPercent: 100,
          monthsInService: 0,
        });
      }

      return syncFinancialEstimates({
        ...prev,
        hardwareInventory: updatedInventory,
        milestones: { ...prev.milestones, firstGpuPurchased: true },
      });
    });
  };

  const handleSellHardware = (hardwareId: string) => {
    const existing = gameState.hardwareInventory.find((h) => h.hardwareId === hardwareId);
    if (!existing || existing.quantityOwned <= 0) return;
    const item = GPU_CATALOG.find((g) => g.id === hardwareId);
    if (!item) return;

    const resaleValue = calculateHardwareResaleValue(item, existing.healthPercent ?? 100, existing.monthsInService ?? 0);
    soundManager.playCoin();

    setGameState((prev) => {
      const updatedInventory = prev.hardwareInventory
        .map((h) => {
          if (h.hardwareId !== hardwareId) return h;
          return {
            ...h,
            quantityOwned: Math.max(0, h.quantityOwned - 1),
          };
        })
        .filter((h) => h.quantityOwned > 0 || h.quantityRented > 0);

      return syncFinancialEstimates({
        ...prev,
        cash: prev.cash + resaleValue,
        hardwareInventory: updatedInventory,
      });
    });
  };

  const handleReturnRentedHardware = (hardwareId: string) => {
    const existing = gameState.hardwareInventory.find((h) => h.hardwareId === hardwareId);
    if (!existing || existing.quantityRented <= 0) return;
    soundManager.playClick();

    setGameState((prev) => {
      const updatedInventory = prev.hardwareInventory
        .map((h) => {
          if (h.hardwareId !== hardwareId) return h;
          return {
            ...h,
            quantityRented: Math.max(0, h.quantityRented - 1),
          };
        })
        .filter((h) => h.quantityOwned > 0 || h.quantityRented > 0);

      return syncFinancialEstimates({
        ...prev,
        hardwareInventory: updatedInventory,
      });
    });
  };

  const handleRefurbishHardware = (hardwareId: string) => {
    const existing = gameState.hardwareInventory.find((h) => h.hardwareId === hardwareId);
    if (!existing || existing.quantityOwned <= 0) return;
    const item = GPU_CATALOG.find((g) => g.id === hardwareId);
    if (!item) return;

    const refurbCost = calculateRefurbishCost(item, existing.healthPercent ?? 100);
    if (!gameState.infiniteCash && gameState.cash < refurbCost) return;
    soundManager.playSuccess();

    setGameState((prev) => {
      const updatedInventory = prev.hardwareInventory.map((h) => {
        if (h.hardwareId !== hardwareId) return h;
        return {
          ...h,
          healthPercent: 100,
          monthsInService: 0,
        };
      });

      return {
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - refurbCost,
        hardwareInventory: updatedInventory,
      };
    });
  };

  const handleDesignCustomAsic = (design: CustomAsicDesign) => {
    const cost = design.tapeoutCost ?? design.tapeOutCost ?? 500000;
    if (!gameState.infiniteCash && gameState.cash < cost) return;
    soundManager.playSuccess();

    setGameState((prev) => ({
      ...prev,
      cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
      customAsics: [...(prev.customAsics || []), design],
      notifications: [
        {
          id: `notif_tapeout_${Date.now()}`,
          date: prev.currentDate,
          title: `Tape-Out Contract Signed: ${design.name}`,
          message: `Custom silicon tape-out commenced with ${design.fabPartner}. Target: ${design.targetTFlops} TFLOPs/chip. Delivery in ${design.monthsRemaining ?? 12} months.`,
          type: 'milestone',
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const handleLaunchMarketingCampaign = (campaign: MarketingCampaign) => {
    if (!gameState.infiniteCash && gameState.cash < campaign.monthlyCost) return;
    soundManager.playSuccess();

    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - campaign.monthlyCost,
        brandAwareness: Math.min(100, prev.brandAwareness + campaign.brandGrowthBonus),
        marketingCampaigns: [...(prev.marketingCampaigns || []), campaign],
        notifications: [
          {
            id: `notif_mkt_${Date.now()}`,
            date: prev.currentDate,
            title: `Campaign Launched: ${campaign.name}`,
            message: `Activated ${campaign.type.replace('_', ' ')} marketing campaign for ${campaign.durationMonths} months.`,
            type: 'success',
            read: false,
          },
          ...prev.notifications,
        ],
      })
    );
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
    soundManager.playSuccess();
    setGameState((prev) => {
      const updatedRepos = (prev.githubRepos || []).map((repo) => {
        if (repo.id !== repoId) return repo;
        return {
          ...repo,
          isOpenSource: true,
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
            type: 'milestone',
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });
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
    setGameState((prev) => {
      const newModel = prev.trainedModels.find((m) => m.id === newModelId);
      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        const newScore = newModel ? Math.min(9.9, +((newModel.benchmarks.overallScore / 10) + 0.5).toFixed(1)) : 8.5;
        return {
          ...p,
          modelId: newModelId,
          reviewScore: newScore,
          userRating: Math.min(5.0, +(p.userRating + 0.3).toFixed(1)),
          churnRate: Math.max(0.015, +( (p.churnRate || 0.035) * 0.75 ).toFixed(3)),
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
            message: `Upgraded endpoint to ${newModel?.name || 'new foundation model'}. Customer churn dropped by 25%!`,
            type: 'success',
            read: false,
          },
          ...prev.notifications,
        ],
      });
    });
  };

  const handleFineTuneProductModel = (productId: string) => {
    const cost = 1800;
    if (!gameState.infiniteCash && gameState.cash < cost) return;

    setGameState((prev) => {
      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          fineTuneCount: (p.fineTuneCount || 0) + 1,
          userRating: Math.min(5.0, +(p.userRating + 0.2).toFixed(1)),
          churnRate: Math.max(0.012, +( (p.churnRate || 0.035) * 0.7 ).toFixed(3)),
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
            type: 'success',
            read: false,
          },
          ...prev.notifications,
        ],
      });
    });
  };

  const handleToggleProductFeature = (productId: string, featureId: string) => {
    setGameState((prev) => {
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
        const nextEntPrice = entPrice ?? p.enterprisePriceMonthly ?? 12500;
        const entRev = (p.enterpriseContracts || 0) * nextEntPrice;
        const monthlyRevenue = Math.round(
          p.activeSubscribers * subPrice + p.monthlyApiTokensMillion * apiPrice + entRev
        );
        return {
          ...p,
          monthlySubscriptionPrice: subPrice,
          apiPricePerMillionTokens: apiPrice,
          enterprisePriceMonthly: nextEntPrice,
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
      const updated = prev.products.map((p) => {
        if (p.id !== productId) return p;
        const nextContracts =
          monetizationChannel === 'd2c_subscription' ? 0 : Math.max(1, p.enterpriseContracts || 1);
        return {
          ...p,
          monetizationChannel,
          hostingMode,
          enterprisePriceMonthly,
          enterpriseContracts: nextContracts,
          enterpriseMonthlyRevenue: nextContracts * enterprisePriceMonthly,
        };
      });
      return syncFinancialEstimates({ ...prev, products: updated });
    });
  };

  // Employee hiring, firing, and upskilling
  const handleHireCandidate = (candidate: Employee) => {
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - candidate.salaryMonthly,
        employees: [...prev.employees, candidate],
        candidatePool: prev.candidatePool.filter((c) => c.id !== candidate.id),
      })
    );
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
    if (!gameState.infiniteCash && gameState.cash < bonusCost) return;
    soundManager.playSuccess();
    setGameState((prev) =>
      syncFinancialEstimates({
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
      })
    );
  };

  // Headquarters Office Upgrade
  const handleUpgradeTier = (tier: OfficeTier, cost: number) => {
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        cash: prev.infiniteCash ? prev.cash : prev.cash - cost,
        officeTier: tier,
        milestones: { ...prev.milestones, officeUpgraded: true },
      })
    );
  };

  // Marketing spend update
  const handleUpdateMarketingSpend = (spend: number) => {
    setGameState((prev) =>
      syncFinancialEstimates({
        ...prev,
        marketingMonthlySpend: spend,
        brandAwareness: Math.min(100, Math.round(spend / 250) + 5),
      })
    );
  };

  // VC Fundraising
  const handleFundraise = (amount: number, equityPct: number) => {
    setGameState((prev) => ({
      ...prev,
      cash: prev.cash + amount,
      reputation: Math.min(100, prev.reputation + 10),
      notifications: [
        {
          id: `notif_fund_${Date.now()}`,
          date: prev.currentDate,
          title: 'Venture Capital Round Closed!',
          message: `Secured $${amount.toLocaleString()} for ${equityPct}% equity in institutional growth funding.`,
          type: 'success',
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  // Historical event choice (including productivityEffect!)
  const handleSelectEventChoice = (choiceId: string) => {
    setGameState((prev) => {
      const evt = prev.activeEventModal;
      if (!evt) return prev;
      const choice = evt.choices?.find((c) => c.id === choiceId);

      let nextCash = prev.cash;
      let nextRep = prev.reputation;
      let prodDelta = 0;

      if (choice) {
        if (choice.cashEffect) nextCash += choice.cashEffect;
        if (choice.reputationEffect) nextRep = Math.min(100, Math.max(0, nextRep + choice.reputationEffect));
        if (choice.productivityEffect) prodDelta = choice.productivityEffect;
      }

      const nextEmployees = prodDelta
        ? prev.employees.map((e) => ({
            ...e,
            productivity: Math.min(100, e.productivity + prodDelta),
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

  const handleMarkAllRead = () => {
    setGameState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };


  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* 1. TITLE SCREEN */}
      {screen === 'title' ? (
        <TitleScreen
          onStartGame={handleStartNewGame}
          onContinueSaved={handleContinueSaved}
          hasSavedGame={hasSavedGame('autosave')}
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
            unreadNotifsCount={unreadNotifsCount}
          />

          {/* Center 2.5D Isometric World (The Primary Game Viewport) */}
          <main className="flex-1 w-full h-full pt-16 pb-16 relative overflow-hidden">
            <IsometricWorld
              gameState={gameState}
              onOpenSmartphone={() => setActiveTab('smartphone')}
              onOpenResearch={() => setActiveTab('research')}
              onOpenModelEditor={() => setActiveTab('models')}
              onOpenInfrastructure={() => setActiveTab('infrastructure')}
              onOpenProducts={() => setActiveTab('products')}
              onOpenEmployees={() => setActiveTab('employees')}
            />
          </main>

          {/* Bottom Management Navigation Bar */}
          <BottomNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            showSmartphoneShortcut={gameState.officeTier === 1}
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
            />
          )}

          {isPauseOpen && (
            <PauseModal
              onDismiss={() => setIsPauseOpen(false)}
              onSaveGame={() => saveGame(gameState, 'autosave')}
              onExportSave={() => {
                const json = exportSaveJSON(gameState);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ai_tycoon_save_${Date.now()}.json`;
                a.click();
              }}
              onImportSave={(str) => {
                const imported = importSaveJSON(str);
                if (imported) {
                  setGameState(imported);
                  setIsPauseOpen(false);
                }
              }}
              onRestart={() => {
                setIsPauseOpen(false);
                setScreen('title');
              }}
            />
          )}

          {gameState.isGameOver && (
            <GameOverModal
              reason={gameState.gameOverReason}
              onRestart={() => {
                setGameState(createInitialState('historical'));
                setScreen('playing');
              }}
            />
          )}
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
