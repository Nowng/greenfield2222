/**
 * Hud — in-game overlay: HP/shield bars, score, combo, weapon level,
 * bombs, wave label, boss HP bar, warning flashes, pause overlay and
 * mobile bomb button. Pure Phaser display objects; the scene pushes state.
 */
import Phaser from 'phaser';
import { PALETTE } from '../data/palette';

export interface HudState {
  hp: number;
  maxHp: number;
  shield: number;
  score: number;
  weaponName: string;
  weaponLevel: number;
  bombs: number;
  combo: number;
  multiplier: number;
  waveLabel: string;
  mode: 'level' | 'endless';
}

export interface PauseCallbacks {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

const FONT = 'monospace';

export class Hud {
  private scoreText: Phaser.GameObjects.Text;
  private waveText: Phaser.GameObjects.Text;
  private comboText: Phaser.GameObjects.Text;
  private hpBar: Phaser.GameObjects.Graphics;
  private shieldBar: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  private weaponText: Phaser.GameObjects.Text;
  private bombText: Phaser.GameObjects.Text;
  private bossBar: Phaser.GameObjects.Graphics;
  private bossLabel: Phaser.GameObjects.Text;
  private pauseBtn: Phaser.GameObjects.Text;
  private bombBtn: Phaser.GameObjects.Text;
  private pauseOverlay?: Phaser.GameObjects.Container;
  private lastCombo = -1;

  constructor(
    private scene: Phaser.Scene,
    private w: number,
    private h: number,
    private cb: { onBomb?: () => void; onPause?: () => void } = {},
  ) {
    const D = 100;
    this.scoreText = scene.add.text(12, 10, 'SCORE 0', { fontFamily: FONT, fontSize: '18px', color: '#eafff0', fontStyle: 'bold' }).setDepth(D).setShadow(0, 0, '#39ff88', 6);
    this.waveText = scene.add.text(w / 2, 12, '', { fontFamily: FONT, fontSize: '14px', color: '#9fb8ff' }).setOrigin(0.5, 0).setDepth(D);
    this.comboText = scene.add.text(w / 2, 64, '', { fontFamily: FONT, fontSize: '20px', color: '#ffcc33', fontStyle: 'bold' }).setOrigin(0.5, 0).setDepth(D).setShadow(0, 0, '#ff8800', 8).setVisible(false);

    this.hpBar = scene.add.graphics().setDepth(D);
    this.shieldBar = scene.add.graphics().setDepth(D);
    this.hpText = scene.add.text(12, h - 44, '', { fontFamily: FONT, fontSize: '13px', color: '#eafff0' }).setDepth(D);
    this.weaponText = scene.add.text(12, h - 26, '', { fontFamily: FONT, fontSize: '13px', color: '#39ff88' }).setDepth(D);
    this.bombText = scene.add.text(w - 12, h - 26, '', { fontFamily: FONT, fontSize: '14px', color: '#ffcc33' }).setOrigin(1, 0).setDepth(D);

    this.bossBar = scene.add.graphics().setDepth(D);
    this.bossLabel = scene.add.text(w / 2, 34, '', { fontFamily: FONT, fontSize: '14px', color: '#ff3355', fontStyle: 'bold' }).setOrigin(0.5, 0).setDepth(D).setVisible(false);

    this.pauseBtn = scene.add.text(w - 14, 10, '❚❚', { fontFamily: FONT, fontSize: '22px', color: '#9fb8ff' })
      .setOrigin(1, 0).setDepth(D + 1).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.cb.onPause?.());

    // Mobile bomb button (bottom-right, big touch target).
    this.bombBtn = scene.add.text(w - 16, h - 64, '◎ BOMB', { fontFamily: FONT, fontSize: '16px', color: '#ffcc33', backgroundColor: '#1a1405', padding: { x: 10, y: 8 } })
      .setOrigin(1, 0).setDepth(D + 1).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.cb.onBomb?.());

