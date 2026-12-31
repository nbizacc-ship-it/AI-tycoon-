import React, { useState } from 'react';
import { GameState } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { X, Newspaper, Heart } from 'lucide-react';
import { ClawFeedPanel } from './ClawFeedPanel';
import industryEventsArt from '../../assets/images/industry_events_scene_1798358826119.jpg';

interface NewsFeedModalProps {
  gameState: GameState;
  initialTab?: 'wire' | 'clawfeed';
  onClaimCommentOpportunity?: (postId: string, commentId: string, kind: 'demo_request' | 'benchmark_challenge') => void;
  onOpenCrabCam?: () => void;
  onClose: () => void;
}

export const NewsFeedModal: React.FC<NewsFeedModalProps> = ({
  gameState,
  initialTab = 'wire',
  onClaimCommentOpportunity,
  onOpenCrabCam,
  onClose,
}) => {
  const [tab, setTab] = useState<'wire' | 'clawfeed'>(initialTab);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="relative w-full max-w-3xl h-[92dvh] sm:h-[80vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="relative px-4 py-3 sm:h-20 sm:px-6 border-b border-slate-800 flex items-center justify-between gap-2 overflow-hidden shrink-0">
          <img
            src={industryEventsArt}
            alt="Global AI industry press wire and briefing center"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/95 via-[#060912]/80 to-[#060912]/60" />
          <div className="relative flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-teal-600/35 border border-teal-400/50 flex items-center justify-center text-teal-300 shrink-0 backdrop-blur-sm">
              <Newspaper className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight truncate drop-shadow">AI Industry Wire & DevPulse</h2>
              <p className="text-[11px] sm:text-xs text-slate-200/90 truncate drop-shadow">
                Live industry news, breakthroughs, and rival updates
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close News Feed"
            className="relative z-10 p-2 rounded-lg bg-black/45 hover:bg-black/70 border border-white/15 text-slate-200 hover:text-white transition-colors shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hub Switcher */}
        <div className="px-4 py-2 border-b border-slate-800 bg-slate-950/80 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setTab('wire');
            }}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
              tab === 'wire'
                ? 'bg-teal-500/20 border-teal-400/50 text-teal-100'
                : 'border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Wire &amp; World Events
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setTab('clawfeed');
            }}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
              tab === 'clawfeed'
                ? 'bg-violet-500/20 border-violet-400/50 text-violet-100'
                : 'border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            ClawFeed ({(gameState.clawFeedPosts || []).length + 1})
          </button>
        </div>

        {/* Feed List & Dynamic Industry Event History */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3">
          {tab === 'clawfeed' ? (
            <ClawFeedPanel
              gameState={gameState}
              onClaimCommentOpportunity={onClaimCommentOpportunity}
              onOpenCrabCam={onOpenCrabCam}
            />
          ) : (
            <>
          {(gameState.officeChaosHistory || []).length > 0 && (
            <div className="obsidian-card rounded-2xl p-4 space-y-2 border border-amber-400/20 mb-2">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                Office Chaos · Recent Studio Moments ({gameState.officeChaosHistory!.length})
              </div>
              {gameState.officeChaosHistory!.slice(0, 4).map((c) => (
                <div key={c.id} className="rounded-xl px-3 py-2 bg-[#090d16] border border-white/[0.06] flex flex-wrap justify-between gap-1 text-[11px]">
                  <span className="text-white font-semibold">{c.title}</span>
                  <span className="text-slate-400">{c.choiceLabel} · {c.outcomeSummary}</span>
                </div>
              ))}
            </div>
          )}
          {(gameState.industryEventHistory || []).length > 0 && (
            <div className="obsidian-card rounded-2xl p-4 space-y-2.5 border border-cyan-400/20 mb-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">
                  World Event Center · Resolved Decisions
                </h3>
                <span className="text-[10px] font-mono text-slate-400">
                  {gameState.industryEventHistory!.length} archived
                </span>
              </div>
              <div className="space-y-2">
                {gameState.industryEventHistory!.slice(0, 8).map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl p-3 bg-[#090d16] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{rec.title}</div>
                      <div className="text-[11px] text-slate-400">
                        Decision: <span className="text-slate-200">{rec.choiceLabel}</span>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-cyan-300 shrink-0 text-right">
                      <div>{rec.outcomeSummary}</div>
                      <div className="text-slate-500">
                        {rec.date.month}/{rec.date.day}/{rec.date.year}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {gameState.socialFeed.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition-all space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-slate-300">
                    {item.author.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{item.author}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{item.handle}</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-500">
                  {item.date.month}/{item.date.day}/{item.date.year}
                </span>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">{item.content}</p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-[10px] text-slate-500 font-mono">
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-400 uppercase font-semibold">
                  #{item.tag}
                </span>
                <span className="flex items-center gap-1 text-slate-400">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" />
                  <span>{item.likes.toLocaleString()}</span>
                </span>
              </div>
            </div>
          ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
