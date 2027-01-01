import { describe, it, expect } from 'vitest';
import { Pool, BulletPool } from '../src/systems/BulletPool';
import type { BulletSpawnOpts } from '../src/entities/Bullet';

describe('Pool<T>', () => {
  it('reuses released instances without new allocation', () => {
    let factoryCalls = 0;
    const pool = new Pool<number>(
      () => {
        factoryCalls++;
        return 0;
      },
      (n) => void n,
    );
    const a = pool.acquire();
    const b = pool.acquire();
    expect(factoryCalls).toBe(2);
    pool.release(a);
    pool.release(b);
    const c = pool.acquire();
    const d = pool.acquire();
    // No new instances: we got the released ones back.
    expect(factoryCalls).toBe(2);
    expect(c).toBe(a);
    expect(d).toBe(b);
  });

  it('tracks active and free counts', () => {
    const pool = new Pool<object>(() => ({}), () => undefined, 5);
    expect(pool.freeCount).toBe(5);
    expect(pool.activeCount).toBe(0);
    const x = pool.acquire();
    expect(pool.activeCount).toBe(1);
    expect(pool.freeCount).toBe(4);
    pool.release(x);
    expect(pool.activeCount).toBe(0);
    expect(pool.freeCount).toBe(5);
  });

  it('reset hook runs on acquire', () => {
    const pool = new Pool<{ v: number }>(
      () => ({ v: 99 }),
      (item) => {
        item.v = 0;
      },
    );
    const item = pool.acquire();
    expect(item.v).toBe(0);
  });
});

describe('BulletPool', () => {
  const opts: BulletSpawnOpts = {
    kind: 'player',
    x: 100,
    y: 100,
    vx: 0,
    vy: -600,
    damage: 2,
    radius: 4,
    visual: 'bolt',
  };

  it('spawn/despawn reuses Bullet instances', () => {
    const pool = new BulletPool();
    const first = pool.spawn(opts);
    const second = pool.spawn(opts);
    expect(first).not.toBe(second);
    pool.despawn(first);
    pool.despawn(second);
    const third = pool.spawn(opts);
    // LIFO free list: third must be one of the two released instances,
    // proving no new Bullet was allocated.
    expect([first, second]).toContain(third);
    expect(pool.list.length).toBe(1);
  });

  it('despawn removes from active list (swap-remove)', () => {
    const pool = new BulletPool();
    const a = pool.spawn(opts);
    const b = pool.spawn({ ...opts, x: 200 });
    const c = pool.spawn({ ...opts, x: 300 });
    expect(pool.list.length).toBe(3);
    pool.despawn(b);
    expect(pool.list.length).toBe(2);
    expect(pool.list).toContain(a);
    expect(pool.list).toContain(c);
    expect(pool.list).not.toContain(b);
  });

  it('clear releases everything', () => {
    const pool = new BulletPool();
    for (let i = 0; i < 50; i++) pool.spawn({ ...opts, x: i });
    expect(pool.list.length).toBe(50);
    pool.clear();
    expect(pool.list.length).toBe(0);
    expect(pool.pool.activeCount).toBe(0);
  });

  it('reset clears the graze flag on recycled bullets', () => {
    const pool = new BulletPool();
    const b = pool.spawn({ ...opts });
    b.grazed = true;
    pool.despawn(b);
    const b2 = pool.spawn({ ...opts });
    expect(b2.grazed).toBe(false);
  });

  it('spawn applies all fields', () => {
    const pool = new BulletPool();
    const b = pool.spawn({ ...opts, pierceLeft: 3, damage: 7, radius: 9, visual: 'rail' });
    expect(b.x).toBe(100);
    expect(b.vy).toBe(-600);
    expect(b.damage).toBe(7);
    expect(b.radius).toBe(9);
    expect(b.pierceLeft).toBe(3);
    expect(b.visual).toBe('rail');
    expect(b.kind).toBe('player');
  });
});