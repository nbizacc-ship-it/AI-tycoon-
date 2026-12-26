import React from 'react';
import { GameState, HistoricalEvent } from '../simulation/types';
import { calculateCompanyValuation, getAchievementBadges } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import {
  X,
  AlertTriangle,
  Play,
  RotateCcw,
  Save,
  Download,
  Upload,
  Bell,
  Trophy,
  Volume2,
  VolumeX,
  Trash2,
} from 'lucide-react';

/* ========================================================= */
/* HISTORICAL EVENT DIALOG (COVID-19 & INDUSTRY MILESTONES) */
/* ========================================================= */
interface HistoricalEventModalProps {
  event: HistoricalEvent;
  onSelectChoice: (choiceId: string) => void;
}

export const HistoricalEventModal: React.FC<HistoricalEventModalProps> = ({
  event,
  onSelectChoice,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4">
      <div className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl p-5 sm:p-6 text-slate-100 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-amber-400">
              World Event · {event.triggerMonth}/{event.triggerDay}/{event.triggerYear}
            </span>
            <h3 className="text-base font-bold text-white mt-1">{event.title}</h3>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
          {event.description}
        </p>

        {event.choices && event.choices.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Choose Strategic Response:
            </div>
            {event.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onSelectChoice(choice.id);
                }}
                className="w-full text-left p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/60 hover:bg-slate-800 transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-cyan-300 group-hover:text-cyan-200">
                  {choice.text}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                  {choice.consequenceDescription}
                </div>
              </button>
            ))}
          </div>
        )}

        {(!event.choices || event.choices.length === 0) && (
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onSelectChoice('ack');
            }}
            className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 font-bold text-xs text-white shadow cursor-pointer"
          >
            Acknowledge & Continue
          </button>
        )}
      </div>
    </div>
  );
};

