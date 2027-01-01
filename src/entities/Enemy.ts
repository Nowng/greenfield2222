/**
 * Enemy — pure-data enemy entity (pooled).
 *
 * Movement patterns are evaluated in update(); firing uses the same
 * cooldown + consumeFireRequest() contract as Player/Wingman so the
 * scene handles all shooters uniformly.
 */
import { ENEMIES, type EnemyKind, type EnemyDef, type MovementPattern } from '../data/enemies';
import type { BulletVisual } from './Bullet';

export interface EnemySpawnOpts {
  kind: EnemyKind;
  x: number;
  y: number;
  /** Optional per-spawn overrides. */
  pattern?: MovementPattern;
  amplitude?: number;
  frequency?: number;
  hpOverride?: number;
  speedScale?: number;
}

export interface EnemyBulletSpec {
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  visual: BulletVisual;
}

export class Enemy {
  active = false;
  kind: EnemyKind = 'drone';
  def: EnemyDef = ENEMIES.drone;
  x = 0;
  y = 0;
  hp = 1;
  maxHp = 1;
  radius = 14;
  speed = 100;
  pattern: MovementPattern = 'straight';
  amplitude = 0;
  frequency = 0;
  /** Base x for sine/zigzag oscillation. */
  private baseX = 0;
  private age = 0;
  private fireTimer = 0;
  private fireRequested = false;
  /** Attached by the rendering layer. */
  sprite: import('phaser').GameObjects.Sprite | null = null;
  /** Elite shield HP (eliteShield only); 0 when absent. */
  shieldHp = 0;

  reset(): void {
    this.active = false;
    this.kind = 'drone';
    this.def = ENEMIES.drone;
    this.x = 0;
    this.y = 0;
    this.hp = 1;
    this.maxHp = 1;
    this.radius = 14;
    this.speed = 100;
    this.pattern = 'straight';
    this.amplitude = 0;
    this.frequency = 0;
    this.baseX = 0;
    this.age = 0;
    this.fireTimer = 0;
    this.fireRequested = false;
    this.shieldHp = 0;
  }

  configure(opts: EnemySpawnOpts): void {
    const def = ENEMIES[opts.kind];
    this.active = true;
    this.kind = opts.kind;
    this.def = def;
    this.x = opts.x;
    this.y = opts.y;
    this.baseX = opts.x;
    this.hp = opts.hpOverride ?? def.hp;
    this.maxHp = this.hp;
    this.radius = def.radius;
    this.speed = def.speed * (opts.speedScale ?? 1);
    this.pattern = opts.pattern ?? def.pattern;
    this.amplitude = opts.amplitude ?? def.amplitude ?? 0;
    this.frequency = opts.frequency ?? def.frequency ?? 0;
    this.age = 0;
    this.fireTimer = def.fireInterval > 0 ? def.fireInterval * 0.6 : 0;
    this.fireRequested = false;
    this.shieldHp = opts.kind === 'eliteShield' ? 30 : 0;
  }

  /** Advance movement + fire timer. Returns false when off-screen (cull). */
  update(dt: number, height: number): boolean {
    if (!this.active) return false;
    this.age += dt;
    this.y += this.speed * dt;

    switch (this.pattern) {
      case 'sine':
        this.x = this.baseX + Math.sin(this.age * this.frequency) * this.amplitude;
        break;
      case 'zigzag': {
        // Triangle wave via sin sign trick.
        const phase = (this.age * this.frequency) % (Math.PI * 2);
        const tri = phase < Math.PI ? phase / Math.PI : 2 - phase / Math.PI;
        this.x = this.baseX + (tri * 2 - 1) * this.amplitude;
        break;
      }
      case 'hover':
        // Drift down slowly, sway gently (boss/elite hover behavior).
        this.x = this.baseX + Math.sin(this.age * 0.8) * 30;
        break;
      case 'straight':
      case 'dive':
      default:
        break;
    }

    // Fire cooldown.
    if (this.def.fireInterval > 0) {
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fireTimer = this.def.fireInterval;
        this.fireRequested = true;
      }
    }

    return this.y < height + 60 && this.x > -80 && this.x < 99999;
  }

  consumeFireRequest(): boolean {
    if (!this.fireRequested) return false;
    this.fireRequested = false;
    return true;
  }

  /**
   * Bullet spec for this enemy's shot.
   * @param aimAngle radians toward the player, or undefined = straight down.
   */
  getBulletSpec(aimAngle?: number): EnemyBulletSpec {
    const def = this.def;
    const angle = aimAngle ?? Math.PI / 2; // straight down
    return {
      vx: Math.cos(angle) * def.bulletSpeed,
      vy: Math.sin(angle) * def.bulletSpeed,
      damage: def.bulletDamage,
      radius: 5,
      visual: def.bulletVisual,
    };
  }

  /** Apply damage. Elite shields soak first. Returns kill status. */
  takeDamage(damage: number): { killed: boolean; hp: number; shieldAbsorbed: number } {
    let remaining = damage;
    let shieldAbsorbed = 0;
    if (this.shieldHp > 0) {
      shieldAbsorbed = Math.min(this.shieldHp, remaining);
      this.shieldHp -= shieldAbsorbed;
      remaining -= shieldAbsorbed;
    }
    this.hp -= remaining;
    const killed = this.hp <= 0;
    if (killed) this.hp = 0;
    return { killed, hp: this.hp, shieldAbsorbed };
  }

  get isElite(): boolean {
    return this.def.isElite === true;
  }

  get isBoss(): boolean {
    return this.def.isBoss === true;
  }
}