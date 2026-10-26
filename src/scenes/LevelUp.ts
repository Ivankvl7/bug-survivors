import Phaser from 'phaser';
import type { UpgradeOption } from '../systems/Upgrades';

export type LevelUpData = { level: number; options: UpgradeOption[]; onPick: (o: UpgradeOption) => void };

// Пауза поверх забега: выбор 1 из 3 улучшений мышкой, тапом или клавишами 1–3
export class LevelUp extends Phaser.Scene {
  constructor() {
    super('LevelUp');
  }

  create(data: LevelUpData) {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.65).setOrigin(0);
    this.add.text(width / 2, height / 2 - 170, `LEVEL ${data.level}`, { fontFamily: 'monospace', fontSize: '36px', color: '#f2cc60' }).setOrigin(0.5);

    const cardW = Math.min(520, width - 32);
    data.options.forEach((opt, i) => {
      const y = height / 2 - 80 + i * 95;
      const card = this.add.rectangle(width / 2, y, cardW, 82, 0x161b22).setStrokeStyle(2, opt.kind === 'weapon' ? 0x58a6ff : 0x3fb950);
      const tag = opt.level === 1 && opt.kind === 'weapon' ? 'NEW' : `lv ${opt.level}`;
      this.add.text(width / 2 - cardW / 2 + 16, y - 26, `${i + 1}. ${opt.title}  [${tag}]`, { fontFamily: 'monospace', fontSize: '20px', color: '#e6edf3' });
      this.add.text(width / 2 - cardW / 2 + 16, y + 4, opt.desc, { fontFamily: 'monospace', fontSize: '15px', color: '#8b949e', wordWrap: { width: cardW - 32 } });
      card.setInteractive({ useHandCursor: true })
        .on('pointerover', () => card.setFillStyle(0x21262d))
        .on('pointerout', () => card.setFillStyle(0x161b22))
        .on('pointerdown', () => this.pick(data, opt));
      this.input.keyboard!.once(`keydown-${['ONE', 'TWO', 'THREE'][i]}`, () => this.pick(data, opt));
    });
  }

  private picked = false;

  init() {
    this.picked = false;
  }

  private pick(data: LevelUpData, opt: UpgradeOption) {
    if (this.picked) return;
    this.picked = true;
    data.onPick(opt);
  }
}
