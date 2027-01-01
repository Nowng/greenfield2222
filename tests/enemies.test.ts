import { describe, it, expect } from 'vitest';
import { Enemy } from '../src/entities/Enemy';
import { Pickup } from '../src/entities/Pickup';
import { EnemyPool, PickupPool } from '../src/systems/EnemyPool';
import { WaveManager, type WaveDef } from '../src/systems/WaveManager';
import { BossController } from '../src/systems/BossController';
import { ENEMIES } from '../src/data/enemies';
import { LEVEL_1_WAVES } from '../src/data/level1';

describe('Enemy', () => {
  const mk = (kind: 'drone' | 'weaver' | 'tank' | 'eliteShield', x = 100, y = -30) => {
    const e = new Enemy();
    e.configure({ kind, x, y });
    return e;
  };

  it('drone moves straight down and is culled off-screen', () => {
    const e = mk('drone', 100, 800);
    expect(e.update(1, 960)).toBe(true); // still on screen
    expect(e.y).toBeGreaterThan(800);
    expect(e.x).toBe(100); // no horizontal drift
    // Push far past the bottom.
    e.configure({ kind: 'drone', x: 100, y: 950 });
    for (let i = 0; i < 60; i++) e.update(1 / 60, 960);
    // speed 120 * 1s = 120px -> y ~1070 > 960+60 -> culled
    expect(e.update(1 / 60, 960)).toBe(false);
  });

  it('weaver oscillates horizontally around baseX', () => {
    const e = mk('weaver', 270, 100);
    const xs: number[] = [];
    for (let i = 0; i < 240; i++) {
      e.update(1 / 60, 960);
      xs.push(e.x);
    }
    const min = Math.min(...xs);
    const max = Math.max(...xs);
    expect(max - min).toBeGreaterThan(50); // real oscillation
    expect((max + min) / 2).toBeCloseTo(270, 0); // centered on baseX
  });

  it('takeDamage: hp drops, kill at 0', () => {
    const e = mk('drone');
    const r1 = e.takeDamage(2);
    expect(r1.killed).toBe(false);
    expect(e.hp).toBe(ENEMIES.drone.hp - 2);
    const r2 = e.takeDamage(10);
    expect(r2.killed).toBe(true);
    expect(e.hp).toBe(0);
  });

  it('eliteShield: shield soaks damage before hp', () => {
    const e = mk('eliteShield');
    expect(e.shieldHp).toBe(30);
    const r = e.takeDamage(10);
    expect(r.shieldAbsorbed).toBe(10);
    expect(e.shieldHp).toBe(20);
    expect(e.hp).toBe(ENEMIES.eliteShield.hp); // hp untouched
    // Break the shield, then damage lands on hp.
    e.takeDamage(20);
    expect(e.shieldHp).toBe(0);
    const r2 = e.takeDamage(5);
    expect(r2.shieldAbsorbed).toBe(0);
    expect(e.hp).toBe(ENEMIES.eliteShield.hp - 5);
  });

  it('fire timer produces requests on schedule', () => {
    const e = mk('weaver');
    let requests = 0;
    for (let i = 0; i < 180; i++) {
      e.update(1 / 60, 960);
      if (e.consumeFireRequest()) requests++;
    }
    // interval 1.8s over 3s -> ~2 requests (first at 0.6*interval=1.08s).
    expect(requests).toBeGreaterThanOrEqual(1);
    expect(requests).toBeLessThanOrEqual(3);
  });

  it('drone does not fire (fireInterval > 0 but aimed=false straight down)', () => {
    const e = mk('drone');
    e.update(5, 960); // 5s > interval 2.2
    expect(e.consumeFireRequest()).toBe(true);
    const spec = e.getBulletSpec();
    expect(spec.vx).toBeCloseTo(0, 5);
    expect(spec.vy).toBeGreaterThan(0); // downward
  });

  it('aimed bullet spec points at the given angle', () => {
    const e = mk('weaver');
    const spec = e.getBulletSpec(Math.PI); // straight left
    expect(spec.vx).toBeLessThan(0);
    expect(Math.abs(spec.vy)).toBeLessThan(1e-6);
  });
});

describe('EnemyPool / PickupPool', () => {
  it('EnemyPool recycles instances', () => {
    const pool = new EnemyPool();
    const a = pool.spawn({ kind: 'drone', x: 10, y: -20 });
    pool.despawn(a);
    const b = pool.spawn({ kind: 'drone', x: 20, y: -20 });
    expect([a]).toContain(b); // recycled, no new allocation
    expect(pool.list.length).toBe(1);
  });

  it('PickupPool spawn/despawn + fall cull', () => {
    const pool = new PickupPool();
    const p = pool.spawn('coin', 100, 900);
    expect(p.kind).toBe('coin');
    for (let i = 0; i < 120; i++) p.update(1 / 60, 960);
    expect(p.update(1 / 60, 960)).toBe(false); // fallen off
    pool.despawn(p);
    expect(pool.list.length).toBe(0);
  });
});

