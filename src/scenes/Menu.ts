import Phaser from 'phaser';
import meta from '../data/meta.json';
import { AWARDS } from '../systems/Awards';
import { loadSave, writeSave } from '../systems/Save';
import { button, muteButton } from '../ui/button';
import { C, fitWidth, drawPanel, textStyle, fitView } from '../ui/theme';
import { tr } from '../i18n';

type MetaKey = keyof typeof meta;

// Главное меню и магазин постоянных улучшений за монеты
export class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const save = loadSave();
    const { width, height } = fitView(this, 440);
    const cx = width / 2;
    // На низком экране (800x450 в окне CrazyGames) всё плотнее, чтобы магазин влез целиком
    const compact = height < 600;

    // Фон: газон, затемнённый по краям, и герои по бокам, если хватает места
    this.add.tileSprite(0, 0, width, height, 'bg').setOrigin(0);
    this.add.rectangle(0, 0, width, height, 0x0d1a06, 0.35).setOrigin(0);
    // Герои по бокам от магазина: крупные картинки, размер от высоты экрана, если хватает места
    const side = (width - 540) / 2; // свободно слева и справа от панели магазина
    if (side >= 170) {
      const art = (key: string, h: number) => {
        const img = this.add.image(0, 0, this.textures.exists(`menu-${key}`) ? `menu-${key}` : key);
        img.setScale(h / img.height);
        if (img.displayWidth > side - 20) img.setScale((side - 20) / img.width);
        return img;
      };
      const hero = art('player', height * 0.42);
      hero.setPosition(cx - 270 - side / 2, height * 0.62);
      const oak = art('oak', height * 0.55).setFlipX(true);
      oak.setPosition(cx + 270 + side / 2, height * 0.55);
      const flower = art('sunflower', height * 0.2);
      flower.setPosition(oak.x - oak.displayWidth * 0.3, height - flower.displayHeight / 2 - 30);
    }

    let y = compact ? 40 : Math.max(70, height / 2 - 250);
    // сверху по углам кнопки наград и звука, заголовок не должен на них наезжать
    fitWidth(this.add.text(cx, y, tr('THE LAST GARDENER'), textStyle(compact ? 44 : 60, C.gold, 9)).setOrigin(0.5), y < 70 ? width - 2 * 135 : width - 32);
    y += compact ? 36 : 50;
    fitWidth(this.add.text(cx, y, tr('The plants have risen. Hold the lawn until rescue!'), textStyle(compact ? 16 : 20, C.leaf, 4)).setOrigin(0.5), width - 24);
    y += compact ? 46 : 62;
    button(this, cx, y, tr('▶  PLAY'), () => this.start(), { size: compact ? 26 : 32, width: compact ? 200 : 240 });
    y += compact ? 46 : 62;

    const best = `${Math.floor(save.best / 60)}:${String(save.best % 60).padStart(2, '0')}`;
    this.add.text(cx, y, tr('COINS {0}   •   BEST {1}', save.coins, best), textStyle(compact ? 18 : 22, C.gold, 4)).setOrigin(0.5);
    y += compact ? 30 : 40;

    // Магазин: строки-плашки с уровнем в виде кружков
    const rowW = Math.min(520, width - 32);
    const rowH = compact ? 32 : 40;
    const left = cx - rowW / 2;
    for (const key of Object.keys(meta) as MetaKey[]) {
      const cfg = meta[key];
      const lvl = save.meta[key] ?? 0;
      // каждый следующий уровень в 1.6 раза дороже: прокачка на десятки забегов
      const cost = Math.round((cfg.baseCost * 5 * 1.6 ** lvl) / 5) * 5;
      const maxed = lvl >= cfg.max;
      const canBuy = !maxed && save.coins >= cost;

      const g = this.add.graphics();
      drawPanel(g, left, y - rowH / 2, rowW, rowH, C.woodDark, 10);
      const fs = compact ? 16 : 19;
      this.add.text(left + 14, y, tr(cfg.name), textStyle(fs)).setOrigin(0, 0.5);
      const pipsX = left + rowW * 0.36;
      for (let i = 0; i < cfg.max; i++) {
        g.fillStyle(0x2b1608).fillCircle(pipsX + i * 14, y, 6);
        g.fillStyle(i < lvl ? 0xffd84a : 0x5b4632).fillCircle(pipsX + i * 14, y, 4.5);
      }
      const btnW = compact ? 74 : 86;
      const descX = pipsX + cfg.max * 14 + 6;
      fitWidth(this.add.text(descX, y, tr(cfg.desc), textStyle(fs - 3, C.muted, 3)).setOrigin(0, 0.5), left + rowW - btnW - 10 - descX);
      button(this, left + rowW - btnW / 2 - 4, y, maxed ? tr('MAX') : `${cost} ¢`, () => {
        save.coins -= cost;
        save.meta[key] = lvl + 1;
        writeSave(save);
        this.scene.restart();
      }, { enabled: canBuy, width: btnW, height: rowH - 8, size: fs - 2 });
      y += rowH + (compact ? 9 : 12);
    }

    muteButton(this);
    button(this, 16, 32, `★ ${save.awards.length}/${AWARDS.length}`, () => this.scene.start('Awards'), { size: 18, height: 40, originX: 0 });
    if (y < height - 20) fitWidth(this.add.text(cx, height - 18, tr('Move: WASD / arrows  •  Phone: drag anywhere'), textStyle(14, C.cream, 3)).setOrigin(0.5), width - 16);
    this.input.keyboard!.once('keydown-ENTER', () => this.start());
    this.input.keyboard!.once('keydown-SPACE', () => this.start());
  }

  private start() {
    this.scene.start('Game');
  }
}
