import Phaser from 'phaser';
import { Boot } from './scenes/Boot';
import { Menu } from './scenes/Menu';
import { Game } from './scenes/Game';
import { LevelUp } from './scenes/LevelUp';
import { Revive } from './scenes/Revive';
import { GameOver } from './scenes/GameOver';
import { Awards } from './scenes/Awards';
import { platform } from './systems/Platform';

// SDK площадки грузится параллельно с картинками, Boot дождётся его перед меню
void platform.init();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#3d7a35',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  input: { activePointers: 2 },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [Boot, Menu, Game, LevelUp, Revive, GameOver, Awards],
});
