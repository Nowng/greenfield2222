/**
 * BattleScene — the core combat loop.
 *
 * Wires together: Player + wingman + sub-weapon, pooled bullets/enemies/
 * pickups, WaveManager (level mode) or a ramping spawner (endless),
 * BossController, collision + graze resolution, effects, HUD and pause.
 *
 * Design notes:
 *  - One sprite per pooled entity, attached on spawn / destroyed on despawn
 *    (pools keep allocation steady; sprites are the only per-spawn cost).
 *  - Boss HP lives in BossController, NOT in the enemy entity — the enemy is
 *    just its visual/hitbox shell. Phase transitions drive audio + banner.
 *  - Pause is a flag + HUD overlay (no scene.pause) so the render loop keeps
 *    drawing the frozen battlefield behind the menu.
 */
import Phaser from 'phaser';
import { GAME_WIDTH as W, GAME_HEIGHT as H, SCENE_KEY } from '../config';
import { installAllTextures } from '../core/TextureFactory';
import { audio } from '../core/AudioEngine';
import { saveState } from '../core/SaveState';
import { Player, INVULN_SECONDS } from '../entities/Player';
import { Wingman } from '../entities/Wingman';
import type { Bullet, BulletVisual } from '../entities/Bullet';
import type { Enemy, EnemySpawnOpts } from '../entities/Enemy';
import type { Pickup, PickupKind } from '../entities/Pickup';
import { BulletPool } from '../systems/BulletPool';
import { EnemyPool, PickupPool } from '../systems/EnemyPool';
import { WaveManager } from '../systems/WaveManager';
import { BossController } from '../systems/BossController';
import {
  ComboTracker, rollDrops, scoreForKill,
  BOMB_DAMAGE, BOMB_DAMAGE_BOSS_FRACTION,
} from '../systems/PowerSystem';
import {
  findBulletEnemyHits, findPlayerHits, findBodyCollisions, findPickupHits,
} from '../systems/CollisionSystem';
import { InputController } from '../systems/InputController';
import { EffectsSystem, BackgroundFX } from '../systems/EffectsSystem';
import { Hud, type HudState } from '../ui/Hud';
import { ENEMIES, type EnemyKind } from '../data/enemies';
import { LEVEL_1_WAVES } from '../data/level1';
import { WEAPONS, SUB_WEAPONS, type WeaponId, type ArmorId, type SubWeaponId, type WingmanId } from '../data/weapons';
import { PALETTE, hex } from '../data/palette';

export interface BattleInit {
  mode: 'level' | 'endless';
  loadout: { weapon: WeaponId; armor: ArmorId; subWeapon: SubWeaponId; wingman: WingmanId };
}

/** Boss sits at this y once it has descended. */
const BOSS_HOLD_Y = 150;
/** Graze band beyond hitbox + bullet radius (px). */
const GRAZE_BAND = 18;
const GRAZE_SCORE = 10;
const COIN_SCORE = 200;

export default class BattleScene extends Phaser.Scene {
  private mode: 'level' | 'endless' = 'level';
  private loadout: BattleInit['loadout'] = { weapon: 'laser', armor: 'basic', subWeapon: 'missile', wingman: 'twin' };

  private player!: Player;
  private ship!: Phaser.GameObjects.Sprite;
  private trail?: Phaser.GameObjects.Particles.ParticleEmitter;
  private shieldRing!: Phaser.GameObjects.Sprite;
  private wingmen: Wingman[] = [];
  private wingmanSprites: Phaser.GameObjects.Sprite[] = [];

  private bulletPool = new BulletPool();
  private enemyPool = new EnemyPool();
  private pickupPool = new PickupPool();

  private waveManager?: WaveManager;
  private boss?: Enemy;
  private bossController?: BossController;

  private combo = new ComboTracker();
  private score = 0;
  private elapsed = 0;
  private lastT = 0;
  private paused = false;
  private over = false;
  private lastHitAt = -10;

  private grazeCount = 0;
  private grazeCooldown = 0;
  private shootTick = 0;
  private subTimer = 0;

