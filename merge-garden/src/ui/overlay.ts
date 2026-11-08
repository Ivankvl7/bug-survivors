import Phaser from 'phaser';
import { button } from './button';
import { C, drawPanel, textStyle } from './theme';

// Окно поверх огорода: затемнение, деревянная панель, заголовок и крестик.
// Огород под окном продолжает приносить монеты.
export function overlay(scene: Phaser.Scene, title: string, maxW: number, maxH: number, onClose?: () => void) {
  const W = scene.scale.width;
  const H = scene.scale.height;
  const w = Math.min(maxW, W - 16);
  const h = Math.min(maxH, H - 16);
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  const close = () => {
    onClose?.();
    scene.scene.stop();
  };
  scene.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0).setInteractive();
  const g = scene.add.graphics();
  drawPanel(g, x, y, w, h, C.woodDark, 20);
  g.fillStyle(0x000000, 0.15).fillRoundedRect(x + 10, y + 54, w - 20, h - 64, 12);
  scene.add.text(W / 2, y + 28, title, textStyle(28, C.gold)).setOrigin(0.5);
  button(scene, x + w - 28, y + 28, '✕', close, { width: 40, height: 38, size: 20, fill: 0xa33a2a, hover: 0xc0483a });
  // при повороте экрана перерисовываем окно целиком
  const onResize = () => scene.scene.restart();
  scene.scale.on('resize', onResize);
  scene.events.once('shutdown', () => scene.scale.off('resize', onResize));
  return { x, y, w, h, close, body: { x: x + 10, y: y + 54, w: w - 20, h: h - 64 } };
}
