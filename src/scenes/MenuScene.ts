/**
 * MenuScene — title, story blurb, mode select, loadout picker, volume
 * controls and START. Loadout/volumes persist through SaveState.
 */
import Phaser from 'phaser';
import { SCENE_KEY } from '../config';
import { installAllTextures } from '../core/TextureFactory';
import { saveState } from '../core/SaveState';
import { audio } from '../core/AudioEngine';
import {
  WEAPONS, ARMORS, SUB_WEAPONS, WINGMEN,
  type WeaponId, type ArmorId, type SubWeaponId, type WingmanId,
} from '../data/weapons';
import { PALETTE } from '../data/palette';

const FONT = 'monospace';
const WEAPON_IDS: WeaponId[] = ['laser', 'spread', 'pierce'];
const ARMOR_IDS: ArmorId[] = ['basic', 'heavy', 'phase'];
const SUB_IDS: SubWeaponId[] = ['missile', 'drone'];
const WINGMAN_IDS: WingmanId[] = ['none', 'twin'];

const STORY =
  '西元 2122 年，失控 AI「RedEye」席捲而來。倖存人類與守序 AI「GreenEye」' +
  '組成合作戰隊，奪回最後的家園——Greenfield。';

export default class MenuScene extends Phaser.Scene {
  private mode: 'level' | 'endless' = 'level';
  private modeBtns: Partial<Record<'level' | 'endless', Phaser.GameObjects.Text>> = {};
  private bgmStarted = false;

  constructor() {
    super(SCENE_KEY.MENU);
  }

