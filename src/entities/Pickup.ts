/**
 * Pickup — dropped item entity (weapon upgrade / shield / bomb / coin).
 * Drifts downward with a gentle sway; collected by player overlap.
 */
export type PickupKind = 'weapon' | 'shield' | 'bomb' | 'coin';

const FALL_SPEED = 90;

export class Pickup {
  active = false;
  kind: PickupKind = 'coin';
  x = 0;
  y = 0;
  private age = 0;
  private baseX = 0;
  sprite: import('phaser').GameObjects.Sprite | null = null;

  reset(): void {
    this.active = false;
    this.kind = 'coin';
    this.x = 0;
    this.y = 0;
    this.age = 0;
    this.baseX = 0;
  }

  configure(kind: PickupKind, x: number, y: number): void {
    this.active = true;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.baseX = x;
    this.age = 0;
  }

  /** Returns false when fallen off-screen (cull). */
  update(dt: number, height: number): boolean {
    if (!this.active) return false;
    this.age += dt;
    this.y += FALL_SPEED * dt;
    this.x = this.baseX + Math.sin(this.age * 3) * 14;
    return this.y < height + 30;
  }
}