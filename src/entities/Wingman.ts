/**
 * Wingman — follow-and-auto-fire support drone (pure data).
 *
 * 'twin' spawns a pair flanking the player (index 0 = right, 1 = left);
 * 'none' is inert. Each wingman keeps its own fire cooldown and exposes
 * consumeFireRequest() exactly like the player, so the scene treats them
 * uniformly when spawning bullets.
 */
import { WINGMEN } from '../data/weapons';
import type { WingmanId } from '../core/SaveState';
import type { BulletVisual } from './Bullet';

export class Wingman {
  readonly id: WingmanId;
  readonly index: number;
  x = 0;
  y = 0;
  private fireCooldown = 0;
  private fireRequested = false;

  constructor(id: WingmanId, index: number) {
    this.id = id;
    this.index = index;
  }

  /** Snap to the formation offset around the player (px, py). */
  update(dt: number, px: number, py: number): void {
    const def = WINGMEN[this.id];
    if (def.fireInterval <= 0) return; // 'none': inert
    const sign = this.index === 0 ? 1 : -1;
    this.x = px + sign * def.offsetX;
    this.y = py + def.offsetY;

    this.fireCooldown -= dt;
    if (this.fireCooldown <= 0) {
      this.fireCooldown = def.fireInterval;
      this.fireRequested = true;
    }
  }

  consumeFireRequest(): boolean {
    if (!this.fireRequested) return false;
    this.fireRequested = false;
    return true;
  }

  /** Bullet specs for one wingman shot (straight up, own damage). */
  getVolley(): { vx: number; vy: number; damage: number; visual: BulletVisual } | null {
    const def = WINGMEN[this.id];
    if (def.fireInterval <= 0) return null;
    return { vx: 0, vy: -700, damage: def.damage, visual: def.visual };
  }
}