/**
 * ResultScene — victory / defeat summary, score + best score, retry/menu.
 */
import Phaser from 'phaser';
import { SCENE_KEY } from '../config';
import { installAllTextures } from '../core/TextureFactory';
import { saveState } from '../core/SaveState';
import { audio } from '../core/AudioEngine';
import { PALETTE } from '../data/palette';

const FONT = 'monospace';

export interface ResultData {
  mode: 'level' | 'endless';
  score: number;
  win: boolean;
  waveLabel?: string;
}

export default class ResultScene extends Phaser.Scene {
  private resultData?: ResultData;

  constructor() {
    super(SCENE_KEY.RESULT);
  }

  init(data: ResultData): void {
    this.resultData = data;
  }

  create(): void {
    installAllTextures(this);
    const { width: W, height: H } = this.scale;
    const d = this.resultData ?? { mode: 'level', score: 0, win: false };
    this.cameras.main.setBackgroundColor(PALETTE.bg);

    audio.playBgm('menu');
    const prevBest = saveState.load().bestScore[d.mode];
    saveState.recordScore(d.mode, d.score);
    const isNewBest = d.score > prevBest && d.score > 0;

    this.add.text(W / 2, H * 0.24, d.win ? '任務完成' : '戰機毀損', {
      fontFamily: FONT, fontSize: '34px', fontStyle: 'bold',
      color: d.win ? '#39ff88' : '#ff3355',
    }).setOrigin(0.5).setShadow(0, 0, d.win ? '#39ff88' : '#ff3355', 14);
    this.add.text(W / 2, H * 0.30, d.win ? 'MISSION COMPLETE' : 'SHIP DESTROYED', {
      fontFamily: FONT, fontSize: '15px', color: '#9fb8ff',
    }).setOrigin(0.5);

    this.add.text(W / 2, H * 0.40, `SCORE  ${d.score}`, {
      fontFamily: FONT, fontSize: '26px', color: '#ffcc33', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(W / 2, H * 0.45, `${d.mode === 'level' ? '關卡' : '無盡'} · 最佳 ${Math.max(prevBest, d.score)}${isNewBest ? '  ★ NEW!' : ''}`, {
      fontFamily: FONT, fontSize: '15px', color: '#eafff0',
    }).setOrigin(0.5);
    if (d.waveLabel) {
      this.add.text(W / 2, H * 0.49, d.waveLabel, {
        fontFamily: FONT, fontSize: '13px', color: '#6a8a7a',
      }).setOrigin(0.5);
    }

    const btn = (y: number, label: string, fn: () => void, color = '#39ff88') => {
      const b = this.add.text(W / 2, y, label, {
        fontFamily: FONT, fontSize: '19px', color: '#05060a', backgroundColor: color, padding: { x: 24, y: 10 }, fontStyle: 'bold',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setAlpha(0.85));
      b.on('pointerout', () => b.setAlpha(1));
      b.on('pointerdown', fn);
    };
    btn(H * 0.60, '▶ 再挑戰 RETRY', () => {
      audio.ensureStarted();
      this.scene.start(SCENE_KEY.BATTLE, { mode: d.mode, loadout: saveState.load().loadout });
    });
    btn(H * 0.68, '返回主選單 MENU', () => {
      this.scene.start(SCENE_KEY.MENU);
    }, '#9fb8ff');
  }
}