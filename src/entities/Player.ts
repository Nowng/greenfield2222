/**
 * Player — pure-data gameplay state for the ship.
 *
 * Drag-to-move: the ship exponentially smooths toward the pointer target
 * (single-finger / mouse drag), clamped to the play field. Auto-fire is
 * driven by a cooldown accumulator; the scene polls consumeFireRequest()
 * and turns each request into pooled bullets via computeVolley().
 *
 * Damage model: shield absorbs first, then HP; a short invulnerability
 * window follows every landed hit. Tiny hitbox radius (5px) vs the ~48px
 * sprite is the classic STG "graze" feel.
 */
import { ARMORS, WEAPONS, getLevelSpec, type WeaponId } from '../data/weapons';
import type { ArmorId } from '../core/SaveState';
import { computeVolley, type ProjectileSpec } from './Ballistics';

export interface PlayerOpts {
  x: number;
  y: number;
  width: number;
  height: number;
  weapon: WeaponId;
  armor: ArmorId;
}

export interface DamageResult {
  /** HP actually lost. */
  appliedToHp: number;
  /** Damage eaten by shield. */
  absorbed: number;
  /** Hit ignored (invulnerability window or already dead). */
  ignored: boolean;
  /** This hit was fatal. */
  killed: boolean;
}

/** Seconds of invulnerability after a landed hit. */
/** Invulnerability window after taking a hit (seconds). Shared with BattleScene's blink sync. */
export const INVULN_SECONDS = 1.0;
/** Exponential smoothing rate for drag-follow (1/s). */
const FOLLOW_RATE = 14;
/** Minimum distance from field edges (half-ship). */
const EDGE_MARGIN = 20;

export class Player {
  x: number;
  y: number;
  private targetX: number;
  private targetY: number;
  private readonly boundsWidth: number;
  private readonly boundsHeight: number;

  hp: number;
  readonly maxHp: number;
  shield = 0;
  bombs = 3;
  alive = true;

  weaponId: WeaponId;
  weaponLevel = 1;
  armorId: ArmorId;

  /** Tiny core hitbox — much smaller than the visual sprite. */
  readonly hitboxRadius = 5;

  private invulnUntil = -1;
  private fireCooldown = 0;
  private fireRequested = false;

  constructor(opts: PlayerOpts) {
    this.x = opts.x;
    this.y = opts.y;
    this.targetX = opts.x;
    this.targetY = opts.y;
    this.boundsWidth = opts.width;
    this.boundsHeight = opts.height;
    this.weaponId = opts.weapon;
    this.armorId = opts.armor;
    this.maxHp = 100 + ARMORS[opts.armor].hpBonus;
    this.hp = this.maxHp;
  }

  /** Point the ship at a drag target (clamped internally on update). */
  setTarget(x: number, y: number): void {
    this.targetX = x;
    this.targetY = y;
  }

  /** Advance movement + auto-fire timers. `now` is seconds of game time. */
  update(dt: number, now: number): void {
    if (!this.alive) return;

    // Smooth drag-follow, then clamp to the field.
    const t = 1 - Math.exp(-FOLLOW_RATE * dt);
    const tx = clamp(this.targetX, EDGE_MARGIN, this.boundsWidth - EDGE_MARGIN);
    const ty = clamp(this.targetY, EDGE_MARGIN, this.boundsHeight - EDGE_MARGIN);
    this.x += (tx - this.x) * t;
    this.y += (ty - this.y) * t;
    this.x = clamp(this.x, EDGE_MARGIN, this.boundsWidth - EDGE_MARGIN);
    this.y = clamp(this.y, EDGE_MARGIN, this.boundsHeight - EDGE_MARGIN);

    // Auto-fire cooldown.
    this.fireCooldown -= dt;
    if (this.fireCooldown <= 0) {
      this.fireCooldown = getLevelSpec(this.weaponId, this.weaponLevel).fireInterval;
      this.fireRequested = true;
    }
  }

  /** True once per volley when the fire cooldown elapsed; resets the flag. */
  consumeFireRequest(): boolean {
    if (!this.fireRequested) return false;
    this.fireRequested = false;
    return true;
  }

  /** Projectile specs for the current volley, spawned at the nose. */
  getVolley(): ProjectileSpec[] {
    return computeVolley(this.weaponId, this.weaponLevel, this.x, this.y - 24);
  }

  /** Current fire interval (for tests / UI tuning). */
  get fireInterval(): number {
    return getLevelSpec(this.weaponId, this.weaponLevel).fireInterval;
  }

  /**
   * Apply damage. Shield soaks first; landed hits open an invulnerability
   * window. Returns a structured result so the scene can pick SFX/UI.
   */
  takeDamage(amount: number, now: number): DamageResult {
    if (!this.alive) return { appliedToHp: 0, absorbed: 0, ignored: true, killed: false };
    if (now < this.invulnUntil) {
      return { appliedToHp: 0, absorbed: 0, ignored: true, killed: false };
    }
    this.invulnUntil = now + INVULN_SECONDS;

    let remaining = amount;
    let absorbed = 0;
    if (this.shield > 0) {
      absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
    }
    const appliedToHp = Math.min(this.hp, remaining);
    this.hp -= appliedToHp;
    const killed = this.hp <= 0;
    if (killed) {
      this.hp = 0;
      this.alive = false;
    }
    return { appliedToHp, absorbed, ignored: false, killed };
  }

  /** Raise weapon level, capped at the weapon's maxLevel. */
  upgradeWeapon(): void {
    const max = WEAPONS[this.weaponId].maxLevel;
    this.weaponLevel = Math.min(this.weaponLevel + 1, max);
  }

  /** Spend a bomb; returns false when none left. */
  useBomb(): boolean {
    if (this.bombs <= 0) return false;
    this.bombs--;
    return true;
  }

  /** Grant shield points (pickup). */
  addShield(amount: number): void {
    this.shield += amount;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}