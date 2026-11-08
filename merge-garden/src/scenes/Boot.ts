import Phaser from 'phaser';
import { makeTextures } from '../art/plantArt';
import { platform } from '../systems/Platform';
import { loadState } from '../systems/store';
import { offlineEarnings, rechargeBag } from '../systems/economy.ts';
import { FONT } from '../ui/theme';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  async create() {
    this.add.text(this.scale.width / 2, this.scale.height / 2, 'Merge Garden', { fontFamily: FONT, fontSize: '40px', color: '#fff6dc' }).setOrigin(0.5);
    makeTextures(this);
    // шрифт и SDK: ждём оба, но не дольше нескольких секунд
    // шрифт с font-display: block грузится только когда его попросят, иначе первые надписи выйдут системным шрифтом
    const fonts = Promise.all([document.fonts.load('32px "Rubik"', 'Ая1'), document.fonts.load('32px "Lilita One"', 'Aa1')]).catch(() => undefined);
    await Promise.all([platform.init(), fonts]);
    const s = loadState();
    const now = Date.now();
    const off = offlineEarnings(s, now);
    rechargeBag(s, now - s.lastSeen);
    platform.loadingStop();
    this.scene.start('Garden');
    // окно «пока тебя не было» показываем, только если отсутствовал хотя бы минуту
    if (off.secs >= 60 && off.coins > 0) this.scene.launch('Offline', off);
  }
}
