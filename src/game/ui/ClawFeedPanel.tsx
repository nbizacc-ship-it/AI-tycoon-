import React from 'react';
import { ClawFeedPost, GameState } from '../simulation/types';
import { INITIAL_CLAWFEED_POSTS } from '../simulation/extendedFeatures';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import crabOpsArt from '../../assets/images/crab_field_ops_scene_1798358824829.jpg';
import hackathonHallArt from '../../assets/images/hackathon_hall_scene_1798363721273.jpg';
import keynoteScene from '../../assets/images/keynote_stage_scene_1798358824854.jpg';
import blackoutScene from '../../assets/images/blackout_datacenter_scene_1798358824178.jpg';
import researchScene from '../../assets/images/research_lab_scene_1798358824893.jpg';
import officeChaosArt from '../../assets/images/office_chaos_vignette_1798363729586.jpg';

interface ClawFeedPanelProps {
  gameState: GameState;
  onClaimCommentOpportunity?: (postId: string, commentId: string, kind: 'demo_request' | 'benchmark_challenge') => void;
  onOpenCrabCam?: () => void;
}

export const ClawFeedPanel: React.FC<ClawFeedPanelProps> = ({
  gameState,
  onClaimCommentOpportunity,
  onOpenCrabCam,
}) => {
  const posts: ClawFeedPost[] = [
    ...(gameState.clawFeedPosts || []),
    ...INITIAL_CLAWFEED_POSTS,
  ];

  const categoryLabel = (c: ClawFeedPost['category']) => c.replace(/_/g, ' ').toUpperCase();
  const categoryArt = (c: ClawFeedPost['category']) => {
    switch (c) {
      case 'mission_accomplished':
        return crabOpsArt;
      case 'sandbox_escape':
      case 'crab_at_work':
        return researchScene;
      case 'oops':
        return blackoutScene;
      case 'model_showdown':
        return keynoteScene;
      case 'office_life':
        return officeChaosArt;
      default:
        return hackathonHallArt;
    }
  };

  return (
    <div className="space-y-3">
      <div className="obsidian-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border border-violet-400/20">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-violet-300">
            ClawFeed · Fictional AI Mascot Network
          </div>
          <h3 className="text-sm font-bold text-white">Verified Clips &amp; Community Reactions</h3>
          <p className="text-[11px] text-slate-400">
            Views &amp; likes are social metrics—not direct cash. One source activity earns rewards once.
          </p>
        </div>
        {onOpenCrabCam && (
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenCrabCam();
            }}
            className="min-h-[36px] px-3.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Open CrabCam Studio
          </button>
        )}
      </div>

      {posts.map((post) => (
        <article
          key={post.id}
          className={`rounded-2xl p-4 border space-y-3 ${
            post.isPlayer
              ? 'obsidian-card border-cyan-400/30'
              : 'bg-[#090d16] border-white/[0.08]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {post.isPlayer ? (
                <img
                  src="/assets/aistudio/images_e995c459.jpeg"
                  alt="Player crab mascot"
                  className="w-9 h-9 rounded-xl border border-cyan-400/35 object-cover shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-slate-800 border border-white/[0.1] flex items-center justify-center font-mono font-bold text-xs text-cyan-200 shrink-0">
                  {post.author.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white">{post.author}</span>
                  <span className="text-[10px] font-mono text-slate-400">{post.handle}</span>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/[0.06] text-violet-200 border border-white/[0.08]">
                    {categoryLabel(post.category)}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  {post.postedDate.month}/{post.postedDate.day}/{post.postedDate.year} · Checksum #{post.checksum.slice(0, 8)} · {post.durationSec}s · {post.cameraPreset.replace('_', ' ')}
                </div>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-400/25 text-emerald-200">
              {post.outcomeLabel}
            </span>
          </div>

          <div className="relative h-32 sm:h-36 rounded-xl overflow-hidden border border-white/[0.08]">
            <img
              src={categoryArt(post.category)}
              alt={`${post.title} visual scene`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070a12]/90 via-[#070a12]/25 to-transparent" />
            <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-200">
              <span className="truncate">{categoryLabel(post.category)}</span>
              <span className="shrink-0">Replay #{post.checksum.slice(0, 8)}</span>
            </div>
          </div>

          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white">{post.title}</h4>
            <p className="text-xs text-slate-200 leading-relaxed">{post.caption}</p>
          </div>

          {/* Analytics strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono">
            <div className="rounded-lg bg-[#070a12] border border-white/[0.06] py-1.5 px-2">
              <div className="text-[9px] uppercase text-slate-500">Views</div>
              <div className="text-xs font-bold text-white">{post.views.toLocaleString()}</div>
            </div>
            <div className="rounded-lg bg-[#070a12] border border-white/[0.06] py-1.5 px-2">
              <div className="text-[9px] uppercase text-slate-500">Likes</div>
              <div className="text-xs font-bold text-rose-300">{post.likes.toLocaleString()}</div>
            </div>
            <div className="rounded-lg bg-[#070a12] border border-white/[0.06] py-1.5 px-2">
              <div className="text-[9px] uppercase text-slate-500">Watch-Through</div>
              <div className="text-xs font-bold text-cyan-300">{post.watchThroughPct}%</div>
            </div>
            <div className="rounded-lg bg-[#070a12] border border-white/[0.06] py-1.5 px-2">
              <div className="text-[9px] uppercase text-slate-500">Brand</div>
              <div className="text-xs font-bold text-emerald-300">+{post.brandDelta}%</div>
            </div>
            <div className="rounded-lg bg-[#070a12] border border-white/[0.06] py-1.5 px-2 col-span-2 sm:col-span-1">
              <div className="text-[9px] uppercase text-slate-500">Leads</div>
              <div className="text-xs font-bold text-amber-300">+{post.leadsGenerated}</div>
            </div>
          </div>

          {/* Comments & actionable opportunity cards */}
          {post.comments.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-white/[0.06]">
              {post.comments.map((c) => (
                <div key={c.id} className="rounded-lg bg-[#070a12]/80 border border-white/[0.05] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-200">
                      {c.author} <span className="font-mono text-[10px] text-slate-500">{c.handle} · {c.role}</span>
                    </div>
                    <p className="text-[11px] text-slate-300">{c.text}</p>
                  </div>
                  {c.opportunityType && c.opportunityType !== 'none' && onClaimCommentOpportunity && (() => {
                    const oppType = c.opportunityType;
                    return (
                    <button
                      type="button"
                      disabled={!!c.opportunityClaimed}
                      onClick={() => {
                        triggerHaptic('light');
                        soundManager.playClick();
                        onClaimCommentOpportunity(post.id, c.id, oppType);
                      }}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-mono font-semibold border whitespace-nowrap ${
                        c.opportunityClaimed
                          ? 'bg-white/[0.03] border-white/[0.06] text-slate-500 cursor-not-allowed'
                          : 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 cursor-pointer'
                      }`}
                    >
                      {c.opportunityClaimed
                        ? 'Action Logged'
                        : oppType === 'demo_request'
                        ? 'Queue Demo Lead'
                        : 'Accept Challenge'}
                    </button>
                    );
                  })()}
                </div>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
};
