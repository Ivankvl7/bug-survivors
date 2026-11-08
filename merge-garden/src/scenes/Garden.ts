import Phaser from 'phaser';
import { MAX_TIER, PLANTS } from '../data/plants.ts';
import { PLANT_TEX } from '../art/plantArt';
import * as E from '../systems/economy.ts';
import { platform } from '../systems/Platform';
import { sfx } from '../systems/Sfx';
import { saveState, store } from '../systems/store';
import { button, muteButton, type Button } from '../ui/button';
import { C, drawBar, drawPanel, textStyle } from '../ui/theme';
import { plantName, T } from '../i18n';

const OVERLAYS = ['Upgrades', 'Book', 'Offline'];

type Drag = { from: number; img: Phaser.GameObjects.Image; startX: number; startY: number; moved: boolean };

// Главный экран: огород 5x5, мешок с семенами, компост и доход
export class Garden extends Phaser.Scene {
  private cell = 80;
  private gx = 0;
  private gy = 0;
  private sprites: (Phaser.GameObjects.Image | null)[] = [];
  private tickAcc: number[] = [];
  private tiles!: Phaser.GameObjects.Graphics;
  private hl!: Phaser.GameObjects.Graphics;
  private locks: Phaser.GameObjects.Image[] = [];
  private drag: Drag | null = null;
  private lastWall = Date.now();
  private saveAcc = 0;

  private hudG!: Phaser.GameObjects.Graphics;
  private coinIcon!: Phaser.GameObjects.Image;
  private coinText!: Phaser.GameObjects.Text;
  private rateText!: Phaser.GameObjects.Text;
  private goldIcon!: Phaser.GameObjects.Image;
  private goldText!: Phaser.GameObjects.Text;
  private bookBtn!: Button;
  private mute!: Phaser.GameObjects.Container;
  private boostBtn!: Button;
  private upgBtn!: Button;
  private upgBadge!: Phaser.GameObjects.Text;
  private bag!: Phaser.GameObjects.Container;
  private bagImg!: Phaser.GameObjects.Image;
  private bagText!: Phaser.GameObjects.Text;
  private bagBar!: Phaser.GameObjects.Graphics;
  private compost!: Phaser.GameObjects.Container;
  private compostRect = new Phaser.Geom.Rectangle();
  private toastText!: Phaser.GameObjects.Text;

  constructor() {
    super('Garden');
  }

  private get s() {
    return store.s;
  }

  create() {
    this.sprites = new Array(E.CELLS).fill(null);
    this.tickAcc = Array.from({ length: E.CELLS }, () => Math.random() * E.TICK_MS);
    this.locks = [];
    this.drag = null;
    this.lastWall = Date.now();

    this.add.graphics().setName('bg');
    this.tiles = this.add.graphics();
    this.hl = this.add.graphics();
    for (let i = 0; i < E.CELLS; i++) this.locks.push(this.add.image(0, 0, 'lock').setVisible(false));

    // HUD
    this.hudG = this.add.graphics().setDepth(80);
    this.coinIcon = this.add.image(0, 0, 'coin').setDepth(81);
    this.coinText = this.add.text(0, 0, '', textStyle(28, C.gold)).setOrigin(0, 0.5).setDepth(81);
    this.rateText = this.add.text(0, 0, '', textStyle(16, C.cream, 4)).setOrigin(0, 0.5).setDepth(81);
    this.goldIcon = this.add.image(0, 0, 'golden').setScale(0.6).setDepth(81);
    this.goldText = this.add.text(0, 0, '', textStyle(20, C.gold)).setOrigin(0, 0.5).setDepth(81);
    this.bookBtn = button(this, 0, 0, '📖', () => this.openOverlay('Book'), { width: 48, height: 40, size: 22 }).setDepth(81);
    this.mute = muteButton(this, 0, 0).setDepth(81);
    this.boostBtn = button(this, 0, 0, '', () => void this.watchBoost(), { width: 250, height: 38, size: 17, fill: 0x2e7d32, hover: 0x388e3c }).setDepth(81);

    // Мешок
    this.bagImg = this.add.image(0, -8, 'bag');
    this.bagText = this.add.text(0, 30, '', textStyle(18)).setOrigin(0.5);
    this.bagBar = this.add.graphics();
    const bagG = this.add.graphics();
    drawPanel(bagG, -62, -58, 124, 116, C.wood, 18);
    this.bag = this.add.container(0, 0, [bagG, this.bagImg, this.bagText, this.bagBar]).setSize(124, 116).setDepth(60);
    this.bag.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.tapBag());

