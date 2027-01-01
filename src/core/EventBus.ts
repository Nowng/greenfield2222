/**
 * EventBus — tiny typed-ish publish/subscribe hub.
 *
 * The whole game communicates through this bus instead of direct scene
 * references: scenes emit gameplay events (enemyKilled, bossPhase, ...),
 * UI/HUD and audio subscribe. Keeps modules decoupled and testable.
 */
export type Listener = (...args: any[]) => void;

export class EventBus {
  private listeners = new Map<string, Set<Listener>>();

  /** Subscribe; returns an unsubscribe function. */
  on(event: string, fn: Listener): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn);
    return () => this.off(event, fn);
  }

  /** Subscribe once. */
  once(event: string, fn: Listener): () => void {
    const wrapped = (...args: any[]) => {
      this.off(event, wrapped);
      fn(...args);
    };
    return this.on(event, wrapped);
  }

  off(event: string, fn: Listener): void {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(fn);
      if (set.size === 0) this.listeners.delete(event);
    }
  }

  emit(event: string, ...args: any[]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    // Copy before iterating: listeners may unsubscribe during emit.
    for (const fn of Array.from(set)) fn(...args);
  }

  clear(): void {
    this.listeners.clear();
  }
}

/** Shared game-wide bus. */
export const bus = new EventBus();