import { describe, it, expect, beforeEach } from 'vitest';
import { EventBus } from '../src/core/EventBus';
import { AudioEngine } from '../src/core/AudioEngine';
import { SaveState } from '../src/core/SaveState';

/* ------------------------------------------------------------------ */
/* EventBus                                                            */
/* ------------------------------------------------------------------ */

describe('EventBus', () => {
  let bus: EventBus;
  beforeEach(() => {
    bus = new EventBus();
  });

  it('delivers payloads to subscribers', () => {
    const seen: number[] = [];
    bus.on('score', (n: number) => seen.push(n));
    bus.emit('score', 10);
    bus.emit('score', 20);
    expect(seen).toEqual([10, 20]);
  });

  it('unsubscribe stops delivery', () => {
    let count = 0;
    const off = bus.on('x', () => count++);
    bus.emit('x');
    off();
    bus.emit('x');
    expect(count).toBe(1);
  });

  it('once fires exactly once', () => {
    let count = 0;
    bus.once('y', () => count++);
    bus.emit('y');
    bus.emit('y');
    expect(count).toBe(1);
  });

  it('emit with no subscribers is a no-op', () => {
    expect(() => bus.emit('nothing', 1, 2, 3)).not.toThrow();
  });

  it('clear removes all listeners', () => {
    let count = 0;
    bus.on('z', () => count++);
    bus.clear();
    bus.emit('z');
    expect(count).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* AudioEngine (mocked Web Audio)                                      */
/* ------------------------------------------------------------------ */

function makeParam(value = 0) {
  return {
    value,
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
    setTargetAtTime: () => undefined,
    cancelScheduledValues: () => undefined,
  };
}

function makeNode(extra: Record<string, unknown> = {}) {
  return {
    connect: () => undefined,
    disconnect: () => undefined,
    ...extra,
  };
}

function makeMockAudioContext() {
  const ctx = {
    currentTime: 0,
    state: 'running',
    destination: makeNode(),
    resume: () => Promise.resolve(),
    createGain: () => makeNode({ gain: makeParam(1) }),
    createOscillator: () =>
      makeNode({
        type: 'sine',
        frequency: makeParam(440),
        detune: makeParam(0),
        start: () => undefined,
        stop: () => undefined,
      }),
    createBufferSource: () =>
      makeNode({
        buffer: null,
        loop: false,
        start: () => undefined,
        stop: () => undefined,
      }),
    createBiquadFilter: () =>
      makeNode({
        type: 'lowpass',
        frequency: makeParam(350),
        Q: makeParam(1),
      }),
    createDynamicsCompressor: () =>
      makeNode({
        threshold: makeParam(-24),
        knee: makeParam(30),
        ratio: makeParam(12),
        attack: makeParam(0.003),
        release: makeParam(0.25),
      }),
    createBuffer: (channels: number, length: number, sampleRate: number) => ({
      numberOfChannels: channels,
      length,
      sampleRate,
      getChannelData: () => new Float32Array(length),
    }),
  };
  return ctx as unknown as AudioContext;
}

describe('AudioEngine', () => {
  let engine: AudioEngine;
  beforeEach(() => {
    engine = new AudioEngine(() => makeMockAudioContext());
  });

  it('creates master/music/sfx buses on construction', () => {
    const v = engine.getVolumes();
    expect(v.master).toBeGreaterThan(0);
    expect(v.music).toBeGreaterThan(0);
    expect(v.sfx).toBeGreaterThan(0);
  });

  it('clamps volume setters to [0,1]', () => {
    engine.setMasterVolume(2);
    engine.setSfxVolume(-1);
    const v = engine.getVolumes();
    expect(v.master).toBe(1);
    expect(v.sfx).toBe(0);
  });

  it('playSfx does not throw for every sound name', () => {
    const names = [
      'shoot',
      'explode',
      'pickup',
      'shield',
      'upgrade',
      'warning',
      'bossSkill',
      'bomb',
      'phase',
    ] as const;
    for (const n of names) {
      expect(() => engine.playSfx(n)).not.toThrow();
    }
  });

  it('playBgm switches variant and stops the previous one', () => {
    engine.playBgm('level');
    expect(engine.currentBgm).toBe('level');
    engine.playBgm('boss');
    expect(engine.currentBgm).toBe('boss');
    engine.stopBgm();
    expect(engine.currentBgm).toBeNull();
  });

  it('playBgm with the same variant is idempotent', () => {
    engine.playBgm('menu');
    engine.playBgm('menu');
    expect(engine.currentBgm).toBe('menu');
  });
});

/* ------------------------------------------------------------------ */
/* SaveState                                                           */
/* ------------------------------------------------------------------ */

function makeMockStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
    clear: () => map.clear(),
    _map: map,
  };
}

describe('SaveState', () => {
  let storage: ReturnType<typeof makeMockStorage>;
  beforeEach(() => {
    storage = makeMockStorage();
  });

  it('returns defaults when nothing stored', () => {
    const save = new SaveState(storage as unknown as Storage);
    const data = save.load();
    expect(data.volumes.master).toBeGreaterThan(0);
    expect(data.loadout.weapon).toBe('laser');
    expect(data.bestScore.level).toBe(0);
  });

  it('round-trips volumes and loadout', () => {
    const save = new SaveState(storage as unknown as Storage);
    save.update((d) => {
      d.volumes.master = 0.5;
      d.loadout.weapon = 'spread';
      d.loadout.wingman = 'twin';
    });
    const reloaded = new SaveState(storage as unknown as Storage).load();
    expect(reloaded.volumes.master).toBe(0.5);
    expect(reloaded.loadout.weapon).toBe('spread');
    expect(reloaded.loadout.wingman).toBe('twin');
  });

  it('records best scores', () => {
    const save = new SaveState(storage as unknown as Storage);
    save.recordScore('level', 1234);
    save.recordScore('level', 999);
    save.recordScore('endless', 5000);
    const data = save.load();
    expect(data.bestScore.level).toBe(1234);
    expect(data.bestScore.endless).toBe(5000);
  });

  it('survives corrupted storage', () => {
    storage.setItem('greenfield2222.save', '{not json');
    const save = new SaveState(storage as unknown as Storage);
    expect(() => save.load()).not.toThrow();
    expect(save.load().bestScore.level).toBe(0);
  });
});