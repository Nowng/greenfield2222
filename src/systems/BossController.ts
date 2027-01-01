/**
 * BossController — two-phase boss attack director (pure logic).
 *
 * Phase 1 (hp > 50%): aimed 3-way bursts + periodic side sweeps.
 * Phase 2 (hp <= 50%, "enraged"): radial ring danmaku + spirals + faster
 * aimed bursts. update() returns AttackCommand[] the scene translates
 * into pooled bullets; the controller itself never touches Phaser.
 */
import type { BulletVisual } from '../entities/Bullet';

export type AttackType = 'aimed' | 'ring' | 'spiral' | 'sweep';

export interface AttackCommand {
  type: AttackType;
  count: number;
  speed: number;
  damage: number;
  visual: BulletVisual;
  /** For aimed/sweep: angle offset seed. */
  seed?: number;
}

export interface BossState {
  x: number;
  y: number;
}

const PHASE2_THRESHOLD = 0.5;

export class BossController {
  hp: number;
  readonly maxHp: number;
  phase: 1 | 2 = 1;
  private attackTimer = 1.2;
  private sweepTimer = 3.0;
  private spiralAngle = 0;
  private spiralTimer = 0;
  /** Phase-2 main attack alternates ring/aimed deterministically. */
  private ringNext = true;

  constructor(maxHp: number) {
    this.maxHp = maxHp;
    this.hp = maxHp;
  }

  get hpRatio(): number {
    return this.hp / this.maxHp;
  }

  /**
   * Apply damage; returns whether the hit was fatal and whether it
   * triggered the phase-2 transition.
   */
  takeDamage(damage: number): { killed: boolean; phaseChanged: boolean } {
    const before = this.phase;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp / this.maxHp <= PHASE2_THRESHOLD && this.phase === 1) {
      this.phase = 2;
    }
    return { killed: this.hp <= 0, phaseChanged: this.phase !== before };
  }

  /**
   * Advance attack timers. Returns the commands to execute this frame.
   * @param boss boss position (spawn origin for bullets)
   * @param player player position (aim target)
   */
  update(dt: number, boss: BossState, player: BossState): AttackCommand[] {
    const cmds: AttackCommand[] = [];
    if (this.hp <= 0) return cmds;

    const aimAngle = Math.atan2(player.y - boss.y, player.x - boss.x);
    const speedScale = this.phase === 2 ? 1.25 : 1;

    // Main attack cadence.
    this.attackTimer -= dt;
    if (this.attackTimer <= 0) {
      if (this.phase === 1) {
        // Aimed 3-way burst.
        this.attackTimer = 1.6;
        cmds.push({ type: 'aimed', count: 3, speed: 260 * speedScale, damage: 14, visual: 'orb', seed: aimAngle });
      } else {
        // Phase 2: deterministic alternation of ring / aimed bursts.
        if (this.ringNext) {
          this.ringNext = false;
          this.attackTimer = 2.2;
          cmds.push({ type: 'ring', count: 16, speed: 200 * speedScale, damage: 14, visual: 'spark' });
        } else {
          this.ringNext = true;
          this.attackTimer = 1.1;
          cmds.push({ type: 'aimed', count: 5, speed: 280 * speedScale, damage: 14, visual: 'orb', seed: aimAngle });
        }
      }
    }

    // Side sweeps (both phases, slower in phase 2).
    this.sweepTimer -= dt;
    if (this.sweepTimer <= 0) {
      this.sweepTimer = this.phase === 1 ? 4.0 : 5.0;
      cmds.push({ type: 'sweep', count: 7, speed: 220 * speedScale, damage: 12, visual: 'pellet' });
    }

    // Phase 2 only: continuous spiral stream.
    if (this.phase === 2) {
      this.spiralTimer -= dt;
      if (this.spiralTimer <= 0) {
        this.spiralTimer = 0.12;
        this.spiralAngle += 0.42;
        cmds.push({
          type: 'spiral',
          count: 2,
          speed: 230 * speedScale,
          damage: 12,
          visual: 'needle',
          seed: this.spiralAngle,
        });
      }
    }

    return cmds;
  }
}