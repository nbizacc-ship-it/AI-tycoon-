import React from 'react';

interface ResearchVisualProps {
  nodeId: string;
  category: string;
}

export const ResearchArchitectureVisual: React.FC<ResearchVisualProps> = ({
  nodeId,
  category,
}) => {
  // 1. Transformer / Attention
  if (nodeId.includes('transformer') || nodeId.includes('attention')) {
    return (
      <div className="w-full bg-slate-950 p-3 rounded-xl border border-purple-500/40 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-purple-300">
          <span>Scaled Dot-Product Attention</span>
          <span className="text-slate-400">Softmax(QKᵀ / √dₖ)V</span>
        </div>
        <svg viewBox="0 0 280 100" className="w-full h-24 bg-slate-900 rounded-lg">
          {/* Query, Key, Value blocks */}
          <rect x="20" y="15" width="40" height="20" rx="3" fill="#3b82f6" />
          <text x="33" y="29" fill="#fff" fontSize="9" fontFamily="monospace">Q</text>
          <rect x="70" y="15" width="40" height="20" rx="3" fill="#8b5cf6" />
          <text x="83" y="29" fill="#fff" fontSize="9" fontFamily="monospace">K</text>
          <rect x="120" y="15" width="40" height="20" rx="3" fill="#ec4899" />
          <text x="133" y="29" fill="#fff" fontSize="9" fontFamily="monospace">V</text>

          {/* MatMul Q x K^T */}
          <circle cx="55" cy="55" r="9" fill="#1e293b" stroke="#a855f7" strokeWidth="1.5" />
          <text x="50" y="58" fill="#e9d5ff" fontSize="11" fontFamily="monospace">×</text>
          <line x1="40" y1="35" x2="50" y2="46" stroke="#3b82f6" strokeWidth="1.5" />
          <line x1="90" y1="35" x2="60" y2="46" stroke="#8b5cf6" strokeWidth="1.5" />

          {/* Scale & Mask */}
          <rect x="78" y="47" width="50" height="16" rx="2" fill="#0f172a" stroke="#64748b" />
          <text x="82" y="59" fill="#cbd5e1" fontSize="8" fontFamily="monospace">Scale/Mask</text>
          <line x1="64" y1="55" x2="78" y2="55" stroke="#a855f7" strokeWidth="1.5" />

          {/* Softmax */}
          <rect x="140" y="47" width="46" height="16" rx="2" fill="#a855f7" />
          <text x="146" y="59" fill="#fff" fontSize="8" fontFamily="monospace">Softmax</text>
          <line x1="128" y1="55" x2="140" y2="55" stroke="#a855f7" strokeWidth="1.5" />

          {/* Matmul with V */}
          <circle cx="205" cy="55" r="9" fill="#1e293b" stroke="#ec4899" strokeWidth="1.5" />
          <text x="200" y="58" fill="#fbcfe8" fontSize="11" fontFamily="monospace">×</text>
          <line x1="186" y1="55" x2="196" y2="55" stroke="#a855f7" strokeWidth="1.5" />
          <line x1="140" y1="35" x2="200" y2="48" stroke="#ec4899" strokeWidth="1.5" />

          {/* Output projection */}
          <line x1="214" y1="55" x2="235" y2="55" stroke="#10b981" strokeWidth="2" />
          <rect x="235" y="46" width="35" height="18" rx="3" fill="#10b981" />
          <text x="240" y="59" fill="#fff" fontSize="8" fontFamily="monospace">Out</text>
        </svg>
      </div>
    );
  }

  // 2. Mixture of Experts (MoE)
  if (nodeId.includes('moe')) {
    return (
      <div className="w-full bg-slate-950 p-3 rounded-xl border border-indigo-500/40 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-indigo-300">
          <span>Sparse MoE Routing</span>
          <span className="text-slate-400">Top-2 Softmax Gating</span>
        </div>
        <svg viewBox="0 0 280 100" className="w-full h-24 bg-slate-900 rounded-lg">
          {/* Input token */}
          <rect x="15" y="40" width="45" height="20" rx="3" fill="#6366f1" />
          <text x="22" y="53" fill="#fff" fontSize="9" fontFamily="monospace">Token x</text>

          {/* Router */}
          <polygon points="75,25 110,40 110,60 75,75" fill="#1e1b4b" stroke="#818cf8" strokeWidth="1.5" />
          <text x="80" y="53" fill="#a5b4fc" fontSize="8" fontFamily="monospace">Router</text>
          <line x1="60" y1="50" x2="75" y2="50" stroke="#818cf8" strokeWidth="1.5" />

          {/* Experts 1, 2, 3, 4 */}
          <rect x="140" y="10" width="55" height="16" rx="2" fill="#10b981" />
          <text x="145" y="22" fill="#fff" fontSize="8" fontFamily="monospace">Expert 1 (Active)</text>

          <rect x="140" y="32" width="55" height="16" rx="2" fill="#334155" />
          <text x="145" y="44" fill="#94a3b8" fontSize="8" fontFamily="monospace">Expert 2 (Idle)</text>

          <rect x="140" y="54" width="55" height="16" rx="2" fill="#10b981" />
          <text x="145" y="66" fill="#fff" fontSize="8" fontFamily="monospace">Expert 3 (Active)</text>

          <rect x="140" y="76" width="55" height="16" rx="2" fill="#334155" />
          <text x="145" y="88" fill="#94a3b8" fontSize="8" fontFamily="monospace">Expert 4 (Idle)</text>

          {/* Dynamic route lines */}
          <line x1="110" y1="45" x2="140" y2="18" stroke="#10b981" strokeWidth="1.5" />
          <line x1="110" y1="55" x2="140" y2="62" stroke="#10b981" strokeWidth="1.5" />

          {/* Combine Add */}
          <circle cx="230" cy="50" r="10" fill="#1e293b" stroke="#6366f1" strokeWidth="1.5" />
          <text x="226" y="54" fill="#fff" fontSize="12" fontFamily="monospace">+</text>
          <line x1="195" y1="18" x2="225" y2="43" stroke="#10b981" strokeWidth="1.5" />
          <line x1="195" y1="62" x2="225" y2="55" stroke="#10b981" strokeWidth="1.5" />

          {/* Output */}
          <line x1="240" y1="50" x2="265" y2="50" stroke="#6366f1" strokeWidth="2" />
          <circle cx="265" cy="50" r="3" fill="#6366f1" />
        </svg>
      </div>
    );
  }

  // 3. FlashAttention / Training IO
  if (nodeId.includes('flash') || nodeId.includes('distributed') || nodeId.includes('fp8')) {
    return (
      <div className="w-full bg-slate-950 p-3 rounded-xl border border-cyan-500/40 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
          <span>IO-Aware Hardware Tiling</span>
          <span className="text-slate-400">SRAM vs High Bandwidth HBM</span>
        </div>
        <svg viewBox="0 0 280 100" className="w-full h-24 bg-slate-900 rounded-lg">
          {/* HBM Block */}
          <rect x="15" y="15" width="80" height="70" rx="3" fill="#0f172a" stroke="#ef4444" strokeWidth="1.5" />
          <text x="25" y="30" fill="#f87171" fontSize="9" fontFamily="monospace" fontWeight="bold">GPU HBM3e</text>
          <text x="25" y="45" fill="#94a3b8" fontSize="8" fontFamily="monospace">Capacity: 141 GB</text>
          <text x="25" y="60" fill="#94a3b8" fontSize="8" fontFamily="monospace">Latency: 400 cyc</text>
          <text x="25" y="75" fill="#f87171" fontSize="7" fontFamily="monospace">Bottleneck: Memory IO</text>

          {/* SRAM On-Chip Cache */}
          <rect x="160" y="15" width="105" height="70" rx="3" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
          <text x="170" y="30" fill="#34d399" fontSize="9" fontFamily="monospace" fontWeight="bold">Fast SRAM Tiles</text>
          <rect x="170" y="38" width="22" height="18" fill="#047857" rx="2" />
          <rect x="198" y="38" width="22" height="18" fill="#047857" rx="2" />
          <rect x="226" y="38" width="22" height="18" fill="#047857" rx="2" />
          <text x="170" y="72" fill="#a7f3d0" fontSize="8" fontFamily="monospace">Fused Kernel O(N)</text>

          {/* Bidirectional Tiling Stream */}
          <line x1="95" y1="50" x2="160" y2="50" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 2" />
          <polygon points="158,47 165,50 158,53" fill="#38bdf8" />
          <polygon points="98,47 92,50 98,53" fill="#38bdf8" />
          <text x="102" y="42" fill="#38bdf8" fontSize="8" fontFamily="monospace">Tiling</text>
        </svg>
      </div>
    );
  }

  // 4. RoPE / Positional
  if (nodeId.includes('rope')) {
    return (
      <div className="w-full bg-slate-950 p-3 rounded-xl border border-sky-500/40 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-sky-300">
          <span>Rotary Position Embedding</span>
          <span className="text-slate-400">Complex Vector Rotation</span>
        </div>
        <svg viewBox="0 0 280 100" className="w-full h-24 bg-slate-900 rounded-lg">
          <circle cx="70" cy="50" r="35" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="70" y1="10" x2="70" y2="90" stroke="#475569" strokeWidth="1" />
          <line x1="30" y1="50" x2="110" y2="50" stroke="#475569" strokeWidth="1" />

          {/* Vector 1 */}
          <line x1="70" y1="50" x2="95" y2="30" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="95" cy="30" r="3" fill="#38bdf8" />
          {/* Rotated Vector by m*theta */}
          <line x1="70" y1="50" x2="80" y2="18" stroke="#ec4899" strokeWidth="2" />
          <circle cx="80" cy="18" r="3" fill="#ec4899" />
          <path d="M 85,38 A 20 20 0 0 0 76,28" fill="none" stroke="#fbbf24" strokeWidth="1.5" />
          <text x="86" y="27" fill="#fbbf24" fontSize="8" fontFamily="monospace">mθ</text>

          {/* Equation on Right */}
          <rect x="130" y="25" width="135" height="50" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
          <text x="140" y="42" fill="#e2e8f0" fontSize="9" fontFamily="monospace">R_Θ,m · x_m</text>
          <text x="140" y="58" fill="#94a3b8" fontSize="8" fontFamily="monospace">Inner product decay</text>
        </svg>
      </div>
    );
  }

  // 5. Reasoning / Chain-of-Thought / RLHF
  if (nodeId.includes('reasoning') || nodeId.includes('rlhf') || nodeId.includes('agent')) {
    return (
      <div className="w-full bg-slate-950 p-3 rounded-xl border border-amber-500/40 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-amber-300">
          <span>Search & Policy Verification</span>
          <span className="text-slate-400">Tree of Thoughts (ToT)</span>
        </div>
        <svg viewBox="0 0 280 100" className="w-full h-24 bg-slate-900 rounded-lg">
          {/* Root thought node */}
          <circle cx="35" cy="50" r="10" fill="#6366f1" />
          <text x="31" y="54" fill="#fff" fontSize="9" fontFamily="monospace">P</text>

          {/* Branch 1 */}
          <circle cx="100" cy="25" r="9" fill="#10b981" />
          <text x="96" y="29" fill="#fff" fontSize="8" fontFamily="monospace">S1</text>
          <line x1="45" y1="46" x2="91" y2="28" stroke="#10b981" strokeWidth="1.5" />

          {/* Branch 2 (rejected) */}
          <circle cx="100" cy="75" r="9" fill="#ef4444" />
          <text x="96" y="79" fill="#fff" fontSize="8" fontFamily="monospace">S2</text>
          <line x1="45" y1="54" x2="91" y2="72" stroke="#ef4444" strokeWidth="1.5" />

          {/* Sub-branch 1a & 1b */}
          <circle cx="180" cy="18" r="8" fill="#10b981" />
          <text x="176" y="22" fill="#fff" fontSize="8" fontFamily="monospace">✓</text>
          <line x1="109" y1="24" x2="172" y2="19" stroke="#10b981" strokeWidth="1.5" />

          <circle cx="180" cy="45" r="8" fill="#f59e0b" />
          <text x="177" y="49" fill="#fff" fontSize="8" fontFamily="monospace">?</text>
          <line x1="109" y1="28" x2="172" y2="43" stroke="#f59e0b" strokeWidth="1.5" />

          {/* Verifier reward head */}
          <rect x="215" y="10" width="55" height="18" rx="3" fill="#047857" stroke="#34d399" />
          <text x="220" y="22" fill="#fff" fontSize="8" fontFamily="monospace">Reward: 0.98</text>
          <line x1="188" y1="18" x2="215" y2="18" stroke="#10b981" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  // Fallback: General Neural Network Stack
  return (
    <div className="w-full bg-slate-950 p-3 rounded-xl border border-slate-700 space-y-2">
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
        <span>Deep Neural Architecture</span>
        <span className="text-slate-400">Backprop & Autograd</span>
      </div>
      <svg viewBox="0 0 280 90" className="w-full h-20 bg-slate-900 rounded-lg">
        {/* Layer 1 Nodes */}
        <circle cx="30" cy="20" r="5" fill="#3b82f6" />
        <circle cx="30" cy="45" r="5" fill="#3b82f6" />
        <circle cx="30" cy="70" r="5" fill="#3b82f6" />

        {/* Layer 2 Nodes */}
        <circle cx="110" cy="15" r="5" fill="#8b5cf6" />
        <circle cx="110" cy="35" r="5" fill="#8b5cf6" />
        <circle cx="110" cy="55" r="5" fill="#8b5cf6" />
        <circle cx="110" cy="75" r="5" fill="#8b5cf6" />

        {/* Layer 3 Nodes */}
        <circle cx="190" cy="25" r="5" fill="#ec4899" />
        <circle cx="190" cy="45" r="5" fill="#ec4899" />
        <circle cx="190" cy="65" r="5" fill="#ec4899" />

        {/* Output Node */}
        <circle cx="250" cy="45" r="6" fill="#10b981" />

        {/* Synapse Lines */}
        <line x1="35" y1="20" x2="105" y2="15" stroke="#475569" strokeWidth="0.8" opacity="0.6" />
        <line x1="35" y1="20" x2="105" y2="35" stroke="#475569" strokeWidth="0.8" opacity="0.6" />
        <line x1="35" y1="45" x2="105" y2="55" stroke="#475569" strokeWidth="0.8" opacity="0.6" />
        <line x1="35" y1="70" x2="105" y2="75" stroke="#475569" strokeWidth="0.8" opacity="0.6" />

        <line x1="115" y1="35" x2="185" y2="25" stroke="#a855f7" strokeWidth="1" />
        <line x1="115" y1="55" x2="185" y2="45" stroke="#a855f7" strokeWidth="1" />
        <line x1="195" y1="45" x2="244" y2="45" stroke="#10b981" strokeWidth="1.5" />
      </svg>
    </div>
  );
};
