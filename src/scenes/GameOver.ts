import Phaser from 'phaser';
import { platform } from '../systems/Platform';
import { loadSave, writeSave } from '../systems/Save';
import { button } from '../ui/button';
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

    this.add.text(width / 2, height / 2 - 110, title, {
      fontFamily: 'monospace', fontSize: '40px', color: r.won ? '#ffe066' : '#ff6b6b', stroke: '#2b1d0e', strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 45, `survived ${mm}:${ss}   plants cut ${r.kills}   level ${r.level}`, {
      fontFamily: 'monospace', fontSize: '20px', color: '#fff8e7', stroke: '#2b1d0e', strokeThickness: 4,
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 10, `+${coins} coins`, { fontFamily: 'monospace', fontSize: '22px', color: '#ffe066', stroke: '#2b1d0e', strokeThickness: 4 }).setOrigin(0.5);

    // Между забегами естественная пауза: здесь площадка может показать рекламу
    let leaving = false;
    const go = (scene: string) => () => {
      if (leaving) return;
      leaving = true;
      void platform.midgame().then(() => this.scene.start(scene));
    };
    const retry = go('Game');
    const menu = go('Menu');
    button(this, width / 2, height / 2 + 50, 'RETRY  (Space)', retry);
    button(this, width / 2, height / 2 + 100, 'UPGRADES  (M)', menu);
    this.input.keyboard!.once('keydown-SPACE', retry);
    this.input.keyboard!.once('keydown-M', menu);
  }
}
