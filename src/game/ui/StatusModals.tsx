import React from 'react';
import { GameState, HistoricalEvent } from '../simulation/types';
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
  CheckCircle2,
  Info,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl p-6 text-slate-100 space-y-5">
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
                onClick={() => {
                  soundManager.playClick();
                  onSelectChoice(choice.id);
                }}
                className="w-full text-left p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/60 hover:bg-slate-850 transition-all cursor-pointer group"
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

        {!event.choices && (
          <button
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
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  gameState,
  onClose,
  onMarkAllRead,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="w-full max-w-sm h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col text-slate-100">
        <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Notifications</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onMarkAllRead}
              className="text-[10px] text-cyan-400 hover:underline cursor-pointer"
            >
              Mark read
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {gameState.notifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-3 rounded-xl border text-xs ${
                notif.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                  : notif.type === 'warning'
                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex justify-between font-bold mb-1">
                <span>{notif.title}</span>
                <span className="text-[10px] font-mono opacity-60">
                  {notif.date.month}/{notif.date.day}/{notif.date.year}
                </span>
              </div>
              <p className="text-[11px] opacity-90 leading-relaxed">{notif.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ========================================================= */
/* PAUSE / SETTINGS MODAL                                    */
/* ========================================================= */
interface PauseModalProps {
  onDismiss: () => void;
  onSaveGame: () => void;
  onExportSave: () => void;
  onImportSave: (jsonStr: string) => void;
  onRestart: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onDismiss,
  onSaveGame,
  onExportSave,
  onImportSave,
  onRestart,
}) => {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      try {
        JSON.parse(content);
        soundManager.playSuccess();
        onImportSave(content);
      } catch {
        soundManager.playWarning();
        setStatusMsg('Invalid save JSON file. Please select a valid AI Tycoon export.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl p-6 text-slate-100 space-y-4">
        <h3 className="text-base font-bold text-white text-center">Simulation Paused</h3>

        {statusMsg && (
          <div className="px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs text-center">
            {statusMsg}
          </div>
        )}

        <div className="space-y-2 pt-2">
          <button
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
            onClick={() => {
              soundManager.playSuccess();
              onSaveGame();
              setStatusMsg('Game saved locally to browser storage.');
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs text-slate-200 border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Game State</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onExportSave();
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs text-slate-200 border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Save JSON File</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => {
              soundManager.playClick();
              fileInputRef.current?.click();
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-xs text-slate-200 border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Import Save JSON File</span>
          </button>

          <button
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
  reason?: string;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ reason, onRestart }) => {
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
        <button
          data-start="true"
          onClick={() => {
            soundManager.playClick();
            onRestart();
          }}
          className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 font-bold text-xs text-white shadow cursor-pointer mt-4"
        >
          Try Again as 2019 Solo Founder
        </button>
      </div>
    </div>
  );
};
