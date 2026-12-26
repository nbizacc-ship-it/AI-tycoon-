import React, { useState } from 'react';
import { GameState, ResearchNode } from '../simulation/types';
import { RESEARCH_TREE } from '../simulation/constants';
import { soundManager } from '../sound/audio';
import { ResearchArchitectureVisual } from './ResearchVisuals';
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
}

export const ResearchModal: React.FC<ResearchModalProps> = ({
  gameState,
  onClose,
  onStartResearch,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="relative w-full max-w-5xl h-[85vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="h-16 px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 tracking-tight">AI Research Laboratory</h2>
              <p className="text-xs text-slate-400">
                Unlock foundational breakthroughs, scaling laws, MoE architectures, and multimodal capabilities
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

        {/* Active Research Progress Banner */}
        {gameState.activeResearch && (
          <div className="px-6 py-3 bg-purple-950/80 border-b border-purple-700/60 flex items-center justify-between text-xs">
            {(() => {
              const currentItem = RESEARCH_TREE.find(
                (r) => r.id === gameState.activeResearch?.researchId
              );
              return (
                <>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-purple-300 animate-spin" />
                    <span className="font-semibold text-purple-200">
                      Currently Researching: {currentItem?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-purple-300">
                      {gameState.activeResearch.daysRemaining} days remaining (of {gameState.activeResearch.totalDays}d)
                    </span>
                    <div className="w-32 bg-slate-900 rounded-full h-2 overflow-hidden border border-purple-500/50">
                      <div
                        className="bg-purple-400 h-full transition-all duration-300"
                        style={{
                          width: `${Math.round(
                            ((gameState.activeResearch.totalDays - gameState.activeResearch.daysRemaining) /
                              gameState.activeResearch.totalDays) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* Main Body: Category filter + Node grid + Detail panel */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Column: Category navigation */}
          <div className="w-52 border-r border-slate-800 p-3 space-y-1 bg-slate-950/40 shrink-0 overflow-y-auto">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedCategory(cat.id);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Middle: Research Nodes Cards */}
          <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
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

          {/* Right Column: Node Details & Start Action */}
          {selectedNode && (
            <div className="w-80 border-l border-slate-800 p-5 bg-slate-950/60 flex flex-col justify-between shrink-0 overflow-y-auto">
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
