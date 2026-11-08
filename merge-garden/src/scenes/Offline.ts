import Phaser from 'phaser';
import * as E from '../systems/economy.ts';
import { platform } from '../systems/Platform';
import { sfx } from '../systems/Sfx';
import { saveState, store } from '../systems/store';
import { button } from '../ui/button';
import { overlay } from '../ui/overlay';
import { C, textStyle } from '../ui/theme';
import { fmtTime, T } from '../i18n';

type Data = { secs: number; coins: number };

// «Пока тебя не было»: оффлайн-доход, удвоение только по желанию за рекламу
export class Offline extends Phaser.Scene {
  private data0: Data = { secs: 0, coins: 0 };
  private busy = false;

  constructor() {
    super('Offline');
  }

  init(d: Data) {
    if (d && d.coins) this.data0 = d;
  }

  create() {
    this.busy = false;
    const d = this.data0;
    // закрытие крестиком тоже отдаёт обычную сумму
    const o = overlay(this, T.welcome, 420, 340, () => this.take(1));
    const cx = o.x + o.w / 2;
    this.add.text(cx, o.y + 86, T.away(fmtTime(d.secs)), textStyle(18, C.cream, 4)).setOrigin(0.5).setAlign('center');
    this.add.image(cx - 70, o.y + 150, 'coin');
    this.add.text(cx - 40, o.y + 150, E.fmt(d.coins), textStyle(38, C.gold)).setOrigin(0, 0.5);
    if (d.secs >= E.OFFLINE_CAP_S) this.add.text(cx, o.y + 186, T.cap, textStyle(13, C.muted, 3)).setOrigin(0.5);
    const msg = this.add.text(cx, o.y + o.h - 22, '', textStyle(13, C.red, 3)).setOrigin(0.5);
    button(this, cx, o.y + o.h - 118, T.takeX2(E.fmt(d.coins * 2)), async () => {
      if (this.busy) return;
      this.busy = true;
      const ok = await platform.rewarded();
      this.busy = false;
      if (ok) {
        this.take(2);
        this.scene.stop();
      } else msg.setText(T.adUnavailableShort);
    }, { width: Math.min(340, o.w - 40), height: 48, size: 19, fill: 0x2e7d32, hover: 0x388e3c });
    button(this, cx, o.y + o.h - 62, T.take, () => {
      this.take(1);
      this.scene.stop();
    }, { width: Math.min(340, o.w - 40), height: 44, size: 19 });
  }

  private take(k: number) {
    if (!this.data0.coins) return;
    E.earn(store.s, this.data0.coins * k);
    this.data0 = { secs: 0, coins: 0 };
    sfx.play('buy');
    saveState();
  }
}
