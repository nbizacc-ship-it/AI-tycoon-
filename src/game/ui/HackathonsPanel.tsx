import React, { useState } from 'react';
import { GameState, HackathonId, HackathonRecord } from '../simulation/types';
import { HACKATHON_CATALOG, runHackathonChallenge } from '../simulation/extendedFeatures';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import hackathonHallArt from '../../assets/images/hackathon_hall_scene_1798363721273.jpg';

interface HackathonsPanelProps {
  gameState: GameState;
  onCompleteHackathon: (record: HackathonRecord) => void;
}

export const HackathonsPanel: React.FC<HackathonsPanelProps> = ({ gameState, onCompleteHackathon }) => {
  const models = gameState.trainedModels;
  const [challengeId, setChallengeId] = useState<HackathonId>('fix_the_build');
  const [modelId, setModelId] = useState<string>(models[0]?.id || '');
  const [budget, setBudget] = useState<'lean' | 'balanced' | 'turbo'>('balanced');
  const [lastRecord, setLastRecord] = useState<HackathonRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const challenge = HACKATHON_CATALOG.find((c) => c.id === challengeId) || HACKATHON_CATALOG[0];
  const claimedSet = new Set(gameState.claimedHackathonIds || []);
  const history = gameState.hackathonRecords || [];

  const handleRun = () => {
    setErrorMsg('');
    const activeId = models.some((m) => m.id === modelId) ? modelId : models[0]?.id || '';
    const res = runHackathonChallenge(gameState, challengeId, activeId, budget);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    if (res.record) {
      triggerHaptic('medium');
      soundManager.playClick();
      setLastRecord(res.record);
      onCompleteHackathon(res.record);
    }
  };

  return (
    <div className="space-y-4">
      <div className="obsidian-card rounded-2xl overflow-hidden border border-amber-400/20">
        <div className="relative h-28 sm:h-32 overflow-hidden border-b border-white/[0.08]">
          <img
            src={hackathonHallArt}
            alt="Developers collaborating inside a late-night hackathon loft"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/70 to-[#090d16]/25" />
          <div className="relative h-full p-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300 drop-shadow">
                Community Hackathons · Weekend Build-Off
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white drop-shadow">
                Time-Boxed Model &amp; Agent Challenges
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-200/90 drop-shadow">
              Rivals are clearly marked simulated profiles
            </span>
          </div>
        </div>
        <div className="p-4 space-y-3">

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {HACKATHON_CATALOG.map((c) => {
            const active = c.id === challengeId;
            const claimed = claimedSet.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setChallengeId(c.id);
                  setErrorMsg('');
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 border-amber-400/50 text-white'
                    : 'bg-[#090d16] border-white/[0.08] text-slate-300 hover:border-white/[0.2]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{c.title}</span>
                  {claimed && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-200">
                      Claimed
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{c.brief}</p>
                <div className="text-[10px] font-mono text-amber-200/90 mt-1.5">
                  Gold {c.goldThreshold}+ · +{c.researchCredit} R&amp;D credit (once)
                  {c.maxParamsB ? ` · ≤${c.maxParamsB}B` : ''}
                </div>
              </button>
            );
          })}
        </div>

        {models.length === 0 ? (
          <div className="obsidian-well rounded-xl p-4 text-center text-xs text-slate-400">
            Train at least one model in Model Lab to enter hackathons.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 items-end">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Entry Model</span>
              <select
                value={models.some((m) => m.id === modelId) ? modelId : models[0]?.id || ''}
                onChange={(e) => {
                  setModelId(e.target.value);
                  setErrorMsg('');
                }}
                className="w-full h-9 rounded-lg bg-[#090d16] border border-white/[0.12] px-2.5 text-xs text-white"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.parametersBillion}B · {m.benchmarks.overallScore} pts)
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Token Budget</span>
              <div className="grid grid-cols-3 gap-1">
                {(['lean', 'balanced', 'turbo'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBudget(b)}
                    className={`h-9 rounded-lg text-[11px] font-mono capitalize border cursor-pointer ${
                      budget === b
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                        : 'bg-[#090d16] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleRun}
              className="h-9 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#08090d] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Run {challenge.title}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="text-[11px] font-mono text-rose-300 bg-rose-500/10 border border-rose-400/30 rounded-lg px-3 py-2">
            {errorMsg}
          </div>
        )}
        </div>
      </div>

      {/* Latest score breakdown */}
      {lastRecord && (
        <div className="obsidian-well rounded-2xl p-4 space-y-3 border border-emerald-400/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono uppercase text-emerald-300">
                Submission Verified · Rank #{lastRecord.rank} · Tier: {lastRecord.tier.toUpperCase()}
              </div>
              <h4 className="text-sm font-bold text-white">
                {lastRecord.title} — {lastRecord.modelName} ({lastRecord.breakdown.total}/100)
              </h4>
            </div>
            <span className="text-[11px] font-mono text-amber-200">
              {lastRecord.researchCreditAwarded > 0
                ? `+${lastRecord.researchCreditAwarded} R&D progress credited`
                : 'No duplicate reward claimed'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-center">
            {[
              ['Correctness', lastRecord.breakdown.correctness],
              ['Completion', lastRecord.breakdown.completion],
              ['Latency', lastRecord.breakdown.latency],
              ['Cost Eff.', lastRecord.breakdown.costEfficiency],
              ['Safety', lastRecord.breakdown.safety],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-lg bg-[#080b12] border border-white/[0.06] py-2">
                <div className="text-[9px] uppercase text-slate-500">{label}</div>
                <div className="text-sm font-bold text-white">{val}</div>
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-mono uppercase text-slate-400">Standings vs Simulated Rivals</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {lastRecord.rivals.map((r) => (
                <div key={r.labName} className="px-3 py-1.5 rounded-lg bg-[#080b12] border border-white/[0.06] flex items-center justify-between text-[11px]">
                  <span className="text-slate-300 truncate">{r.labName}</span>
                  <span className="font-mono font-bold text-slate-200">{r.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Archive */}
      {history.length > 0 && (
        <div className="obsidian-well rounded-2xl p-3 space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Personal Best &amp; Past Submissions ({history.length})
          </div>
          {history.slice(0, 6).map((h) => (
            <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] py-1 border-b last:border-b-0 border-white/[0.06]">
              <span className="text-slate-200">{h.title} · {h.modelName}</span>
              <span className="font-mono text-slate-400">
                {h.breakdown.total}/100 · Rank #{h.rank} · {h.tier.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
