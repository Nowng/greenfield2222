/**
 * SaveState — localStorage persistence for loadout, volumes, and best scores.
 *
 * Data-driven: the loadout shape mirrors the equipment tables in src/data,
 * so adding new weapons/armor/sub-weapons/wingmen needs no save-format change.
 * Storage is injectable for unit tests.
 */

export type WeaponId = 'laser' | 'spread' | 'pierce';
export type ArmorId = 'basic' | 'heavy' | 'phase';
export type SubWeaponId = 'missile' | 'drone';
export type WingmanId = 'none' | 'twin';

export interface Loadout {
  weapon: WeaponId;
  armor: ArmorId;
  subWeapon: SubWeaponId;
  wingman: WingmanId;
}

export interface BestScores {
  level: number;
  endless: number;
}

export interface SaveData {
  volumes: { master: number; music: number; sfx: number };
  loadout: Loadout;
  bestScore: BestScores;
}

const STORAGE_KEY = 'greenfield2222.save';

export function defaultSaveData(): SaveData {
  return {
    volumes: { master: 0.8, music: 0.6, sfx: 0.8 },
    loadout: { weapon: 'laser', armor: 'basic', subWeapon: 'missile', wingman: 'twin' },
    bestScore: { level: 0, endless: 0 },
  };
}

export class SaveState {
  constructor(private storage: Storage = safeLocalStorage()) {}

  load(): SaveData {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return defaultSaveData();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      // Merge over defaults so older/corrupt saves degrade gracefully.
      const def = defaultSaveData();
      return {
        volumes: { ...def.volumes, ...(parsed.volumes ?? {}) },
        loadout: { ...def.loadout, ...(parsed.loadout ?? {}) },
        bestScore: { ...def.bestScore, ...(parsed.bestScore ?? {}) },
      };
    } catch {
      return defaultSaveData();
    }
  }

  /** Mutate-then-persist helper. */
  update(mutate: (data: SaveData) => void): SaveData {
    const data = this.load();
    mutate(data);
    this.save(data);
    return data;
  }

  recordScore(mode: 'level' | 'endless', score: number): void {
    this.update((d) => {
      if (score > d.bestScore[mode]) d.bestScore[mode] = score;
    });
  }

  private save(data: SaveData): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full / private mode: ignore, game keeps running in-memory.
    }
  }
}

/** App-wide singleton so Menu/Battle/Result share one save file handle. */
export const saveState = new SaveState();

function safeLocalStorage(): Storage {
  try {
    const k = '__gf2222_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    // Fallback in-memory storage (SSR/tests without DOM).
    const map = new Map<string, string>();
    return {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
      clear: () => map.clear(),
      key: () => null,
      length: 0,
    };
  }
}