  create(): void {
    installAllTextures(this);
    const { width: W, height: H } = this.scale;
    this.cameras.main.setBackgroundColor(PALETTE.bg);

    // Ambient starfield (cheap: a few drifting dots).
    for (let i = 0; i < 40; i++) {
      const s = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), 'star')
        .setAlpha(Phaser.Math.FloatBetween(0.2, 0.7));
      this.tweens.add({ targets: s, y: s.y + H, duration: Phaser.Math.Between(6000, 14000), repeat: -1, onRepeat: () => { s.y = -4; s.x = Phaser.Math.Between(0, W); } });
    }

    // Apply saved volumes to the engine immediately.
    const v = saveState.load().volumes;
    audio.setMasterVolume(v.master);
    audio.setMusicVolume(v.music);
    audio.setSfxVolume(v.sfx);

    // Title + story
    this.add.text(W / 2, 84, 'GREENFIELD 2222', {
      fontFamily: FONT, fontSize: '34px', color: '#39ff88', fontStyle: 'bold',
    }).setOrigin(0.5).setShadow(0, 0, '#39ff88', 14);
    this.add.text(W / 2, 122, '綠野行動 · Vertical Danmaku Prototype', {
      fontFamily: FONT, fontSize: '13px', color: '#9fb8ff',
    }).setOrigin(0.5);
    this.add.text(W / 2, 168, STORY, {
      fontFamily: FONT, fontSize: '12px', color: '#6a8a7a', wordWrap: { width: W - 60 }, align: 'center',
    }).setOrigin(0.5, 0);

    const best = saveState.load().bestScore;
    this.add.text(W / 2, 236, `最佳記錄 — 關卡 ${best.level} · 無盡 ${best.endless}`, {
      fontFamily: FONT, fontSize: '13px', color: '#ffcc33',
    }).setOrigin(0.5);

    // Mode buttons
    this.modeBtns.level = this.modeButton(W / 2, 286, '關卡模式 · STAGE 1 前線', 'level');
    this.modeBtns.endless = this.modeButton(W / 2, 330, '無盡模式 · ENDLESS', 'endless');
    this.refreshMode();

    // Loadout rows
    let y = 396;
    y = this.cycleRow(W, y, '主武器', WEAPON_IDS, (id) => WEAPONS[id as WeaponId].name, (id) => saveState.update((d) => { d.loadout.weapon = id as WeaponId; }));
    y = this.cycleRow(W, y, '裝甲', ARMOR_IDS, (id) => ARMORS[id as ArmorId].name, (id) => saveState.update((d) => { d.loadout.armor = id as ArmorId; }));
    y = this.cycleRow(W, y, '副武器', SUB_IDS, (id) => SUB_WEAPONS[id as SubWeaponId].name, (id) => saveState.update((d) => { d.loadout.subWeapon = id as SubWeaponId; }));
    y = this.cycleRow(W, y, '僚機', WINGMAN_IDS, (id) => WINGMEN[id as WingmanId].name, (id) => saveState.update((d) => { d.loadout.wingman = id as WingmanId; }));

    // Volume rows
    y += 8;
    y = this.volumeRow(W, y, '音樂', 'music');
    y = this.volumeRow(W, y, '音效', 'sfx');
    y = this.volumeRow(W, y, '主音量', 'master');

    // START
    const start = this.add.text(W / 2, H - 92, '▶ 出擊 START', {
      fontFamily: FONT, fontSize: '24px', color: '#05060a', backgroundColor: '#39ff88', padding: { x: 28, y: 12 }, fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    start.on('pointerover', () => start.setColor('#eafff0').setBackgroundColor('#2adf77'));
    start.on('pointerout', () => start.setColor('#05060a').setBackgroundColor('#39ff88'));
    start.on('pointerdown', () => this.startGame());

    this.add.text(W / 2, H - 34, '拖曳/手指移動 · 自動射擊 · SPACE 炸彈 · P 暫停', {
      fontFamily: FONT, fontSize: '12px', color: '#4a6a5a',
    }).setOrigin(0.5);

    // First interaction unlocks audio + menu BGM (autoplay policy).
    this.input.once('pointerdown', () => this.startBgm());
  }

  private startBgm(): void {
    if (this.bgmStarted) return;
    this.bgmStarted = true;
    audio.ensureStarted();
    audio.playBgm('menu');
  }

  private modeButton(x: number, y: number, label: string, mode: 'level' | 'endless'): Phaser.GameObjects.Text {
    const btn = this.add.text(x, y, label, {
      fontFamily: FONT, fontSize: '17px', color: '#9fb8ff', backgroundColor: '#0a1020', padding: { x: 18, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => {
      this.mode = mode;
      this.refreshMode();
      this.startBgm();
    });
    return btn;
  }

  private refreshMode(): void {
    for (const [m, btn] of Object.entries(this.modeBtns)) {
      if (!btn) continue;
      const selected = m === this.mode;
      btn.setColor(selected ? '#05060a' : '#9fb8ff');
      btn.setBackgroundColor(selected ? '#39ff88' : '#0a1020');
    }
  }

  /** ◀ label ▶ row that cycles through `ids`, persisting via `onPick`. */
  private cycleRow(
    width: number, y: number, label: string, ids: string[],
    nameOf: (id: string) => string, onPick: (id: string) => void,
  ): number {
    const current = (): string => {
      const d = saveState.load().loadout;
      if (label === '主武器') return d.weapon;
      if (label === '裝甲') return d.armor;
      if (label === '副武器') return d.subWeapon;
      return d.wingman;
    };
    this.add.text(40, y, label, { fontFamily: FONT, fontSize: '15px', color: '#9fb8ff' }).setOrigin(0, 0.5);
    const val = this.add.text(width / 2, y, '', { fontFamily: FONT, fontSize: '15px', color: '#eafff0' }).setOrigin(0.5);
    const refresh = () => val.setText(nameOf(current()));
    const step = (dir: number) => {
      const i = ids.indexOf(current());
      const next = ids[(i + dir + ids.length) % ids.length];
      onPick(next);
      refresh();
      audio.playSfx('pickup');
    };
    const mk = (x: number, txt: string, dir: number) =>
      this.add.text(x, y, txt, { fontFamily: FONT, fontSize: '18px', color: '#39ff88' })
        .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => step(dir));
    mk(width / 2 - 130, '◀', -1);
    mk(width / 2 + 130, '▶', 1);
    refresh();
    return y + 40;
  }

  private volumeRow(width: number, y: number, label: string, key: 'master' | 'music' | 'sfx'): number {
    this.add.text(40, y, label, { fontFamily: FONT, fontSize: '14px', color: '#9fb8ff' }).setOrigin(0, 0.5);
    const val = this.add.text(width / 2 + 40, y, '', { fontFamily: FONT, fontSize: '14px', color: '#ffcc33' }).setOrigin(0.5);
    const refresh = () => val.setText(`${Math.round(saveState.load().volumes[key] * 100)}%`);
    const step = (dir: number) => {
      saveState.update((d) => {
        d.volumes[key] = Phaser.Math.Clamp(Math.round((d.volumes[key] + dir * 0.1) * 10) / 10, 0, 1);
      });
      const v = saveState.load().volumes;
      if (key === 'master') audio.setMasterVolume(v.master);
      if (key === 'music') audio.setMusicVolume(v.music);
      if (key === 'sfx') audio.setSfxVolume(v.sfx);
      refresh();
    };
    const mk = (x: number, txt: string, dir: number) =>
      this.add.text(x, y, txt, { fontFamily: FONT, fontSize: '16px', color: '#39ff88' })
        .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => step(dir));
    mk(width / 2 - 60, '◀', -1);
    mk(width / 2 + 140, '▶', 1);
    refresh();
    return y + 34;
  }

  private startGame(): void {
    this.startBgm();
    audio.ensureStarted();
    const loadout = saveState.load().loadout;
    this.scene.start(SCENE_KEY.BATTLE, { mode: this.mode, loadout });
  }
}