/**
 * InputController — unified pointer-drag + keyboard input.
 *
 * Mobile: the ship follows the finger with an upward offset so the finger
 * never covers the (tiny) hitbox. Desktop: mouse drag works the same way,
 * arrow keys / WASD nudge the ship, SPACE fires bombs, P/ESC pauses.
 */
import Phaser from 'phaser';

export interface InputCallbacks {
  onPause?: () => void;
  onBomb?: () => void;
}

const KEY_SPEED = 480; // px/s for keyboard movement
const TOUCH_OFFSET_Y = 72; // ship floats above the finger on touch devices

export class InputController {
  private targetX: number;
  private targetY: number;
  private hasTarget = false;
  /** When false, pointer tracking is frozen (e.g. behind the pause overlay). */
  private enabled = true;
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly isTouch: boolean;
  private readonly onDown = (p: Phaser.Input.Pointer) => this.trackPointer(p);
  private readonly onMove = (p: Phaser.Input.Pointer) => {
    if (p.isDown) this.trackPointer(p);
  };

  constructor(private scene: Phaser.Scene, private cb: InputCallbacks = {}) {
    this.targetX = scene.scale.width / 2;
    this.targetY = scene.scale.height - 160;
    this.isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || (navigator?.maxTouchPoints ?? 0) > 0);

    const kbd = scene.input.keyboard;
    this.keys = kbd
      ? (kbd.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,P,ESC') as Record<string, Phaser.Input.Keyboard.Key>)
      : {};

    scene.input.on('pointerdown', this.onDown);
    scene.input.on('pointermove', this.onMove);
  }

  private trackPointer(p: Phaser.Input.Pointer): void {
    if (!this.enabled) return;
    const oy = this.isTouch ? TOUCH_OFFSET_Y : 0;
    this.targetX = p.x;
    this.targetY = p.y - oy;
    this.hasTarget = true;
  }

  /** Seed the target (e.g. at the player's spawn point). */
  setInitialTarget(x: number, y: number): void {
    this.targetX = x;
    this.targetY = y;
    this.hasTarget = true;
  }

  /** Freeze/unfreeze pointer movement (pause overlay must swallow clicks). */
  setEnabled(v: boolean): void {
    this.enabled = v;
  }

  /**
   * Poll the pause key. The scene must call this every frame EVEN WHILE
   * PAUSED — otherwise keyboard-only players could never unpause.
   */
  pollPause(): void {
    const k = this.keys;
    if (!k) return;
    if (Phaser.Input.Keyboard.JustDown(k.P) || Phaser.Input.Keyboard.JustDown(k.ESC)) {
      this.cb.onPause?.();
    }
  }

  /** Call every frame: keyboard nudges the target; keys fire callbacks. */
  update(dt: number, width: number, height: number): void {
    const k = this.keys;
    if (!k) return;
    let dx = 0;
    let dy = 0;
    if (k.LEFT.isDown || k.A.isDown) dx -= 1;
    if (k.RIGHT.isDown || k.D.isDown) dx += 1;
    if (k.UP.isDown || k.W.isDown) dy -= 1;
    if (k.DOWN.isDown || k.S.isDown) dy += 1;
    if (dx !== 0 || dy !== 0) {
      // Normalize diagonals so keyboard speed matches axis speed.
      const inv = 1 / Math.hypot(dx, dy);
      this.targetX += dx * inv * KEY_SPEED * dt;
      this.targetY += dy * inv * KEY_SPEED * dt;
      this.hasTarget = true;
    }
    this.targetX = Phaser.Math.Clamp(this.targetX, 0, width);
    this.targetY = Phaser.Math.Clamp(this.targetY, 0, height);

    if (Phaser.Input.Keyboard.JustDown(k.SPACE)) this.cb.onBomb?.();
  }

  get x(): number {
    return this.targetX;
  }

  get y(): number {
    return this.targetY;
  }

  get targeting(): boolean {
    return this.hasTarget;
  }

  destroy(): void {
    this.scene.input.off('pointerdown', this.onDown);
    this.scene.input.off('pointermove', this.onMove);
    const kbd = this.scene.input.keyboard;
    if (kbd) {
      for (const key of Object.values(this.keys)) kbd.removeKey(key);
    }
    this.keys = {};
  }
}