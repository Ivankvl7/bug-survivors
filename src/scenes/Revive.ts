import Phaser from 'phaser';
import { button } from '../ui/button';
import { C, textStyle, fitView } from '../ui/theme';
import { tr } from '../i18n';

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
    const { width, height } = fitView(this, 340);
    this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0);
    this.add.text(width / 2, height / 2 - 110, tr('THE GARDENER FELL...'), textStyle(42, C.red, 8)).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 60, tr('Watch a short ad to get back up with half HP'), { ...textStyle(18, C.cream, 4), wordWrap: { width: width - 32 }, align: 'center' }).setOrigin(0.5);

    const pick = (fn: () => void) => () => {
      if (this.chosen) return;
      this.chosen = true;
      fn();
    };
    button(this, width / 2, height / 2 + 10, tr('▶  REVIVE'), pick(data.onRevive), { size: 28, width: 240 });
    button(this, width / 2, height / 2 + 78, tr('Give up'), pick(data.onGiveUp), { size: 18, width: 160 });
    this.input.keyboard!.once('keydown-SPACE', pick(data.onRevive));
    this.input.keyboard!.once('keydown-ESC', pick(data.onGiveUp));
  }
}
