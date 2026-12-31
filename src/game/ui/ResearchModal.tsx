import React, { useState } from 'react';
import { GameState, ResearchExperiment, ResearchNode } from '../simulation/types';
import { RESEARCH_TREE } from '../simulation/constants';
import { soundManager } from '../sound/audio';
import { ResearchArchitectureVisual } from './ResearchVisuals';
import { BreakthroughExperimentPanel } from './BreakthroughExperimentPanel';
import researchSceneArt from '../../assets/images/research_lab_iso_1794389313093.jpg';
import {
  X,
  FlaskConical,
  CheckCircle2,
  Lock,
  Clock,
  Sparkles,
  ArrowRight,
  Lightbulb,
  BookOpen,
} from 'lucide-react';

interface ResearchModalProps {
  gameState: GameState;
  onClose: () => void;
  onStartResearch: (node: ResearchNode) => void;
  onRunExperiment?: (exp: ResearchExperiment) => void;
  onKeepExperiment?: (exp: ResearchExperiment) => void;
  onDiscardExperiment?: () => void;
}

export const ResearchModal: React.FC<ResearchModalProps> = ({
  gameState,
  onClose,
  onStartResearch,
  onRunExperiment,
  onKeepExperiment,
  onDiscardExperiment,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedNode, setSelectedNode] = useState<ResearchNode | null>(
    RESEARCH_TREE[0] || null
  );

  const categories = [
    { id: 'all', label: 'All Technologies' },
    { id: 'fundamentals', label: 'Fundamentals' },
    { id: 'models', label: 'Architectures' },
    { id: 'training', label: 'Training Tech' },
    { id: 'finetuning', label: 'Fine-Tuning' },
    { id: 'multimodal', label: 'Multimodal' },
    { id: 'agents', label: 'Agents & Reasoning' },
    { id: 'safety', label: 'Safety & Alignment' },
  ];

  const filteredTree = RESEARCH_TREE.filter(
    (n) => selectedCategory === 'all' || n.category === selectedCategory
  );

  const isUnlocked = (id: string) => gameState.unlockedResearchIds.includes(id);

  const canResearch = (node: ResearchNode) => {
    if (isUnlocked(node.id)) return false;
    if (gameState.activeResearch) return false;
    if (!gameState.infiniteCash && gameState.cash < node.cost) return false;
    // Check prerequisites
    for (const prereqId of node.prerequisites) {
      if (!gameState.unlockedResearchIds.includes(prereqId)) return false;
    }
    return true;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-1.5 sm:p-4">
      <div className="relative w-full max-w-5xl h-[94dvh] sm:h-[85vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="relative h-16 sm:h-20 px-4 sm:px-6 border-b border-slate-800 flex items-center justify-between overflow-hidden shrink-0">
          <img
            src={researchSceneArt}
            alt="AI research laboratory workspace"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/95 via-[#060912]/80 to-[#060912]/60" />
          <div className="relative flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-purple-600/35 border border-purple-400/50 flex items-center justify-center text-purple-300 shrink-0 backdrop-blur-sm">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight truncate drop-shadow">
                AI Research Laboratory
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-200/90 truncate hidden sm:block drop-shadow">
                Unlock foundational breakthroughs, scaling laws, MoE architectures, and multimodal capabilities
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close Research Lab"
            className="relative z-10 p-2 rounded-lg bg-black/45 hover:bg-black/70 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Research Progress Banner */}
        {gameState.activeResearch && (
          <div className="px-4 sm:px-6 py-2.5 bg-purple-950/80 border-b border-purple-700/60 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            {(() => {
              const currentItem = RESEARCH_TREE.find(
                (r) => r.id === gameState.activeResearch?.researchId
              );
              const safeTotal = Math.max(1, gameState.activeResearch.totalDays || 1);
              const pct = Math.min(
                100,
                Math.max(0, Math.round(((safeTotal - gameState.activeResearch.daysRemaining) / safeTotal) * 100))
              );
              return (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="w-4 h-4 text-purple-300 shrink-0" />
                    <span className="font-semibold text-purple-200 truncate">
                      {currentItem?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-purple-300">
                      {gameState.activeResearch.daysRemaining}d left
                    </span>
                    <div className="w-24 sm:w-32 bg-slate-900 rounded-full h-2 overflow-hidden border border-purple-500/50">
                      <div
                        className="bg-purple-400 h-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* Main Body: Category filter + Node grid + Detail panel (stacks cleanly on mobile) */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Category navigation */}
          <div className="flex lg:flex-col gap-1.5 lg:gap-1 p-2.5 sm:p-3 lg:w-52 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/50 shrink-0 overflow-x-auto lg:overflow-y-auto no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedCategory(cat.id);
                }}
                className={`whitespace-nowrap lg:w-full text-left px-3 py-1.5 lg:py-2 rounded-xl text-[11px] lg:text-xs font-medium transition-all cursor-pointer shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Middle: Research Nodes Cards + Breakthrough Experiments */}
          <div className="lg:flex-1 lg:overflow-y-auto p-3 sm:p-4 space-y-4">
            {onRunExperiment && onKeepExperiment && onDiscardExperiment && (
              <BreakthroughExperimentPanel
                gameState={gameState}
                onRunExperiment={onRunExperiment}
                onKeepExperiment={onKeepExperiment}
                onDiscardExperiment={onDiscardExperiment}
              />
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 content-start">
            {filteredTree.map((node) => {
              const unlocked = isUnlocked(node.id);
              const eligible = canResearch(node);
              const isSelected = selectedNode?.id === node.id;
              const isCurrent = gameState.activeResearch?.researchId === node.id;

              return (
                <div
                  key={node.id}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedNode(node);
                  }}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-purple-400 bg-purple-950/40 ring-1 ring-purple-400/50'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between mb-1.5">
                      <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                        {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        {!unlocked && !eligible && !isCurrent && (
                          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        {isCurrent && <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />}
                        <span>{node.name}</span>
                      </h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        {node.historicalYear}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                      {node.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-800/80 text-[10px] font-mono text-slate-400">
                    <span className="text-emerald-400 font-semibold">${node.cost.toLocaleString()}</span>
                    <span>⏱ {node.durationDays}d</span>
                    {unlocked ? (
                      <span className="text-emerald-400 font-bold uppercase">Researched</span>
                    ) : isCurrent ? (
                      <span className="text-amber-300 font-bold uppercase">Active</span>
                    ) : eligible ? (
                      <span className="text-cyan-400 font-bold uppercase">Available</span>
                    ) : (
                      <span className="text-slate-500 uppercase">Locked</span>
                    )}
                  </div>
                </div>
              );
            })}
            </div>
          </div>

          {/* Right/Bottom Column: Node Details & Start Action */}
          {selectedNode && (
            <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-800 p-4 sm:p-5 bg-slate-950/70 flex flex-col justify-between shrink-0 lg:overflow-y-auto">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-purple-900/60 text-purple-300 border border-purple-700/50">
                    {selectedNode.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Introduced ~{selectedNode.historicalYear}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-100 mb-1">{selectedNode.name}</h3>
                <div className="flex items-center gap-2 text-[10px] text-purple-300 font-mono mb-3">
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-purple-400" /> NeurIPS/ICML Milestone
                  </span>
                  <span>·</span>
                  <span>Impact Factor 9.8</span>
                </div>

                {/* Architecture Technical Visual Diagram */}
                <div className="mb-4">
                  <ResearchArchitectureVisual nodeId={selectedNode.id} category={selectedNode.category} />
                </div>

                <p className="text-xs text-slate-300 leading-relaxed mb-4">{selectedNode.description}</p>

                {/* Prerequisites list */}
                <div className="mb-4">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Prerequisites
                  </div>
                  {selectedNode.prerequisites.length === 0 ? (
                    <div className="text-xs text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> None (Foundational)
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {selectedNode.prerequisites.map((reqId) => {
                        const reqNode = RESEARCH_TREE.find((r) => r.id === reqId);
                        const met = isUnlocked(reqId);
                        return (
                          <div
                            key={reqId}
                            className={`text-xs flex items-center gap-1.5 ${
                              met ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {met ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                            <span>{reqNode?.name || reqId}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Financial and time budget */}
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs font-mono mb-4">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Research Grant:</span>
                    <span className="font-bold text-emerald-400">
                      ${selectedNode.cost.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Lab Duration:</span>
                    <span className="text-slate-200">{selectedNode.durationDays} calendar days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Available Cash:</span>
                    <span className={gameState.infiniteCash || gameState.cash >= selectedNode.cost ? 'text-slate-200' : 'text-rose-400'}>
                      {gameState.infiniteCash ? '$∞' : `$${gameState.cash.toLocaleString()}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div>
                {isUnlocked(selectedNode.id) ? (
                  <div className="w-full py-2.5 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Researched & Deployed
                  </div>
                ) : gameState.activeResearch?.researchId === selectedNode.id ? (
                  <div className="w-full py-2.5 rounded-xl bg-amber-950 border border-amber-500/50 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5">
                    <Clock className="w-4 h-4 animate-spin" /> In Progress in Lab
                  </div>
                ) : (
                  <button
                    disabled={!canResearch(selectedNode)}
                    onClick={() => {
                      soundManager.playCoin();
                      onStartResearch(selectedNode);
                    }}
                    className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                      canResearch(selectedNode)
                        ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/30 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    <Lightbulb className="w-4 h-4" />
                    <span>Start Research (${selectedNode.cost.toLocaleString()})</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
