/**
 * TextureFactory — procedurally generated neon textures (zero external art).
 *
 * Everything is drawn with CanvasTexture at boot, so the game ships with no
 * asset files. `installAllTextures` is idempotent: scenes may call it from
 * create() even though main.ts also calls it on game READY (ordering-safe).
 */
import Phaser from 'phaser';
import { PALETTE, hex, rgba } from '../data/palette';

type TexSource = Phaser.Game | Phaser.Scene;
type TM = Phaser.Textures.TextureManager;
type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function ct(tm: TM, key: string, w: number, h: number, draw: DrawFn): void {
  if (tm.exists(key)) return; // idempotent
  const tex = tm.createCanvas(key, w, h);
  if (!tex) return;
  draw(tex.context, w, h);
  tex.refresh();
}

/** Radial glow blob (additive-friendly white-ish core). */
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: number, alpha = 1): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.5, rgba(color, alpha * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function poly(ctx: CanvasRenderingContext2D, pts: number[][], fill: string, stroke?: string, lw = 2): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill !== 'none') {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

/** Player ship: sleek arrowhead, neon-trimmed. variant 1..3 adds wings/trim. */
function drawPlayer(ctx: CanvasRenderingContext2D, w: number, h: number, variant: number): void {
  const cx = w / 2;
  const main = hex(PALETTE.geye);
  const dark = '#0a2a18';
  // Engine glow
  glow(ctx, cx, h - 6, 12, PALETTE.cyan, 0.9);
  // Wings (variant >= 2)
  if (variant >= 2) {
    poly(ctx, [[cx - 6, 14], [cx - 22, 34], [cx - 16, 44], [cx - 4, 34]], dark, main, 2);
    poly(ctx, [[cx + 6, 14], [cx + 22, 34], [cx + 16, 44], [cx + 4, 34]], dark, main, 2);
  }
  // Hull
  poly(ctx, [[cx, 2], [cx + 9, 20], [cx + 7, 44], [cx - 7, 44], [cx - 9, 20]], dark, main, 2);
  // Gold trim (variant 3)
  if (variant >= 3) {
    poly(ctx, [[cx, 6], [cx + 5, 18], [cx - 5, 18]], 'none', hex(PALETTE.amber), 2);
    glow(ctx, cx, 10, 8, PALETTE.amber, 0.7);
  }
  // Cockpit
  ctx.fillStyle = rgba(PALETTE.cyan, 0.95);
  ctx.beginPath();
  ctx.ellipse(cx, 20, 3.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing tip lights
  ctx.fillStyle = main;
  ctx.fillRect(cx - 10, 40, 3, 3);
  ctx.fillRect(cx + 7, 40, 3, 3);
}

function drawEnemy(ctx: CanvasRenderingContext2D, w: number, h: number, kind: string): void {
  const cx = w / 2;
  const cy = h / 2;
  switch (kind) {
    case 'drone': {
      const red = hex(PALETTE.redeye);
      poly(ctx, [[cx, h - 3], [cx - 11, 6], [cx + 11, 6]], '#2a0a12', red, 2);
      ctx.fillStyle = red;
      ctx.fillRect(cx - 2, 8, 4, 4);
      break;
    }
    case 'weaver': {
      const vio = hex(PALETTE.violet);
      poly(ctx, [[cx, 2], [cx + 12, cy], [cx, h - 2], [cx - 12, cy]], '#1a0a2a', vio, 2);
      poly(ctx, [[cx, 8], [cx + 6, cy], [cx, h - 8], [cx - 6, cy]], 'none', rgba(PALETTE.violet, 0.6), 1);
      break;
    }
    case 'tank': {
      const red = hex(PALETTE.redeye);
      poly(ctx, [[cx - 14, 8], [cx + 14, 8], [cx + 20, cy], [cx + 14, h - 8], [cx - 14, h - 8], [cx - 20, cy]], '#2a0a12', red, 2);
      ctx.fillStyle = rgba(PALETTE.redeye, 0.5);
      ctx.fillRect(cx - 8, 14, 16, 6);
      ctx.fillRect(cx - 8, h - 20, 16, 6);
      glow(ctx, cx, cy, 8, PALETTE.redeye, 0.8);
      break;
    }
    case 'eliteLance': {
      const amb = hex(PALETTE.amber);
      poly(ctx, [[cx, h - 2], [cx + 8, 16], [cx + 5, 4], [cx - 5, 4], [cx - 8, 16]], '#2a1a05', amb, 2);
      poly(ctx, [[cx - 14, 20], [cx - 4, 14], [cx - 6, 30]], '#2a1a05', amb, 1.5);
      poly(ctx, [[cx + 14, 20], [cx + 4, 14], [cx + 6, 30]], '#2a1a05', amb, 1.5);
      glow(ctx, cx, 12, 7, PALETTE.amber, 0.9);
      break;
    }
    case 'eliteShield': {
      const blu = hex(PALETTE.blue);
      ctx.strokeStyle = blu;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(a) * 24;
        const py = cy + Math.sin(a) * 24;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      poly(ctx, [[cx, cy - 12], [cx + 10, cy], [cx, cy + 12], [cx - 10, cy]], '#0a1a3a', blu, 2);
      glow(ctx, cx, cy, 10, PALETTE.blue, 0.7);
      break;
    }
    case 'boss': {
      const vio = hex(PALETTE.violet);
      const red = hex(PALETTE.redeye);
      // Hull
      poly(ctx, [[cx, 6], [cx + 30, 26], [cx + 52, 60], [cx + 40, 104], [cx + 14, 120], [cx - 14, 120], [cx - 40, 104], [cx - 52, 60], [cx - 30, 26]], '#160a2a', vio, 3);
      // Wings
      poly(ctx, [[cx - 30, 40], [cx - 60, 78], [cx - 34, 92]], '#1a0a2a', vio, 2);
      poly(ctx, [[cx + 30, 40], [cx + 60, 78], [cx + 34, 92]], '#1a0a2a', vio, 2);
      // Core
      glow(ctx, cx, 66, 26, PALETTE.redeye, 0.95);
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.arc(cx, 66, 10, 0, Math.PI * 2);
      ctx.fill();
      // Gun pods
      ctx.fillStyle = rgba(PALETTE.violet, 0.9);
      ctx.fillRect(cx - 40, 96, 8, 16);
      ctx.fillRect(cx + 32, 96, 8, 16);
      break;
    }
  }
}

/** Bullet art is drawn pointing UP; the scene rotates by velocity. */
function drawBullet(ctx: CanvasRenderingContext2D, w: number, h: number, visual: string): void {
  const cx = w / 2;
  switch (visual) {
    case 'bolt': // green capsule
      glow(ctx, cx, h / 2, 6, PALETTE.geye, 0.8);
      ctx.fillStyle = hex(PALETTE.geye);
      ctx.fillRect(cx - 2, 3, 4, h - 6);
      break;
    case 'laser': // cyan beam
      glow(ctx, cx, h / 2, 7, PALETTE.cyan, 0.9);
      ctx.fillStyle = '#eaffff';
      ctx.fillRect(cx - 1.5, 0, 3, h);
      break;
    case 'pellet': // amber orb
      glow(ctx, cx, h / 2, 8, PALETTE.amber, 0.9);
      ctx.fillStyle = hex(PALETTE.amber);
      ctx.beginPath();
      ctx.arc(cx, h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'rail': // violet long rod
      glow(ctx, cx, h / 2, 8, PALETTE.violet, 0.9);
      ctx.fillStyle = '#f0e0ff';
      ctx.fillRect(cx - 2, 2, 4, h - 4);
      poly(ctx, [[cx, 0], [cx + 3, 6], [cx - 3, 6]], hex(PALETTE.violet));
      break;
    case 'orb': { // red-pink radial
      const g = ctx.createRadialGradient(cx, h / 2, 1, cx, h / 2, 8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, rgba(PALETTE.redeye, 0.95));
      g.addColorStop(1, rgba(PALETTE.redeye, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'needle': // white-blue thin spike
      glow(ctx, cx, h / 2, 5, PALETTE.cyan, 0.8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 1, 0, 2, h);
      break;
    case 'spark': // yellow star-dot
      glow(ctx, cx, h / 2, 7, PALETTE.amber, 0.95);
      ctx.fillStyle = '#fff8d0';
      ctx.beginPath();
      ctx.arc(cx, h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
}

function drawPickup(ctx: CanvasRenderingContext2D, w: number, h: number, kind: string): void {
  const cx = w / 2;
  const cy = h / 2;
  switch (kind) {
    case 'coin':
      glow(ctx, cx, cy, 12, PALETTE.amber, 0.7);
      ctx.fillStyle = hex(PALETTE.amber);
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a5a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'weapon':
      glow(ctx, cx, cy, 12, PALETTE.geye, 0.8);
      poly(ctx, [[cx, 3], [cx + 8, 12], [cx + 3, 12], [cx + 3, 21], [cx - 3, 21], [cx - 3, 12], [cx - 8, 12]], hex(PALETTE.geye), '#eafff0', 1.5);
      break;
    case 'shield':
      glow(ctx, cx, cy, 12, PALETTE.cyan, 0.8);
      ctx.strokeStyle = hex(PALETTE.cyan);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, 3);
      ctx.lineTo(cx + 9, 7);
      ctx.lineTo(cx + 7, 17);
      ctx.lineTo(cx, 22);
      ctx.lineTo(cx - 7, 17);
      ctx.lineTo(cx - 9, 7);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'bomb':
      glow(ctx, cx, cy + 2, 12, PALETTE.redeye, 0.8);
      ctx.fillStyle = hex(PALETTE.redeye);
      ctx.beginPath();
      ctx.arc(cx, cy + 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hex(PALETTE.amber);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 3, cy - 3);
      ctx.quadraticCurveTo(cx + 8, cy - 9, cx + 5, cy - 11);
      ctx.stroke();
      break;
  }
}

function drawFx(ctx: CanvasRenderingContext2D, w: number, h: number, kind: string): void {
  const cx = w / 2;
  const cy = h / 2;
  switch (kind) {
    case 'particle':
      glow(ctx, cx, cy, 8, PALETTE.white, 1);
      break;
    case 'pixel':
      ctx.fillStyle = hex(PALETTE.white);
      ctx.fillRect(0, 0, w, h);
      break;
    case 'star':
      ctx.fillStyle = '#cfd8ff';
      ctx.fillRect(0, 0, 2, 2);
      break;
    case 'glow':
      glow(ctx, cx, cy, 32, PALETTE.white, 0.9);
      break;
    case 'nebula': {
      const g1 = ctx.createRadialGradient(90, 110, 10, 90, 110, 110);
      g1.addColorStop(0, rgba(PALETTE.nebulaA, 0.85));
      g1.addColorStop(1, rgba(PALETTE.nebulaA, 0));
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, 256, 256);
      const g2 = ctx.createRadialGradient(180, 160, 10, 180, 160, 90);
      g2.addColorStop(0, rgba(PALETTE.nebulaB, 0.7));
      g2.addColorStop(1, rgba(PALETTE.nebulaB, 0));
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, 256, 256);
      break;
    }
    case 'planet': {
      const g = ctx.createRadialGradient(44, 44, 8, 60, 60, 58);
      g.addColorStop(0, '#3a6a8f');
      g.addColorStop(0.7, '#1a3a5f');
      g.addColorStop(1, '#0a1a3f');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(60, 60, 56, 0, Math.PI * 2);
      ctx.fill();
      // craters
      ctx.fillStyle = 'rgba(10,26,63,0.6)';
      ctx.beginPath(); ctx.arc(40, 44, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(76, 70, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(56, 88, 4, 0, Math.PI * 2); ctx.fill();
      // atmosphere rim
      ctx.strokeStyle = rgba(PALETTE.cyan, 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(60, 60, 57, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'shield_ring': {
      ctx.strokeStyle = rgba(PALETTE.cyan, 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.stroke();
      glow(ctx, cx, cy, 46, PALETTE.cyan, 0.25);
      break;
    }
    case 'wingman': {
      const cyan = hex(PALETTE.cyan);
      poly(ctx, [[cx, 2], [cx + 8, 18], [cx, 14], [cx - 8, 18]], '#0a2a3a', cyan, 1.5);
      glow(ctx, cx, 16, 5, PALETTE.cyan, 0.8);
      break;
    }
  }
}

const BULLET_VISUALS = ['bolt', 'laser', 'pellet', 'rail', 'orb', 'needle', 'spark'] as const;
const BULLET_SIZES: Record<string, [number, number]> = {
  bolt: [8, 20], laser: [8, 24], pellet: [12, 12], rail: [10, 30],
  orb: [18, 18], needle: [6, 22], spark: [10, 10],
};
const ENEMY_SIZES: Record<string, [number, number]> = {
  drone: [28, 28], weaver: [30, 30], tank: [46, 46],
  eliteLance: [52, 52], eliteShield: [56, 56], boss: [128, 128],
};

/** Generate every game texture. Safe to call repeatedly. */
export function installAllTextures(source: TexSource): void {
  const tm = source.textures;
  // Player variants
  ct(tm, 'player', 48, 56, (c, w, h) => drawPlayer(c, w, h, 1));
  ct(tm, 'player2', 56, 56, (c, w, h) => drawPlayer(c, w, h, 2));
  ct(tm, 'player3', 56, 60, (c, w, h) => drawPlayer(c, w, h, 3));
  // Enemies
  for (const [kind, [w, h]] of Object.entries(ENEMY_SIZES)) {
    ct(tm, `enemy_${kind}`, w, h, (c, cw, ch) => drawEnemy(c, cw, ch, kind));
  }
  // Bullets
  for (const visual of BULLET_VISUALS) {
    const [w, h] = BULLET_SIZES[visual];
    ct(tm, `bullet_${visual}`, w, h, (c, cw, ch) => drawBullet(c, cw, ch, visual));
  }
  // Pickups
  for (const kind of ['coin', 'weapon', 'shield', 'bomb']) {
    ct(tm, `pickup_${kind}`, 24, 24, (c, w, h) => drawPickup(c, w, h, kind));
  }
  // FX / background / UI bits
  ct(tm, 'particle', 16, 16, (c, w, h) => drawFx(c, w, h, 'particle'));
  ct(tm, 'pixel', 4, 4, (c, w, h) => drawFx(c, w, h, 'pixel'));
  ct(tm, 'star', 2, 2, (c, w, h) => drawFx(c, w, h, 'star'));
  ct(tm, 'glow', 64, 64, (c, w, h) => drawFx(c, w, h, 'glow'));
  ct(tm, 'nebula', 256, 256, (c, w, h) => drawFx(c, w, h, 'nebula'));
  ct(tm, 'planet', 120, 120, (c, w, h) => drawFx(c, w, h, 'planet'));
  ct(tm, 'shield_ring', 96, 96, (c, w, h) => drawFx(c, w, h, 'shield_ring'));
  ct(tm, 'wingman', 22, 22, (c, w, h) => drawFx(c, w, h, 'wingman'));
}