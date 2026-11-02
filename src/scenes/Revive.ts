import Phaser from 'phaser';
import { button } from '../ui/button';

export type ReviveData = { onRevive: () => void; onGiveUp: () => void };

// Предложение воскреснуть за просмотр рекламы. Один раз за забег.
export class Revive extends Phaser.Scene {
  private chosen = false;

  constructor() {
    super('Revive');
  }

  init() {
    this.chosen = false;
  }

  create(data: ReviveData) {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0);
    this.add.text(width / 2, height / 2 - 110, 'THE GARDENER FELL...', {
      fontFamily: 'monospace', fontSize: '34px', color: '#ff6b6b', stroke: '#2b1d0e', strokeThickness: 6,
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 60, 'watch a short ad to get back up with half HP', {
      fontFamily: 'monospace', fontSize: '16px', color: '#fff8e7', wordWrap: { width: width - 32 }, align: 'center',
    }).setOrigin(0.5);

    const pick = (fn: () => void) => () => {
      if (this.chosen) return;
      this.chosen = true;
      fn();
    };
    button(this, width / 2, height / 2 + 10, '▶  REVIVE (watch ad)  (Space)', pick(data.onRevive));
    button(this, width / 2, height / 2 + 65, 'give up  (Esc)', pick(data.onGiveUp));
    this.input.keyboard!.once('keydown-SPACE', pick(data.onRevive));
    this.input.keyboard!.once('keydown-ESC', pick(data.onGiveUp));
  }
}
