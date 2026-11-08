import Phaser from 'phaser';
import { PLANTS } from '../data/plants.ts';
import * as E from '../systems/economy.ts';
import { store } from '../systems/store';
import { plantName, T } from '../i18n';
import { overlay } from '../ui/overlay';
import { C, drawPanel, textStyle } from '../ui/theme';

// Книга огорода: все растения цепочки, неоткрытые видны тёмным силуэтом
export class Book extends Phaser.Scene {
  constructor() {
    super('Book');
  }

  create() {
    const s = store.s;
    const W = this.scale.width;
    const H = this.scale.height;
    const cols = W > H ? 5 : 3;
    const o = overlay(this, T.book(s.discovered + 1, PLANTS.length), 720, 760);
    const b = o.body;
    const rows = Math.ceil(PLANTS.length / cols);
    const cw = (b.w - 8) / cols;
    const ch = Math.min(cw * 1.15, (b.h - 8) / rows);
    PLANTS.forEach((_p, i) => {
      const x = b.x + 4 + (i % cols) * cw;
      const y = b.y + 4 + Math.floor(i / cols) * ch;
      const known = i <= s.discovered;
      const g = this.add.graphics();
      drawPanel(g, x + 4, y + 4, cw - 8, ch - 12, known ? C.wood : 0x3e2a18, 10);
      const img = this.add.image(x + cw / 2, y + ch * 0.42, `plant-${i}`).setScale(Math.min(cw, ch) * 0.55 / 128);
      if (!known) img.setTint(0x000000).setAlpha(0.45);
      const fs = Math.max(11, Math.min(16, cw / 9));
      this.add.text(x + cw / 2, y + ch * 0.74, known ? plantName(i) : '???', textStyle(fs, known ? C.cream : C.muted, 3)).setOrigin(0.5).setWordWrapWidth(cw - 12).setAlign('center');
      if (known) this.add.text(x + cw / 2, y + ch * 0.74 + fs + 4, T.perTick(E.fmt(E.plantTick(i))), textStyle(fs - 2, C.gold, 3)).setOrigin(0.5);
    });
  }
}
