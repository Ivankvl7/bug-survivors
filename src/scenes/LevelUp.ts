import Phaser from 'phaser';
import type { UpgradeOption } from '../systems/Upgrades';
import { tintOf, WEAPONS, WeaponId } from '../systems/Weapons';
import { sfx } from '../systems/Sfx';
import { C, drawPanel, fitWidth, textStyle, fitView } from '../ui/theme';
import { tr } from '../i18n';

export type LevelUpData = { level: number; title?: string; options: UpgradeOption[]; onPick: (o: UpgradeOption) => void };

// Пауза поверх забега: выбор 1 из 3 улучшений мышкой, тапом или клавишами 1–3
export class LevelUp extends Phaser.Scene {
  constructor() {
    super('LevelUp');
  }

  create(data: LevelUpData) {
    const { width, height } = fitView(this, 420);
    this.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0);
    const step = Math.min(100, (height - 120) / 3);
    const cardH = step - 14;
    const top = height / 2 - step;
    this.add.text(width / 2, top - cardH / 2 - 12, data.title ?? tr('LEVEL {0}!', data.level), textStyle(40, C.gold, 7)).setOrigin(0.5, 1);

    const cardW = Math.min(540, width - 32);
    const left = width / 2 - cardW / 2;
    data.options.forEach((opt, i) => {
      const y = top + i * step;
      const g = this.add.graphics();
      const draw = (fill: number) => drawPanel(g, left, y - cardH / 2, cardW, cardH, fill, 12);
      const evo = opt.kind === 'evolve';
      draw(evo ? 0x8a6a1c : C.wood);
      // Иконка: картинка оружия, если есть, иначе цветной кружок
      const wcfg = opt.kind !== 'passive' ? WEAPONS[opt.id as WeaponId] : undefined;
      const tex = wcfg?.texture;
      const ix = left + 38;
      const ig = this.add.graphics();
      ig.fillStyle(0x2b1608).fillCircle(ix, y, 24);
      ig.fillStyle(opt.kind === 'weapon' ? 0x5b3a1c : 0x3d5a1c).fillCircle(ix, y, 21);
      if (tex) {
        const icon = this.add.image(ix, y, tex);
        icon.setScale(Math.min(32 / icon.width, 32 / icon.height));
        const t = wcfg && tintOf(wcfg);
        if (t !== undefined) icon.setTint(t);
      } else {
        this.add.text(ix, y, opt.kind !== 'passive' ? '☁' : '+', textStyle(24, opt.kind !== 'passive' ? C.leaf : C.gold, 4)).setOrigin(0.5);
      }
      const isNew = opt.level === 1 && opt.kind !== 'passive';
      const tx = left + 74;
      const title = this.add.text(tx, y - cardH / 2 + 10, opt.title, textStyle(22));
      const tag = this.add.text(0, title.y + 4, evo ? tr('EVOLUTION!') : isNew ? tr('NEW!') : tr('LV {0}', opt.level), textStyle(16, isNew ? C.gold : C.leaf, 3));
      // название и ярлык не должны залезать на номер карточки в правом углу
      fitWidth(title, left + cardW - 32 - tx - tag.width - 10);
      tag.x = title.x + title.displayWidth + 10;
      this.add.text(tx, y + 4, opt.desc, { ...textStyle(15, C.cream, 3), wordWrap: { width: cardW - 90 } });
      this.add.text(left + cardW - 14, y - cardH / 2 + 10, `${i + 1}`, textStyle(16, C.muted, 3)).setOrigin(1, 0);
      const zone = this.add.zone(width / 2, y, cardW, cardH).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => draw(evo ? 0xa8842a : C.woodHover))
        .on('pointerout', () => draw(evo ? 0x8a6a1c : C.wood))
        .on('pointerdown', () => {
          sfx.play('click');
          this.pick(data, opt);
        });
      this.input.keyboard!.once(`keydown-${['ONE', 'TWO', 'THREE'][i]}`, () => this.pick(data, opt));
    });
  }

  private picked = false;

  init() {
    this.picked = false;
  }

  private pick(data: LevelUpData, opt: UpgradeOption) {
    if (this.picked) return;
    this.picked = true;
    data.onPick(opt);
  }
}
