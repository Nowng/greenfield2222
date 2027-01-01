/**
 * WaveManager — time-based wave scripting (pure logic, unit-testable).
 *
 * A wave is a list of spawn events at relative times. When every event of
 * the current wave has fired AND the field is clear (aliveEnemies === 0),
 * the next wave starts after `waveDelay` seconds. After the last wave
 * clears, `bossPending` flips true — the scene then spawns the boss.
 */
import type { EnemyKind } from '../data/enemies';

export type Formation = 'line' | 'v' | 'random';

export interface SpawnEvent {
  /** Seconds after wave start. */
  at: number;
  kind: EnemyKind;
  count: number;
  formation: Formation;
}

export interface WaveDef {
  name: string;
  events: SpawnEvent[];
}

export interface SpawnRequest {
  kind: EnemyKind;
  formation: Formation;
  /** Index within the event's count (for formation placement). */
  index: number;
  count: number;
}

export class WaveManager {
  private waveIndex = 0;
  private waveTime = 0;
  private eventCursor = 0;
  private interWaveTimer = 0;
  private waitingForDelay = false;
  private _bossPending = false;
  private allDone = false;

  constructor(
    private waves: WaveDef[],
    private waveDelay = 1.6,
  ) {}

  get currentWaveIndex(): number {
    return this.waveIndex;
  }

  /** True when every spawn event of the current wave has fired. */
  get waveEventsDone(): boolean {
    return this.waveIndex < this.waves.length && this.eventCursor >= this.waves[this.waveIndex].events.length;
  }

  get bossPending(): boolean {
    return this._bossPending;
  }

  get allWavesDone(): boolean {
    return this.allDone;
  }

  reset(): void {
    this.waveIndex = 0;
    this.waveTime = 0;
    this.eventCursor = 0;
    this.interWaveTimer = 0;
    this.waitingForDelay = false;
    this._bossPending = false;
    this.allDone = false;
  }

  /**
   * Advance wave timing. Returns spawn requests due this frame.
   * @param dt seconds
   * @param aliveEnemies enemies currently alive on the field
   */
  update(dt: number, aliveEnemies: number): SpawnRequest[] {
    const out: SpawnRequest[] = [];
    if (this.allDone || this._bossPending) return out;

    // Inter-wave delay countdown.
    if (this.waitingForDelay) {
      this.interWaveTimer -= dt;
      if (this.interWaveTimer <= 0) {
        this.waitingForDelay = false;
        this.waveIndex++;
        this.waveTime = 0;
        this.eventCursor = 0;
      }
      return out;
    }

    const wave = this.waves[this.waveIndex];
    if (!wave) {
      this.allDone = true;
      return out;
    }

    this.waveTime += dt;

    // Fire due events (may fire several if dt is large).
    while (this.eventCursor < wave.events.length && wave.events[this.eventCursor].at <= this.waveTime) {
      const ev = wave.events[this.eventCursor];
      for (let i = 0; i < ev.count; i++) {
        out.push({ kind: ev.kind, formation: ev.formation, index: i, count: ev.count });
      }
      this.eventCursor++;
    }

    // Wave complete when all events fired and the field is clear.
    if (this.eventCursor >= wave.events.length && aliveEnemies === 0) {
      if (this.waveIndex >= this.waves.length - 1) {
        this._bossPending = true;
        this.allDone = true;
      } else {
        this.waitingForDelay = true;
        this.interWaveTimer = this.waveDelay;
      }
    }

    return out;
  }
}