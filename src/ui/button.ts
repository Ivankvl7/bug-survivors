import Phaser from 'phaser';
import { sfx } from '../systems/Sfx';

// Простая текстовая кнопка с подсветкой при наведении
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, enabled = true, originX = 0.5) {
  const t = scene.add
    .text(x, y, label, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: enabled ? '#fff8e7' : '#9c8a6e',
      backgroundColor: enabled ? '#6b4423' : '#4a3520',
      padding: { x: 14, y: 8 },
    })
    .setOrigin(originX, 0.5);
  if (!enabled) return t;
  t.setInteractive({ useHandCursor: true })
    .on('pointerover', () => t.setBackgroundColor('#8a5a30'))
    .on('pointerout', () => t.setBackgroundColor('#6b4423'))
    .on('pointerdown', () => {
      sfx.play('click');
      onClick();
    });
  return t;
}

// Кнопка звука в правом верхнем углу
export function muteButton(scene: Phaser.Scene) {
  const t = scene.add.text(0, 12, '', { fontFamily: 'monospace', fontSize: '22px', backgroundColor: '#00000055', padding: { x: 8, y: 4 } })
    .setOrigin(1, 0).setScrollFactor(0).setDepth(150).setInteractive({ useHandCursor: true });
  const refresh = () => t.setText(sfx.muted ? '🔇' : '🔊').setX(scene.scale.width - 12);
  t.on('pointerdown', () => {
    sfx.toggleMute();
    refresh();
  });
  refresh();
  const onResize = () => refresh();
  scene.scale.on('resize', onResize);
  scene.events.once('shutdown', () => scene.scale.off('resize', onResize));
  return t;
}
