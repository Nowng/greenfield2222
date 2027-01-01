/**
 * EnemyPool + PickupPool — pooled enemy and pickup entities.
 */
import { Enemy, type EnemySpawnOpts } from '../entities/Enemy';
import { Pickup, type PickupKind } from '../entities/Pickup';
import { Pool } from './Pool';

export class EnemyPool {
  readonly pool = new Pool<Enemy>(() => new Enemy(), (e) => e.reset(), 64);
  private active: Enemy[] = [];

  spawn(opts: EnemySpawnOpts): Enemy {
    const e = this.pool.acquire();
    e.configure(opts);
    this.active.push(e);
    return e;
  }

  despawn(e: Enemy): void {
    const i = this.active.indexOf(e);
    if (i < 0) return;
    const last = this.active.pop()!;
    if (i < this.active.length) this.active[i] = last;
    this.pool.release(e);
  }

  get list(): readonly Enemy[] {
    return this.active;
  }

  clear(): void {
    while (this.active.length > 0) this.despawn(this.active[this.active.length - 1]);
  }
}

export class PickupPool {
  readonly pool = new Pool<Pickup>(() => new Pickup(), (p) => p.reset(), 32);
  private active: Pickup[] = [];

  spawn(kind: PickupKind, x: number, y: number): Pickup {
    const p = this.pool.acquire();
    p.configure(kind, x, y);
    this.active.push(p);
    return p;
  }

  despawn(p: Pickup): void {
    const i = this.active.indexOf(p);
    if (i < 0) return;
    const last = this.active.pop()!;
    if (i < this.active.length) this.active[i] = last;
    this.pool.release(p);
  }

  get list(): readonly Pickup[] {
    return this.active;
  }

  clear(): void {
    while (this.active.length > 0) this.despawn(this.active[this.active.length - 1]);
  }
}