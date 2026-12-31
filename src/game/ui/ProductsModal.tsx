import React, { useState, useEffect } from 'react';
import { GameState, AIProduct, ProductCategory, HostingMode, MonetizationChannel } from '../simulation/types';
import { PRODUCT_FEATURES } from '../simulation/constants';
import { generateProductBetaReviews } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import { ProductReviewModal } from './ProductReviewModal';
import { TrafficPulseMap } from './TrafficPulseMap';
import customerStudioArt from '../../assets/images/customer_pilot_studio_1798363722572.jpg';
import {
  X,
  Briefcase,
  Plus,
  CheckCircle2,
  Users,
  DollarSign,
  Star,
  Sparkles,
  Cpu,
  RefreshCw,
  Server,
} from 'lucide-react';

interface ProductsModalProps {
  gameState: GameState;
  onClose: () => void;
  initialModelId?: string | null;
  onCreateProduct: (prod: AIProduct) => void;
  onToggleFeature: (productId: string, featureId: string) => void;
  onUpdatePricing: (productId: string, subPrice: number, apiPrice: number, entPrice?: number) => void;
  onUpdateMonetizationChannel?: (
    productId: string,
    monetizationChannel: MonetizationChannel,
    hostingMode: HostingMode,
    enterprisePriceMonthly: number
  ) => void;
  onUpgradeProductModel: (productId: string, newModelId: string) => void;
  onFineTuneProductModel: (productId: string) => void;
  onTriggerKeynote?: (product: AIProduct) => void;
  onOpenFieldStories?: () => void;
}

