/**
 * CollisionSystem — pure circle-overlap resolution for the battle scene.
 *
 * All entities expose x/y/radius-ish fields; the scene owns pooling and
 * rendering, this module owns *who hit whom*. Returning hit lists (rather
 * than mutating) keeps the resolution order explicit and testable.
 */
import type { Bullet } from '../entities/Bullet';
import type { Enemy } from '../entities/Enemy';
import type { Pickup } from '../entities/Pickup';

export interface HitPoint {
  x: number;
  y: number;
}

export function circlesOverlap(
  x1: number, y1: number, r1: number,
  x2: number, y2: number, r2: number,
): boolean {
  const dx = x1 - x2;
  const dy = y1 - y2;
  const rr = r1 + r2;
  return dx * dx + dy * dy <= rr * rr;
}

/**
 * Player bullets that hit an enemy this frame. Pure detection: never mutates
 * the bullets. A bullet may hit up to `pierceLeft + 1` enemies per call
 * (pierceLeft 0 = dies on the first hit); the caller spends the budget after
 * damage resolution and despawns exhausted bullets.
 */
export function findBulletEnemyHits(
  bullets: readonly Bullet[],
  enemies: readonly Enemy[],
): Array<{ bullet: Bullet; enemy: Enemy }> {
  const hits: Array<{ bullet: Bullet; enemy: Enemy }> = [];
  for (const b of bullets) {
    if (b.kind !== 'player') continue;
    const budget = b.pierceLeft + 1;
    let taken = 0;
    for (const e of enemies) {
      if (!e.active) continue;
      if (taken >= budget) break;
      if (circlesOverlap(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
        hits.push({ bullet: b, enemy: e });
        taken++;
      }
    }
  }
  return hits;
}

/** Enemy bullets that hit the player core (tiny hitbox). */
export function findPlayerHits(
  bullets: readonly Bullet[],
  player: { x: number; y: number; hitboxRadius: number },
): Bullet[] {
  const hits: Bullet[] = [];
  for (const b of bullets) {
    if (b.kind !== 'enemy') continue;
    if (circlesOverlap(b.x, b.y, b.radius, player.x, player.y, player.hitboxRadius)) {
      hits.push(b);
    }
  }
  return hits;
}

/** Enemy bodies overlapping the player (ramming damage). */
export function findBodyCollisions(
  enemies: readonly Enemy[],
  player: { x: number; y: number; hitboxRadius: number },
): Enemy[] {
  const hits: Enemy[] = [];
  for (const e of enemies) {
    if (!e.active) continue;
    if (circlesOverlap(e.x, e.y, e.radius, player.x, player.y, player.hitboxRadius + 6)) {
      hits.push(e);
    }
  }
  return hits;
}

/** Pickups overlapping the player's collection radius (generous magnet). */
export function findPickupHits(
  pickups: readonly Pickup[],
  player: { x: number; y: number },
  collectRadius = 34,
): Pickup[] {
  const hits: Pickup[] = [];
  for (const p of pickups) {
    if (!p.active) continue;
    if (circlesOverlap(p.x, p.y, 12, player.x, player.y, collectRadius)) {
      hits.push(p);
    }
  }
  return hits;
}

/** Bullet overlap point for FX (midpoint between centers). */
export function hitPoint(b: HitPoint, e: HitPoint): HitPoint {
  return { x: (b.x + e.x) / 2, y: (b.y + e.y) / 2 };
}