  // Endless ramp timers.
  private endlessSpawnTimer = 1.2;
  private endlessEliteTimer = 38;

  private bg!: BackgroundFX;
  private fx!: EffectsSystem;
  private hud!: Hud;
  private controls!: InputController;

  constructor() {
    super(SCENE_KEY.BATTLE);
  }

  init(data: Partial<BattleInit>): void {
    this.mode = data.mode === 'endless' ? 'endless' : 'level';
    const saved = saveState.load().loadout;
    this.loadout = data.loadout ?? saved;

    // Phaser creates a scene instance ONCE and reuses it across
    // scene.start/restart — field initializers only run per page load.
    // Reset ALL per-run state here or run #2 inherits run #1's pause,
    // death, score and (worse) its still-active pooled entities.
    this.score = 0;
    this.elapsed = 0;
    this.lastT = 0;
    this.paused = false;
    this.over = false;
    this.lastHitAt = -10;
    this.grazeCount = 0;
    this.grazeCooldown = 0;
    this.shootTick = 0;
    this.subTimer = 0;
    this.endlessSpawnTimer = 1.2;
    this.endlessEliteTimer = 38;
    this.combo = new ComboTracker();
    this.boss = undefined;
    this.bossController = undefined;
    this.waveManager = this.mode === 'level' ? new WaveManager(LEVEL_1_WAVES) : undefined;
    this.wingmen = [];
    this.wingmanSprites = [];
    // Same dangling-ref hygiene as the SHUTDOWN handler: on this path the
    // sprites are already gone, so only null the refs (never re-destroy).
    this.releaseEntitySprites();
    this.bulletPool.clear();
    this.enemyPool.clear();
    this.pickupPool.clear();
  }

  /**
   * Detach pooled entities from their sprites without destroying anything.
   *
   * Phaser's DisplayList.shutdown() destroys every display-list child when
   * the scene stops or restarts, and GameObject.destroy() is idempotent —
   * but Pool.release()/entity.reset() never touch the .sprite field, so the
   * free lists would otherwise hold references to dead sprites for the
   * lifetime of the page. Nulling the refs keeps GC honest; the actual
   * destruction is Phaser's job.
   */
  private releaseEntitySprites(): void {
    for (const b of this.bulletPool.list) b.sprite = null;
    for (const e of this.enemyPool.list) e.sprite = null;
    for (const p of this.pickupPool.list) p.sprite = null;
  }

  create(): void {
    installAllTextures(this);
    this.cameras.main.setBackgroundColor(PALETTE.bg);

    this.bg = new BackgroundFX(this, W, H);

    // --- player rig ---
    this.player = new Player({
      x: W / 2, y: H - 160, width: W, height: H,
      weapon: this.loadout.weapon, armor: this.loadout.armor,
    });
    this.ship = this.add.sprite(this.player.x, this.player.y, this.shipTexture()).setDepth(30);
    this.trail = this.add.particles(0, 0, 'particle', {
      speedY: { min: 90, max: 170 }, speedX: { min: -12, max: 12 },
      lifespan: 260, scale: { start: 0.5, end: 0 }, alpha: { start: 0.7, end: 0 },
      tint: PALETTE.cyan, blendMode: 'ADD', frequency: 26,
    }).setDepth(29);
    this.trail?.startFollow(this.ship);
    this.shieldRing = this.add.sprite(this.player.x, this.player.y, 'shield_ring')
      .setDepth(29).setAlpha(0);

    if (this.loadout.wingman !== 'none') {
      // 'twin' data promises two wingmen (兩側僚機) — spawn one per side.
      const count = this.loadout.wingman === 'twin' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const w = new Wingman(this.loadout.wingman, i);
        this.wingmen.push(w);
        this.wingmanSprites.push(this.add.sprite(w.x, w.y, 'wingman').setDepth(29));
      }
    }

