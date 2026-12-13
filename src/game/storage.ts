import type { SaveData } from './types';

const STORAGE_KEY = 'shinobi_survivors_save_v1';

const DEFAULT_SAVE: SaveData = {
  bestTimeSec: 0,
  bestKills: 0,
  bestLevel: 1,
  totalRuns: 0,
};

export function loadSaveData(storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()): SaveData {
  if (!storage) return { ...DEFAULT_SAVE };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      bestTimeSec: typeof parsed.bestTimeSec === 'number' && Number.isFinite(parsed.bestTimeSec) ? parsed.bestTimeSec : 0,
      bestKills: typeof parsed.bestKills === 'number' && Number.isFinite(parsed.bestKills) ? parsed.bestKills : 0,
      bestLevel: typeof parsed.bestLevel === 'number' && Number.isFinite(parsed.bestLevel) ? parsed.bestLevel : 1,
      totalRuns: typeof parsed.totalRuns === 'number' && Number.isFinite(parsed.totalRuns) ? parsed.totalRuns : 0,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function recordRunResult(
  run: { timeSec: number; kills: number; level: number },
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = getBrowserStorage()
): SaveData {
  const prev = loadSaveData(storage);
  const next: SaveData = {
    bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(run.timeSec)),
    bestKills: Math.max(prev.bestKills, run.kills),
    bestLevel: Math.max(prev.bestLevel, run.level),
    totalRuns: prev.totalRuns + 1,
  };
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota/privacy errors
    }
  }
  return next;
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}
