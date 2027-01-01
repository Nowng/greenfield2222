/**
 * Enemy data table — every enemy archetype as plain data.
 * Adding an enemy = adding a record; spawner/waves reference it by kind.
 */
import type { BulletVisual } from '../entities/Bullet';

export type EnemyKind = 'drone' | 'weaver' | 'tank' | 'eliteLance' | 'eliteShield' | 'boss';

export type MovementPattern = 'straight' | 'sine' | 'zigzag' | 'hover' | 'dive';

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  hp: number;
  /** Collision radius (px). */
  radius: number;
  score: number;
  /** Base downward speed (px/s). */
  speed: number;
  pattern: MovementPattern;
  /** Sine/zigzag amplitude (px) and frequency (rad/s). */
  amplitude?: number;
  frequency?: number;
  /** 0 = does not fire. */
  fireInterval: number;
  bulletSpeed: number;
  bulletDamage: number;
  bulletVisual: BulletVisual;
  /** Aimed shots track the player instead of firing straight down. */
  aimed?: boolean;
  /** Drop table: probability weights per pickup type. */
  drops: Partial<Record<'weapon' | 'shield' | 'bomb' | 'coin', number>>;
  texture: string;
  isElite?: boolean;
  isBoss?: boolean;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  drone: {
    kind: 'drone',
    name: 'RedEye 无人机',
    hp: 3,
    radius: 14,
    score: 100,
    speed: 120,
    pattern: 'straight',
    fireInterval: 2.2,
    bulletSpeed: 220,
    bulletDamage: 8,
    bulletVisual: 'orb',
    drops: { coin: 0.5, weapon: 0.06 },
    texture: 'enemy_drone',
  },
  weaver: {
    kind: 'weaver',
    name: 'RedEye 织网者',
    hp: 5,
    radius: 15,
    score: 150,
    speed: 100,
    pattern: 'sine',
    amplitude: 70,
    frequency: 2.2,
    fireInterval: 1.8,
    bulletSpeed: 240,
    bulletDamage: 8,
    bulletVisual: 'orb',
    aimed: true,
    drops: { coin: 0.55, weapon: 0.08 },
    texture: 'enemy_weaver',
  },
  tank: {
    kind: 'tank',
    name: 'RedEye 重装战舰',
    hp: 16,
    radius: 22,
    score: 300,
    speed: 55,
    pattern: 'straight',
    fireInterval: 1.6,
    bulletSpeed: 200,
    bulletDamage: 10,
    bulletVisual: 'pellet',
    drops: { coin: 0.7, shield: 0.12, weapon: 0.1 },
    texture: 'enemy_tank',
  },
  eliteLance: {
    kind: 'eliteLance',
    name: 'RedEye 枪骑兵（精英）',
    hp: 60,
    radius: 26,
    score: 1500,
    speed: 70,
    pattern: 'hover',
    fireInterval: 0.9,
    bulletSpeed: 300,
    bulletDamage: 12,
    bulletVisual: 'needle',
    aimed: true,
    drops: { coin: 1, weapon: 0.5, bomb: 0.25, shield: 0.25 },
    texture: 'enemy_elite_lance',
    isElite: true,
  },
  eliteShield: {
    kind: 'eliteShield',
    name: 'RedEye 盾卫（精英）',
    hp: 85,
    radius: 28,
    score: 2000,
    speed: 60,
    pattern: 'sine',
    amplitude: 50,
    frequency: 1.4,
    fireInterval: 1.3,
    bulletSpeed: 260,
    bulletDamage: 12,
    bulletVisual: 'spark',
    drops: { coin: 1, weapon: 0.5, shield: 0.4, bomb: 0.2 },
    texture: 'enemy_elite_shield',
    isElite: true,
  },
  boss: {
    kind: 'boss',
    name: 'RedEye 母舰「天罚」',
    hp: 900,
    radius: 64,
    score: 10000,
    speed: 40,
    pattern: 'hover',
    fireInterval: 0, // BossController drives attacks, not this timer.
    bulletSpeed: 260,
    bulletDamage: 14,
    bulletVisual: 'orb',
    drops: {},
    texture: 'enemy_boss',
    isBoss: true,
  },
};