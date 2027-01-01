/**
 * Bullet — pure-data projectile entity.
 *
 * Design decision: gameplay state lives in plain data objects; Phaser
 * sprites are attached lazily by the scene (bullet.sprite). This keeps
 * the whole simulation unit-testable under vitest/node without a DOM,
 * and lets the pool recycle data objects with zero GC pressure.
 */

export type BulletKind = 'player' | 'enemy';

/** Visual variants map to procedural textures in TextureFactory. */
export type BulletVisual = 'bolt' | 'laser' | 'pellet' | 'rail' | 'orb' | 'needle' | 'spark';

export interface BulletSpawnOpts {
  kind: BulletKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  visual: BulletVisual;
  pierceLeft?: number;
}

export class Bullet {
  active = false;
  kind: BulletKind = 'player';
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  damage = 1;
  radius = 4;
  visual: BulletVisual = 'bolt';
  /** Remaining enemies this bullet can pass through (0 = dies on first hit). */
  pierceLeft = 0;
  /** True once the graze system has scored this bullet (cleared on recycle). */
  grazed = false;
  /** Seconds alive; used for lifetime culling and trail effects. */
  age = 0;
  /** Attached by the rendering layer; null in headless tests. */
  sprite: import('phaser').GameObjects.Sprite | null = null;

  reset(): void {
    this.active = false;
    this.kind = 'player';
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.damage = 1;
    this.radius = 4;
    this.visual = 'bolt';
    this.pierceLeft = 0;
    this.grazed = false;
    this.age = 0;
  }

  apply(opts: BulletSpawnOpts): void {
    this.active = true;
    this.kind = opts.kind;
    this.x = opts.x;
    this.y = opts.y;
    this.vx = opts.vx;
    this.vy = opts.vy;
    this.damage = opts.damage;
    this.radius = opts.radius;
    this.visual = opts.visual;
    this.pierceLeft = opts.pierceLeft ?? 0;
    this.age = 0;
  }

  /** Advance position; returns false when off-screen (for culling). */
  update(dt: number, width: number, height: number): boolean {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.age += dt;
    const margin = 40;
    return !(
      this.x < -margin ||
      this.x > width + margin ||
      this.y < -margin ||
      this.y > height + margin
    );
  }
}