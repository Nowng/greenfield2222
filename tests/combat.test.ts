import { describe, it, expect } from 'vitest';
import { Player } from '../src/entities/Player';
import { Enemy } from '../src/entities/Enemy';
import { BulletPool } from '../src/systems/BulletPool';
import { EnemyPool, PickupPool } from '../src/systems/EnemyPool';
import {
  ComboTracker,
  rollDrops,
  scoreForKill,
  BOMB_DAMAGE,
  BOMB_DAMAGE_BOSS_FRACTION,
  COMBO_STEP,
  MULTIPLIER_CAP,
} from '../src/systems/PowerSystem';
import {
  circlesOverlap,
  findBulletEnemyHits,
  findPlayerHits,
  findBodyCollisions,
  findPickupHits,
} from '../src/systems/CollisionSystem';
import { ENEMIES } from '../src/data/enemies';

const mkPlayer = (weapon: 'laser' | 'spread' | 'pierce' = 'laser') =>
  new Player({ x: 270, y: 800, width: 540, height: 960, weapon, armor: 'basic' });

describe('damage / invulnerability (player.damage.invuln)', () => {
  it('hit -> HP loss', () => {
    const p = mkPlayer();
    const r = p.takeDamage(10, 0);
    expect(r.appliedToHp).toBe(10);
    expect(r.ignored).toBe(false);
    expect(p.hp).toBe(p.maxHp - 10);
  });

  it('invuln window ignores hits for 1s, then accepts again', () => {
    const p = mkPlayer();
    p.takeDamage(10, 0); // lands, opens window [0, 1)
    const r2 = p.takeDamage(10, 0.5);
    expect(r2.ignored).toBe(true);
    expect(p.hp).toBe(p.maxHp - 10); // unchanged
    const r3 = p.takeDamage(10, 1.0); // window closed
    expect(r3.ignored).toBe(false);
    expect(p.hp).toBe(p.maxHp - 20);
  });

  it('fatal hit sets alive=false and hp=0', () => {
    const p = mkPlayer();
    p.takeDamage(1000, 0);
    expect(p.alive).toBe(false);
    expect(p.hp).toBe(0);
    // Further damage ignored while dead.
    const r = p.takeDamage(5, 5);
    expect(r.ignored).toBe(true);
  });

  it('armor hpBonus raises maxHp', () => {
    const heavy = new Player({ x: 0, y: 0, width: 540, height: 960, weapon: 'laser', armor: 'heavy' });
    expect(heavy.maxHp).toBeGreaterThan(mkPlayer().maxHp);
  });
});

describe('shield (shield.absorb)', () => {
  it('shield absorbs before HP', () => {
    const p = mkPlayer();
    p.addShield(15);
    const r = p.takeDamage(10, 0);
    expect(r.absorbed).toBe(10);
    expect(r.appliedToHp).toBe(0);
    expect(p.shield).toBe(5);
    expect(p.hp).toBe(p.maxHp);
  });

  it('overflow damage lands on HP', () => {
    const p = mkPlayer();
    p.addShield(5);
    const r = p.takeDamage(12, 0);
    expect(r.absorbed).toBe(5);
    expect(r.appliedToHp).toBe(7);
    expect(p.shield).toBe(0);
  });
});

