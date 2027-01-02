import React, { useMemo, useState } from 'react';
import { GameState } from '../simulation/types';
import { calculateCompanyValuation } from '../simulation/rules';
import {
  createDefaultRivalHoldings,
  createDefaultStockExchange,
  getMarketRegimeMeta,
} from '../simulation/devicesTycoon';
import { soundManager } from '../sound/audio';
import {
  X,
  CandlestickChart,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Scale,
  ArrowUpRight,
} from 'lucide-react';

interface StockExchangeModalProps {
  gameState: GameState;
  onClose: () => void;
  onLaunchIpo: (floatPct: number) => void;
  onSetDividend: (ratePct: number) => void;
  onBuyback: (pct: number) => void;
  onOpenPosition: (targetType: 'player' | 'rival', targetId: string, side: 'long' | 'short', shares: number) => void;
  onClosePosition: (positionId: string) => void;
  onSettleLawsuit: (lawsuitId: string) => void;
}

export const StockExchangeModal: React.FC<StockExchangeModalProps> = ({
  gameState,
  onClose,
  onLaunchIpo,
  onSetDividend,
  onBuyback,
  onOpenPosition,
  onClosePosition,
  onSettleLawsuit,
}) => {
  const ex = gameState.stockExchange || createDefaultStockExchange(gameState.companyName);
  const holdings = gameState.rivalHoldings || createDefaultRivalHoldings(gameState.competitors);
  const valuation = calculateCompanyValuation(gameState);
  const regimeMeta = getMarketRegimeMeta(ex.marketRegime);

  const [floatSlider, setFloatSlider] = useState<number>(20);
  const [selectedTicker, setSelectedTicker] = useState<string>(gameState.competitors[0]?.id || 'player');
  const [tradeShares, setTradeShares] = useState<number>(50);
  const [tradeSide, setTradeSide] = useState<'long' | 'short'>('long');

  const isPlayerSelected = selectedTicker === 'player';
  const selectedHolding = !isPlayerSelected ? holdings[selectedTicker] : null;
  const selectedComp = !isPlayerSelected
    ? gameState.competitors.find((c) => c.id === selectedTicker)
    : null;

  const getHoldingChangePct = (h: (typeof holdings)[string] | null | undefined): number => {
    if (!h || h.priceHistory.length < 2) return 0;
    const prev = h.priceHistory[h.priceHistory.length - 2];
    const curr = h.priceHistory[h.priceHistory.length - 1];
    return prev > 0 ? ((curr - prev) / prev) * 100 : 0;
  };

  // Real price history for player & rivals (with smooth fallback for single-point seeds)
  const activeHistory = useMemo(() => {
    if (isPlayerSelected) {
      return ex.priceHistory.length > 1
        ? ex.priceHistory
        : [
            { label: 'T-1', price: ex.previousClose },
            { label: 'Now', price: ex.sharePrice },
          ];
    }
    const base = selectedHolding?.sharePrice ?? 50;
    if (selectedHolding && selectedHolding.priceHistory.length > 1) {
      return selectedHolding.priceHistory.map((p, i, arr) => ({
        label: i === arr.length - 1 ? 'Live' : `M-${arr.length - 1 - i}`,
        price: p,
      }));
    }
    const seedStr = selectedTicker;
    let seed = 0;
    for (let i = 0; i < seedStr.length; i += 1) seed = (seed * 31 + seedStr.charCodeAt(i)) % 997;
    const pts = 14;
    const out: { label: string; price: number }[] = [];
    for (let i = 0; i < pts; i += 1) {
      const wave = Math.sin((i + seed) * 0.65) * 0.08 + Math.cos((i * 1.3 + seed) * 0.4) * 0.05;
      const val = i === pts - 1 ? base : Math.max(2, Number((base * (1 + wave * (1 - i / pts))).toFixed(2)));
      out.push({ label: i === pts - 1 ? 'Live' : `M-${pts - 1 - i}`, price: val });
    }
    return out;
  }, [isPlayerSelected, ex.priceHistory, ex.previousClose, ex.sharePrice, selectedHolding, selectedTicker]);

  const activePrice = isPlayerSelected ? ex.sharePrice : selectedHolding?.sharePrice ?? 0;
  const selectedChangePct = getHoldingChangePct(selectedHolding);
  const activePrev = isPlayerSelected
    ? ex.previousClose
    : selectedHolding && selectedHolding.priceHistory.length >= 2
    ? selectedHolding.priceHistory[selectedHolding.priceHistory.length - 2]
    : activePrice;
  const activeChangePct = isPlayerSelected
    ? ex.previousClose > 0
      ? ((ex.sharePrice - ex.previousClose) / ex.previousClose) * 100
      : 0
    : selectedChangePct;
  const activeName = isPlayerSelected ? gameState.companyName : selectedComp?.name || 'Rival';
  const activeSymbol = isPlayerSelected
    ? ex.ticker
    : selectedHolding?.ticker || activeName.slice(0, 4).toUpperCase();

  const playerChangePct =
    ex.previousClose > 0 ? ((ex.sharePrice - ex.previousClose) / ex.previousClose) * 100 : 0;

  const canTradeTarget = isPlayerSelected ? ex.isPublic : true;
  const notional = Math.round(activePrice * tradeShares);
  const requiredCash = tradeSide === 'short' ? Math.round(notional * 0.5) : notional;
  const canAffordOrder = canTradeTarget && (!!gameState.infiniteCash || gameState.cash >= requiredCash);

  // SVG area chart geometry
  const W = 620;
  const H = 190;
  const padX = 8;
  const padY = 18;
  const minP = Math.min(...activeHistory.map((h) => h.price));
  const maxP = Math.max(...activeHistory.map((h) => h.price));
  const rawSpan = maxP - minP;
  const isFlat = rawSpan < 0.05;
  const span = Math.max(0.5, rawSpan);
  const coords = activeHistory.map((pt, i) => {
    const x = padX + (i / Math.max(1, activeHistory.length - 1)) * (W - padX * 2);
    const y = isFlat ? H * 0.52 : padY + (1 - (pt.price - minP) / span) * (H - padY * 2);
    return { x, y, price: pt.price, label: pt.label };
  });
  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${H} L ${coords[0].x.toFixed(1)} ${H} Z`;
  const lastCoord = coords[coords.length - 1];

  const ratingLabel: Record<typeof ex.analystRating, { text: string; cls: string }> = {
    strong_buy: { text: 'Strong Buy', cls: 'text-emerald-300' },
    buy: { text: 'Buy', cls: 'text-emerald-200' },
    hold: { text: 'Hold', cls: 'text-amber-300' },
    sell: { text: 'Sell', cls: 'text-rose-300' },
    strong_sell: { text: 'Strong Sell', cls: 'text-rose-400' },
  };
  const rMeta = ratingLabel[ex.analystRating];
  const regimeColor =
    ex.marketRegime === 'crash' || ex.marketRegime === 'recession'
      ? 'text-rose-400'
      : ex.marketRegime === 'correction'
      ? 'text-amber-300'
      : ex.marketRegime === 'bubble'
      ? 'text-cyan-300'
      : 'text-emerald-300';

  const fmtCash = (n: number) =>
    n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n).toLocaleString()}`;

  return (
    <div className="modal-backdrop-fit fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-1.5 sm:p-3">
      <div className="dt-bg-exchange modal-shell-fit relative w-full max-w-6xl h-[95dvh] sm:h-[90vh] rounded-2xl border border-white/15 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Top Bar matching real Devices Tycoon Investing Screen */}
        <div className="modal-header-fit h-12 sm:h-14 px-3 sm:px-5 border-b border-white/10 bg-[#07051c]/70 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30 shrink-0">
              <CandlestickChart className="w-4 h-4 text-slate-950" />
            </div>
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="dt-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-white truncate">
                Investing
              </h2>
              <span className="hidden sm:inline text-white/30">|</span>
              <span className="hidden sm:inline dt-display text-lg font-medium uppercase tracking-wider text-cyan-200/80 truncate">
                Shares &amp; Exchange
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-4 font-mono text-[11px]">
              <div>
                <span className="text-white/45 mr-1.5">AI-100</span>
                <span className="font-bold text-white">{ex.macroIndex}</span>
              </div>
              <div className={`font-bold ${regimeColor}`}>
                {regimeMeta.label} ({ex.regimeMonthsLeft}m)
              </div>
              <div className="h-5 w-px bg-white/12" />
              <div>
                <span className="text-white/45 mr-1.5">CASH</span>
                <span className="font-bold text-emerald-300">
                  {gameState.infiniteCash ? '∞' : fmtCash(gameState.cash)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Exchange"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Investing Layout */}
        <div className="modal-body-fit flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* LEFT: Glowing Green / Crimson Ticker Watchlist */}
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-1.5 lg:overflow-y-auto pr-0.5">
            <div className="text-[10px] font-mono uppercase tracking-widest text-white/50 px-1 mb-0.5 flex justify-between">
              <span>Live Market Tickers</span>
              <span>Δ / Owned</span>
            </div>

            {/* Player Company Ticker */}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setSelectedTicker('player');
              }}
              className={`w-full rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                playerChangePct >= 0 ? 'dt-ticker-pos' : 'dt-ticker-neg'
              } ${isPlayerSelected ? 'ring-2 ring-cyan-300/80 shadow-lg shadow-cyan-500/20' : 'opacity-85 hover:opacity-100'}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="dt-display text-lg font-bold uppercase tracking-wider text-white leading-none">
                    {ex.ticker}
                  </span>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/15 text-white font-bold">
                    {ex.isPublic ? 'YOU' : 'PRE-IPO'}
                  </span>
                </div>
                <div className="text-[11px] text-white/75 truncate mt-0.5">{gameState.companyName}</div>
              </div>
              <div className="text-right font-mono shrink-0">
                <div className="text-sm font-bold text-white">${ex.sharePrice.toFixed(2)}</div>
                <div className={`text-[10px] font-bold ${playerChangePct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {playerChangePct >= 0 ? '+' : ''}
                  {playerChangePct.toFixed(1)}%
                </div>
              </div>
            </button>

            {/* Rival Company Tickers */}
            {gameState.competitors.map((comp) => {
              const h = holdings[comp.id];
              const pct = getHoldingChangePct(h);
              const owned = h?.playerOwnershipPct ?? 0;
              const isSelected = selectedTicker === comp.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedTicker(comp.id);
                  }}
                  className={`w-full rounded-xl px-3 py-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    pct >= 0 ? 'dt-ticker-pos' : 'dt-ticker-neg'
                  } ${isSelected ? 'ring-2 ring-cyan-300/80 shadow-lg shadow-cyan-500/20' : 'opacity-82 hover:opacity-100'}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="dt-display text-base font-bold uppercase tracking-wider text-white leading-none">
                        {h?.ticker || comp.name.slice(0, 4).toUpperCase()}
                      </span>
                      {owned > 0 && (
                        <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-cyan-400/25 text-cyan-200 font-bold">
                          {owned}%
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-white/70 truncate mt-0.5">{comp.name}</div>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <div className="text-sm font-bold text-white">${(h?.sharePrice ?? 0).toFixed(2)}</div>
                    <div className={`text-[10px] font-bold ${pct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {pct >= 0 ? '+' : ''}
                      {pct.toFixed(1)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT: Glowing Cyan Area Chart + Bottom Split (Holdings/IPO | Trade Ticket) */}
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-3 min-w-0">
            {/* Hero Price Header + Glowing Cyan SVG Area Chart */}
            <div className="rounded-2xl bg-[#080923]/65 backdrop-blur-md border border-white/12 p-3.5 sm:p-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="dt-display text-2xl sm:text-3xl font-bold uppercase tracking-wider text-white leading-none">
                      {activeName}
                    </span>
                    <span className="font-mono text-xs text-cyan-300 font-bold">({activeSymbol})</span>
                  </div>
                  <div className="flex items-baseline gap-2.5 mt-1 font-mono">
                    <span className="text-xl sm:text-2xl font-bold text-white">${activePrice.toFixed(2)}</span>
                    <span className={`text-xs font-bold ${activeChangePct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {activeChangePct >= 0 ? '▲' : '▼'} {Math.abs(activeChangePct).toFixed(1)}% (prev $
                      {activePrev.toFixed(2)})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right font-mono text-[11px]">
                  {isPlayerSelected ? (
                    <>
                      <div>
                        <div className="text-[9px] uppercase text-white/45">Analyst Rating</div>
                        <div className={`font-bold ${rMeta.cls}`}>{rMeta.text}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-white/45">Target</div>
                        <div className="font-bold text-cyan-200">${ex.analystTargetPrice.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-white/45">Sentiment</div>
                        <div className="font-bold text-white">{ex.shareholderSentiment}/100</div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <div className="text-[9px] uppercase text-white/45">Your Stake</div>
                        <div className="font-bold text-cyan-300">
                          {selectedHolding?.playerOwnershipPct ?? 0}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-white/45">Market Cap</div>
                        <div className="font-bold text-white">
                          {fmtCash((selectedHolding?.sharePrice ?? 0) * 100000)}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Smooth Glowing Cyan Area Chart */}
              <div className="relative rounded-xl bg-black/25 border border-white/8 overflow-hidden">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  preserveAspectRatio="none"
                  className="w-full h-36 sm:h-44 modal-chart-fit block"
                >
                  <defs>
                    <linearGradient id="dtCyanFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.42" />
                      <stop offset="65%" stopColor="#3b82f6" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                    </linearGradient>
                    <filter id="dtCyanGlow" x="-10%" y="-20%" width="120%" height="140%">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Subtle horizontal grid */}
                  {[0.25, 0.5, 0.75].map((f) => (
                    <line
                      key={f}
                      x1="0"
                      y1={H * f}
                      x2={W}
                      y2={H * f}
                      stroke="rgba(255,255,255,0.07)"
                      strokeDasharray="4 6"
                    />
                  ))}

                  <path d={areaPath} fill="url(#dtCyanFill)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    filter="url(#dtCyanGlow)"
                  />
                  <circle cx={lastCoord.x} cy={lastCoord.y} r="5" fill="#22d3ee" />
                  <circle cx={lastCoord.x} cy={lastCoord.y} r="10" fill="#22d3ee" fillOpacity="0.28" />
                </svg>

                <div className="absolute top-2 right-2.5 text-[10px] font-mono text-white/55">
                  HI ${maxP.toFixed(2)}
                </div>
                <div className="absolute bottom-2 right-2.5 text-[10px] font-mono text-white/55">
                  LO ${minP.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Bottom 2-Column Split: Company / IPO Controls & Open Positions | Trade Ticket */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              {/* Left: Corporate Actions (IPO / Dividend / Buyback) + Lawsuits + Open Positions */}
              <div className="md:col-span-7 space-y-3">
                {/* Corporate Actions */}
                <div className="rounded-2xl bg-white/6 backdrop-blur-md border border-white/12 p-3.5 space-y-2.5">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-200/80 font-bold">
                    {ex.isPublic ? `Public Float · ${ex.publicFloatPct}% Outstanding` : 'Ring the Bell · IPO Launch'}
                  </div>

                  {ex.isPublic ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono">
                        <span className="text-white/55">Dividend:</span>
                        {[0, 1, 2, 4].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => onSetDividend(rate)}
                            className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                              ex.dividendRatePct === rate ? 'dt-tab-active' : 'dt-tab-idle'
                            }`}
                          >
                            {rate}%
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={ex.publicFloatPct < 5}
                        onClick={() => onBuyback(5)}
                        className={`px-3 py-1 rounded-lg border text-[11px] font-bold uppercase tracking-wide ${
                          ex.publicFloatPct >= 5
                            ? 'dt-tab-idle cursor-pointer'
                            : 'bg-white/4 border-white/8 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        Buyback 5%
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="text-[11px] font-mono text-white/75 flex justify-between">
                          <span>Valuation {fmtCash(valuation)} (Min $1M)</span>
                          <span className="text-amber-300 font-bold">
                            {floatSlider}% Float ≈ {fmtCash(Math.round(valuation * (floatSlider / 100) * 0.94))}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={45}
                          step={5}
                          value={floatSlider}
                          onChange={(e) => setFloatSlider(parseInt(e.target.value, 10))}
                          className="w-full accent-orange-400 cursor-pointer"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={valuation < 1_000_000}
                        onClick={() => {
                          soundManager.playSuccess();
                          onLaunchIpo(floatSlider);
                        }}
                        className={`px-4 py-2 rounded-xl dt-display text-lg uppercase font-bold tracking-wider border shrink-0 flex items-center gap-1 ${
                          valuation >= 1_000_000
                            ? 'dt-tab-active cursor-pointer'
                            : 'bg-white/6 border-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        <span>Launch IPO</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Open Positions */}
                <div className="rounded-2xl bg-white/6 backdrop-blur-md border border-white/12 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-white/60 font-bold">
                      Active Positions ({ex.positions.length})
                    </span>
                  </div>
                  {ex.positions.length === 0 ? (
                    <p className="text-xs text-white/55">
                      Select any rival ticker on the left to buy long in growth markets or short overpriced stocks before a crash.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto pr-0.5">
                      {ex.positions.map((pos) => {
                        const live =
                          pos.targetType === 'player'
                            ? ex.sharePrice
                            : holdings[pos.targetId]?.sharePrice ?? pos.entryPrice;
                        const pnl =
                          pos.side === 'long'
                            ? Math.round((live - pos.entryPrice) * pos.shares)
                            : Math.round((pos.entryPrice - live) * pos.shares - pos.accruedBorrowFees);
                        return (
                          <div
                            key={pos.id}
                            className="rounded-lg bg-black/30 border border-white/8 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono"
                          >
                            <div className="truncate">
                              <span className={pos.side === 'short' ? 'text-rose-300 font-bold uppercase' : 'text-emerald-300 font-bold uppercase'}>
                                {pos.side}
                              </span>{' '}
                              <span className="text-white font-bold">{pos.symbol}</span> · {pos.shares}sh @ $
                              {pos.entryPrice.toFixed(1)}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={pnl >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                                {pnl >= 0 ? `+$${pnl.toLocaleString()}` : `-$${Math.abs(pnl).toLocaleString()}`}
                              </span>
                              <button
                                type="button"
                                onClick={() => onClosePosition(pos.id)}
                                className="px-2 py-0.5 rounded bg-white/12 hover:bg-white/22 text-white text-[10px] font-bold cursor-pointer"
                              >
                                {pos.side === 'short' ? 'Cover' : 'Sell'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Shareholder Lawsuits */}
                {ex.lawsuits.length > 0 && (
                  <div className="rounded-2xl border border-rose-400/50 bg-rose-950/35 p-3 space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-rose-300 font-bold flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5" />
                      <span>Shareholder Lawsuits ({ex.lawsuits.length})</span>
                    </div>
                    {ex.lawsuits.map((law) => (
                      <div key={law.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-white flex items-center gap-1 truncate">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            <span>{law.title}</span>
                          </div>
                          <div className="text-[11px] text-white/65 truncate">{law.reason}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSettleLawsuit(law.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                        >
                          Settle ${law.settlementAmount.toLocaleString()}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right: Translucent Order Ticket */}
              <div className="md:col-span-5 rounded-2xl bg-white/8 backdrop-blur-md border border-white/15 p-3.5 flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="dt-display text-lg font-bold uppercase tracking-wider text-white">
                      Order · {activeSymbol}
                    </span>
                    <span className="font-mono text-xs text-cyan-200">${activePrice.toFixed(2)}/sh</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTradeSide('long')}
                      className={`py-2 rounded-xl border dt-display text-base font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        tradeSide === 'long'
                          ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100 shadow-md shadow-emerald-500/20'
                          : 'dt-tab-idle'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Buy Long</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradeSide('short')}
                      className={`py-2 rounded-xl border dt-display text-base font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        tradeSide === 'short'
                          ? 'bg-rose-500/30 border-rose-400 text-rose-100 shadow-md shadow-rose-500/20'
                          : 'dt-tab-idle'
                      }`}
                    >
                      <TrendingDown className="w-3.5 h-3.5" />
                      <span>Short 50%</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono text-white/70">
                      <span>Quantity</span>
                      <span className="font-bold text-white">{tradeShares.toLocaleString()} shares</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={2000}
                      step={10}
                      value={tradeShares}
                      onChange={(e) => setTradeShares(parseInt(e.target.value, 10))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  <div className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 flex justify-between text-xs font-mono">
                    <span className="text-white/60">
                      {tradeSide === 'short' ? 'Margin Required' : 'Total Cost'}
                    </span>
                    <span className="font-bold text-white">${requiredCash.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAffordOrder}
                  onClick={() => {
                    soundManager.playCoin();
                    onOpenPosition(
                      isPlayerSelected ? 'player' : 'rival',
                      isPlayerSelected ? 'player' : selectedComp?.id || selectedTicker,
                      tradeSide,
                      tradeShares
                    );
                  }}
                  className={`w-full py-2.5 rounded-xl dt-display text-xl font-bold uppercase tracking-wider border transition-all ${
                    canAffordOrder
                      ? tradeSide === 'short'
                        ? 'bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 border-rose-300/70 text-white shadow-lg shadow-rose-500/30 cursor-pointer'
                        : 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 border-emerald-200/70 text-slate-950 shadow-lg shadow-emerald-500/30 cursor-pointer'
                      : 'bg-white/6 border-white/10 text-white/35 cursor-not-allowed'
                  }`}
                >
                  {!canTradeTarget
                    ? 'IPO Required to Trade Own Stock'
                    : tradeSide === 'short'
                    ? `Short ${tradeShares} ${activeSymbol}`
                    : `Buy ${tradeShares} ${activeSymbol}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
