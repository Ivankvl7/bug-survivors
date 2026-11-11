import Phaser from 'phaser';
import { sfx } from '../systems/Sfx';
import { C, drawPanel, FONT } from './theme';

type ButtonOpts = { enabled?: boolean; width?: number; height?: number; size?: number; originX?: number };

// Деревянная кнопка: подсветка при наведении, «нажатие» вниз на клике
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, opts: ButtonOpts = {}) {
  const enabled = opts.enabled ?? true;
  const size = opts.size ?? 22;
  const text = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: `${size}px`, color: enabled ? C.cream : C.muted, stroke: '#2b1608', strokeThickness: 4 }).setOrigin(0.5);
  const w = opts.width ?? text.width + 44;
  const h = opts.height ?? size + 24;
  const ox = (opts.originX ?? 0.5) * w;
  const g = scene.add.graphics();
  const draw = (fill: number) => drawPanel(g, -w / 2, -h / 2, w, h, fill);
  draw(enabled ? C.wood : C.woodDisabled);
  const c = scene.add.container(x - ox + w / 2, y, [g, text]).setSize(w, h);
  if (!enabled) return c;
  c.setInteractive({ useHandCursor: true })
    .on('pointerover', () => draw(C.woodHover))
    .on('pointerout', () => {
      draw(C.wood);
      c.y = y;
    })
    .on('pointerdown', () => {
      c.y = y + 3;
      sfx.play('click');
      onClick();
    })
    .on('pointerup', () => (c.y = y));
  return c;
}

// Кнопка звука в правом верхнем углу
export function muteButton(scene: Phaser.Scene) {
  const g = scene.add.graphics();
  const t = scene.add.text(0, 0, '', { fontSize: '20px' }).setOrigin(0.5);
  const c = scene.add.container(0, 0, [g, t]).setSize(44, 40).setScrollFactor(0).setDepth(150);
  drawPanel(g, -22, -20, 44, 40, C.wood, 10);
  const refresh = () => {
    t.setText(sfx.muted ? '🔇' : '🔊');
    c.setPosition(scene.cameras.main.width / scene.cameras.main.zoom - 34, 32);
  };
  c.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
    sfx.toggleMute();
    refresh();
  });
  refresh();
  const onResize = () => refresh();
  scene.scale.on('resize', onResize);
  scene.events.once('shutdown', () => scene.scale.off('resize', onResize));
  return c;
}
