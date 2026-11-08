import Phaser from 'phaser';
import { sfx } from '../systems/Sfx';
import { C, drawPanel, FONT } from './theme';

type ButtonOpts = { enabled?: boolean; width?: number; height?: number; size?: number; fill?: number; hover?: number };

export type Button = Phaser.GameObjects.Container & {
  setEnabled(on: boolean): Button;
  setLabel(label: string): Button;
};

// Деревянная кнопка (как в The Last Gardener), но умеет менять подпись и доступность на лету:
// в огороде монеты капают постоянно, и кнопки покупки должны включаться сами
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, opts: ButtonOpts = {}): Button {
  const size = opts.size ?? 22;
  const fill = opts.fill ?? C.wood;
  const hover = opts.hover ?? C.woodHover;
  const text = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: `${size}px`, color: C.cream, stroke: '#2b1608', strokeThickness: 4, align: 'center' }).setOrigin(0.5);
  const w = opts.width ?? text.width + 44;
  const h = opts.height ?? size + 24;
  const g = scene.add.graphics();
  const c = scene.add.container(x, y, [g, text]).setSize(w, h) as Button;
  let enabled = opts.enabled ?? true;
  let over = false;
  const draw = () => {
    drawPanel(g, -w / 2, -h / 2, w, h, !enabled ? C.woodDisabled : over ? hover : fill);
    text.setColor(enabled ? C.cream : C.muted);
  };
  c.setInteractive({ useHandCursor: true })
    .on('pointerover', () => {
      over = true;
      draw();
    })
    .on('pointerout', () => {
      over = false;
      draw();
      text.y = 0;
      g.y = 0;
    })
    .on('pointerdown', () => {
      if (!enabled) {
        sfx.play('error');
        return;
      }
      text.y = 3;
      g.y = 3;
      sfx.play('click');
      onClick();
    })
    .on('pointerup', () => {
      text.y = 0;
      g.y = 0;
    });
  c.setEnabled = (on: boolean) => {
    if (on !== enabled) {
      enabled = on;
      draw();
    }
    return c;
  };
  c.setLabel = (l: string) => {
    if (text.text !== l) text.setText(l);
    return c;
  };
  draw();
  return c;
}

// Кнопка звука
export function muteButton(scene: Phaser.Scene, x: number, y: number) {
  const g = scene.add.graphics();
  const t = scene.add.text(0, 0, '', { fontSize: '20px' }).setOrigin(0.5);
  const c = scene.add.container(x, y, [g, t]).setSize(44, 40);
  drawPanel(g, -22, -20, 44, 40, C.wood, 10);
  const refresh = () => t.setText(sfx.muted ? '🔇' : '🔊');
  c.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
    sfx.toggleMute();
    refresh();
  });
  refresh();
  return c;
}
