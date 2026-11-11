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

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#3d7a35',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  input: { activePointers: 2 },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [Boot, Menu, Game, LevelUp, Revive, GameOver, Awards],
});

// Поворот телефона и смена размера окна. Мобильные браузеры (особенно Safari в iframe VK)
// сообщают новый размер с задержкой, поэтому пересчитываем несколько раз.
// Экраны меню свёрстаны под размер при создании: перезапускаем их с теми же данными.
const RELAYOUT = ['Menu', 'GameOver', 'Awards', 'LevelUp', 'Revive'];
let lastW = 0;
let lastH = 0;
function relayout() {
  game.scale.refresh();
  const { width, height } = game.scale;
  if (width === lastW && height === lastH) return;
  lastW = width;
  lastH = height;
  for (const key of RELAYOUT) {
    const scene = game.scene.getScene(key);
    if (scene?.sys.isActive() || scene?.sys.isPaused()) scene.scene.restart(scene.sys.settings.data);
  }
}
let timers: number[] = [];
function onViewportChange() {
  timers.forEach((t) => window.clearTimeout(t));
  timers = [50, 300, 800].map((ms) => window.setTimeout(relayout, ms));
}
window.addEventListener('resize', onViewportChange);
window.addEventListener('orientationchange', onViewportChange);
window.visualViewport?.addEventListener('resize', onViewportChange);
game.events.once(Phaser.Core.Events.READY, () => {
  lastW = game.scale.width;
  lastH = game.scale.height;
});