describe('bomb (bomb.screen-clear)', () => {
  it('useBomb spends a bomb; none left -> false', () => {
    const p = mkPlayer();
    expect(p.bombs).toBe(3);
    expect(p.useBomb()).toBe(true);
    expect(p.bombs).toBe(2);
    p.useBomb();
    p.useBomb();
    expect(p.useBomb()).toBe(false);
    expect(p.bombs).toBe(0);
  });

  it('bomb clears all enemy bullets and damages enemies', () => {
    const bulletPool = new BulletPool();
    const enemyPool = new EnemyPool();
    // 30 enemy bullets + 3 drones on screen.
    for (let i = 0; i < 30; i++) {
      bulletPool.spawn({ kind: 'enemy', x: 100 + i, y: 200, vx: 0, vy: 100, damage: 10, radius: 5, visual: 'orb' });
    }
    for (let i = 0; i < 3; i++) {
      enemyPool.spawn({ kind: 'drone', x: 100 + i * 100, y: 300 });
    }
    // Player bullets survive.
    bulletPool.spawn({ kind: 'player', x: 270, y: 700, vx: 0, vy: -900, damage: 3, radius: 4, visual: 'laser' });

    // --- bomb resolution (the scene does exactly this) ---
    for (const b of [...bulletPool.list]) {
      if (b.kind === 'enemy') bulletPool.despawn(b);
    }
    for (const e of [...enemyPool.list]) {
      const res = e.takeDamage(e.isBoss ? BOMB_DAMAGE * BOMB_DAMAGE_BOSS_FRACTION : BOMB_DAMAGE);
      if (res.killed) enemyPool.despawn(e);
    }

    expect(bulletPool.list.filter((b) => b.kind === 'enemy')).toHaveLength(0);
    expect(bulletPool.list.filter((b) => b.kind === 'player')).toHaveLength(1); // player shots kept
    // drone hp=3 < 60 -> all dead
    expect(enemyPool.list).toHaveLength(0);
  });

  it('bomb damages boss at reduced fraction', () => {
    const e = new Enemy();
    e.configure({ kind: 'boss', x: 270, y: 150 });
    const hpBefore = e.hp;
    e.takeDamage(BOMB_DAMAGE * BOMB_DAMAGE_BOSS_FRACTION);
    expect(hpBefore - e.hp).toBe(BOMB_DAMAGE * BOMB_DAMAGE_BOSS_FRACTION);
    expect(e.hp).toBeGreaterThan(0);
  });
});

describe('combo scoring (combo.score-bonus)', () => {
  it('multiplier grows with kills and caps', () => {
    const c = new ComboTracker();
    expect(c.multiplier).toBe(1); // no kills yet
    c.registerKill();
    expect(c.multiplier).toBe(1);
    for (let i = 0; i < COMBO_STEP - 1; i++) c.registerKill(); // 5 kills total
    expect(c.multiplier).toBe(2);
    for (let i = 0; i < 100; i++) c.registerKill();
    expect(c.multiplier).toBe(MULTIPLIER_CAP);
  });

  it('combo resets after the window expires', () => {
    const c = new ComboTracker(1.0);
    c.registerKill();
    c.registerKill();
    expect(c.combo).toBe(2);
    expect(c.update(0.5)).toBe(false); // still active
    expect(c.update(0.6)).toBe(true); // expired this frame
    expect(c.combo).toBe(0);
    expect(c.multiplier).toBe(1);
    expect(c.justExpired).toBe(true);
    // Next kill clears the expired flag and restarts.
    c.registerKill();
    expect(c.justExpired).toBe(false);
    expect(c.combo).toBe(1);
  });

  it('killing inside the window keeps the chain', () => {
    const c = new ComboTracker(1.0);
    c.registerKill();
    c.update(0.9);
    c.registerKill(); // refreshes the window
    c.update(0.9);
    expect(c.active).toBe(true);
    expect(c.combo).toBe(2);
  });

  it('scoreForKill applies the multiplier', () => {
    expect(scoreForKill(100, 1)).toBe(100);
    expect(scoreForKill(150, 2)).toBe(300);
    expect(scoreForKill(100, 1.5)).toBe(150);
  });
});