    scene.add.text(12, 34, 'Greenfield 2222', { fontFamily: FONT, fontSize: '11px', color: '#3a5a4a' }).setDepth(D);
  }

  update(s: HudState): void {
    this.scoreText.setText(`SCORE ${s.score}`);
    this.waveText.setText(s.mode === 'level' ? s.waveLabel : `ENDLESS · ${s.waveLabel}`);

    // HP bar (bottom-left)
    const bw = 180;
    const bh = 10;
    const bx = 12;
    const by = this.h - 58;
    this.hpBar.clear();
    this.hpBar.fillStyle(0x101820, 0.9).fillRect(bx, by, bw, bh);
    const ratio = Phaser.Math.Clamp(s.hp / s.maxHp, 0, 1);
    const col = ratio > 0.5 ? PALETTE.geye : ratio > 0.25 ? PALETTE.amber : PALETTE.redeye;
    this.hpBar.fillStyle(col, 1).fillRect(bx, by, bw * ratio, bh);
    this.hpBar.lineStyle(1, 0x3a5a4a, 1).strokeRect(bx, by, bw, bh);
    // Shield overlay (stacked above HP)
    this.shieldBar.clear();
    if (s.shield > 0) {
      const sr = Phaser.Math.Clamp(s.shield / 50, 0, 1);
      this.shieldBar.fillStyle(PALETTE.cyan, 0.85).fillRect(bx, by - 6, bw * sr, 4);
    }
    this.hpText.setText(`HP ${Math.ceil(s.hp)}/${s.maxHp}${s.shield > 0 ? `  +SH${Math.ceil(s.shield)}` : ''}`);
    this.weaponText.setText(`${s.weaponName}  LV${s.weaponLevel}`);
    this.bombText.setText(`炸彈 ×${s.bombs}`);

    // Combo
    if (s.combo >= 2) {
      this.comboText.setVisible(true).setText(`COMBO ${s.combo}  ×${s.multiplier}`);
      if (s.combo !== this.lastCombo) {
        this.lastCombo = s.combo;
        this.scene.tweens.add({ targets: this.comboText, scale: { from: 1.35, to: 1 }, duration: 160, ease: 'Back.out' });
      }
    } else {
      this.comboText.setVisible(false);
      this.lastCombo = -1;
    }
  }

  setBossHp(ratio: number | null, label?: string): void {
    this.bossBar.clear();
    if (ratio === null) {
      this.bossLabel.setVisible(false);
      return;
    }
    const bw = this.w - 80;
    const bx = 40;
    const by = 52;
    this.bossBar.fillStyle(0x101820, 0.9).fillRect(bx, by, bw, 8);
    this.bossBar.fillStyle(PALETTE.redeye, 1).fillRect(bx, by, bw * Phaser.Math.Clamp(ratio, 0, 1), 8);
    this.bossBar.lineStyle(1, 0x5a1a2a, 1).strokeRect(bx, by, bw, 8);
    this.bossLabel.setVisible(true).setText(label ?? 'RED EYE 母舰「天罚」');
  }

  /** Big centered warning (boss incoming / phase change). */
  showWarning(text: string, color = '#ff3355'): void {
    const t = this.scene.add
      .text(this.w / 2, this.h * 0.36, text, { fontFamily: FONT, fontSize: '26px', color, fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(110).setShadow(0, 0, color, 12).setAlpha(0);
    this.scene.tweens.add({
      targets: t,
      alpha: { from: 0, to: 1 },
      scale: { from: 1.4, to: 1 },
      duration: 260,
      yoyo: true,
      hold: 900,
      onComplete: () => t.destroy(),
    });
  }

  showPause(show: boolean, cb: PauseCallbacks): void {
    if (!show) {
      this.pauseOverlay?.setVisible(false);
      return;
    }
    if (this.pauseOverlay) {
      this.pauseOverlay.setVisible(true);
      return;
    }
    const { w, h } = { w: this.w, h: this.h };
    const dim = this.scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.72);
    const title = this.scene.add.text(w / 2, h * 0.3, '— 暫停 PAUSED —', { fontFamily: FONT, fontSize: '26px', color: '#eafff0', fontStyle: 'bold' }).setOrigin(0.5);
    const mkBtn = (y: number, label: string, fn: () => void) => {
      const btn = this.scene.add.text(w / 2, y, label, { fontFamily: FONT, fontSize: '20px', color: '#39ff88', backgroundColor: '#0a1a12', padding: { x: 24, y: 10 } })
        .setOrigin(0.5).setInteractive({ useHandCursor: true })
        .on('pointerdown', fn)
        .on('pointerover', () => btn.setColor('#eafff0'))
        .on('pointerout', () => btn.setColor('#39ff88'));
      return btn;
    };
    const buttons = [
      mkBtn(h * 0.44, '繼續 RESUME', cb.onResume),
      mkBtn(h * 0.52, '重新開始 RESTART', cb.onRestart),
      mkBtn(h * 0.60, '返回主選單 MENU', cb.onQuit),
    ];
    const hint = this.scene.add.text(w / 2, h * 0.7, '拖曳/手指移動 · SPACE 炸彈 · P/ESC 暫停', { fontFamily: FONT, fontSize: '13px', color: '#6a8a7a' }).setOrigin(0.5);
    this.pauseOverlay = this.scene.add.container(0, 0, [dim, title, ...buttons, hint]).setDepth(200).setVisible(true);
  }

  destroy(): void {
    this.pauseOverlay?.destroy();
  }
}