export const ProductsModal: React.FC<ProductsModalProps> = ({
  gameState,
  onClose,
  initialModelId,
  onCreateProduct,
  onToggleFeature,
  onUpdatePricing,
  onUpdateMonetizationChannel,
  onUpgradeProductModel,
  onFineTuneProductModel,
  onTriggerKeynote,
  onOpenFieldStories,
}) => {
  const [isCreating, setIsCreating] = useState<boolean>(!!initialModelId);
  const [name, setName] = useState<string>('Nexus Chat');
  const [category, setCategory] = useState<ProductCategory>('chatbot');
  const [modelId, setModelId] = useState<string>(initialModelId || gameState.trainedModels[0]?.id || '');
  const [hostingMode, setHostingMode] = useState<HostingMode>('self_hosted');
  const [monetizationChannel, setMonetizationChannel] = useState<MonetizationChannel>('d2c_subscription');
  const [subPrice, setSubPrice] = useState<number>(20);
  const [apiPrice, setApiPrice] = useState<number>(2.5);
  const [enterprisePriceMonthly, setEnterprisePriceMonthly] = useState<number>(12500);

  useEffect(() => {
    if (initialModelId) {
      setModelId(initialModelId);
      setIsCreating(true);
      const m = gameState.trainedModels.find((tm) => tm.id === initialModelId);
      if (m) setName(`${m.name} Cloud`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialModelId]);

  // Review modal state for freshly launched or inspected product
  const [pendingLaunchProduct, setPendingLaunchProduct] = useState<AIProduct | null>(null);
  const [inspectingProduct, setInspectingProduct] = useState<AIProduct | null>(null);

  // Upgrade Model picker state
  const [upgradingProductId, setUpgradingProductId] = useState<string | null>(null);
  const [upgradeTargetModelId, setUpgradeTargetModelId] = useState<string>('');

  const handleLaunch = () => {
    if (!modelId || !name.trim()) return;

    const chosenModel = gameState.trainedModels.find((m) => m.id === modelId);

    const safeSub = Math.max(0, Math.min(500, Number.isFinite(subPrice) ? subPrice : 20));
    const safeApi = Math.max(0.1, Math.min(100, Number.isFinite(apiPrice) ? apiPrice : 2.5));
    const safeEnt = Math.max(1000, Math.min(500000, Number.isFinite(enterprisePriceMonthly) ? enterprisePriceMonthly : 12500));

    const draftProd: AIProduct = {
      id: `prod_${Date.now()}`,
      name: name.trim(),
      category,
      modelId,
      appliedModelIds: [modelId],
      releaseDate: gameState.currentDate,
      hostingMode,
      monetizationChannel,
      monthlySubscriptionPrice: safeSub,
      apiPricePerMillionTokens: safeApi,
      enterprisePriceMonthly: safeEnt,
      enterpriseContracts: 0,
      enterpriseMonthlyRevenue: 0,
      activeSubscribers: 0,
      monthlyApiTokensMillion: 0,
      enabledFeatures: [],
      accruedFeatureMaintenance: 0,
      monthlyRevenue: 0,
      monthlyServerCost: hostingMode === 'cloud_serverless' ? 150 : 75,
      userRating: 4.4,
      reputationImpact: 0,
      fineTuneCount: 0,
    };

    // Generate comprehensive beta reviews out of 10
    const reviewData = generateProductBetaReviews(draftProd, chosenModel);
    draftProd.reviewScore = reviewData.overallScore;
    draftProd.reviewSummary = reviewData.summary;
    draftProd.reviews = reviewData.reviews;
    draftProd.valueForMoneyScore = reviewData.valueForMoneyScore;
    draftProd.churnRate = reviewData.churnRate;

    // Hand off to animated Keynote Stage if provided, else go straight to beta reviews
    if (onTriggerKeynote) {
      onTriggerKeynote(draftProd);
      setIsCreating(false);
    } else {
      setPendingLaunchProduct(draftProd);
    }
  };

  const handleConfirmLaunch = () => {
    if (!pendingLaunchProduct) return;
    onCreateProduct(pendingLaunchProduct);
    setPendingLaunchProduct(null);
    setIsCreating(false);
  };

  const handleApplyModelUpgrade = (productId: string) => {
    if (!upgradeTargetModelId) return;
    soundManager.playSuccess();
    onUpgradeProductModel(productId, upgradeTargetModelId);
    setUpgradingProductId(null);
  };

  return (
    <>
      {/* Maximized Product Launch Beta Reviews Modal */}
      {(pendingLaunchProduct || inspectingProduct) && (
        <ProductReviewModal
          product={(pendingLaunchProduct || inspectingProduct)!}
          model={gameState.trainedModels.find(
            (m) => m.id === (pendingLaunchProduct || inspectingProduct)!.modelId
          )}
          onConfirmLaunch={
            pendingLaunchProduct ? handleConfirmLaunch : () => setInspectingProduct(null)
          }
        />
      )}

      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-1.5 sm:p-4">
        <div className="relative w-full max-w-5xl h-[94dvh] sm:h-[88vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
          {/* Header */}
          <div className="relative h-16 sm:h-20 px-4 sm:px-6 border-b border-slate-800 flex items-center justify-between gap-2 overflow-hidden shrink-0">
            <img
              src={customerStudioArt}
              alt="Enterprise product engineering team collaborating"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/95 via-[#060912]/80 to-[#060912]/60" />
            <div className="relative flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-600/35 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 backdrop-blur-sm">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight truncate drop-shadow">
                  AI Products &amp; SaaS
                </h2>
                <p className="text-xs text-slate-200/90 hidden sm:block truncate drop-shadow">
                  Deploy foundation models, inspect early beta reviews, maintain server margins, and fine-tune live endpoints
                </p>
              </div>
            </div>

            <div className="relative z-10 flex items-center gap-2 shrink-0">
              {onOpenFieldStories && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onOpenFieldStories();
                  }}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-100 text-xs font-bold whitespace-nowrap cursor-pointer backdrop-blur-sm"
                >
                  Field Stories
                </button>
              )}
              {!isCreating && gameState.trainedModels.length > 0 && (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setIsCreating(true);
                  }}
                  className="px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white text-xs font-bold flex items-center gap-1 shadow transition-all cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Launch New Product</span>
                  <span className="sm:hidden">Launch</span>
                </button>
              )}
              <button
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                }}
                aria-label="Close Products"
                className="p-2 rounded-lg bg-black/45 hover:bg-black/70 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-5">
            {!isCreating && <TrafficPulseMap gameState={gameState} />}

            {/* Creation View */}
            {isCreating ? (
              <div className="max-w-2xl mx-auto p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Commercial Product Configuration</span>
                  </h3>
                  <button
                    onClick={() => setIsCreating(false)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Product Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Product Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as ProductCategory)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="chatbot">Consumer AI Chatbot</option>
                        <option value="api">Developer API Platform</option>
                        <option value="coding_assistant">Developer Code Assistant</option>
                        <option value="enterprise_agent">Enterprise Autonomous Agent</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Underlying AI Model</label>
                      <select
                        value={modelId}
                        onChange={(e) => setModelId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                      >
                        {gameState.trainedModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.parametersBillion}B params - Score: {m.benchmarks.overallScore})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Hosting Infrastructure & Monetization Strategy */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Server Hosting Infrastructure</label>
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                        <button
                          type="button"
                          onClick={() => setHostingMode('self_hosted')}
                          className={`p-2 rounded-lg border text-left cursor-pointer ${
                            hostingMode === 'self_hosted'
                              ? 'bg-indigo-950/80 border-indigo-400 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          <div className="font-bold">Own Server</div>
                          <div className="text-[10px] opacity-80">Highest margin</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setHostingMode('cloud_serverless')}
                          className={`p-2 rounded-lg border text-left cursor-pointer ${
                            hostingMode === 'cloud_serverless'
                              ? 'bg-cyan-950/80 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          <div className="font-bold">Elastic Cloud</div>
                          <div className="text-[10px] opacity-80">Zero hardware req.</div>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Go-To-Market Monetization</label>
                      <select
                        value={monetizationChannel}
                        onChange={(e) => setMonetizationChannel(e.target.value as MonetizationChannel)}
                        className="w-full px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="d2c_subscription">D2C Consumer Subscription + API</option>
                        <option value="enterprise_licensing">Enterprise B2B VPC Licensing</option>
                        <option value="hybrid">Hybrid (D2C + Enterprise B2B)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    {monetizationChannel !== 'enterprise_licensing' && (
                      <>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">
                            D2C Monthly Sub ($/user)
                          </label>
                          <input
                            type="number"
                            min="5"
                            max="200"
                            value={subPrice}
                            onChange={(e) => setSubPrice(+e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono text-emerald-400 focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-slate-400 mb-1">
                            API Token ($/1M tokens)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            max="50"
                            value={apiPrice}
                            onChange={(e) => setApiPrice(+e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono text-cyan-400 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </>
                    )}

                    {(monetizationChannel === 'enterprise_licensing' || monetizationChannel === 'hybrid') && (
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">
                          Enterprise SLA ($/org/mo)
                        </label>
                        <input
                          type="number"
                          step="1000"
                          min="2500"
                          max="250000"
                          value={enterprisePriceMonthly}
                          onChange={(e) => setEnterprisePriceMonthly(+e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono text-amber-300 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleLaunch}
                    className="w-full mt-4 py-3.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-cyan-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 cursor-pointer transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Host on Server & Open Beta Reviews</span>
                  </button>
                </div>
              </div>
            ) : gameState.products.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 space-y-2">
                <Briefcase className="w-12 h-12 text-slate-600" />
                <p className="text-sm">No commercial products published yet.</p>
                {gameState.trainedModels.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Train a foundation model in the Model Lab first!
                  </p>
                ) : (
                  <button
                    onClick={() => setIsCreating(true)}
                    className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Create First Product
                  </button>
                )}
              </div>
            ) : (
              /* Active Products Roster */
              <div className="space-y-6">
                {gameState.products.map((prod) => {
                  const model = gameState.trainedModels.find((m) => m.id === prod.modelId);
                  const isUpgrading = upgradingProductId === prod.id;
                  const grossProfit = prod.monthlyRevenue - prod.monthlyServerCost;
                  const marginPct = prod.monthlyRevenue > 0 ? Math.round((grossProfit / prod.monthlyRevenue) * 100) : 0;
                  const fineTuneCost = 1800;

                  return (
                    <div
                      key={prod.id}
                      className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4 shadow-xl"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-base font-bold text-white">{prod.name}</h4>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800/60 uppercase font-semibold">
                              {prod.category.replace('_', ' ')}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700">
                              {prod.hostingMode === 'cloud_serverless' ? 'Elastic Cloud' : 'Own Server'}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-700/50">
                              {prod.monetizationChannel === 'enterprise_licensing'
                                ? 'Enterprise B2B'
                                : prod.monetizationChannel === 'hybrid'
                                ? 'Hybrid B2B+D2C'
                                : 'D2C SaaS'}
                            </span>
                            {prod.reviewScore != null && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 flex items-center gap-1 font-bold">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                <span>{prod.reviewScore.toFixed(1)} / 10</span>
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                            <span>Powered by:</span>
                            <span className="text-indigo-300 font-semibold bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/50">
                              {model?.name || 'Base model'} ({model?.parametersBillion || 3}B params)
                            </span>
                            {prod.fineTuneCount && prod.fineTuneCount > 0 ? (
                              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/50">
                                RLHF v1.{prod.fineTuneCount}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* Revenue & Gross Margin */}
                        <div className="flex items-center gap-4 text-right tabular-nums">
                          <div>
                            <div className="text-[10px] text-slate-400 uppercase font-bold">Monthly Revenue</div>
                            <div className="text-lg font-mono font-bold text-emerald-400">
                              ${prod.monthlyRevenue.toLocaleString()}/mo
                            </div>
                          </div>
                          <div className="pl-4 border-l border-slate-800">
                            <div className="text-[10px] text-slate-400 uppercase font-bold">Gross Margin</div>
                            <div className={`text-base font-mono font-bold ${marginPct >= 60 ? 'text-emerald-400' : marginPct >= 30 ? 'text-amber-400' : 'text-rose-400'}`}>
                              {marginPct}%
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Performance metrics grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono tabular-nums">
                        <div>
                          <div className="text-[10px] text-slate-400">D2C & Enterprise Adoption</div>
                          <div className="font-bold text-slate-200 flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-cyan-400" />
                            <span>{prod.activeSubscribers.toLocaleString()} users</span>
                          </div>
                          <div className="text-[10px] text-amber-300 mt-0.5">
                            {(prod.enterpriseContracts || 0) > 0
                              ? `${prod.enterpriseContracts} B2B deals ($${(prod.enterpriseMonthlyRevenue || 0).toLocaleString()}/mo)`
                              : `Est. Churn: ${((prod.churnRate || 0.035) * 100).toFixed(1)}%/mo`}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400">API Tokens Served</div>
                          <div className="font-bold text-cyan-300">
                            {prod.monthlyApiTokensMillion}M tokens/mo
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            ${prod.apiPricePerMillionTokens}/M tokens
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400">Operational Server Cost</div>
                          <div className="font-bold text-rose-400 flex items-center gap-1">
                            <Server className="w-3.5 h-3.5 text-rose-400" />
                            <span>${prod.monthlyServerCost.toLocaleString()}/mo</span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {prod.hostingMode === 'cloud_serverless' ? 'Serverless Elastic GPU' : 'Inference GPU + Gateway'}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400">User Rating</div>
                          <div className="font-bold text-amber-300 flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{prod.userRating.toFixed(1)} / 5.0</span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Review: {prod.reviewScore ? `${prod.reviewScore.toFixed(1)}/10` : 'Pending'}
                          </div>
                        </div>
                      </div>

                      {/* Live Upgrades Bar: Pricing, Channel, Reviews, Fine-Tuning & Model Upgrade */}
                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                            {onUpdateMonetizationChannel && (
                              <select
                                value={prod.monetizationChannel || 'd2c_subscription'}
                                onChange={(e) =>
                                  onUpdateMonetizationChannel(
                                    prod.id,
                                    e.target.value as MonetizationChannel,
                                    prod.hostingMode || 'self_hosted',
                                    prod.enterprisePriceMonthly || 12500
                                  )
                                }
                                className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-amber-300 font-bold focus:outline-none"
                              >
                                <option value="d2c_subscription">D2C + API</option>
                                <option value="enterprise_licensing">Enterprise B2B</option>
                                <option value="hybrid">Hybrid B2B+D2C</option>
                              </select>
                            )}
                            <label className="flex items-center gap-1.5 text-slate-300">
                              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Sub:</span>
                              <input
                                type="number"
                                min={5}
                                max={200}
                                value={prod.monthlySubscriptionPrice}
                                onChange={(e) => {
                                  const next = Math.max(5, Math.min(200, Number(e.target.value) || 5));
                                  onUpdatePricing(prod.id, next, prod.apiPricePerMillionTokens, prod.enterprisePriceMonthly);
                                }}
                                className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-emerald-300 font-bold focus:outline-none focus:border-emerald-500"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 text-slate-300">
                              <span>API:</span>
                              <input
                                type="number"
                                step={0.5}
                                min={0.5}
                                max={50}
                                value={prod.apiPricePerMillionTokens}
                                onChange={(e) => {
                                  const next = Math.max(0.5, Math.min(50, Number(e.target.value) || 0.5));
                                  onUpdatePricing(prod.id, prod.monthlySubscriptionPrice, next, prod.enterprisePriceMonthly);
                                }}
                                className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-300 font-bold focus:outline-none focus:border-cyan-500"
                              />
                            </label>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {prod.reviews && prod.reviews.length > 0 && (
                              <button
                                onClick={() => {
                                  soundManager.playClick();
                                  setInspectingProduct(prod);
                                }}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold font-mono bg-amber-600/25 border border-amber-500/40 hover:bg-amber-600/45 text-amber-300 flex items-center gap-1.5 cursor-pointer transition-all"
                              >
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                <span>Beta Reviews</span>
                              </button>
                            )}

                            {/* Fine-Tune Live Model Button */}
                            <button
                              disabled={!gameState.infiniteCash && gameState.cash < fineTuneCost}
                              onClick={() => {
                                soundManager.playSuccess();
                                onFineTuneProductModel(prod.id);
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 transition-all ${
                                gameState.infiniteCash || gameState.cash >= fineTuneCost
                                  ? 'bg-cyan-600/30 border border-cyan-500/50 hover:bg-cyan-600/50 text-cyan-300 cursor-pointer shadow-sm'
                                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              }`}
                            >
                              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                              <span>Fine-Tune Live (${fineTuneCost.toLocaleString()})</span>
                            </button>

                            {/* Upgrade Model Button */}
                            <button
                              onClick={() => {
                                soundManager.playClick();
                                setUpgradeTargetModelId('');
                                setUpgradingProductId(isUpgrading ? null : prod.id);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold font-mono bg-indigo-600/30 border border-indigo-500/50 hover:bg-indigo-600/50 text-indigo-300 flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                            >
                              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                              <span>{isUpgrading ? 'Cancel Upgrade' : 'Upgrade Model'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Upgrade Model Picker Dropdown Panel */}
                      {isUpgrading && (
                        <div className="p-4 rounded-xl bg-slate-900 border border-indigo-500/50 space-y-3">
                          <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Cpu className="w-4 h-4 text-indigo-400" />
                            <span>Select New Foundation Model Checkpoint</span>
                          </div>
                          {gameState.trainedModels.length <= 1 && (
                            <p className="text-[11px] text-amber-300 bg-amber-950/50 border border-amber-500/30 rounded-lg px-3 py-2">
                              Train another foundation model in the Model Lab to upgrade this product.
                            </p>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {gameState.trainedModels.map((m) => {
                              const isCurrent = m.id === prod.modelId;
                              return (
                                <button
                                  key={m.id}
                                  onClick={() => setUpgradeTargetModelId(m.id)}
                                  className={`p-2.5 rounded-xl border text-left transition-all ${
                                    upgradeTargetModelId === m.id
                                      ? 'bg-indigo-950/80 border-indigo-400 text-white ring-1 ring-indigo-400/50'
                                      : isCurrent
                                      ? 'bg-slate-950 border-slate-700/60 text-slate-400'
                                      : 'bg-slate-950/50 border-slate-800 hover:border-slate-700 text-slate-300'
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-xs font-bold">
                                    <span>{m.name}</span>
                                    {isCurrent && <span className="text-[10px] text-amber-400 font-mono">Current</span>}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-400 mt-1">
                                    {m.parametersBillion}B params · Score: {m.benchmarks.overallScore}/100 · {m.architecture}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex justify-end pt-2">
                            <button
                              disabled={!upgradeTargetModelId || upgradeTargetModelId === prod.modelId}
                              onClick={() => handleApplyModelUpgrade(prod.id)}
                              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/20 cursor-pointer transition-all"
                            >
                              Deploy Model Upgrade to Production
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Features Expansion Matrix */}
                      <div className="space-y-2 pt-1">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span>Product Features & Enterprise Add-Ons</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {prod.enabledFeatures.length} of {PRODUCT_FEATURES.length} enabled
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                          {PRODUCT_FEATURES.map((feat) => {
                            const isEnabled = prod.enabledFeatures.includes(feat.id);
                            const researchUnlocked = gameState.unlockedResearchIds.includes(
                              feat.requiredResearch
                            );

                            return (
                              <button
                                key={feat.id}
                                disabled={!researchUnlocked}
                                onClick={() => {
                                  soundManager.playClick();
                                  onToggleFeature(prod.id, feat.id);
                                }}
                                className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                                  isEnabled
                                    ? 'bg-amber-950/60 border-amber-500/60 text-amber-200'
                                    : researchUnlocked
                                    ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-300'
                                    : 'bg-slate-900/30 border-slate-800/40 text-slate-600 cursor-not-allowed'
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-xs font-bold">{feat.name}</span>
                                  {isEnabled ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  ) : (
                                    <span className="w-3.5 h-3.5 rounded-full border border-slate-600" />
                                  )}
                                </div>
                                <div className="text-[10px] opacity-80 leading-tight mb-2">
                                  {feat.description}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 flex justify-between pt-1 border-t border-slate-800/60">
                                  <span>+{Math.round((feat.demandMultiplier - 1) * 100)}% Demand</span>
                                  <span>${feat.monthlyMaintenance}/mo</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
