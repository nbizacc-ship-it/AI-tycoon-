import React, { useEffect, useState } from 'react';
import { CameraPresetId, CrabCamRecording, GameState } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface CrabCamStudioPanelProps {
  gameState: GameState;
  crabSrc: string;
  onPublishRecording: (recording: CrabCamRecording, title: string, caption: string, cameraPreset: CameraPresetId) => void;
  onUpdateTrim: (recordingId: string, trimStart: number, trimEnd: number) => void;
  onDeleteRecording: (recordingId: string) => void;
  onOpenClawFeed?: () => void;
}

const CAMERA_PRESETS: { id: CameraPresetId; label: string }[] = [
  { id: 'follow', label: 'Follow Mascot' },
  { id: 'wide', label: 'Wide Scene' },
  { id: 'over_shoulder', label: 'Over Shoulder' },
  { id: 'equipment', label: 'Rack Close-Up' },
  { id: 'reveal', label: 'Result Reveal' },
];

export const CrabCamStudioPanel: React.FC<CrabCamStudioPanelProps> = ({
  gameState,
  crabSrc,
  onPublishRecording,
  onUpdateTrim,
  onDeleteRecording,
  onOpenClawFeed,
}) => {
  const recordings = gameState.crabCamRecordings || [];
  const [selectedId, setSelectedId] = useState<string>(recordings[0]?.id || '');
  const selected = recordings.find((r) => r.id === selectedId) || recordings[0];
  const [title, setTitle] = useState<string>(selected?.title || '');
  const [caption, setCaption] = useState<string>(selected?.caption || '');
  const [camera, setCamera] = useState<CameraPresetId>(selected?.cameraPreset || 'follow');
  const [playIdx, setPlayIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (selected) {
      setTitle(selected.title);
      setCaption(selected.caption);
      setCamera(selected.cameraPreset);
      setPlayIdx(selected.trimStart);
      setIsPlaying(false);
    }
  }, [selected?.id]);

  useEffect(() => {
    if (!isPlaying || !selected) return;
    const timer = window.setInterval(() => {
      setPlayIdx((cur) => {
        if (cur >= selected.trimEnd) {
          setIsPlaying(false);
          return selected.trimStart;
        }
        return cur + 1;
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [isPlaying, selected]);

  const rewardedIds = new Set(gameState.rewardedClawFeedSourceIds || []);

  if (recordings.length === 0) {
    return (
      <div className="obsidian-card rounded-2xl p-6 text-center space-y-3">
        <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-violet-300">
          CrabCam Deterministic Replay Studio
        </div>
        <h3 className="text-sm font-bold text-white">No Captured Activity Runs Yet</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Every recording is built strictly from real in-game event logs—never fabricated video. Finish an Autopilot job, Crab Field Op, Arena duel, or Keynote Demo and click &ldquo;Send Replay to CrabCam&rdquo;.
        </p>
        {onOpenClawFeed && (
          <button
            type="button"
            onClick={onOpenClawFeed}
            className="min-h-[38px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.15] text-xs font-semibold text-white cursor-pointer"
          >
            Browse ClawFeed →
          </button>
        )}
      </div>
    );
  }

  const currentEvt = selected.events[Math.min(Math.max(0, playIdx), selected.events.length - 1)];
  const alreadyRewarded = rewardedIds.has(selected.sourceActivityId);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Recording list */}
        <div className="obsidian-well rounded-2xl p-3 space-y-2 max-h-[340px] overflow-y-auto">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
            Source Captures ({recordings.length})
          </div>
          {recordings.map((rec) => {
            const active = rec.id === selected.id;
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setSelectedId(rec.id);
                }}
                className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-500/15 border-violet-400/50 text-white'
                    : 'bg-[#090d16] border-white/[0.06] text-slate-300 hover:border-white/[0.18]'
                }`}
              >
                <div className="text-xs font-bold truncate">{rec.title}</div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>{rec.sourceType.replace('_', ' ')}</span>
                  <span className={rec.succeeded ? 'text-emerald-300' : 'text-amber-300'}>
                    {rec.succeeded ? 'PASS' : 'MISS'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Replay viewer & editor */}
        <div className="lg:col-span-2 obsidian-card rounded-2xl p-4 space-y-3 border border-violet-400/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-violet-300">
                Authentic Replay Viewer · Checksum #{selected.checksum.slice(0, 8)}
              </div>
              <h3 className="text-sm font-bold text-white">{selected.title}</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400 bg-[#090d16] px-2 py-0.5 rounded border border-white/[0.08]">
              Native replay (no synthetic video export)
            </span>
          </div>

          {/* Deterministic Stage Preview */}
          <div className="rounded-xl bg-[#070a12] border border-white/[0.1] p-4 flex flex-col sm:flex-row items-center gap-4">
            <div
              className={`w-20 h-20 rounded-xl border border-white/[0.12] bg-gradient-to-br from-slate-900 to-[#06080f] flex items-center justify-center shrink-0 transition-transform duration-300 ${
                camera === 'equipment' ? 'scale-110' : camera === 'wide' ? 'scale-90' : 'scale-100'
              }`}
            >
              <img
                src={crabSrc}
                alt="Recorded Crab Action"
                className="w-12 h-12 object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
            <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
              <div className="text-[10px] font-mono uppercase text-cyan-300">
                Preset: {camera.replace('_', ' ')} · Event {playIdx + 1}/{selected.events.length} · {currentEvt?.kind}
              </div>
              <div className="text-sm font-bold text-white">{currentEvt?.label}</div>
              <p className="text-xs text-slate-300">{currentEvt?.detail}</p>
            </div>
          </div>

          {/* Trim & playback controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                if (!isPlaying && playIdx >= selected.trimEnd) setPlayIdx(selected.trimStart);
                setIsPlaying((p) => !p);
              }}
              className="min-h-[34px] px-3.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {isPlaying ? 'Pause Replay' : 'Play Replay'}
            </button>
            <div className="flex flex-wrap gap-1">
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCamera(p.id)}
                  className={`min-h-[30px] px-2 rounded-lg text-[10px] font-mono border cursor-pointer whitespace-nowrap ${
                    camera === p.id
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                      : 'bg-[#090d16] border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[11px] font-mono text-slate-300">
            <label className="space-y-1">
              <span>Trim Start (Event #{selected.trimStart + 1})</span>
              <input
                type="range"
                min={0}
                max={Math.max(0, selected.events.length - 1)}
                value={selected.trimStart}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  onUpdateTrim(selected.id, s, Math.max(s, selected.trimEnd));
                  setPlayIdx(s);
                }}
                className="w-full accent-violet-400"
              />
            </label>
            <label className="space-y-1">
              <span>Trim End (Event #{selected.trimEnd + 1})</span>
              <input
                type="range"
                min={selected.trimStart}
                max={Math.max(0, selected.events.length - 1)}
                value={selected.trimEnd}
                onChange={(e) => onUpdateTrim(selected.id, selected.trimStart, Number(e.target.value))}
                className="w-full accent-violet-400"
              />
            </label>
          </div>

          {/* Caption & Publish */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Clip Title</span>
              <input
                type="text"
                maxLength={72}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 rounded-lg bg-[#090d16] border border-white/[0.12] px-2.5 text-xs text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Caption for ClawFeed</span>
              <input
                type="text"
                maxLength={140}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full h-9 rounded-lg bg-[#090d16] border border-white/[0.12] px-2.5 text-xs text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[10px] font-mono text-slate-400">
              {alreadyRewarded
                ? 'Source already rewarded — reposting earns 0 extra brand/leads.'
                : 'First post from this source earns bounded brand & qualified leads.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDeleteRecording(selected.id)}
                className="min-h-[34px] px-3 rounded-lg bg-rose-500/10 border border-rose-400/30 text-rose-200 text-[11px] cursor-pointer whitespace-nowrap"
              >
                Delete Clip
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  soundManager.playClick();
                  onPublishRecording(selected, title, caption, camera);
                }}
                className="min-h-[34px] px-4 rounded-lg bg-white hover:bg-slate-200 text-[#08090d] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Publish to ClawFeed
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
