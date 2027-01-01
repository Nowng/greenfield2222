/**
 * Level 1 — "Greenfield 前線" wave script.
 *
 * Four escalation waves (drones → weavers → mixed → elites) then the
 * boss. Times are seconds from wave start; the WaveManager spaces waves
 * automatically once the field is clear.
 */
import type { WaveDef } from '../systems/WaveManager';

export const LEVEL_1_WAVES: WaveDef[] = [
  {
    name: '前哨遭遇',
    events: [
      { at: 0.5, kind: 'drone', count: 5, formation: 'line' },
      { at: 3.0, kind: 'drone', count: 6, formation: 'v' },
      { at: 6.0, kind: 'drone', count: 6, formation: 'line' },
    ],
  },
  {
    name: '织网拦截',
    events: [
      { at: 0.5, kind: 'weaver', count: 4, formation: 'line' },
      { at: 3.5, kind: 'drone', count: 8, formation: 'v' },
      { at: 7.0, kind: 'weaver', count: 5, formation: 'random' },
    ],
  },
  {
    name: '重装推进',
    events: [
      { at: 0.5, kind: 'tank', count: 2, formation: 'line' },
      { at: 2.0, kind: 'drone', count: 8, formation: 'v' },
      { at: 5.5, kind: 'weaver', count: 6, formation: 'line' },
      { at: 9.0, kind: 'tank', count: 3, formation: 'random' },
    ],
  },
  {
    name: '精英扫荡',
    events: [
      { at: 0.5, kind: 'eliteLance', count: 1, formation: 'line' },
      { at: 2.0, kind: 'drone', count: 10, formation: 'v' },
      { at: 6.0, kind: 'eliteShield', count: 1, formation: 'line' },
      { at: 8.0, kind: 'weaver', count: 6, formation: 'random' },
      { at: 12.0, kind: 'eliteLance', count: 2, formation: 'line' },
    ],
  },
];