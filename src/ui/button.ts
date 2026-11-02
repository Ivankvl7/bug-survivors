import Phaser from 'phaser';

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
    .on('pointerdown', onClick);
  return t;
}