    this.fx = new EffectsSystem(this);
    this.hud = new Hud(this, W, H, {
      onBomb: () => this.tryBomb(),
      onPause: () => this.togglePause(),
    });
    this.controls = new InputController(this, {
      onBomb: () => this.tryBomb(),
      onPause: () => this.togglePause(),
    });
    this.controls.setInitialTarget(this.player.x, this.player.y);

    // --- audio: apply saved volumes, start stage music ---
    const v = saveState.load().volumes;
    audio.setMasterVolume(v.master);
    audio.setMusicVolume(v.music);
    audio.setSfxVolume(v.sfx);
    audio.ensureStarted();
    audio.playBgm('level');

    this.hud.showWarning(
      this.mode === 'level' ? 'STAGE 1 — 前線 FRONTLINE' : 'ENDLESS — 無盡空間',
      this.mode === 'level' ? hex(PALETTE.geye) : hex(PALETTE.violet),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // Phaser's DisplayList already destroyed every sprite by now (its own
      // SHUTDOWN listener, registered at boot, runs first); detach the pooled
      // entities' dangling .sprite refs so the free lists retain nothing.
      this.releaseEntitySprites();
      this.bg.destroy();
      this.fx.destroy();
      this.hud.destroy();
      this.controls.destroy();
    });
  }

  // ------------------------------------------------------------------ update

  update(time: number, delta: number): void {
    const dt = Math.min((time - this.lastT) / 1000, 0.05);
    this.lastT = time;
    if (dt <= 0) return;

    this.bg.update(dt);
    // Pause key must be polled even while paused, or keyboard-only players
    // could never unpause (the block below is skipped while paused).
    this.controls.pollPause();
    if (this.paused || this.over) return;

    this.elapsed += dt;

    // input → player target
    this.controls.update(dt, W, H);
    if (this.controls.targeting) this.player.setTarget(this.controls.x, this.controls.y);
    this.player.update(dt, this.elapsed);
    this.syncPlayerRig(time);

    this.firePlayerVolley();
    this.fireWingman(dt);
    this.fireSubWeapon(dt);

    this.spawnFromWaves(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateBoss(dt);
    this.updateEndless(dt);
    this.combo.update(dt);
    this.resolveCollisions(dt);

    this.hud.update(this.hudState());
  }

  // ------------------------------------------------------------- player rig

  private shipTexture(): string {
    const lv = this.player?.weaponLevel ?? 1;
    if (lv >= 5) return 'player3';
    if (lv >= 3) return 'player2';
    return 'player';
  }

  private syncPlayerRig(time: number): void {
    this.ship.setPosition(this.player.x, this.player.y);
    // Same window Player.takeDamage uses for i-frames (shared constant).
    const blinking = this.elapsed - this.lastHitAt < INVULN_SECONDS;
    this.ship.setAlpha(blinking && Math.floor(time / 80) % 2 === 0 ? 0.35 : 1);
    this.shieldRing.setPosition(this.player.x, this.player.y);
    this.shieldRing.setAlpha(this.player.shield > 0 ? 0.45 + 0.2 * Math.sin(this.elapsed * 6) : 0);
    this.shieldRing.setScale(0.9 + Math.min(this.player.shield, 40) / 130);
  }

  private firePlayerVolley(): void {
    if (!this.player.consumeFireRequest()) return;
    for (const s of this.player.getVolley()) {
      this.spawnPlayerBullet(this.player.x + s.ox, this.player.y + s.oy, s.vx, s.vy, s.damage, s.radius, s.visual, s.pierceLeft ?? 0);
    }
    if (++this.shootTick % 3 === 0) audio.playSfx('shoot');
  }

  private fireWingman(dt: number): void {
    this.wingmen.forEach((w, i) => {
      w.update(dt, this.player.x, this.player.y);
      this.wingmanSprites[i]?.setPosition(w.x, w.y);
      if (w.consumeFireRequest()) {
        const shot = w.getVolley();
        if (shot) this.spawnPlayerBullet(w.x, w.y - 12, shot.vx, shot.vy, shot.damage, 4, shot.visual, 0);
      }
    });
  }

  private fireSubWeapon(dt: number): void {
    const def = SUB_WEAPONS[this.loadout.subWeapon];
    this.subTimer += dt;
    if (this.subTimer < def.fireInterval) return;
    this.subTimer = 0;
    if (this.loadout.subWeapon === 'missile') {
      const target = this.nearestEnemy();
      if (!target) return;
      const base = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      for (const off of [-0.14, 0.14]) {
        this.spawnPlayerBullet(this.player.x, this.player.y - 12,
          Math.cos(base + off) * 430, Math.sin(base + off) * 430, def.damage, 5, 'orb', 0);
      }
    } else {
      this.spawnPlayerBullet(this.player.x, this.player.y - 26, 0, -760, def.damage, 4, 'needle', 1);
    }
  }

  private nearestEnemy(): Enemy | null {
    let best: Enemy | null = null;
    let bestD = Infinity;
    for (const e of this.enemyPool.list) {
      const d = (e.x - this.player.x) ** 2 + (e.y - this.player.y) ** 2;
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  // ---------------------------------------------------------------- spawning

  private spawnPlayerBullet(x: number, y: number, vx: number, vy: number, damage: number, radius: number, visual: Bullet['visual'], pierceLeft: number): void {
    const b = this.bulletPool.spawn({ x, y, vx, vy, damage, radius, visual, kind: 'player', pierceLeft });
    b.sprite = this.add.sprite(b.x, b.y, `bullet_${visual}`).setDepth(20);
  }

  private spawnEnemyBullet(x: number, y: number, vx: number, vy: number, damage: number, radius: number, visual: Bullet['visual']): void {
    const b = this.bulletPool.spawn({ x, y, vx, vy, damage, radius, visual, kind: 'enemy' });
    b.sprite = this.add.sprite(b.x, b.y, `bullet_${visual}`).setDepth(20);
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number, opts: Partial<EnemySpawnOpts> = {}): Enemy {
    const e = this.enemyPool.spawn({ kind, x, y, ...opts });
    e.sprite = this.add.sprite(e.x, e.y, `enemy_${kind}`).setDepth(e.def.isBoss ? 12 : e.def.isElite ? 11 : 10);
    return e;
  }

  private spawnPickup(kind: PickupKind, x: number, y: number): void {
    const p = this.pickupPool.spawn(kind, x, y);
    p.sprite = this.add.sprite(p.x, p.y, `pickup_${kind}`).setDepth(8);
  }

  /** Formation → screen position for the i-th member of an event group. */
  private formationPos(formation: string, index: number, count: number): { x: number; y: number } {
    switch (formation) {
      case 'line':
        return { x: (W * (index + 1)) / (count + 1), y: -40 };
      case 'v': {
        const off = index - (count - 1) / 2;
        return { x: W / 2 + off * 58, y: -40 - Math.abs(off) * 36 };
      }
      default:
        return { x: Phaser.Math.Between(50, W - 50), y: -40 - Phaser.Math.Between(0, 100) };
    }
  }

  private spawnFromWaves(dt: number): void {
    const wm = this.waveManager;
    if (!wm || this.boss) return;
    for (const req of wm.update(dt, this.enemyPool.list.length)) {
      const pos = this.formationPos(req.formation, req.index, req.count);
      this.spawnEnemy(req.kind, pos.x, pos.y);
    }
    if (wm.bossPending && wm.allWavesDone && this.enemyPool.list.length === 0) this.spawnBoss();
  }

  private spawnBoss(): void {
    this.boss = this.spawnEnemy('boss', W / 2, -110);
    this.bossController = new BossController(ENEMIES.boss.hp);
    audio.playBgm('boss');
    audio.playSfx('warning');
    this.hud.showWarning('WARNING — 母舰「天罚」来袭', hex(PALETTE.redeye));
    this.hud.setBossHp(1, '母舰「天罚」');
    this.fx.shake(240, 0.012);
  }

  private updateEndless(dt: number): void {
    if (this.mode !== 'endless') return;
    const t = this.elapsed;

    this.endlessSpawnTimer -= dt;
    if (this.endlessSpawnTimer <= 0) {
      this.endlessSpawnTimer = Math.max(1.1, 3.0 - t / 50);
      const hpScale = 1 + t / 120;
      const speedScale = Math.min(2, 1 + t / 150);
      const pool: EnemyKind[] = t < 30 ? ['drone']
        : t < 60 ? ['drone', 'weaver']
          : t < 100 ? ['drone', 'weaver', 'tank']
            : ['drone', 'weaver', 'tank', 'weaver'];
      const count = 3 + Math.min(5, Math.floor(t / 40));
      for (let i = 0; i < count; i++) {
        const kind = pool[Phaser.Math.Between(0, pool.length - 1)];
        this.spawnEnemy(kind, Phaser.Math.Between(50, W - 50), -40 - i * 38, {
          hpOverride: Math.round(ENEMIES[kind].hp * hpScale), speedScale,
        });
      }
    }

    this.endlessEliteTimer -= dt;
    if (this.endlessEliteTimer <= 0) {
      this.endlessEliteTimer = 38;
      const kind: EnemyKind = Math.random() < 0.5 ? 'eliteLance' : 'eliteShield';
      this.spawnEnemy(kind, W / 2, -60, { hpOverride: Math.round(ENEMIES[kind].hp * (1 + t / 150)) });
      audio.playSfx('warning');
    }
  }

  // ------------------------------------------------------------ entity steps

  private updateEnemies(dt: number): void {
    for (const e of [...this.enemyPool.list]) {
      if (e.isBoss && e.y > BOSS_HOLD_Y) e.y = BOSS_HOLD_Y;
      if (!e.update(dt, H)) { this.despawnEnemy(e); continue; }
      e.sprite?.setPosition(e.x, e.y);
      if (e.consumeFireRequest()) {
        // Aimed kinds track the player; everyone else fires straight down.
        const aimed = e.kind === 'weaver' || e.kind === 'eliteLance' || e.kind === 'eliteShield';
        const angle = aimed
          ? Math.atan2(this.player.y - e.y, this.player.x - e.x)
          : undefined;
        const spec = e.getBulletSpec(angle);
        this.spawnEnemyBullet(e.x, e.y + e.radius, spec.vx, spec.vy, spec.damage, spec.radius, spec.visual);
      }
    }
  }

  private updateBullets(dt: number): void {
    for (const b of [...this.bulletPool.list]) {
      if (!b.update(dt, W, H)) { this.despawnBullet(b); continue; }
      if (b.sprite) {
        b.sprite.setPosition(b.x, b.y);
        // Radial sprites need no rotation; directional ones point along velocity.
        if (b.visual !== 'orb' && b.visual !== 'pellet' && b.visual !== 'spark') {
          b.sprite.setRotation(Math.atan2(b.vy, b.vx) + Math.PI / 2);
        }
      }
    }
  }

  private updatePickups(dt: number): void {
    for (const p of [...this.pickupPool.list]) {
      if (!p.update(dt, H)) { this.despawnPickup(p); continue; }
      p.sprite?.setPosition(p.x, p.y);
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    const ctrl = this.bossController;
    if (!boss || !ctrl || !boss.active) return;
    for (const cmd of ctrl.update(dt, { x: boss.x, y: boss.y }, { x: this.player.x, y: this.player.y })) {
      const base = Math.atan2(this.player.y - boss.y, this.player.x - boss.x);
      for (let i = 0; i < cmd.count; i++) {
        let angle: number;
        switch (cmd.type) {
          case 'aimed':
            angle = base + (i - (cmd.count - 1) / 2) * 0.16;
            break;
          case 'ring':
            angle = (cmd.seed ?? 0) + (i / cmd.count) * Math.PI * 2;
            break;
          case 'spiral':
            angle = (cmd.seed ?? 0) + (i * Math.PI * 2) / cmd.count;
            break;
          case 'sweep':
            angle = Math.PI / 2 + (i - (cmd.count - 1) / 2) * 0.2;
            break;
        }
        this.spawnEnemyBullet(boss.x, boss.y + 44,
          Math.cos(angle) * cmd.speed, Math.sin(angle) * cmd.speed,
          cmd.damage, 5, cmd.visual);
      }
    }
    this.hud.setBossHp(ctrl.hpRatio, '母舰「天罚」');
  }

  // -------------------------------------------------------------- collisions

  private resolveCollisions(dt: number): void {
    // 1. player bullets → enemies. The detector is pure; the scene spends
    //    each bullet's pierce budget here and consumes exhausted bullets.
    const consumed = new Set<Bullet>();
    const hitsByBullet = new Map<Bullet, number>();
    for (const { bullet, enemy } of findBulletEnemyHits(this.bulletPool.list, this.enemyPool.list)) {
      if (!bullet.active || !enemy.active) continue;
      if (enemy.isBoss && this.bossController) {
        const res = this.bossController.takeDamage(bullet.damage);
        this.fx.spark(bullet.x, bullet.y);
        if (res.phaseChanged) this.onBossPhase2();
        if (res.killed) this.killBoss();
      } else {
        const res = enemy.takeDamage(bullet.damage);
        this.fx.spark(bullet.x, bullet.y);
        if (res.killed) this.killEnemy(enemy);
      }
      hitsByBullet.set(bullet, (hitsByBullet.get(bullet) ?? 0) + 1);
    }
    for (const [b, hits] of hitsByBullet) {
      // pierceLeft P buys P pierces PLUS one final hit (the detector's
      // budget is P+1). Consume only when this frame's hits EXCEED the
      // budget measured before subtraction — despawning as soon as
      // pierceLeft hits 0 would kill a P-pierce bullet one enemy short
      // whenever its hits land across multiple frames.
      if (hits > b.pierceLeft) consumed.add(b);
      b.pierceLeft = Math.max(0, b.pierceLeft - hits);
    }
    for (const b of consumed) this.despawnBullet(b);

    if (this.over) return;

    // 2. enemy bullets → player
    for (const b of findPlayerHits(this.bulletPool.list, this.player)) {
      const res = this.player.takeDamage(b.damage, this.elapsed);
      this.despawnBullet(b);
      if (res.ignored) continue;
      this.lastHitAt = this.elapsed;
      if (res.absorbed > 0 && res.appliedToHp === 0) {
        audio.playSfx('shield');
        this.fx.shockRing(this.player.x, this.player.y, 1.5);
      } else {
        audio.playSfx('explode');
        this.fx.explosion(this.player.x, this.player.y, 0.7, 0.01);
      }
      if (res.killed) { this.playerDied(); return; }
    }

    // 3. enemy bodies → player (contact damage)
    for (const e of findBodyCollisions(this.enemyPool.list, this.player)) {
      if (!e.active) continue;
      const res = this.player.takeDamage(20, this.elapsed);
      if (!e.isBoss) {
        const r = e.takeDamage(30);
        if (r.killed) this.killEnemy(e);
      }
      if (res.ignored) continue;
      this.lastHitAt = this.elapsed;
      audio.playSfx('explode');
      this.fx.explosion(this.player.x, this.player.y, 0.8, 0.012);
      if (res.killed) { this.playerDied(); return; }
    }

    // 4. pickups → player
    for (const p of findPickupHits(this.pickupPool.list, this.player)) {
      this.applyPickup(p);
      this.despawnPickup(p);
    }

    // 5. graze — enemy bullets passing near the tiny hitbox.
    this.grazeCooldown -= dt;
    for (const b of this.bulletPool.list) {
      if (b.kind !== 'enemy' || !b.active || b.grazed) continue;
      const d = Math.hypot(b.x - this.player.x, b.y - this.player.y);
      if (d > this.player.hitboxRadius + b.radius + GRAZE_BAND) continue;
      b.grazed = true;
      this.grazeCount++;
      this.score += GRAZE_SCORE;
      if (this.grazeCooldown <= 0) {
        this.grazeCooldown = 0.25;
        this.fx.graze(this.player.x + (b.x < this.player.x ? 24 : -24), this.player.y - 18);
      }
      if (this.grazeCount % 15 === 0) {
        this.fx.floatText(this.player.x, this.player.y - 58, `完美閃避 ×${this.grazeCount}`, PALETTE.amber, 15);
      }
    }
  }

  private applyPickup(p: Pickup): void {
    switch (p.kind) {
      case 'coin':
        this.score += COIN_SCORE;
        this.fx.floatText(p.x, p.y - 14, `+${COIN_SCORE}`, PALETTE.amber, 14);
        audio.playSfx('pickup');
        break;
      case 'weapon': {
        const before = this.player.weaponLevel;
        this.player.upgradeWeapon();
        if (this.player.weaponLevel !== before) {
          audio.playSfx('upgrade');
          this.ship.setTexture(this.shipTexture());
          this.fx.shockRing(this.player.x, this.player.y, 1.3);
          this.fx.floatText(this.player.x, this.player.y - 46, `武器 LV${this.player.weaponLevel}!`, PALETTE.geye, 16);
        }
        break;
      }
      case 'shield':
        this.player.addShield(20);
        audio.playSfx('shield');
        this.fx.floatText(p.x, p.y - 14, '護盾 +20', PALETTE.cyan, 14);
        break;
      case 'bomb':
        this.player.bombs++;
        audio.playSfx('pickup');
        this.fx.floatText(p.x, p.y - 14, '炸彈 +1', PALETTE.violet, 14);
        break;
    }
  }

  // ------------------------------------------------------------------ kills

  private killEnemy(e: Enemy): void {
    const mult = this.combo.registerKill();
    this.score += scoreForKill(ENEMIES[e.kind].score, mult);
    this.fx.explosion(e.x, e.y, e.def.isElite ? 1.5 : 1, e.def.isElite ? 0.008 : 0.004);
    audio.playSfx('explode');
    for (const kind of rollDrops(e.def)) this.spawnPickup(kind, e.x, e.y);
    this.despawnEnemy(e);
  }

  private onBossPhase2(): void {
    audio.playSfx('bossSkill');
    audio.playSfx('phase');
    this.hud.showWarning('PHASE 2 — 激怒 ENRAGED', hex(PALETTE.violet));
    this.fx.shockRing(this.boss!.x, this.boss!.y, 3);
    this.fx.shake(300, 0.015);
  }

  private killBoss(): void {
    const boss = this.boss!;
    // Capture position NOW: despawnEnemy resets the pooled object's x/y to
    // 0, but the chained blasts below fire up to a second later.
    const bx = boss.x;
    const by = boss.y;
    // Uses the CURRENT multiplier without registerKill() on purpose: the
    // boss is the stage's final kill — feeding it to the combo counter
    // would raise the multiplier for a kill that ends the run. The
    // multiplier earned by the boss's minions stands.
    this.score += scoreForKill(ENEMIES.boss.score, this.combo.multiplier);
    audio.playSfx('explode');
    audio.playSfx('bossSkill');
    this.fx.explosion(bx, by, 3, 0.03);
    // Chain of secondary blasts for weight.
    for (let i = 1; i <= 6; i++) {
      this.time.delayedCall(i * 170, () => {
        this.fx.explosion(
          bx + Phaser.Math.Between(-70, 70),
          by + Phaser.Math.Between(-50, 50),
          1.6, 0.006,
        );
        audio.playSfx('explode');
      });
    }
    this.hud.setBossHp(null);
    this.despawnEnemy(boss);
    this.boss = undefined;
    this.bossController = undefined;
    this.victory();
  }

  private victory(): void {
    if (this.over) return;
    this.over = true;
    // Sweep leftover enemy bullets into sparks.
    for (const b of [...this.bulletPool.list]) {
      if (b.kind === 'enemy') { this.fx.spark(b.x, b.y); this.despawnBullet(b); }
    }
    this.hud.showWarning('MISSION COMPLETE', hex(PALETTE.geye));
    this.time.delayedCall(2200, () => {
      this.scene.start(SCENE_KEY.RESULT, { mode: this.mode, score: this.score, win: true, waveLabel: this.waveLabel() });
    });
  }

  private playerDied(): void {
    if (this.over) return;
    this.over = true;
    audio.playSfx('explode');
    this.fx.explosion(this.player.x, this.player.y, 2.4, 0.03);
    this.ship.setVisible(false);
    this.trail?.stop();
    this.shieldRing.setVisible(false);
    for (const s of this.wingmanSprites) s.setVisible(false);
    this.hud.showWarning('SHIP DESTROYED', hex(PALETTE.redeye));
    this.time.delayedCall(1900, () => {
      this.scene.start(SCENE_KEY.RESULT, { mode: this.mode, score: this.score, win: false, waveLabel: this.waveLabel() });
    });
  }

  // ------------------------------------------------------------------ bombs

  private tryBomb(): void {
    if (this.paused || this.over) return;
    if (!this.player.useBomb()) return;
    audio.playSfx('bomb');
    this.fx.bombFlash();
    this.fx.shake(360, 0.02);

    // Clear the screen of enemy bullets.
    for (const b of [...this.bulletPool.list]) {
      if (b.kind === 'enemy') { this.fx.spark(b.x, b.y); this.despawnBullet(b); }
    }
    // Damage everything on screen.
    for (const e of [...this.enemyPool.list]) {
      if (!e.active) continue;
      if (e.isBoss && this.bossController) {
        const res = this.bossController.takeDamage(BOMB_DAMAGE * BOMB_DAMAGE_BOSS_FRACTION);
        if (res.phaseChanged) this.onBossPhase2();
        if (res.killed) this.killBoss();
      } else {
        const res = e.takeDamage(BOMB_DAMAGE);
        if (res.killed) this.killEnemy(e);
      }
    }
  }

  // ------------------------------------------------------------------ pause

  private togglePause(): void {
    if (this.over) return;
    this.paused = !this.paused;
    // Freeze pointer input behind the pause overlay (no click-through).
    this.controls.setEnabled(!this.paused);
    this.hud.showPause(this.paused, {
      onResume: () => this.togglePause(),
      onRestart: () => this.scene.restart({ mode: this.mode, loadout: this.loadout }),
      onQuit: () => {
        audio.playBgm('menu');
        this.scene.start(SCENE_KEY.MENU);
      },
    });
  }

  // ------------------------------------------------------------- despawn/UI

  private despawnBullet(b: Bullet): void {
    b.sprite?.destroy();
    b.sprite = null;
    this.bulletPool.despawn(b);
  }

  private despawnEnemy(e: Enemy): void {
    e.sprite?.destroy();
    e.sprite = null;
    this.enemyPool.despawn(e);
  }

  private despawnPickup(p: Pickup): void {
    p.sprite?.destroy();
    p.sprite = null;
    this.pickupPool.despawn(p);
  }

  private waveLabel(): string {
    if (this.mode === 'endless') return `無盡 · T+${Math.floor(this.elapsed)}s · 閃避 ${this.grazeCount}`;
    const wm = this.waveManager!;
    if (this.bossController) return 'BOSS — 母舰「天罚」';
    const idx = Math.min(wm.currentWaveIndex, LEVEL_1_WAVES.length - 1);
    return `WAVE ${idx + 1}/${LEVEL_1_WAVES.length} · ${LEVEL_1_WAVES[idx].name}`;
  }

  private hudState(): HudState {
    return {
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      shield: this.player.shield,
      score: this.score,
      weaponName: WEAPONS[this.player.weaponId].name,
      weaponLevel: this.player.weaponLevel,
      bombs: this.player.bombs,
      combo: this.combo.combo,
      multiplier: this.combo.multiplier,
      waveLabel: this.waveLabel(),
      mode: this.mode,
    };
  }
}