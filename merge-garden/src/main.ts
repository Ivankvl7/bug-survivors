import Phaser from 'phaser';
import { Boot } from './scenes/Boot';
import { Garden } from './scenes/Garden';
import { Upgrades } from './scenes/Upgrades';
import { Book } from './scenes/Book';
import { Offline } from './scenes/Offline';
import { platform } from './systems/Platform';

// SDK площадки грузится сразу, Boot дождётся его: сохранение лежит в облаке CrazyGames
void platform.init();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#5b8f3a',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [Boot, Garden, Upgrades, Book, Offline],
});

// для автотестов в режиме разработки
if (import.meta.env.DEV) Object.assign(window, { __game: game, __store: (await import('./systems/store')).store });
