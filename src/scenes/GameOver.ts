import Phaser from 'phaser';
import { platform } from '../systems/Platform';
import { sfx } from '../systems/Sfx';
import { loadSave, writeSave } from '../systems/Save';
import { button } from '../ui/button';
import { unlockAwards, starsFor } from '../systems/Awards';
import { C, drawStar, fitWidth, textStyle, fitView } from '../ui/theme';
import type { RunResult } from './Game';
import { tr } from '../i18n';

// Монеты за забег: за убийства, за время и бонус за спасённый газон
export function coinsFor(r: RunResult) {
  return Math.floor(r.kills / 5) + Math.floor(r.seconds / 15) + (r.won ? 50 : 0) + (r.bossKilled ? 50 : 0);
}

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(r: RunResult) {
    // Экран перерисовывается при повороте телефона: монеты и награды начисляем только один раз
    const applied = (r as RunResult & { applied?: { coins: number; fresh: ReturnType<typeof unlockAwards> } });
    if (!applied.applied) {
      const coins = coinsFor(r);
      const save = loadSave();
      save.coins += coins;
      save.best = Math.max(save.best, r.seconds);
      applied.applied = { coins, fresh: unlockAwards(save, r) };
      writeSave(save);
    }
    const { coins, fresh } = applied.applied;

    const { width, height } = fitView(this, 460);
    const mm = Math.floor(r.seconds / 60);
    const ss = String(r.seconds % 60).padStart(2, '0');
    const title = r.won ? tr('THE LAWN IS SAVED!') : tr('THE PLANTS WON');

    this.add.tileSprite(0, 0, width, height, 'bg').setOrigin(0);
    this.add.rectangle(0, 0, width, height, 0x0d1a06, 0.5).setOrigin(0);
    const cx = width / 2;
    let y = Math.max(44, height / 2 - 200);
    fitWidth(this.add.text(cx, y, title, textStyle(Math.min(52, width / 12), r.won ? C.gold : C.red, 8)).setOrigin(0.5), width - 24);

    // Три звезды: 3 минуты, победа, Дуб. Появляются по очереди.
    y += 62;
    const stars = starsFor(r);
    const labels = [tr('3 MIN'), tr('WIN'), tr('OAK')];
    stars.forEach((got, i) => {
      const sx = cx + (i - 1) * 78;
      const g = this.add.graphics();
      drawStar(g, 0, 0, 24, got);
      g.setPosition(sx, y).setScale(0);
      this.tweens.add({ targets: g, scale: 1, delay: 250 + i * 250, duration: 300, ease: 'Back.Out', onStart: () => got && sfx.play('pickup') });
      this.add.text(sx, y + 34, labels[i], textStyle(13, got ? C.gold : C.muted, 3)).setOrigin(0.5);
    });

    y += 72;
    fitWidth(this.add.text(cx, y, tr('Survived {0}   •   Plants cut {1}   •   Level {2}', `${mm}:${ss}`, r.kills, r.level), textStyle(19)).setOrigin(0.5), width - 24);
    y += 34;
    this.add.text(cx, y, tr('+{0} coins', coins), textStyle(26, C.gold, 5)).setOrigin(0.5);
    if (fresh.length > 0) {
      y += 34;
      this.add.text(cx, y, tr('NEW AWARD: {0}', fresh.map((a) => tr(a.name)).join('  •  ')), { ...textStyle(18, C.leaf, 4), align: 'center', wordWrap: { width: width - 40 } }).setOrigin(0.5);
    }
    const by = Math.max(y + 60, height - 130);

    // Между забегами естественная пауза: здесь площадка может показать рекламу
    let leaving = false;
    const go = (scene: string) => () => {
      if (leaving) return;
      leaving = true;
      void platform.midgame().then(() => this.scene.start(scene));
    };
    const retry = go('Game');
    const menu = go('Menu');
    button(this, cx, by, tr('▶  PLAY AGAIN'), retry, { size: 26, width: 260 });
    button(this, cx, by + 64, tr('UPGRADES'), menu, { size: 20, width: 200 });
    this.input.keyboard!.once('keydown-SPACE', retry);
    this.input.keyboard!.once('keydown-M', menu);
  }
}
