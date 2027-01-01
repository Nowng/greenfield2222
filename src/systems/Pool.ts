/**
 * Generic free-list object pool.
 *
 * One pool implementation serves bullets, enemies, and pickups alike:
 * acquire() pops from the free list or constructs once; release() pushes
 * back with a reset hook. Steady-state gameplay performs zero
 * instantiation — the core anti-jank requirement for danmaku scenes.
 */
export class Pool<T> {
  private free: T[] = [];
  private _activeCount = 0;

  constructor(
    private factory: () => T,
    private reset: (item: T) => void,
    prewarm = 0,
  ) {
    for (let i = 0; i < prewarm; i++) this.free.push(factory());
  }

  acquire(): T {
    const item = this.free.pop() ?? this.factory();
    this.reset(item);
    this._activeCount++;
    return item;
  }

  release(item: T): void {
    this.reset(item);
    this.free.push(item);
    this._activeCount--;
  }

  get activeCount(): number {
    return this._activeCount;
  }

  get freeCount(): number {
    return this.free.length;
  }
}