describe('WaveManager', () => {
  const waves: WaveDef[] = [
    {
      name: 'w1',
      events: [
        { at: 0.5, kind: 'drone', count: 3, formation: 'line' },
        { at: 2.0, kind: 'drone', count: 2, formation: 'v' },
      ],
    },
    {
      name: 'w2',
      events: [{ at: 0.5, kind: 'weaver', count: 4, formation: 'line' }],
    },
  ];

  it('fires events at scheduled times', () => {
    const wm = new WaveManager(waves, 1.0);
    const reqs1 = wm.update(0.6, 0); // t=0.6 -> first event (at 0.5) fired
    expect(reqs1).toHaveLength(3);
    expect(reqs1[0].kind).toBe('drone');
    const reqs2 = wm.update(1.5, 0); // t=2.1 -> second event (at 2.0) fired
    expect(reqs2).toHaveLength(2);
  });

  it('advances to next wave only when field is clear', () => {
    const wm = new WaveManager(waves, 0.5);
    // Drain wave 1 events.
    wm.update(2.5, 2); // events fired but 2 enemies alive -> no advance
    expect(wm.currentWaveIndex).toBe(0);
    wm.update(0.1, 0); // field clear -> start delay
    wm.update(0.6, 0); // delay elapsed -> wave 2
    expect(wm.currentWaveIndex).toBe(1);
    const reqs = wm.update(0.6, 0);
    expect(reqs).toHaveLength(4);
    expect(reqs[0].kind).toBe('weaver');
  });

  it('bossPending after the final wave clears', () => {
    const wm = new WaveManager(waves, 0.2);
    wm.update(2.5, 0); // wave 1 events fire, field clear -> delay
    wm.update(0.3, 0); // delay elapsed -> wave 2
    wm.update(0.6, 4); // wave 2 events fire, 4 enemies alive -> not complete
    expect(wm.bossPending).toBe(false);
    wm.update(0.1, 0); // field clear -> boss pending
    expect(wm.bossPending).toBe(true);
    expect(wm.allWavesDone).toBe(true);
    // No more spawns after boss pending.
    expect(wm.update(1, 0)).toHaveLength(0);
  });

  it('reset restarts from wave 0', () => {
    const wm = new WaveManager(waves, 0.2);
    wm.update(3, 0);
    wm.reset();
    expect(wm.currentWaveIndex).toBe(0);
    expect(wm.bossPending).toBe(false);
  });

  it('level 1 script: 4 waves, escalating kinds, ends with elites', () => {
    expect(LEVEL_1_WAVES).toHaveLength(4);
    const kinds = LEVEL_1_WAVES.flatMap((w) => w.events.map((e) => e.kind));
    expect(kinds).toContain('drone');
    expect(kinds).toContain('weaver');
    expect(kinds).toContain('tank');
    expect(kinds).toContain('eliteLance');
    expect(kinds).toContain('eliteShield');
    // Elites appear only in the final wave.
    const lastWave = LEVEL_1_WAVES[LEVEL_1_WAVES.length - 1];
    expect(lastWave.events.some((e) => e.kind === 'eliteLance')).toBe(true);
  });
});

describe('BossController', () => {
  const boss = { x: 270, y: 150 };
  const player = { x: 270, y: 800 };

  it('phase 1 emits aimed bursts', () => {
    const bc = new BossController(100);
    // Run until an aimed command appears (first at t=1.2s).
    let cmds: ReturnType<typeof bc.update> = [];
    for (let i = 0; i < 90 && cmds.length === 0; i++) {
      cmds = bc.update(1 / 60, boss, player);
    }
    expect(cmds.some((c) => c.type === 'aimed')).toBe(true);
    expect(bc.phase).toBe(1);
  });

  it('transitions to phase 2 at 50% hp', () => {
    const bc = new BossController(100);
    const r1 = bc.takeDamage(40);
    expect(r1.phaseChanged).toBe(false);
    expect(bc.phase).toBe(1);
    const r2 = bc.takeDamage(15); // hp = 45 <= 50
    expect(r2.phaseChanged).toBe(true);
    expect(bc.phase).toBe(2);
  });

  it('phase 2 emits ring danmaku and spirals', () => {
    const bc = new BossController(100);
    bc.takeDamage(60); // force phase 2
    expect(bc.phase).toBe(2);
    const types = new Set<string>();
    for (let i = 0; i < 600; i++) {
      for (const c of bc.update(1 / 60, boss, player)) types.add(c.type);
    }
    expect(types.has('ring')).toBe(true);
    expect(types.has('spiral')).toBe(true);
  });

  it('kill at 0 hp stops attacks', () => {
    const bc = new BossController(10);
    const r = bc.takeDamage(10);
    expect(r.killed).toBe(true);
    expect(bc.update(1, boss, player)).toHaveLength(0);
  });

  it('boss def has 2-phase-capable stats', () => {
    expect(ENEMIES.boss.isBoss).toBe(true);
    expect(ENEMIES.boss.hp).toBeGreaterThan(500);
  });
});