import Phaser from 'phaser';

// Простая текстовая кнопка с подсветкой при наведении
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, enabled = true, originX = 0.5) {
  const t = scene.add
    .text(x, y, label, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: enabled ? '#e6edf3' : '#484f58',
      backgroundColor: enabled ? '#21262d' : '#161b22',
      padding: { x: 14, y: 8 },
    })
    .setOrigin(originX, 0.5);
  if (!enabled) return t;
  t.setInteractive({ useHandCursor: true })
    .on('pointerover', () => t.setBackgroundColor('#30363d'))
    .on('pointerout', () => t.setBackgroundColor('#21262d'))
    .on('pointerdown', onClick);
  return t;
}
