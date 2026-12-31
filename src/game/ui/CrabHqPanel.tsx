import React from 'react';
import { CrabRoomThemeId, GameState } from '../simulation/types';
import {
  CRAB_COSMETICS,
  CRAB_ROOM_THEMES,
  getCrabMoodFromState,
  syncCrabHqUnlocks,
} from '../simulation/extendedFeatures';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import officeChaosArt from '../../assets/images/office_chaos_vignette_1798363729586.jpg';
import researchSceneArt from '../../assets/images/research_lab_scene_1798358824893.jpg';
import blackoutSceneArt from '../../assets/images/blackout_datacenter_scene_1798358824178.jpg';
import keynoteSceneArt from '../../assets/images/keynote_stage_scene_1798358824854.jpg';
import awardsGalaArt from '../../assets/images/awards_gala_stage_1798363719893.jpg';

const THEME_ART: Record<CrabRoomThemeId, string> = {
  garage: officeChaosArt,
  research_lab: researchSceneArt,
  datacenter: blackoutSceneArt,
  launch_stage: keynoteSceneArt,
  championship: awardsGalaArt,
};

interface CrabHqPanelProps {
  gameState: GameState;
  crabSrc: string;
  onEquipCosmetic: (slot: 'outfit' | 'hat', id: string) => void;
  onEquipTheme: (themeId: CrabRoomThemeId) => void;
  onTriggerEmote: (emote: string) => void;
  onTriggerOfficeChaos?: () => void;
}

const EMOTES = ['Wave Claws', 'Inspect Trophy', 'Power Nap', 'Victory Dance'];

