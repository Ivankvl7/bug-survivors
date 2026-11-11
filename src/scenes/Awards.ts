import Phaser from 'phaser';
import { AWARDS } from '../systems/Awards';
import { loadSave } from '../systems/Save';
import { button } from '../ui/button';
import { C, drawPanel, drawStar, textStyle, fitView } from '../ui/theme';
import { tr } from '../i18n';

// Список достижений: открытые золотые, закрытые серые
export class Awards extends Phaser.Scene {
  constructor() {
    super('Awards');
  }

  create() {
    const save = loadSave();
    const { width, height } = fitView(this, 460);
    const cx = width / 2;
    this.add.tileSprite(0, 0, width, height, 'bg').setOrigin(0);
    this.add.rectangle(0, 0, width, height, 0x0d1a06, 0.55).setOrigin(0);

    const compact = height < 600;
    let y = compact ? 30 : 60;
    this.add.text(cx, y, tr('AWARDS  {0}/{1}', save.awards.length, AWARDS.length), textStyle(compact ? 32 : 42, C.gold, 7)).setOrigin(0.5);
    y += compact ? 40 : 60;

    // две колонки, если экран широкий
    const cols = width >= 760 ? 2 : 1;
    const cardW = Math.min(360, (width - 48) / cols);
    const cardH = compact ? 40 : 52;
    const gap = compact ? 7 : 12;
    AWARDS.forEach((a, i) => {
      const col = cols === 2 ? i % 2 : 0;
      const row = cols === 2 ? Math.floor(i / 2) : i;
      const x = cx - (cols * cardW + (cols - 1) * 16) / 2 + col * (cardW + 16);
      const top = y + row * (cardH + gap);
      const got = save.awards.includes(a.id);
      const g = this.add.graphics();
      drawPanel(g, x, top, cardW, cardH, got ? C.wood : C.woodDark, 10);
      drawStar(g, x + 24, top + cardH / 2, compact ? 11 : 14, got);
      this.add.text(x + 46, top + (compact ? 4 : 7), tr(a.name), textStyle(compact ? 15 : 18, got ? C.cream : C.muted, 3));
      this.add.text(x + 46, top + (compact ? 21 : 28), tr(a.desc), textStyle(compact ? 12 : 14, got ? C.leaf : C.muted, 3));
    });

    const rows = cols === 2 ? Math.ceil(AWARDS.length / 2) : AWARDS.length;
    const by = Math.min(height - 36, y + rows * (cardH + gap) + 34);
    const back = () => this.scene.start('Menu');
    button(this, cx, by, tr('BACK'), back, { size: 20, width: 160 });
    this.input.keyboard!.once('keydown-ESC', back);
  }
}
