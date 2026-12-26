import { GameState } from './types';

const SAVE_KEY_PREFIX = 'ai_tycoon_save_';
const AUTO_SAVE_KEY = 'ai_tycoon_autosave';

export function saveGame(state: GameState, slotName: string = 'autosave'): boolean {
  try {
    const key = slotName === 'autosave' ? AUTO_SAVE_KEY : `${SAVE_KEY_PREFIX}${slotName}`;
    const payload = JSON.stringify(state);
    localStorage.setItem(key, payload);
    return true;
  } catch (err) {
    console.error('Failed to save game:', err);
    return false;
  }
}

export function loadGame(slotName: string = 'autosave'): GameState | null {
  try {
    const key = slotName === 'autosave' ? AUTO_SAVE_KEY : `${SAVE_KEY_PREFIX}${slotName}`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch (err) {
    console.error('Failed to load game:', err);
    return null;
  }
}

export function hasSavedGame(slotName: string = 'autosave'): boolean {
  const key = slotName === 'autosave' ? AUTO_SAVE_KEY : `${SAVE_KEY_PREFIX}${slotName}`;
  return !!localStorage.getItem(key);
}

export function exportSaveJSON(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSaveJSON(jsonStr: string): GameState | null {
  try {
    const parsed = JSON.parse(jsonStr) as GameState;
    if (parsed && parsed.version && parsed.currentDate) {
      return parsed;
    }
  } catch (e) {
    console.error('Invalid save JSON:', e);
  }
  return null;
}
