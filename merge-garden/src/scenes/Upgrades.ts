import Phaser from 'phaser';
import { plantName, T } from '../i18n';
import * as E from '../systems/economy.ts';
import { platform } from '../systems/Platform';
import { sfx } from '../systems/Sfx';
import { saveState, store } from '../systems/store';
import { button, type Button } from '../ui/button';
import { overlay } from '../ui/overlay';
import { C, drawPanel, textStyle } from '../ui/theme';
import type { Garden } from './Garden';

type Row = { def: E.UpgradeDef; btn: Button; lvl: Phaser.GameObjects.Text; eff: Phaser.GameObjects.Text };

// Улучшения за монеты и перерождение за золотые семена
export class Upgrades extends Phaser.Scene {
  private rows: Row[] = [];
  private prestigeBtn!: Button;
  private prestigeInfo!: Phaser.GameObjects.Text;
  private confirm = false;
  private coinsText!: Phaser.GameObjects.Text;

  constructor() {
    super('Upgrades');
  }

  private garden() {
    return this.scene.get('Garden') as Garden;
  }

  create() {
    this.rows = [];
    this.confirm = false;
    const o = overlay(this, T.upgrades, 560, 640);
    const b = o.body;
    const rowH = Math.min(92, (b.h - 190) / E.UPGRADES.length);
    const small = b.w < 420;

    this.coinsText = this.add.text(o.x + 22, o.y + 28, '', textStyle(18, C.gold, 4)).setOrigin(0, 0.5);

    E.UPGRADES.forEach((def, i) => {
      const y = b.y + 8 + i * rowH;
      const g = this.add.graphics();
      drawPanel(g, b.x + 6, y, b.w - 12, rowH - 12, C.wood, 12);
      const lvl = this.add.text(b.x + 18, y + 8, '', textStyle(small ? 17 : 20)).setOrigin(0, 0);
      const eff = this.add.text(b.x + 18, y + (small ? 32 : 36), '', textStyle(small ? 13 : 15, C.muted, 3)).setOrigin(0, 0).setWordWrapWidth(b.w - (small ? 150 : 190));
      const bw = small ? 112 : 150;
      const btn = button(this, b.x + b.w - 14 - bw / 2, y + (rowH - 12) / 2, '', () => this.buy(def), { width: bw, height: 46, size: small ? 16 : 19, fill: 0x2e7d32, hover: 0x388e3c });
      this.rows.push({ def, btn, lvl, eff });
    });

    // Перерождение
    const py = b.y + 8 + E.UPGRADES.length * rowH + 6;
    const pg = this.add.graphics();
    drawPanel(pg, b.x + 6, py, b.w - 12, b.y + b.h - py - 8, 0x6a4a8c, 12);
    this.add.image(b.x + 34, py + 26, 'golden').setScale(0.7);
    this.add.text(b.x + 56, py + 26, T.prestige, textStyle(22, C.gold)).setOrigin(0, 0.5);
    this.prestigeInfo = this.add.text(b.x + 20, py + 50, '', textStyle(small ? 13 : 15, C.cream, 3)).setWordWrapWidth(b.w - 40);
    this.prestigeBtn = button(this, b.x + b.w / 2, b.y + b.h - 40, '', () => this.doPrestige(), { width: Math.min(320, b.w - 40), height: 46, size: 18, fill: 0x8e44ad, hover: 0x9b59b6 });
    this.refresh();
  }

  private buy(def: E.UpgradeDef) {
    const s = store.s;
    if (!E.buyUpgrade(s, def)) {
      sfx.play('error');
      return;
    }
    sfx.play('buy');
    saveState();
    this.garden().refreshAll();
    this.refresh();
  }

  private doPrestige() {
    const s = store.s;
    const gain = E.prestigeGain(s);
    if (gain < 1) return;
    if (!this.confirm) {
      this.confirm = true;
      this.prestigeBtn.setLabel(T.prestigeSure);
      this.time.delayedCall(3000, () => {
        this.confirm = false;
      });
      return;
    }
    store.s = E.prestige(s);
    saveState();
    sfx.play('prestige');
    platform.happytime();
    this.garden().refreshAll();
    this.scene.stop();
  }

  private refresh() {
    const s = store.s;
    this.coinsText.setText(E.fmt(s.coins));
    for (const r of this.rows) {
      const l = E.upgradeLevel(s, r.def.id);
      const maxed = l >= r.def.max;
      const locked = r.def.id === 'seed' && s.seedLvl + 1 > s.discovered;
      r.lvl.setText(`${T.upTitle[r.def.id]}  ${T.lvl} ${l}`);
      r.eff.setText(locked && !maxed ? T.growFirst(plantName(s.seedLvl + 1)) : T.upEffect[r.def.id](s));
      if (maxed) r.btn.setLabel(T.max).setEnabled(false);
      else {
        const cost = r.def.cost(l);
        r.btn.setLabel(`🪙 ${E.fmt(cost)}`).setEnabled(!locked && s.coins >= cost);
      }
    }
    const gain = E.prestigeGain(s);
    const next = Math.pow(gain + 1, 3) * 1_000_000;
    this.prestigeInfo.setText(T.prestigeInfo(s.golden, gain, E.fmt(next), E.fmt(s.runEarned)));
    if (!this.confirm) this.prestigeBtn.setLabel(gain > 0 ? T.prestigeBtn(gain) : T.prestigeEarly).setEnabled(gain > 0);
  }

  update() {
    this.refresh();
  }
}