export const CrabHqPanel: React.FC<CrabHqPanelProps> = ({
  gameState,
  crabSrc,
  onEquipCosmetic,
  onEquipTheme,
  onTriggerEmote,
  onTriggerOfficeChaos,
}) => {
  const hq = syncCrabHqUnlocks(gameState);
  const mood = getCrabMoodFromState(gameState);
  const theme = CRAB_ROOM_THEMES.find((t) => t.id === hq.equippedThemeId) || CRAB_ROOM_THEMES[0];
  const equippedOutfit = CRAB_COSMETICS.find((c) => c.id === hq.equippedOutfitId) || CRAB_COSMETICS[0];
  const equippedHat = CRAB_COSMETICS.find((c) => c.id === hq.equippedHatId) || CRAB_COSMETICS[3];

  const trophies = [
    ...(gameState.milestones?.firstAgentEscape ? [{ id: 't_escape', label: 'Sandbox Breakout', note: 'First verified offline escape' }] : []),
    ...((gameState.awardTrophies || []).map((a) => ({ id: a.id, label: a.categoryTitle, note: `${a.year} · ${a.entryName}` }))),
    ...((gameState.hackathonRecords || [])
      .filter((h) => h.tier !== 'none')
      .map((h) => ({ id: h.id, label: `${h.title} (${h.tier.toUpperCase()})`, note: h.modelName }))),
    ...((gameState.gauntletRecords || [])
      .filter((g) => g.overallWinner === 'player')
      .slice(0, 4)
      .map((g) => ({ id: g.id, label: `Arena Win vs ${g.rivalName}`, note: g.playerModelName }))),
  ];

  return (
    <div className="space-y-4">
      {/* Mascot Lounge Hero */}
      <div className={`relative rounded-2xl p-4 sm:p-5 border border-white/[0.12] bg-gradient-to-br ${theme.gradient} overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4`}>
        <img
          src={THEME_ART[hq.equippedThemeId] || officeChaosArt}
          alt={`${theme.name} room backdrop`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070a12]/90 via-[#070a12]/72 to-[#070a12]/80" />
        <div className="relative flex items-center gap-4 min-w-0">
          <div className={`relative w-20 h-20 rounded-2xl border-2 flex items-center justify-center shrink-0 backdrop-blur-sm ${equippedOutfit.cssAccent}`}>
            <img
              src={crabSrc}
              alt="Crab HQ Mascot"
              className="w-14 h-14 object-contain"
              style={{
                imageRendering: 'pixelated',
                animation: 'crabWalk 1.8s ease-in-out infinite',
              }}
            />
            {hq.equippedHatId !== 'hat_none' && (
              <span className={`absolute -top-2 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${equippedHat.cssAccent} text-white whitespace-nowrap`}>
                {equippedHat.name.split(' ')[0]}
              </span>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300 drop-shadow">
              Crab HQ · {theme.name} (Visual Only)
            </div>
            <h3 className="text-base font-bold text-white drop-shadow">{hq.lastEmote}</h3>
            <p className={`text-xs drop-shadow ${mood.tone}`}>{mood.label}</p>
            <p className="text-[11px] text-slate-300 drop-shadow">
              Cosmetics, themes, and trophies never modify benchmarks, mission payouts, or economy stats.
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap justify-center sm:justify-end gap-1.5 shrink-0">
          {EMOTES.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                soundManager.playClick();
                triggerHaptic('light');
                onTriggerEmote(e);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-[11px] text-slate-200 cursor-pointer whitespace-nowrap"
            >
              {e}
            </button>
          ))}
          {onTriggerOfficeChaos && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onTriggerOfficeChaos();
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[11px] text-amber-200 font-semibold cursor-pointer whitespace-nowrap"
            >
              Check Office Pulse
            </button>
          )}
        </div>
      </div>

      {/* Wardrobe */}
      <div className="obsidian-card rounded-2xl p-4 space-y-3">
        <div className="text-xs font-bold text-white">Mascot Wardrobe</div>
        {(['outfit', 'hat'] as const).map((slot) => {
          const items = CRAB_COSMETICS.filter((c) => c.slot === slot);
          const gridCols =
            slot === 'outfit'
              ? 'grid grid-cols-1 sm:grid-cols-3 gap-2'
              : 'grid grid-cols-2 lg:grid-cols-4 gap-2';
          return (
            <div key={slot} className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {slot === 'outfit' ? 'Shell Outfits' : 'Accessories & Hats'}
              </div>
              <div className={gridCols}>
                {items.map((item) => {
                  const unlocked = hq.unlockedCosmeticIds.includes(item.id);
                  const equipped = hq.equippedOutfitId === item.id || hq.equippedHatId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        soundManager.playClick();
                        onEquipCosmetic(item.slot, item.id);
                      }}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        equipped
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-white cursor-pointer'
                          : unlocked
                          ? 'bg-[#090d16] border-white/[0.1] text-slate-200 hover:border-white/[0.25] cursor-pointer'
                          : 'bg-[#070a10] border-white/[0.05] text-slate-500 cursor-not-allowed opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{item.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                      <div className="text-[10px] font-mono mt-1.5 text-cyan-300">
                        {equipped ? 'Equipped' : unlocked ? 'Click to equip' : `Unlock: ${item.unlockHint}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Room Themes */}
      <div className="obsidian-card rounded-2xl p-4 space-y-3">
        <div className="text-xs font-bold text-white">HQ Room Themes</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {CRAB_ROOM_THEMES.map((t) => {
            const unlocked = hq.unlockedThemeIds.includes(t.id);
            const active = hq.equippedThemeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  soundManager.playClick();
                  onEquipTheme(t.id);
                }}
                className={`relative overflow-hidden rounded-xl border text-left bg-gradient-to-br ${t.gradient} ${
                  active
                    ? 'border-amber-400/70 cursor-pointer'
                    : unlocked
                    ? 'border-white/[0.12] hover:border-white/[0.3] cursor-pointer'
                    : 'border-white/[0.05] opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="relative h-16 overflow-hidden border-b border-white/[0.08]">
                  <img
                    src={THEME_ART[t.id] || officeChaosArt}
                    alt={`${t.name} preview`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080b12]/80 to-transparent" />
                </div>
                <div className="p-3">
                  <div className="text-xs font-bold text-white">{t.name}</div>
                  <p className="text-[11px] text-slate-300 mt-0.5">{t.desc}</p>
                  <div className="text-[10px] font-mono mt-1 text-amber-200">
                    {active ? 'Active Theme' : unlocked ? 'Apply Theme' : `Unlock: ${t.unlockHint}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Trophy Wall & Scrapbook */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="obsidian-well rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-white">Verified Trophy Wall ({trophies.length})</div>
          {trophies.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Complete Sandbox Escape, Hackathons, Arena duels, or AI Oscars to earn trophies here.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {trophies.map((t) => (
                <div key={t.id} className="px-2.5 py-1.5 rounded-lg bg-[#090d16] border border-amber-400/20">
                  <div className="text-[11px] font-bold text-amber-200">{t.label}</div>
                  <div className="text-[10px] text-slate-400">{t.note}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="obsidian-well rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-white">Mission Scrapbook ({hq.scrapbook.length})</div>
          {hq.scrapbook.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Memorable Office Chaos choices, first escapes, and milestones are saved automatically.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {hq.scrapbook.map((s) => (
                <div key={s.id} className="px-2.5 py-1.5 rounded-lg bg-[#090d16] border border-white/[0.06]">
                  <div className="text-[11px] font-semibold text-white">{s.title}</div>
                  <div className="text-[10px] text-slate-400">{s.subtitle}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
