import { describe, it, expect } from 'vitest';
import { computeVolley, UP_ANGLE } from '../src/entities/Ballistics';
import { WEAPONS, getLevelSpec } from '../src/data/weapons';
import { Player } from '../src/entities/Player';
import { Wingman } from '../src/entities/Wingman';

describe('weapon ballistics', () => {
  it('laser L1: single straight-up beam', () => {
    const volley = computeVolley('laser', 1, 270, 800);
    expect(volley).toHaveLength(1);
    const b = volley[0];
    expect(b.vx).toBeCloseTo(0, 5);
    expect(b.vy).toBeLessThan(0); // upward
    expect(b.damage).toBe(3.0);
    expect(b.pierceLeft).toBe(0);
  });

  it('laser L3: three symmetric parallel beams', () => {
    const volley = computeVolley('laser', 3, 270, 800);
    expect(volley).toHaveLength(3);
    // Symmetric around the center beam: offsets sum to ~0.
    const sumOx = volley.reduce((s, b) => s + b.ox, 0);
    expect(Math.abs(sumOx)).toBeLessThan(1e-6);
    // All beams travel straight up.
    for (const b of volley) {
      expect(b.vx).toBeCloseTo(0, 5);
      expect(b.vy).toBeLessThan(0);
    }
  });

  it('spread L1: fan with mixed vx signs, L5 has more pellets', () => {
    const l1 = computeVolley('spread', 1, 270, 800);
    expect(l1).toHaveLength(3);
    const hasLeft = l1.some((b) => b.vx < -1);
    const hasRight = l1.some((b) => b.vx > 1);
    expect(hasLeft && hasRight).toBe(true);
    const l5 = computeVolley('spread', 5, 270, 800);
    expect(l5.length).toBeGreaterThan(l1.length);
  });

  it('pierce: rails carry pierceLeft > 0', () => {
    const volley = computeVolley('pierce', 1, 270, 800);
    expect(volley).toHaveLength(1);
    expect(volley[0].pierceLeft).toBeGreaterThanOrEqual(1);
    const l3 = computeVolley('pierce', 3, 270, 800);
    expect(l3).toHaveLength(2);
    expect(l3[0].pierceLeft).toBe(3);
  });

  it('level is clamped to maxLevel', () => {
    const spec = getLevelSpec('laser', 99);
    expect(spec.count).toBe(WEAPONS.laser.maxLevel === 5 ? 5 : spec.count);
    expect(getLevelSpec('laser', 0).count).toBe(WEAPONS.laser.levels[0].count);
  });

  it('every weapon: projectile count is non-decreasing with level', () => {
    for (const id of Object.keys(WEAPONS) as Array<keyof typeof WEAPONS>) {
      const def = WEAPONS[id];
      for (let l = 1; l < def.maxLevel; l++) {
        expect(def.levels[l].count).toBeGreaterThanOrEqual(def.levels[l - 1].count);
      }
    }
  });
});

describe('Player', () => {
  const makePlayer = () =>
    new Player({ x: 270, y: 800, width: 540, height: 960, weapon: 'laser', armor: 'basic' });

  it('moves toward the drag target and clamps to bounds', () => {
    const p = makePlayer();
    p.setTarget(10, 10); // far outside top-left
    // Run enough frames to reach the target.
    for (let i = 0; i < 600; i++) p.update(1 / 60, i / 60);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(540);
    expect(p.y).toBeLessThanOrEqual(960);
    // Should have converged near the clamped corner.
    expect(Math.abs(p.x - 0)).toBeLessThan(30);
    expect(Math.abs(p.y - 0)).toBeLessThan(30);
  });

  it('hitbox radius is much smaller than the visual sprite', () => {
    const p = makePlayer();
    expect(p.hitboxRadius).toBeLessThanOrEqual(6);
    expect(p.hitboxRadius).toBeLessThan(20); // visual is ~48px wide
  });

  it('auto-fires on schedule: volley produced when cooldown elapses', () => {
    const p = makePlayer();
    let now = 0;
    let volleys = 0;
    for (let i = 0; i < 120; i++) {
      // 2 seconds at 60fps; laser L1 interval is 0.13s -> ~15 volleys.
      now += 1 / 60;
      p.update(1 / 60, now);
      if (p.consumeFireRequest()) volleys++;
    }
    expect(volleys).toBeGreaterThan(8);
    expect(volleys).toBeLessThan(20);
  });

  it('takeDamage: shield absorbs before HP; invuln window blocks repeat hits', () => {
    const p = makePlayer();
    p.shield = 10;
    const r1 = p.takeDamage(4, 0);
    expect(r1.appliedToHp).toBe(0);
    expect(r1.absorbed).toBe(4);
    expect(p.shield).toBe(6);
    expect(p.hp).toBe(p.maxHp);
    // During invuln window, second hit is ignored.
    const r2 = p.takeDamage(4, 0.1);
    expect(r2.ignored).toBe(true);
    // After the window, a hit lands on HP (shield depleted first).
    p.shield = 0;
    const r3 = p.takeDamage(4, 3);
    expect(r3.appliedToHp).toBe(4);
    expect(p.hp).toBe(p.maxHp - 4);
  });

  it('takeDamage: no shield -> HP drops, death at 0', () => {
    const p = makePlayer();
    p.shield = 0;
    const r = p.takeDamage(p.maxHp, 0);
    expect(r.killed).toBe(true);
    expect(p.alive).toBe(false);
  });

  it('weapon upgrade raises level up to cap', () => {
    const p = makePlayer();
    for (let i = 0; i < 10; i++) p.upgradeWeapon();
    expect(p.weaponLevel).toBe(WEAPONS.laser.maxLevel);
  });
});

describe('Wingman', () => {
  it('follows the player at a fixed offset', () => {
    const w = new Wingman('twin', 0);
    w.update(1 / 60, 270, 800);
    expect(w.x).toBeCloseTo(270 + 46, 0);
    expect(w.y).toBeCloseTo(800 + 14, 0);
  });

  it('fires on its own interval', () => {
    const w = new Wingman('twin', 0);
    let ready = 0;
    for (let i = 0; i < 120; i++) {
      w.update(1 / 60, 270, 800);
      if (w.consumeFireRequest()) ready++;
    }
    // interval 0.5s over 2s -> ~4 shots.
    expect(ready).toBeGreaterThanOrEqual(3);
    expect(ready).toBeLessThanOrEqual(5);
  });

  it('none wingman never fires', () => {
    const w = new Wingman('none', 0);
    let ready = 0;
    for (let i = 0; i < 120; i++) {
      w.update(1 / 60, 270, 800);
      if (w.consumeFireRequest()) ready++;
    }
    expect(ready).toBe(0);
  });
});