/**
 * Data-driven equipment tables.
 *
 * Design decision: every weapon/armor/sub-weapon/wingman is a plain data
 * record. Adding a new weapon = adding a record + a ballistics branch;
 * the save format, UI, and upgrade logic need no changes. This is the
 * extensibility hook for future 套裝/戰神合成 systems.
 */
import type { BulletVisual } from '../entities/Bullet';
import type { ArmorId, SubWeaponId, WingmanId } from '../core/SaveState';
// Re-export so scenes can import every loadout id type from one module.
export type { ArmorId, SubWeaponId, WingmanId };

export type WeaponId = 'laser' | 'spread' | 'pierce';
export type WeaponKind = 'laser' | 'spread' | 'pierce';

/** One weapon level's ballistics. Index 0 in `levels` = weapon level 1. */
export interface WeaponLevelSpec {
  /** Projectiles per volley. */
  count: number;
  damage: number;
  /** Seconds between volleys. */
  fireInterval: number;
  projectileSpeed: number;
  /** Total fan arc in degrees (spread only). */
  spreadDeg?: number;
  /** Parallel-beam spacing in px (laser/pierce). */
  spacing?: number;
  pierce?: number;
  visual: BulletVisual;
  radius: number;
}

export interface WeaponDef {
  id: WeaponId;
  kind: WeaponKind;
  name: string;
  description: string;
  maxLevel: number;
  levels: WeaponLevelSpec[];
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  laser: {
    id: 'laser',
    kind: 'laser',
    name: '集中雷射 Focused Laser',
    description: '高傷窄彈幕，升級增加光束數量',
    maxLevel: 5,
    levels: [
      { count: 1, damage: 3.0, fireInterval: 0.13, projectileSpeed: 920, spacing: 14, visual: 'laser', radius: 3 },
      { count: 2, damage: 3.0, fireInterval: 0.12, projectileSpeed: 920, spacing: 14, visual: 'laser', radius: 3 },
      { count: 3, damage: 3.5, fireInterval: 0.11, projectileSpeed: 950, spacing: 14, visual: 'laser', radius: 3 },
      { count: 4, damage: 4.0, fireInterval: 0.10, projectileSpeed: 950, spacing: 13, visual: 'laser', radius: 4 },
      { count: 5, damage: 4.5, fireInterval: 0.09, projectileSpeed: 980, spacing: 13, visual: 'laser', radius: 4 },
    ],
  },
  spread: {
    id: 'spread',
    kind: 'spread',
    name: '範圍散射 Spread Shot',
    description: '扇形彈幕覆蓋wide arc，升級增加彈丸數',
    maxLevel: 5,
    levels: [
      { count: 3, damage: 1.6, fireInterval: 0.16, projectileSpeed: 760, spreadDeg: 24, visual: 'pellet', radius: 4 },
      { count: 4, damage: 1.7, fireInterval: 0.15, projectileSpeed: 760, spreadDeg: 30, visual: 'pellet', radius: 4 },
      { count: 5, damage: 1.8, fireInterval: 0.14, projectileSpeed: 780, spreadDeg: 36, visual: 'pellet', radius: 4 },
      { count: 6, damage: 1.9, fireInterval: 0.13, projectileSpeed: 780, spreadDeg: 42, visual: 'pellet', radius: 5 },
      { count: 8, damage: 2.0, fireInterval: 0.12, projectileSpeed: 800, spreadDeg: 50, visual: 'pellet', radius: 5 },
    ],
  },
  pierce: {
    id: 'pierce',
    kind: 'pierce',
    name: '貫穿軌砲 Railgun',
    description: '穿透多個敵機，升級增加軌道與穿透力',
    maxLevel: 5,
    levels: [
      { count: 1, damage: 2.5, fireInterval: 0.22, projectileSpeed: 700, spacing: 18, pierce: 2, visual: 'rail', radius: 5 },
      { count: 2, damage: 2.8, fireInterval: 0.21, projectileSpeed: 700, spacing: 18, pierce: 2, visual: 'rail', radius: 5 },
      { count: 2, damage: 3.2, fireInterval: 0.19, projectileSpeed: 720, spacing: 18, pierce: 3, visual: 'rail', radius: 5 },
      { count: 3, damage: 3.5, fireInterval: 0.18, projectileSpeed: 720, spacing: 17, pierce: 3, visual: 'rail', radius: 6 },
      { count: 3, damage: 4.0, fireInterval: 0.16, projectileSpeed: 750, spacing: 17, pierce: 4, visual: 'rail', radius: 6 },
    ],
  },
};

export interface ArmorDef {
  id: ArmorId;
  name: string;
  description: string;
  hpBonus: number;
}

export const ARMORS: Record<ArmorId, ArmorDef> = {
  basic: { id: 'basic', name: '標準裝甲', description: '平衡血量', hpBonus: 0 },
  heavy: { id: 'heavy', name: '重裝甲', description: '+40 HP，移動稍慢', hpBonus: 40 },
  phase: { id: 'phase', name: '相位裝甲', description: '+15 HP，無敵時間更長', hpBonus: 15 },
};

export interface SubWeaponDef {
  id: SubWeaponId;
  name: string;
  description: string;
  fireInterval: number;
  damage: number;
  visual: BulletVisual;
}

export const SUB_WEAPONS: Record<SubWeaponId, SubWeaponDef> = {
  missile: { id: 'missile', name: '飛彈莢艙', description: '週期性發射追踪飛彈', fireInterval: 1.4, damage: 6, visual: 'orb' },
  drone: { id: 'drone', name: '无人机艙', description: '發射高速穿透針', fireInterval: 0.9, damage: 2, visual: 'needle' },
};

export interface WingmanDef {
  id: WingmanId;
  name: string;
  description: string;
  /** Offset from player (px). 'twin' spawns two at ±offsetX. */
  offsetX: number;
  offsetY: number;
  fireInterval: number;
  damage: number;
  visual: BulletVisual;
}

export const WINGMEN: Record<WingmanId, WingmanDef> = {
  none: { id: 'none', name: '無僚機', description: '不裝備僚機', offsetX: 0, offsetY: 0, fireInterval: 0, damage: 0, visual: 'pellet' },
  twin: { id: 'twin', name: ' Twin 僚機', description: '兩側僚機自動射擊', offsetX: 46, offsetY: 14, fireInterval: 0.5, damage: 1.2, visual: 'spark' },
};

/** Safe level spec lookup: clamps into [1, maxLevel]. */
export function getLevelSpec(weaponId: WeaponId, level: number): WeaponLevelSpec {
  const def = WEAPONS[weaponId];
  const clamped = Math.min(Math.max(1, Math.round(level)), def.maxLevel);
  return def.levels[clamped - 1];
}