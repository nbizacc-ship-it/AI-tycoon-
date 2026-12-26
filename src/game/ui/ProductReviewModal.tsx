import React from 'react';
import { AIProduct, TrainedModel } from '../simulation/types';
import { AvatarGenerator } from './AvatarGenerator';
import { soundManager } from '../sound/audio';
import {
  Star,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Cpu,
  Layers,
  ArrowRight,
  Flame,
  Award,
} from 'lucide-react';

interface ProductReviewModalProps {
  product: AIProduct;
  model: TrainedModel | undefined;
  onConfirmLaunch: () => void;
}

export const ProductReviewModal: React.FC<ProductReviewModalProps> = ({
  product,
  model,
  onConfirmLaunch,
}) => {
  const overallScore = product.reviewScore ?? 8.2;
  const reviews = product.reviews ?? [];
  const valueForMoney = product.valueForMoneyScore ?? 8.0;
  const churn = product.churnRate ?? 0.035;

  // Star calculation (10 stars)
  const fullStars = Math.floor(overallScore);
  const hasHalfStar = (overallScore - fullStars) >= 0.5;

  const getSentimentColor = (sentiment: 'positive' | 'neutral' | 'critical') => {
    switch (sentiment) {
      case 'positive':
        return 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300';
      case 'neutral':
        return 'border-amber-500/40 bg-amber-950/20 text-amber-300';
      case 'critical':
        return 'border-rose-500/40 bg-rose-950/20 text-rose-300';
    }
  };

  const hostingLabel =
    product.hostingMode === 'cloud_serverless' ? 'Elastic Cloud Server' : 'Self-Hosted GPU Cluster';
  const monetizationLabel =
    product.monetizationChannel === 'enterprise_licensing'
      ? 'Enterprise B2B Licensing'
      : product.monetizationChannel === 'hybrid'
      ? 'Hybrid (D2C + Enterprise B2B)'
      : 'D2C Subscription & API';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 sm:p-4">
      <div className="relative w-full max-w-5xl max-h-[94dvh] sm:max-h-[92vh] bg-slate-950 border border-amber-500/40 rounded-2xl sm:rounded-3xl shadow-2xl shadow-amber-950/40 flex flex-col overflow-hidden text-slate-100">
        {/* Glow Header Banner */}
        <div className="relative px-4 py-4 sm:px-8 sm:py-6 bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border-b border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                Launch Reviews
              </span>
              <span className="text-[11px] sm:text-xs text-slate-400 font-mono">
                <strong className="text-white capitalize">{product.category.replace('_', ' ')}</strong> ·{' '}
                <strong className="text-cyan-300">{hostingLabel}</strong> ·{' '}
                <strong className="text-emerald-300">{monetizationLabel}</strong>
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span>{product.name}</span>
              <span className="text-xs sm:text-sm font-normal text-slate-400">
                (Powered by <strong className="text-indigo-400">{model?.name || 'Foundation Model'}</strong>)
              </span>
            </h1>
          </div>

          {/* Top Stars & Score Pill */}
          <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 bg-slate-900/90 border border-amber-500/40 px-3.5 py-2.5 sm:px-5 sm:py-3 rounded-2xl shadow-inner shrink-0">
            <div className="text-left sm:text-right shrink-0">
              <div className="text-[9px] sm:text-[10px] uppercase font-mono text-slate-400 font-bold">Consensus</div>
              <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono tracking-tight flex items-baseline gap-1 whitespace-nowrap">
                <span>{overallScore.toFixed(1)}</span>
                <span className="text-xs sm:text-sm text-slate-500 font-medium">/ 10</span>
              </div>
            </div>

            {/* 10 Star Rating Bar */}
            <div className="flex flex-col items-end sm:items-center pl-3 border-l border-slate-800">
              <div className="flex items-center gap-0.5 sm:gap-1">
                {[...Array(10)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                      i < fullStars
                        ? 'fill-amber-400 text-amber-400'
                        : i === fullStars && hasHalfStar
                        ? 'fill-amber-400/50 text-amber-400'
                        : 'fill-slate-800 text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[10px] text-amber-300/80 font-mono mt-1 font-semibold">
                {overallScore >= 8.5 ? '★★★★★ Universal Acclaim' : overallScore >= 7.0 ? '★★★★☆ Positive Verdict' : '★★★☆☆ Mixed Reception'}
              </div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
          {/* Executive Summary Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/20 via-slate-900 to-amber-950/20 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5 mb-1">
                <Award className="w-4 h-4" />
                <span>Launch Reception Summary</span>
              </div>
              <p className="text-sm text-slate-200 font-medium">
                {product.reviewSummary || 'Beta testers have submitted their evaluation ratings across model intelligence, latency, and pricing ROI.'}
              </p>
            </div>

            {/* Conversion Impact Metrics */}
            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-3 shrink-0">
              <div className="p-2 sm:p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center font-mono">
                <div className="text-[9px] sm:text-[10px] text-slate-400 uppercase">Value Index</div>
                <div className="text-xs sm:text-sm font-bold text-emerald-400">{valueForMoney}/10</div>
              </div>
              <div className="p-2 sm:p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center font-mono">
                <div className="text-[9px] sm:text-[10px] text-slate-400 uppercase">Est. Churn</div>
                <div className="text-xs sm:text-sm font-bold text-cyan-400">{(churn * 100).toFixed(1)}%</div>
              </div>
              <div className="p-2 sm:p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center font-mono">
                <div className="text-[9px] sm:text-[10px] text-slate-400 uppercase">Signups</div>
                <div className="text-xs sm:text-sm font-bold text-amber-300">+{product.activeSubscribers}</div>
              </div>
            </div>
          </div>

          {/* 4 Beta Reviewers Grid */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Beta Tester Cards ({reviews.length})</span>
              <span className="text-[10px] text-slate-500">Verified Early Adopters & Tech Leads</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className={`p-5 rounded-2xl border transition-all ${getSentimentColor(
                    rev.sentiment
                  )} flex flex-col justify-between space-y-4 shadow-lg`}
                >
                  {/* Top Bar: Reviewer & Stars */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarGenerator
                        seed={rev.reviewerAvatarSeed ?? `${rev.id}_${rev.reviewerName}`}
                        variant="photorealistic"
                        size={36}
                        className="rounded-full ring-1 ring-white/20 shadow-md shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white flex items-center gap-1.5">
                          <span>{rev.reviewerName}</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                        </div>
                        <div className="text-xs text-slate-400">{rev.reviewerRole}</div>
                        <div className="text-[11px] font-mono text-cyan-300/80 font-medium">
                          {rev.companyOrAffiliation}
                        </div>
                      </div>
                    </div>

                    {/* Star score */}
                    <div className="text-right shrink-0">
                      <div className="flex items-center gap-1 justify-end">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span className="text-base font-mono font-bold text-amber-300">
                          {rev.starsOutTen.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-500">/ 10</span>
                      </div>
                      <div className="text-[10px] uppercase font-mono font-bold mt-0.5 opacity-80">
                        {rev.sentiment === 'positive' ? 'High Recommendation' : rev.sentiment === 'neutral' ? 'Cautious Approval' : 'Priced High'}
                      </div>
                    </div>
                  </div>

                  {/* Quote */}
                  <div className="relative pl-3 border-l-2 border-amber-500/40 text-xs text-slate-200 italic leading-relaxed">
                    "{rev.quote}"
                  </div>

                  {/* Verdict Tags */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/60 text-[11px] font-mono">
                    <div className="flex items-center gap-1.5 text-slate-300 truncate">
                      <Cpu className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="truncate">{rev.techVerdict}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-300 truncate">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{rev.priceVerdict}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Operational Infrastructure Summary */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-950 border border-indigo-700/60 flex items-center justify-center text-indigo-400 shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <span className="text-slate-400">Monthly Operational Maintenance:</span>{' '}
                <strong className="text-rose-400 font-bold">${product.monthlyServerCost.toLocaleString()}/mo</strong>
                <span className="text-slate-500 ml-2">(Includes GPU inference cluster, API gateway & cache)</span>
              </div>
            </div>

            <div className="text-right tabular-nums">
              <span className="text-slate-400">Starting Retail Price:</span>{' '}
              {product.monetizationChannel !== 'enterprise_licensing' && (
                <>
                  <strong className="text-emerald-400 font-bold">${product.monthlySubscriptionPrice}/user/mo</strong> ·{' '}
                  <strong className="text-cyan-400 font-bold">${product.apiPricePerMillionTokens}/M tokens</strong>
                </>
              )}
              {(product.monetizationChannel === 'enterprise_licensing' || product.monetizationChannel === 'hybrid') && (
                <>
                  {product.monetizationChannel === 'hybrid' && ' · '}
                  <strong className="text-amber-300 font-bold">
                    ${(product.enterprisePriceMonthly || 12000).toLocaleString()}/org/mo B2B
                  </strong>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-4 py-3.5 sm:px-8 sm:py-5 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <div className="text-[11px] sm:text-xs text-slate-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Launch verified. Customer adoption and organic conversions now active.</span>
          </div>

          <button
            onClick={() => {
              soundManager.playSuccess();
              onConfirmLaunch();
            }}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-amber-500/25 cursor-pointer transition-all hover:scale-[1.02] shrink-0 min-h-[44px]"
          >
            <span>Deploy to Global Market</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