    // Компост
    const compG = this.add.graphics();
    drawPanel(compG, -46, -50, 92, 100, C.woodDark, 16);
    const compImg = this.add.image(0, -8, 'compost').setScale(0.7);
    const compLbl = this.add.text(0, 32, T.compost, textStyle(14, C.cream, 3)).setOrigin(0.5);
    this.compost = this.add.container(0, 0, [compG, compImg, compLbl]).setSize(92, 100).setDepth(60);
    this.compost.setInteractive().on('pointerdown', () => this.toast(T.compostHint));

    this.upgBtn = button(this, 0, 0, T.upgrades, () => this.openOverlay('Upgrades'), { width: 130, height: 64, size: 20, fill: 0x8d5a2b }).setDepth(60);
    this.upgBadge = this.add.text(0, 0, '!', textStyle(20, '#ffffff', 4)).setOrigin(0.5).setDepth(61);
    this.upgBadge.setBackgroundColor('#e53935').setPadding(7, 0, 7, 0);

    this.toastText = this.add.text(0, 0, '', textStyle(20)).setOrigin(0.5).setDepth(200).setAlpha(0);

    this.layout();
    this.buildPlants();
    this.scale.on('resize', this.layout, this);

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);

    const onHide = () => {
      if (document.visibilityState === 'hidden') saveState();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveState);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', saveState);
    });

    platform.gameplayStart();
    sfx.startMusic();
    this.refreshHud();
  }

  // ---------- раскладка под любой экран ----------
  private layout() {
    const W = this.scale.width;
    const H = this.scale.height;
    const wide = W > H * 1.15;
    const top = 104;
    let S: number;
    if (wide) {
      S = Math.min(H - top - 16, W - 2 * 170 - 20, 640);
      this.gx = (W - S) / 2;
      this.gy = top + (H - top - S - 16) / 2;
    } else {
      S = Math.min(W - 20, H - top - 140, 600);
      this.gx = (W - S) / 2;
      this.gy = top + Math.max(0, (H - top - 140 - S) / 2);
    }
    this.cell = S / E.COLS;

    const bg = this.children.getByName('bg') as Phaser.GameObjects.Graphics;
    bg.clear();
    bg.fillGradientStyle(0x7cb342, 0x7cb342, 0x558b2f, 0x558b2f).fillRect(0, 0, W, H);
    // травинки на фоне
    bg.fillStyle(0x9ccc65, 0.5);
    const rnd = new Phaser.Math.RandomDataGenerator(['grass']);
    for (let i = 0; i < 60; i++) {
      const x = rnd.between(0, W);
      const y = rnd.between(top, H);
      bg.fillTriangle(x, y, x + 4, y, x + 2, y - 10);
    }

    // HUD
    this.hudG.clear();
    drawPanel(this.hudG, 10, 8, Math.min(250, W * 0.5), 50, C.woodDark, 14);
    this.coinIcon.setPosition(36, 31).setScale(0.7);
    this.coinText.setPosition(56, 24);
    this.rateText.setPosition(58, 46);
    this.mute.setPosition(W - 34, 32);
    this.bookBtn.setPosition(W - 92, 32);
    this.goldIcon.setPosition(W - 186, 32);
    this.goldText.setPosition(W - 170, 32);
    this.boostBtn.setPosition(W / 2, 80);

    if (wide) {
      const lx = this.gx / 2;
      const rx = this.gx + S + this.gx / 2;
      const cy = this.gy + S / 2;
      const k = Phaser.Math.Clamp(this.gx / 170, 1, 1.35);
      this.bag.setPosition(lx, cy - 80 * k).setScale(k);
      this.compost.setPosition(lx, cy + 85 * k).setScale(k);
      this.upgBtn.setPosition(rx, cy).setScale(k);
    } else {
      this.bag.setScale(1);
      this.compost.setScale(1);
      const by = Math.min(H - 70, this.gy + S + 74);
      this.bag.setPosition(W / 2, by);
      this.compost.setPosition(W / 2 - 130, by);
      this.upgBtn.setPosition(W / 2 + 140, by);
      if (W < 420) {
        this.compost.x = W / 2 - 118;
        this.upgBtn.setPosition(W / 2 + 122, by);
        this.upgBtn.setScale(0.85);
      } else this.upgBtn.setScale(1);
    }
    this.upgBadge.setPosition(this.upgBtn.x + 58 * this.upgBtn.scaleX, this.upgBtn.y - 30);
    const ck = this.compost.scaleX;
    this.compostRect.setTo(this.compost.x - 50 * ck, this.compost.y - 55 * ck, 100 * ck, 110 * ck);
    this.toastText.setPosition(W / 2, this.gy + S / 2);

    this.drawTiles();
    for (let i = 0; i < E.CELLS; i++) {
      const sp = this.sprites[i];
      if (sp) {
        const p = this.cellPos(i);
        sp.setPosition(p.x, p.y + this.cell * 0.42).setScale(this.plantScale());
      }
    }
  }

  private plantScale() {
    return (this.cell * 1.05) / PLANT_TEX;
  }

  private cellPos(i: number) {
    return { x: this.gx + (i % E.COLS) * this.cell + this.cell / 2, y: this.gy + Math.floor(i / E.COLS) * this.cell + this.cell / 2 };
  }

  private cellAt(x: number, y: number): number {
    const c = Math.floor((x - this.gx) / this.cell);
    const r = Math.floor((y - this.gy) / this.cell);
    if (c < 0 || r < 0 || c >= E.COLS || r >= E.COLS) return -1;
    return r * E.COLS + c;
  }

  private drawTiles() {
    const g = this.tiles;
    const open = E.unlockedSet(this.s);
    const S = this.cell * E.COLS;
    g.clear();
    g.fillStyle(C.outline).fillRoundedRect(this.gx - 8, this.gy - 8, S + 16, S + 20, 18);
    g.fillStyle(0x6d4c41).fillRoundedRect(this.gx - 5, this.gy - 5, S + 10, S + 10, 15);
    const pad = Math.max(2, this.cell * 0.05);
    for (let i = 0; i < E.CELLS; i++) {
      const x = this.gx + (i % E.COLS) * this.cell + pad;
      const y = this.gy + Math.floor(i / E.COLS) * this.cell + pad;
      const w = this.cell - pad * 2;
      const isOpen = open.has(i);
      g.fillStyle(isOpen ? 0x4e342e : 0x3e2723).fillRoundedRect(x, y + 3, w, w, 10);
      g.fillStyle(isOpen ? 0x8d6e63 : 0x5d4037).fillRoundedRect(x, y, w, w, 10);
      if (isOpen) {
        g.fillStyle(0x795548);
        for (let k = 1; k <= 3; k++) g.fillRoundedRect(x + w * 0.15, y + (w * k) / 4 - 2, w * 0.7, 4, 2);
      }
      const p = this.cellPos(i);
      this.locks[i].setVisible(!isOpen).setPosition(p.x, p.y).setScale(this.cell / 100).setAlpha(0.7);
    }
  }

  private buildPlants() {
    for (const sp of this.sprites) sp?.destroy();
    this.sprites.fill(null);
    this.s.grid.forEach((t, i) => {
      if (t >= 0) this.placeSprite(i, t);
    });
  }

  private placeSprite(i: number, tier: number, pop = false) {
    this.sprites[i]?.destroy();
    const p = this.cellPos(i);
    const sc = this.plantScale();
    const img = this.add.image(p.x, p.y + this.cell * 0.42, `plant-${tier}`).setOrigin(0.5, 0.88).setScale(sc).setDepth(10);
    this.sprites[i] = img;
    // лёгкое покачивание, чтобы огород выглядел живым
    this.tweens.add({ targets: img, scaleY: sc * 1.04, scaleX: sc * 0.98, duration: 900 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 800 });
    if (pop) {
      img.setScale(sc * 0.2);
      this.tweens.add({ targets: img, scale: sc, duration: 320, ease: 'Back.easeOut' });
    }
    return img;
  }

  // ---------- мешок ----------
  private tapBag() {
    if (this.overlayOpen()) return;
    const cell = E.plantSeed(this.s);
    if (cell < 0) {
      sfx.play('error');
      this.tweens.add({ targets: this.bag, x: this.bag.x + 6, duration: 50, yoyo: true, repeat: 2 });
      this.toast(this.s.charges <= 0 ? T.bagEmpty : T.noRoom);
      return;
    }
    sfx.play('plant');
    this.tweens.add({ targets: this.bagImg, scale: 1.12, duration: 70, yoyo: true });
    // семечко летит из мешка на грядку
    const p = this.cellPos(cell);
    const seed = this.add.image(this.bag.x, this.bag.y - 20, 'golden').setScale(0.35).setTint(0x8d6e63).setDepth(70);
    this.tweens.add({
      targets: seed, x: p.x, y: p.y, duration: 260, ease: 'Quad.easeOut',
      onComplete: () => {
        seed.destroy();
        if (this.s.grid[cell] >= 0 && this.drag?.from !== cell) this.placeSprite(cell, this.s.grid[cell], true);
      },
    });
    this.tickAcc[cell] = 0;
  }

  // ---------- перетаскивание ----------
  private overlayOpen() {
    return OVERLAYS.some((k) => this.scene.isActive(k));
  }

  private onDown(p: Phaser.Input.Pointer) {
    if (this.overlayOpen() || this.drag) return;
    const i = this.cellAt(p.x, p.y);
    if (i < 0) return;
    // тап по закрытой грядке ведёт в улучшения, где её можно купить
    if (!E.unlockedSet(this.s).has(i)) return this.openOverlay('Upgrades');
    if (this.s.grid[i] < 0) return;
    const img = this.sprites[i];
    if (!img) return;
    this.tweens.killTweensOf(img);
    img.setDepth(100).setScale(this.plantScale() * 1.15);
    this.drag = { from: i, img, startX: p.x, startY: p.y, moved: false };
    this.drawHighlights(this.s.grid[i], i);
  }

  private onMove(p: Phaser.Input.Pointer) {
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Phaser.Math.Distance.Between(p.x, p.y, d.startX, d.startY) > 8) d.moved = true;
    if (d.moved) d.img.setPosition(p.x, p.y + this.cell * 0.3);
    const overCompost = this.compostRect.contains(p.x, p.y);
    this.compostHover(overCompost);
  }

  private onUp(p: Phaser.Input.Pointer) {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.hl.clear();
    this.compostHover(false);
    const from = d.from;
    const tier = this.s.grid[from];

    if (!d.moved) {
      // просто тап: растение подпрыгивает и показывает имя
      this.placeSprite(from, tier);
      const img = this.sprites[from]!;
      this.tweens.add({ targets: img, y: img.y - 10, duration: 100, yoyo: true });
      this.floatText(img.x, img.y - this.cell * 0.8, plantName(tier), C.cream, 16);
      return;
    }

    if (this.compostRect.contains(p.x, p.y)) {
      const price = E.sell(this.s, from);
      d.img.destroy();
      this.sprites[from] = null;
      sfx.play('sell');
      this.floatText(this.compost.x, this.compost.y - 60, `+${E.fmt(price)}`, C.gold, 22);
      this.tweens.add({ targets: this.compost, angle: 6, duration: 60, yoyo: true, repeat: 2 });
      return;
    }

    const to = this.cellAt(p.x, p.y);
    const res = to < 0 ? ({ kind: 'none' } as const) : E.moveOrMerge(this.s, from, to);
    d.img.destroy();
    this.sprites[from] = null;
    if (res.kind === 'none') {
      this.placeSprite(from, tier);
      return;
    }
    if (res.kind === 'move') {
      this.placeSprite(to, this.s.grid[to]);
      [this.tickAcc[from], this.tickAcc[to]] = [0, this.tickAcc[from]];
      return;
    }
    if (res.kind === 'swap') {
      this.placeSprite(to, this.s.grid[to]);
      this.placeSprite(from, this.s.grid[from]);
      return;
    }
    // слияние
    this.placeSprite(to, res.tier, true);
    this.tickAcc[to] = E.TICK_MS * 0.5;
    sfx.play('merge', res.tier);
    this.burst(to, PLANTS[res.tier].color);
    if (res.isNew) this.discover(res.tier);
    this.cameras.main.shake(80, 0.002 + res.tier * 0.0003);
  }

  private compostHover(on: boolean) {
    const g = this.compost.list[0] as Phaser.GameObjects.Graphics;
    g.setAlpha(on ? 0.6 : 1);
    (this.compost.list[1] as Phaser.GameObjects.Image).setScale(on ? 0.85 : 0.7);
  }

  private drawHighlights(tier: number, from: number) {
    const g = this.hl;
    g.clear();
    const pad = this.cell * 0.05;
    this.s.grid.forEach((t, i) => {
      if (i === from || t !== tier || tier >= MAX_TIER) return;
      const x = this.gx + (i % E.COLS) * this.cell + pad;
      const y = this.gy + Math.floor(i / E.COLS) * this.cell + pad;
      g.lineStyle(4, 0xffeb3b, 0.9).strokeRoundedRect(x, y, this.cell - pad * 2, this.cell - pad * 2, 10);
      g.fillStyle(0xffeb3b, 0.15).fillRoundedRect(x, y, this.cell - pad * 2, this.cell - pad * 2, 10);
    });
  }

  // ---------- эффекты ----------
  private burst(i: number, color: number) {
    const p = this.cellPos(i);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const sp = this.add.image(p.x, p.y, 'spark').setTint(k % 2 ? color : 0xffffff).setDepth(90).setScale(0.6 + Math.random() * 0.5);
      this.tweens.add({ targets: sp, x: p.x + Math.cos(a) * this.cell * 0.7, y: p.y + Math.sin(a) * this.cell * 0.7, alpha: 0, angle: 180, duration: 450, ease: 'Quad.easeOut', onComplete: () => sp.destroy() });
    }
  }

  private floatText(x: number, y: number, text: string, color: string, size = 18) {
    const t = this.add.text(x, y, text, textStyle(size, color, 4)).setOrigin(0.5).setDepth(95);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  toast(msg: string) {
    this.toastText.setText(msg).setAlpha(1).setWordWrapWidth(Math.min(420, this.scale.width - 40));
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1600, duration: 400 });
  }

  // Новое растение: большой баннер, «момент радости» для площадки
  private discover(tier: number) {
    sfx.play('discover');
    platform.happytime();
    const W = this.scale.width;
    const H = this.scale.height;
    const g = this.add.graphics();
    drawPanel(g, -150, -120, 300, 240, C.wood, 22);
    const title = this.add.text(0, -92, T.newPlant, textStyle(26, C.gold));
    title.setOrigin(0.5);
    const img = this.add.image(0, 10, `plant-${tier}`).setScale(1.1);
    const name = this.add.text(0, 86, plantName(tier), textStyle(24)).setOrigin(0.5);
    const c = this.add.container(W / 2, H / 2, [g, title, img, name]).setDepth(300).setScale(0.3);
    this.tweens.add({ targets: c, scale: Math.min(1, W / 340), duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1700, duration: 300, onComplete: () => c.destroy() });
    saveState();
  }

  // ---------- реклама по желанию: x2 доход ----------
  private async watchBoost() {
    if (Date.now() < this.s.boostUntil) return;
    platform.gameplayStop();
    const ok = await platform.rewarded();
    platform.gameplayStart();
    if (!ok) {
      this.toast(T.adUnavailable);
      return;
    }
    this.s.boostUntil = Date.now() + E.BOOST_MS;
    sfx.play('buy');
    saveState();
  }

  openOverlay(key: string) {
    if (this.overlayOpen() || this.drag) return;
    this.scene.launch(key);
  }

  // Вызывается окнами после покупки/перерождения
  refreshAll() {
    this.drawTiles();
    this.buildPlants();
    this.refreshHud();
  }

  private refreshHud() {
    const s = this.s;
    this.coinText.setText(E.fmt(s.coins));
    this.rateText.setText(T.perSec(E.fmt(E.incomePerSec(s))));
    this.goldText.setText(String(s.golden));
    const g = s.golden > 0 || s.prestiges > 0;
    this.goldIcon.setVisible(g);
    this.goldText.setVisible(g);
    const now = Date.now();
    if (now < s.boostUntil) {
      const left = Math.ceil((s.boostUntil - now) / 1000);
      this.boostBtn.setLabel(T.boostActive(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`)).setEnabled(false);
    } else this.boostBtn.setLabel(T.boost).setEnabled(true);

    const cap = E.bagCapacity(s);
    this.bagText.setText(`${s.charges}/${cap}`);
    this.bagBar.clear();
    const frac = s.charges >= cap ? 1 : s.chargeMs / E.bagRechargeMs(s);
    drawBar(this.bagBar, -44, 44, 88, 8, frac, 0x8bc34a);
    this.bagImg.setAlpha(s.charges > 0 ? 1 : 0.5);

    const canBuy = E.UPGRADES.some((u) => {
      const l = E.upgradeLevel(s, u.id);
      return l < u.max && s.coins >= u.cost(l) && !(u.id === 'seed' && s.seedLvl + 1 > s.discovered);
    });
    this.upgBadge.setVisible(canBuy || E.prestigeGain(s) > 0);
  }

  update(_t: number, delta: number) {
    const s = this.s;
    const wall = Date.now();
    const gap = wall - this.lastWall;
    this.lastWall = wall;
    // вкладка была скрыта: Phaser не тикал, досчитываем
    if (gap > 5000) this.handleAway(gap);
    const dt = Math.min(delta, 250);

    E.rechargeBag(s, dt);
    const mult = E.multiplier(s, wall);
    let earned = false;
    for (let i = 0; i < E.CELLS; i++) {
      const t = s.grid[i];
      if (t < 0 || (this.drag && this.drag.from === i)) continue;
      this.tickAcc[i] += dt;
      if (this.tickAcc[i] >= E.TICK_MS) {
        this.tickAcc[i] -= E.TICK_MS;
        const amount = E.plantTick(t) * mult;
        E.earn(s, amount);
        earned = true;
        const img = this.sprites[i];
        if (img) this.floatText(img.x, img.y - this.cell * 0.7, `+${E.fmt(amount)}`, C.gold, Math.max(14, this.cell * 0.2));
      }
    }
    if (earned) sfx.play('coin');
    this.refreshHud();

    this.saveAcc += dt;
    if (this.saveAcc > 5000) {
      this.saveAcc = 0;
      saveState();
    }
  }

  private handleAway(gapMs: number) {
    const s = this.s;
    E.rechargeBag(s, gapMs);
    if (gapMs < 60_000) {
      E.earn(s, E.incomePerSec(s) * (gapMs / 1000));
      return;
    }
    s.lastSeen = Date.now() - gapMs;
    const off = E.offlineEarnings(s);
    if (off.coins > 0 && !this.overlayOpen()) this.scene.launch('Offline', off);
  }
}
