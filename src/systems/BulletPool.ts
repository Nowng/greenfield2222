/**
 * BulletPool — pooled projectiles.
 *
 * Pool<T> itself lives in ./Pool.ts (shared with EnemyPool/PickupPool).
 */
import { Bullet, type BulletSpawnOpts } from '../entities/Bullet';
import { Pool } from './Pool';

export { Pool };

export class BulletPool {
  /** Prewarm 256 bullets: enough for a dense danmaku wave without hitching. */
  readonly pool = new Pool<Bullet>(() => new Bullet(), (b) => b.reset(), 256);

  /** Active bullets, swap-remove on release for O(1) despawn. */
  private active: Bullet[] = [];

  spawn(opts: BulletSpawnOpts): Bullet {
    const b = this.pool.acquire();
    b.apply(opts);
    this.active.push(b);
    return b;
  }

  despawn(b: Bullet): void {
    const i = this.active.indexOf(b);
    if (i < 0) return;
    // Swap-remove: O(1), order irrelevant for rendering/collision.
    const last = this.active.pop()!;
    if (i < this.active.length) this.active[i] = last;
    this.pool.release(b);
  }

  /** Read-only view of active bullets for iteration. */
  get list(): readonly Bullet[] {
    return this.active;
  }

  clear(): void {
    while (this.active.length > 0) {
      this.despawn(this.active[this.active.length - 1]);
    }
  }
}