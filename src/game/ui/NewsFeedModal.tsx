import React from 'react';
import { GameState } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { X, Newspaper, Twitter, Heart, Sparkles } from 'lucide-react';

interface NewsFeedModalProps {
  gameState: GameState;
  onClose: () => void;
}

export const NewsFeedModal: React.FC<NewsFeedModalProps> = ({ gameState, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="relative w-full max-w-3xl h-[80vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="h-16 px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600/30 border border-teal-500/40 flex items-center justify-center text-teal-400">
              <Newspaper className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 tracking-tight">AI Industry Wire & DevPulse</h2>
              <p className="text-xs text-slate-400">
                Live simulated news feed, research breakthroughs, market analysis, and rival executive posts
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feed List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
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
        </div>
      </div>
    </div>
  );
};
