import Phaser from 'phaser';
import { gameConfig } from './config';
import { installAllTextures } from './core/TextureFactory';

/**
 * Entry point: build all procedural textures first (no external assets),
 * then boot the Phaser game.
 */
const game = new Phaser.Game(gameConfig);

// Debug/automation hook — lets headless smoke tests (and the browser console)
// reach the running game. Harmless in production.
(window as unknown as { game?: Phaser.Game }).game = game;

game.events.once(Phaser.Core.Events.READY, () => {
  installAllTextures(game);
});

export default game;