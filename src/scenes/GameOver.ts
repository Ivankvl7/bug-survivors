import Phaser from 'phaser';
import { platform } from '../systems/Platform';
import { loadSave, writeSave } from '../systems/Save';
import { button } from '../ui/button';
import { C, textStyle } from '../ui/theme';
import type { RunResult } from './Game';

// Монеты за забег: за убийства, за время и бонус за спасённый газон
export function coinsFor(r: RunResult) {
  return Math.floor(r.kills / 5) + Math.floor(r.seconds / 15) + (r.won ? 50 : 0) + (r.bossKilled ? 50 : 0);
}

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(r: RunResult) {
    const coins = coinsFor(r);
    const save = loadSave();
    save.coins += coins;
    save.best = Math.max(save.best, r.seconds);
    writeSave(save);

    const { width, height } = this.scale;
    const mm = Math.floor(r.seconds / 60);
    const ss = String(r.seconds % 60).padStart(2, '0');
    const title = r.won ? 'THE LAWN IS SAVED!' : 'THE PLANTS WON';

    this.add.tileSprite(0, 0, width, height, 'bg').setOrigin(0);
    this.add.rectangle(0, 0, width, height, 0x0d1a06, 0.5).setOrigin(0);
    this.add.text(width / 2, height / 2 - 120, title, textStyle(Math.min(52, width / 12), r.won ? C.gold : C.red, 8)).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 60, `Survived ${mm}:${ss}   •   Plants cut ${r.kills}   •   Level ${r.level}`, textStyle(20)).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 22, `+${coins} coins`, textStyle(28, C.gold, 5)).setOrigin(0.5);

    // Между забегами естественная пауза: здесь площадка может показать рекламу
    let leaving = false;
    const go = (scene: string) => () => {
      if (leaving) return;
      leaving = true;
      void platform.midgame().then(() => this.scene.start(scene));
    };
    const retry = go('Game');
    const menu = go('Menu');
    button(this, width / 2, height / 2 + 50, '▶  PLAY AGAIN', retry, { size: 26, width: 260 });
    button(this, width / 2, height / 2 + 115, 'UPGRADES', menu, { size: 20, width: 200 });
    this.input.keyboard!.once('keydown-SPACE', retry);
    this.input.keyboard!.once('keydown-M', menu);
  }
}
