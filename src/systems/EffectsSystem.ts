/**
 * EffectsSystem — particle explosions, sparks, shield rings, bomb flash,
 * floating text and screen shake. Plus BackgroundFX: multi-layer parallax
 * starfield + nebula + planet scrolling upward.
 *
 * Uses the Phaser 3.60+ particle API (scene.add.particles).
 */
import Phaser from 'phaser';
import { PALETTE } from '../data/palette';

export class BackgroundFX {
  private layers: Array<{ img: Phaser.GameObjects.Image; speed: number; size: number }> = [];

  constructor(scene: Phaser.Scene, private w: number, private h: number) {
    // Deep nebula (slowest, biggest)
    for (let i = 0; i < 3; i++) {
      const img = scene.add
        .image(Phaser.Math.Between(0, w), Phaser.Math.Between(-h, h), 'nebula')
        .setAlpha(0.55)
        .setScale(Phaser.Math.FloatBetween(1.4, 2.4))
        .setDepth(0);
      this.layers.push({ img, speed: 12, size: 256 });
    }
    // Planet (mid layer, rare)
    const planet = scene.add.image(w * 0.78, -140, 'planet').setAlpha(0.9).setDepth(1);
    this.layers.push({ img: planet, speed: 22, size: 120 });
    // Far stars
    for (let i = 0; i < 50; i++) {
      const img = scene.add
        .image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h), 'star')
        .setAlpha(Phaser.Math.FloatBetween(0.3, 0.7))
        .setDepth(1);
      this.layers.push({ img, speed: Phaser.Math.Between(24, 44), size: 2 });
    }
    // Near stars (fast, bright streaks)
    for (let i = 0; i < 26; i++) {
      const img = scene.add
        .image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h), 'pixel')
        .setTint(0xaaffcc)
        .setAlpha(Phaser.Math.FloatBetween(0.5, 0.9))
        .setScale(0.6, Phaser.Math.Between(1.5, 3))
        .setDepth(2);
      this.layers.push({ img, speed: Phaser.Math.Between(120, 200), size: 4 });
    }
  }

  update(dt: number): void {
    for (const { img, speed, size } of this.layers) {
      img.y += speed * dt;
      if (img.y - size > this.h) {
        img.y = -size - Phaser.Math.Between(0, 60);
        img.x = Phaser.Math.Between(0, this.w);
      }
    }
  }

  destroy(): void {
    for (const { img } of this.layers) img.destroy();
    this.layers = [];
  }
}

export class EffectsSystem {
  private explosionEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private ring?: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene) {
    this.explosionEmitter = scene.add
      .particles(0, 0, 'particle', {
        emitting: false,
        speed: { min: 60, max: 280 },
        lifespan: { min: 220, max: 520 },
        scale: { start: 1.3, end: 0 },
        alpha: { start: 1, end: 0 },
        blendMode: 'ADD',
        tint: [0xffaa44, 0xff5533, 0xffdd88, 0xffffff],
      })
      .setDepth(40);
    this.sparkEmitter = scene.add
      .particles(0, 0, 'particle', {
        emitting: false,
        speed: { min: 30, max: 140 },
        lifespan: { min: 120, max: 300 },
        scale: { start: 0.7, end: 0 },
        alpha: { start: 0.9, end: 0 },
        blendMode: 'ADD',
        tint: [PALETTE.cyan, PALETTE.geye, 0xffffff],
      })
      .setDepth(40);
  }

  /** Big neon explosion; optional camera shake. */
  explosion(x: number, y: number, scale = 1, shake = 0.006): void {
    this.explosionEmitter.explode(Math.round(18 * scale), x, y);
    if (scale >= 1.6) {
      // Boss-scale: secondary ring + heavier shake.
      this.shockRing(x, y, 90 * scale);
      this.scene.cameras.main.shake(220, shake * 2);
    } else {
      this.scene.cameras.main.shake(90, shake);
    }
  }

  spark(x: number, y: number): void {
    this.sparkEmitter.explode(6, x, y);
  }

  /** Expanding ring (shield hit / bomb / boss death). */
  shockRing(x: number, y: number, toScale = 3): void {
    if (!this.ring) {
      this.ring = this.scene.add.image(x, y, 'shield_ring').setDepth(41).setAlpha(0);
    }
    const r = this.ring;
    this.scene.tweens.killTweensOf(r);
    r.setPosition(x, y).setScale(0.3).setAlpha(0.9);
    this.scene.tweens.add({
      targets: r,
      scale: toScale,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.out',
    });
  }

  /** Full-screen white flash for bombs. */
  bombFlash(): void {
    const { width, height } = this.scene.scale;
    const flash = this.scene.add
      .rectangle(width / 2, height / 2, width, height, 0xffffff, 0)
      .setDepth(60);
    this.scene.tweens.add({
      targets: flash,
      alpha: { from: 0.85, to: 0 },
      duration: 420,
      ease: 'Cubic.out',
      onComplete: () => flash.destroy(),
    });
    this.scene.cameras.main.shake(320, 0.02);
  }

  floatText(x: number, y: number, str: string, color: number = PALETTE.amber, size = 16): void {
    const t = this.scene.add
      .text(x, y, str, {
        fontFamily: 'monospace',
        fontSize: `${size}px`,
        color: '#' + color.toString(16).padStart(6, '0'),
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(45);
    this.scene.tweens.add({
      targets: t,
      y: y - 42,
      alpha: { from: 1, to: 0 },
      duration: 700,
      ease: 'Cubic.out',
      onComplete: () => t.destroy(),
    });
  }

  graze(x: number, y: number): void {
    this.floatText(x, y, 'GRAZE +10', PALETTE.cyan, 13);
    this.spark(x, y);
  }

  /** Camera shake. Args mirror Phaser's own signature: (duration ms, intensity 0..1). */
  shake(duration = 120, intensity = 0.01): void {
    this.scene.cameras.main.shake(duration, intensity);
  }

  destroy(): void {
    this.explosionEmitter.destroy();
    this.sparkEmitter.destroy();
    this.ring?.destroy();
  }
}