/* ========================================================= */
/* NOTIFICATIONS DRAWER                                      */
/* ========================================================= */
interface NotificationsDrawerProps {
  gameState: GameState;
  onClose: () => void;
  onMarkAllRead: () => void;
  onClearAll?: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  gameState,
  onClose,
  onMarkAllRead,
  onClearAll,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-sm h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col text-slate-100 pt-safe pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-14 sm:h-16 px-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Notifications</h3>
          </div>
          <div className="flex items-center gap-2">
            {gameState.notifications.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                >
                  Mark read
                </button>
                {onClearAll && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    title="Clear all notifications"
                    aria-label="Clear all notifications"
                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close notifications"
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {gameState.notifications.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-slate-500 text-xs text-center space-y-2">
              <Bell className="w-8 h-8 opacity-40" />
              <p>All caught up! New lab updates and milestones will appear here.</p>
            </div>
          ) : (
            gameState.notifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-3 rounded-xl border text-xs ${
                  notif.type === 'success'
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : notif.type === 'warning'
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                    : notif.type === 'milestone'
                    ? 'bg-indigo-950/40 border-cyan-500/40 text-cyan-100'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex justify-between gap-2 font-bold mb-1">
                  <span>{notif.title}</span>
                  <span className="text-[10px] font-mono opacity-60 shrink-0">
                    {notif.date.month}/{notif.date.day}/{notif.date.year}
                  </span>
                </div>
                <p className="text-[11px] opacity-90 leading-relaxed">{notif.message}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ========================================================= */
/* PAUSE / SETTINGS / ACHIEVEMENTS MODAL                     */
/* ========================================================= */
interface PauseModalProps {
  gameState: GameState;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onDismiss: () => void;
  onSaveGame: () => boolean;
  onExportSave: () => void;
  onImportSave: (jsonStr: string) => boolean;
  onRestart: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  gameState,
  audioEnabled,
  onToggleAudio,
  onDismiss,
  onSaveGame,
  onExportSave,
  onImportSave,
  onRestart,
}) => {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<{ text: string; isError?: boolean } | null>(null);
  const badges = getAchievementBadges(gameState);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // Allow re-selecting the same file later
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportSave(content);
      if (ok) {
        soundManager.playSuccess();
      } else {
        soundManager.playWarning();
        setStatusMsg({
          text: 'Invalid save JSON file. Please select a valid AI Tycoon export.',
          isError: true,
        });
      }
    };
    reader.onerror = () => {
      soundManager.playWarning();
      setStatusMsg({ text: 'Could not read the selected file.', isError: true });
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl p-5 sm:p-6 text-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Game Menu</h3>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close menu"
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Achievement Badges Strip */}
        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-amber-300 font-bold flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" />
              Milestones ({unlockedCount}/{badges.length})
            </span>
            <span className="text-slate-400">
              Equity: <strong className="text-cyan-300">{gameState.founderEquityPercent ?? 100}%</strong>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {badges.map((b) => (
              <div
                key={b.id}
                title={b.description}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono border truncate ${
                  b.unlocked
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                {b.unlocked ? '✓ ' : '○ '}
                {b.label}
              </div>
            ))}
          </div>
        </div>

        {statusMsg && (
          <div
            className={`px-3 py-2 rounded-xl border text-xs text-center ${
              statusMsg.isError
                ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onDismiss();
            }}
            className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 font-bold text-xs text-white shadow flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume Simulation</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleAudio();
              soundManager.playClick();
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs text-slate-200 border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span>{audioEnabled ? 'Sound Effects: On' : 'Sound Effects: Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const ok = onSaveGame();
              if (ok) {
                soundManager.playSuccess();
                setStatusMsg({ text: 'Game saved locally on this device.' });
              } else {
                soundManager.playWarning();
                setStatusMsg({ text: 'Storage quota full or blocked — try Export JSON instead.', isError: true });
              }
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs text-slate-200 border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Game State</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onExportSave();
              }}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs text-slate-200 border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                fileInputRef.current?.click();
              }}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs text-slate-200 border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Import</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playWarning();
              onRestart();
            }}
            className="w-full py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 font-bold text-xs text-rose-300 border border-rose-800/60 flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Return to Title Screen</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ========================================================= */
/* GAME OVER / BANKRUPTCY MODAL                              */
/* ========================================================= */
interface GameOverModalProps {
  gameState: GameState;
  reason?: string;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ gameState, reason, onRestart }) => {
  const startYear = gameState.mode === 'sandbox' ? gameState.financialHistory[gameState.financialHistory.length - 1]?.year ?? 2019 : 2019;
  const monthsPlayed = Math.max(1, (gameState.currentDate.year - startYear) * 12 + gameState.currentDate.month);
  const peakValuation = calculateCompanyValuation(gameState);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
      <div className="relative w-full max-w-md bg-slate-900 border border-rose-700/80 rounded-3xl shadow-2xl p-6 text-slate-100 space-y-4 text-center">
        <div className="w-14 h-14 rounded-full bg-rose-500/20 border border-rose-500/50 flex items-center justify-center text-rose-400 mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-bold text-white">Company Insolvent</h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          {reason || 'Your cash reserves were depleted by hardware rental and payroll.'}
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs font-mono text-left bg-slate-950 p-3 rounded-xl border border-slate-800">
          <div>
            <div className="text-[10px] text-slate-500">Months Active</div>
            <div className="font-bold text-white">{monthsPlayed} mo</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Models Trained</div>
            <div className="font-bold text-cyan-300">{gameState.trainedModels.length}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Peak Subscribers</div>
            <div className="font-bold text-purple-300">{(gameState.peakSubscribers || 0).toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Final Valuation</div>
            <div className="font-bold text-emerald-400">
              ${peakValuation >= 1e6 ? `${(peakValuation / 1e6).toFixed(2)}M` : `${Math.round(peakValuation / 1e3)}k`}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={() => {
            soundManager.playClick();
            onRestart();
          }}
          className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 font-bold text-xs text-white shadow cursor-pointer"
        >
          Start New Run
        </button>
      </div>
    </div>
  );
};