describe('drop table (enemy.drop-table)', () => {
  it('rollDrops respects probabilities (rng injectable)', () => {
    const def = ENEMIES.tank;
    // rng always below prob -> every listed drop fires.
    const all = rollDrops(def, () => 0);
    expect(all).toHaveLength(Object.keys(def.drops).length);
    expect(new Set(all)).toEqual(new Set(Object.keys(def.drops)));
    // rng always above prob -> nothing drops.
    expect(rollDrops(def, () => 0.999999)).toHaveLength(0);
  });

  it('every enemy def has a valid drops map', () => {
    for (const def of Object.values(ENEMIES)) {
      for (const prob of Object.values(def.drops)) {
        expect(prob).toBeGreaterThan(0);
        expect(prob).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('collision system', () => {
  it('circlesOverlap basic geometry', () => {
    expect(circlesOverlap(0, 0, 10, 15, 0, 10)).toBe(true); // touching
    expect(circlesOverlap(0, 0, 10, 25, 0, 10)).toBe(false);
  });

  it('findBulletEnemyHits pairs bullets with enemies, consumes non-pierce', () => {
    const bulletPool = new BulletPool();
    const enemyPool = new EnemyPool();
    const b1 = bulletPool.spawn({ kind: 'player', x: 100, y: 100, vx: 0, vy: -100, damage: 3, radius: 4, visual: 'laser' });
    const b2 = bulletPool.spawn({ kind: 'player', x: 300, y: 100, vx: 0, vy: -100, damage: 3, radius: 4, visual: 'laser' });
    const e1 = enemyPool.spawn({ kind: 'drone', x: 100, y: 100 });
    enemyPool.spawn({ kind: 'drone', x: 500, y: 500 }); // far away

    const hits = findBulletEnemyHits(bulletPool.list, enemyPool.list);
    expect(hits).toHaveLength(1);
    expect(hits[0].bullet).toBe(b1);
    expect(hits[0].enemy).toBe(e1);
    // b2 missed; b1 hit a non-pierce enemy -> consumed by the scene.
    expect(hits.some((h) => h.bullet === b2)).toBe(false);
  });

  it('pierce bullet passes through and hits the next enemy', () => {
    const bulletPool = new BulletPool();
    const enemyPool = new EnemyPool();
    const b = bulletPool.spawn({
      kind: 'player', x: 100, y: 100, vx: 0, vy: -100, damage: 3, radius: 4, visual: 'rail', pierceLeft: 2,
    });
    const e1 = enemyPool.spawn({ kind: 'drone', x: 100, y: 100 });
    const e2 = enemyPool.spawn({ kind: 'drone', x: 104, y: 100 });

    const hits1 = findBulletEnemyHits(bulletPool.list, enemyPool.list);
    expect(hits1).toHaveLength(2); // both enemies hit in the same frame
    // Detector is PURE: it never mutates the bullet's pierce budget.
    expect(b.pierceLeft).toBe(2);
    // The scene's consumer contract: pierceLeft P buys P pierces PLUS one
    // final hit, so a bullet is consumed only when this frame's hits EXCEED
    // the budget measured before subtraction. 2 hits vs P=2 do NOT exhaust
    // it — the bullet keeps its final hit for the next contact.
    const taken = hits1.filter((h) => h.bullet === b).length;
    expect(taken > b.pierceLeft).toBe(false); // survives: 2 hits <= P 2
    b.pierceLeft = Math.max(0, b.pierceLeft - taken);
    expect(b.pierceLeft).toBe(0);

    // Frame 2: the surviving bullet still gets exactly its final hit.
    enemyPool.despawn(e1);
    enemyPool.despawn(e2);
    const e3 = enemyPool.spawn({ kind: 'drone', x: 100, y: 100 });
    const hits2 = findBulletEnemyHits(bulletPool.list, enemyPool.list);
    expect(hits2).toHaveLength(1); // budget = 0 + 1
    const taken2 = hits2.filter((h) => h.bullet === b).length;
    expect(taken2 > b.pierceLeft).toBe(true); // 1 hit > P 0 -> consumed
    b.pierceLeft = Math.max(0, b.pierceLeft - taken2);
    bulletPool.despawn(b);
    expect(findBulletEnemyHits(bulletPool.list, enemyPool.list)).toHaveLength(0);
    expect(e3.active).toBe(true); // the detector never despawns; the scene decides
  });

  it('pierce bullet spends its full P+1 lifetime across frames', () => {
    const bulletPool = new BulletPool();
    const enemyPool = new EnemyPool();
    const b = bulletPool.spawn({
      kind: 'player', x: 100, y: 100, vx: 0, vy: 0, damage: 1, radius: 4, visual: 'rail', pierceLeft: 2,
    });
    // One overlapping enemy per "frame"; apply the scene's consumer rule
    // (consume when hits > pierceLeft, pre-subtraction) after each frame.
    for (let frame = 0; frame < 3; frame++) {
      const e = enemyPool.spawn({ kind: 'drone', x: 100, y: 100 });
      const hits = findBulletEnemyHits(bulletPool.list, enemyPool.list)
        .filter((h) => h.bullet === b);
      expect(hits).toHaveLength(1);
      expect(hits.length > b.pierceLeft).toBe(frame === 2); // only the 3rd hit consumes
      b.pierceLeft = Math.max(0, b.pierceLeft - hits.length);
      enemyPool.despawn(e);
    }
    expect(b.pierceLeft).toBe(0);
  });

  it('non-pierce bullet hits at most one enemy per frame', () => {
    const bulletPool = new BulletPool();
    const enemyPool = new EnemyPool();
    bulletPool.spawn({ kind: 'player', x: 100, y: 100, vx: 0, vy: -100, damage: 3, radius: 4, visual: 'bolt' }); // pierceLeft 0
    enemyPool.spawn({ kind: 'drone', x: 100, y: 100 });
    enemyPool.spawn({ kind: 'drone', x: 106, y: 100 });
    enemyPool.spawn({ kind: 'drone', x: 112, y: 100 });
    const hits = findBulletEnemyHits(bulletPool.list, enemyPool.list);
    expect(hits).toHaveLength(1);
  });

  it('pierce budget caps same-frame hits at pierceLeft + 1', () => {
    const bulletPool = new BulletPool();
    const enemyPool = new EnemyPool();
    bulletPool.spawn({ kind: 'player', x: 100, y: 100, vx: 0, vy: 0, damage: 1, radius: 2, visual: 'rail', pierceLeft: 1 });
    for (let i = 0; i < 4; i++) enemyPool.spawn({ kind: 'drone', x: 90 + i * 6, y: 100 });
    const hits = findBulletEnemyHits(bulletPool.list, enemyPool.list);
    expect(hits).toHaveLength(2); // pierceLeft 1 + the final hit that exhausts it
  });

  it('findPlayerHits only counts enemy bullets near the tiny hitbox', () => {
    const bulletPool = new BulletPool();
    const p = mkPlayer(); // x=270,y=800, hitboxRadius=5
    bulletPool.spawn({ kind: 'enemy', x: 272, y: 800, vx: 0, vy: 0, damage: 10, radius: 5, visual: 'orb' }); // hit
    bulletPool.spawn({ kind: 'enemy', x: 320, y: 800, vx: 0, vy: 0, damage: 10, radius: 5, visual: 'orb' }); // miss
    bulletPool.spawn({ kind: 'player', x: 270, y: 800, vx: 0, vy: 0, damage: 3, radius: 4, visual: 'laser' }); // wrong kind
    const hits = findPlayerHits(bulletPool.list, p);
    expect(hits).toHaveLength(1);
  });

  it('findBodyCollisions detects ramming', () => {
    const enemyPool = new EnemyPool();
    const p = mkPlayer();
    enemyPool.spawn({ kind: 'drone', x: 270, y: 800 }); // on top of player
    enemyPool.spawn({ kind: 'drone', x: 100, y: 100 });
    const hits = findBodyCollisions(enemyPool.list, p);
    expect(hits).toHaveLength(1);
  });

  it('findPickupHits uses a generous collect radius', () => {
    const pickupPool = new PickupPool();
    const p = mkPlayer();
    pickupPool.spawn('coin', 290, 800); // within 34px
    pickupPool.spawn('coin', 400, 800); // far
    const hits = findPickupHits(pickupPool.list, p);
    expect(hits).toHaveLength(1);
  });
});