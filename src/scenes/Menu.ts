import Phaser from 'phaser';
import meta from '../data/meta.json';
import { loadSave, writeSave } from '../systems/Save';
import { button, muteButton } from '../ui/button';

type MetaKey = keyof typeof meta;

// Главное меню и магазин постоянных улучшений за монеты
export class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const save = loadSave();
    const { width, height } = this.scale;
    const cx = width / 2;
    // На низком экране (800x450 в окне CrazyGames) всё плотнее, чтобы магазин влез целиком
    const compact = height < 560;
    const gap = compact ? 0.78 : 1;
    let y = compact ? 34 : Math.max(60, height / 2 - 230);

    this.add.text(cx, y, 'THE LAST GARDENER', { fontFamily: 'monospace', fontSize: compact ? '34px' : '44px', color: '#ffe066', stroke: '#2b1d0e', strokeThickness: 6 }).setOrigin(0.5);
    y += 40 * gap;
    this.add.text(cx, y, 'the plants have risen. hold the lawn until rescue', { fontFamily: 'monospace', fontSize: '16px', color: '#e8f5d8' }).setOrigin(0.5);
    y += 46 * gap;
    button(this, cx, y, '▶  START  (Enter)', () => this.start());
    y += 46 * gap;
    const best = `${Math.floor(save.best / 60)}:${String(save.best % 60).padStart(2, '0')}`;
    this.add.text(cx, y, `coins: ${save.coins}    best: ${best}`, { fontFamily: 'monospace', fontSize: '18px', color: '#ffe066', stroke: '#2b1d0e', strokeThickness: 4 }).setOrigin(0.5);
    y += 38 * gap;

    for (const key of Object.keys(meta) as MetaKey[]) {
      const cfg = meta[key];
      const lvl = save.meta[key] ?? 0;
      const cost = cfg.baseCost * (lvl + 1);
      const maxed = lvl >= cfg.max;
      const bar = '■'.repeat(lvl) + '□'.repeat(cfg.max - lvl);
      const label = `${cfg.name.padEnd(13)} ${bar}  ${cfg.desc.padEnd(18)} ${maxed ? 'MAX' : `${cost}c`}`;
      button(this, Math.max(16, cx - 250), y, label, () => {
        save.coins -= cost;
        save.meta[key] = lvl + 1;
        writeSave(save);
        this.scene.restart();
      }, !maxed && save.coins >= cost, 0);
      y += compact ? 41 : 46;
    }

    muteButton(this);
    if (y < height - 10) this.add.text(cx, height - 16, 'move: WASD / arrows, or drag a finger anywhere', { fontFamily: 'monospace', fontSize: '14px', color: '#e8f5d8' }).setOrigin(0.5);
    this.input.keyboard!.once('keydown-ENTER', () => this.start());
  }

  private start() {
    this.scene.start('Game');
  }
}
