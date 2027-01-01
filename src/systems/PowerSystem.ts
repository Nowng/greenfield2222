/**
 * PowerSystem — combo scoring, drop rolls, bomb resolution constants.
 *
 * Pure logic (no Phaser): the BattleScene feeds kills/timers and reads
 * the resulting score/drops. This keeps scoring rules unit-testable and
 * tunable from one place.
 */
import type { EnemyDef } from '../data/enemies';
import type { PickupKind } from '../entities/Pickup';

/** Seconds without a kill before the combo resets. */
export const COMBO_WINDOW = 2.5;
/** Multiplier grows +1 per this many kills. */
export const COMBO_STEP = 5;
/** Hard cap on the score multiplier. */
export const MULTIPLIER_CAP = 8;

/** Enemy damage dealt by one bomb (boss takes a reduced fraction). */
export const BOMB_DAMAGE = 60;
export const BOMB_DAMAGE_BOSS_FRACTION = 0.5;

export class ComboTracker {
  private kills = 0;
  private timer = 0;
  private _active = false;
  private _expired = false;

  constructor(private readonly window = COMBO_WINDOW) {}

  get combo(): number {
    return this.kills;
  }

  get active(): boolean {
    return this._active;
  }

  /** Current score multiplier (1x baseline, grows with the combo). */
  get multiplier(): number {
    if (!this.active) return 1;
    return Math.min(MULTIPLIER_CAP, 1 + Math.floor(this.kills / COMBO_STEP));
  }

  /** Register a kill; returns the multiplier that applies to its score. */
  registerKill(): number {
    this.kills++;
    this.timer = this.window;
    this._active = true;
    this._expired = false;
    return this.multiplier;
  }

  /**
   * Advance the combo timer.
   * @returns true on the frame the combo expired (for UI feedback).
   */
  update(dt: number): boolean {
    if (!this._active) return false;
    this.timer -= dt;
    if (this.timer <= 0) {
      this._expired = true;
      this.kills = 0;
      this.timer = 0;
      this._active = false;
      return true;
    }
    return false;
  }

  /** True for one frame after expiry (set inside update, cleared on next kill/reset). */
  get justExpired(): boolean {
    return this._expired;
  }

  reset(): void {
    this.kills = 0;
    this.timer = 0;
    this._active = false;
    this._expired = false;
  }
}

/**
 * Drop roll for a killed enemy.
 * @param def enemy definition (its `drops` map: kind -> probability 0..1)
 * @param rng injectable for deterministic tests
 */
export function rollDrops(def: EnemyDef, rng: () => number = Math.random): PickupKind[] {
  const out: PickupKind[] = [];
  for (const [kind, prob] of Object.entries(def.drops)) {
    if (rng() < prob) out.push(kind as PickupKind);
  }
  return out;
}

/** Score awarded for a kill at the given multiplier. */
export function scoreForKill(baseScore: number, multiplier: number): number {
  return Math.round(baseScore * multiplier);
}