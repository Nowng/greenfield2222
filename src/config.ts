import Phaser from 'phaser';
import MenuScene from './scenes/MenuScene';
import BattleScene from './scenes/BattleScene';
import ResultScene from './scenes/ResultScene';

/**
 * Greenfield 2222 — global game configuration.
 *
 * Canvas size is fixed (portrait 540x960) and scaled with FIT so the same
 * coordinates work on desktop and mobile. All gameplay logic uses these
 * logical units; rendering scales to the window.
 */
export const GAME_WIDTH = 540;
export const GAME_HEIGHT = 960;

export const SCENE_KEY = {
  MENU: 'MenuScene',
  BATTLE: 'BattleScene',
  RESULT: 'ResultScene',
} as const;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#05060a',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      // Gameplay code reads positions directly; debug graphics off by default.
      debug: false,
    },
  },
  scene: [MenuScene, BattleScene, ResultScene],
};