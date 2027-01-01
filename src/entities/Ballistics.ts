/**
 * Ballistics — pure functions turning a weapon level spec into projectile
 * vectors. No Phaser, no side effects: fully unit-testable.
 *
 * Coordinate convention: +y is down (screen coords). Players fire "up",
 * i.e. facing angle -PI/2.
 */
import type { WeaponId } from '../data/weapons';
import { getLevelSpec, WEAPONS } from '../data/weapons';
import type { BulletVisual } from './Bullet';

export interface ProjectileSpec {
  /** Spawn offset from the firing origin, perpendicular to facing. */
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  visual: BulletVisual;
  pierceLeft: number;
}

export const UP_ANGLE = -Math.PI / 2;

/**
 * Compute one volley for a weapon at a level.
 * - laser/pierce: parallel beams/rails spaced perpendicular to facing.
 * - spread: fan of pellets across spreadDeg centered on facing.
 */
export function computeVolley(
  weaponId: WeaponId,
  level: number,
  originX: number,
  originY: number,
  facing: number = UP_ANGLE,
): ProjectileSpec[] {
  const def = WEAPONS[weaponId];
  const spec = getLevelSpec(weaponId, level);
  const count = spec.count;
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  // Perpendicular unit vector for parallel-beam offsets.
  const px = -sin;
  const py = cos;
  const out: ProjectileSpec[] = [];

  if (def.kind === 'spread') {
    const spreadRad = ((spec.spreadDeg ?? 30) * Math.PI) / 180;
    for (let i = 0; i < count; i++) {
      // Evenly distribute across the arc; t in [-0.5, 0.5].
      const t = count === 1 ? 0 : i / (count - 1) - 0.5;
      const angle = facing + t * spreadRad;
      out.push({
        ox: 0,
        oy: 0,
        vx: Math.cos(angle) * spec.projectileSpeed,
        vy: Math.sin(angle) * spec.projectileSpeed,
        damage: spec.damage,
        radius: spec.radius,
        visual: spec.visual,
        pierceLeft: 0,
      });
    }
    return out;
  }

  // laser / pierce: parallel beams offset along the perpendicular.
  const spacing = spec.spacing ?? 14;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i - (count - 1) / 2;
    out.push({
      ox: px * t * spacing,
      oy: py * t * spacing,
      vx: cos * spec.projectileSpeed,
      vy: sin * spec.projectileSpeed,
      damage: spec.damage,
      radius: spec.radius,
      visual: spec.visual,
      pierceLeft: spec.pierce ?? 0,
    });
  }
  return out;
}

/** Total DPS estimate for UI/debug (damage per volley / interval). */
export function estimateDps(weaponId: WeaponId, level: number): number {
  const spec = getLevelSpec(weaponId, level);
  return (spec.damage * spec.count) / spec.fireInterval;
}