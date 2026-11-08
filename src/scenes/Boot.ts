import Phaser from 'phaser';
import { platform } from '../systems/Platform';

const OUTLINE = 0x1a0d05;

// Загрузка спрайтов из public/sprites. Для отсутствующих картинок рисуются заглушки кодом.
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    // Список готовых картинок. Каких нет в списке, те рисуются кодом ниже.
    this.load.json('sprite-manifest', 'sprites/manifest.json');
    // Крупные версии героев для меню: игровые спрайты маленькие и при растяжении мылятся
    for (const k of ['player', 'oak', 'sunflower']) this.load.image(`menu-${k}`, `sprites/menu/${k}.png`);
  }

  create() {
    const files = (this.cache.json.get('sprite-manifest') as string[] | undefined) ?? [];
    if (files.length === 0) return this.drawFallbacks();
    for (const f of files) this.load.image(f.replace(/\.png$/, ''), `sprites/${f}`);
    this.load.once('complete', () => this.drawFallbacks());
    this.load.start();
  }

  private drawFallbacks() {
    const g = this.add.graphics();
    // generateTexture пропускаем для ключей, которые уже загружены картинками
    const gen = g.generateTexture.bind(g);
    g.generateTexture = (key: string, w?: number, h?: number) => (this.textures.exists(key) ? g : gen(key, w, h));

    // Игрок: пожилой садовник в кепке, с белой бородой
    g.fillStyle(0xf1c27d).fillCircle(16, 17, 11);
    g.fillStyle(0xf5f5f5).fillEllipse(16, 25, 18, 10);
    g.fillStyle(0x2e6da4).fillEllipse(16, 9, 22, 10).fillRect(16, 9, 14, 4);
    g.fillStyle(0x2d2d2d).fillCircle(12, 16, 2).fillCircle(20, 16, 2);
    g.generateTexture('player', 32, 32).clear();

    // Злой подсолнух: рваные лепестки, оскаленная морда
    const petals: number[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      petals.push(20 + Math.cos(a) * 19, 20 + Math.sin(a) * 19);
      const b = a + Math.PI / 12;
      petals.push(20 + Math.cos(b) * 11, 20 + Math.sin(b) * 11);
    }
    g.fillStyle(0xff9800).lineStyle(2, OUTLINE).fillPoints(this.points(petals), true).strokePoints(this.points(petals), true);
    g.fillStyle(0x5d3a1a).lineStyle(2, OUTLINE).fillCircle(20, 20, 10).strokeCircle(20, 20, 10);
    this.angryFace(g, 20, 19, 1, 0xff1744);
    g.generateTexture('sunflower', 40, 40).clear();

    // Кактус: шипы торчат во все стороны, злая ухмылка
    g.fillStyle(0x43a047).lineStyle(2, OUTLINE);
    g.fillRoundedRect(12, 4, 14, 34, 6).strokeRoundedRect(12, 4, 14, 34, 6);
    g.fillRoundedRect(2, 14, 9, 14, 4).strokeRoundedRect(2, 14, 9, 14, 4);
    g.fillRoundedRect(27, 10, 9, 14, 4).strokeRoundedRect(27, 10, 9, 14, 4);
    g.fillStyle(0xfff9c4);
    for (const [x, y, dx] of [[12, 8, -1], [26, 8, 1], [12, 32, -1], [26, 30, 1], [2, 18, -1], [36, 14, 1], [2, 24, -1], [36, 20, 1]]) {
      g.fillTriangle(x, y - 2, x, y + 2, x + dx * 5, y);
    }
    this.angryFace(g, 19, 17, 0.8, 0xff1744);
    g.generateTexture('cactus', 38, 42).clear();

    // Мухомор: быстрый, с клыками
    g.fillStyle(0xf5e6c8).lineStyle(2, OUTLINE).fillRect(8, 14, 14, 12).strokeRect(8, 14, 14, 12);
    g.fillStyle(0xb71c1c).lineStyle(2, OUTLINE).fillEllipse(15, 10, 28, 16).strokeEllipse(15, 10, 28, 16);
    g.fillStyle(0xffffff).fillCircle(8, 8, 2).fillCircle(16, 5, 2.5).fillCircle(22, 10, 2);
    g.lineStyle(2, OUTLINE).lineBetween(9, 15, 14, 18).lineBetween(21, 15, 16, 18);
    g.fillStyle(0xff1744).fillCircle(12, 19, 1.8).fillCircle(18, 19, 1.8);
    g.fillStyle(0x1b1b1b).fillRect(11, 22, 8, 3);
    g.fillStyle(0xffffff).fillTriangle(11, 22, 13, 22, 12, 25).fillTriangle(17, 22, 19, 22, 18, 25);
    g.generateTexture('mushroom', 30, 28).clear();

    // Мухоловка: раскрытая пасть с длинными зубами
    g.fillStyle(0x33691e).fillRect(20, 30, 5, 12);
    g.fillStyle(0x7cb342).lineStyle(2, OUTLINE);
    g.fillEllipse(22, 10, 40, 16).strokeEllipse(22, 10, 40, 16);
    g.fillEllipse(22, 28, 40, 16).strokeEllipse(22, 28, 40, 16);
    g.fillStyle(0xad1457).fillEllipse(22, 19, 32, 14);
    g.fillStyle(0xffffff);
    for (let x = 6; x <= 36; x += 6) {
      g.fillTriangle(x, 13, x + 4, 13, x + 2, 20).fillTriangle(x + 2, 25, x + 6, 25, x + 4, 18);
    }
    g.fillStyle(0xffeb3b).fillCircle(22, 6, 3);
    g.fillStyle(0x1b1b1b).fillRect(21, 4, 2, 4);
    g.generateTexture('flytrap', 44, 42).clear();

    // Босс: древний дуб с горящими глазами и пастью в стволе
    g.fillStyle(0x1b3a12).lineStyle(3, OUTLINE);
    for (const [x, y, r] of [[48, 30, 28], [24, 40, 18], [72, 40, 18], [36, 18, 14], [60, 18, 14]]) g.fillCircle(x, y, r);
    g.fillStyle(0x4e342e).lineStyle(3, OUTLINE).fillRect(32, 44, 32, 48).strokeRect(32, 44, 32, 48);
    g.lineStyle(5, 0x4e342e).lineBetween(32, 60, 12, 48).lineBetween(64, 60, 84, 48);
    g.lineStyle(3, OUTLINE).lineBetween(36, 52, 46, 58).lineBetween(60, 52, 50, 58);
    g.fillStyle(0xffea00).fillCircle(42, 61, 4).fillCircle(54, 61, 4);
    g.fillStyle(0xff6d00).fillCircle(42, 61, 2).fillCircle(54, 61, 2);
    g.fillStyle(0x120a06).fillEllipse(48, 78, 24, 12);
    g.fillStyle(0xfff9c4);
    for (let x = 38; x <= 54; x += 5) g.fillTriangle(x, 73, x + 4, 73, x + 2, 79);
    g.generateTexture('oak', 96, 96).clear();

    // Секатор
    g.fillStyle(0xb0bec5).fillTriangle(0, 4, 12, 6, 0, 8).fillTriangle(0, 10, 12, 6, 0, 12);
    g.fillStyle(0xd32f2f).fillRect(12, 4, 6, 3).fillRect(12, 7, 6, 3);
    g.generateTexture('shears', 18, 14).clear();

    // Лезвие газонокосилки
    g.fillStyle(0xcfd8dc).fillRect(0, 7, 24, 4);
    g.fillStyle(0x607d8b).fillCircle(12, 9, 4);
    g.generateTexture('blade', 24, 18).clear();

    // Капля яда
    g.fillStyle(0x76ff03).fillCircle(5, 6, 4).fillTriangle(1, 5, 9, 5, 5, 0);
    g.generateTexture('drop', 10, 10).clear();

    // Лопата
    g.fillStyle(0x8b5a2b).fillRect(0, 8, 24, 4);
    g.fillStyle(0x9e9e9e).fillRoundedRect(22, 2, 16, 16, 4);
    g.generateTexture('shovel', 38, 20).clear();

    // Опыт: семечко
    g.fillStyle(0xffe066).fillEllipse(5, 5, 8, 10);
    g.fillStyle(0xfff3b0).fillCircle(4, 4, 2);
    g.generateTexture('xp', 10, 10).clear();

    // Фон: ухоженный газон
    g.fillStyle(0x4caf50).fillRect(0, 0, 64, 64);
    g.fillStyle(0x45a049).fillRect(0, 0, 32, 32).fillRect(32, 32, 32, 32);
    g.fillStyle(0x66bb6a).fillRect(10, 14, 2, 5).fillRect(44, 6, 2, 5).fillRect(24, 46, 2, 5).fillRect(54, 40, 2, 5);
    g.generateTexture('bg', 64, 64).clear();

    // Сорняки: накладываются поверх газона и проступают со временем
    g.fillStyle(0x1b3a12, 0.55).fillRect(0, 0, 64, 64);
    g.fillStyle(0x2f5d1e);
    for (const [x, y] of [[6, 10], [38, 4], [20, 30], [50, 36], [8, 50], [34, 54]]) {
      g.fillTriangle(x, y + 10, x + 3, y, x + 6, y + 10).fillTriangle(x + 4, y + 10, x + 8, y + 2, x + 10, y + 10);
    }
    g.generateTexture('weeds', 64, 64).clear();

    // Сундук из мини-босса: дерево, золотые полосы и замок
    g.fillStyle(OUTLINE).fillRoundedRect(0, 4, 40, 32, 6);
    g.fillStyle(0x8d5524).fillRoundedRect(2, 6, 36, 28, 5);
    g.fillStyle(0xa86b32).fillRoundedRect(2, 6, 36, 11, { tl: 5, tr: 5, bl: 0, br: 0 });
    g.fillStyle(OUTLINE).fillRect(2, 16, 36, 2);
    g.fillStyle(0xffc93c).fillRect(8, 6, 4, 28).fillRect(28, 6, 4, 28);
    g.fillStyle(0xffc93c).fillRoundedRect(16, 13, 8, 10, 2);
    g.fillStyle(OUTLINE).fillRect(19, 17, 2, 3);
    g.generateTexture('chest', 40, 38).clear();

    // Аптечка: белая коробка с красным крестом
    g.fillStyle(OUTLINE).fillRoundedRect(0, 0, 30, 26, 6);
    g.fillStyle(0xfafafa).fillRoundedRect(2, 2, 26, 22, 5);
    g.fillStyle(0xe53935).fillRect(12, 6, 6, 14).fillRect(8, 10, 14, 6);
    g.generateTexture('pk-heal', 30, 26).clear();

    // Магнит: красная подкова с серебряными концами
    g.lineStyle(9, OUTLINE).beginPath().arc(15, 13, 9, Math.PI, 0, false).strokePath();
    g.lineStyle(6, 0xe53935).beginPath().arc(15, 13, 9, Math.PI, 0, false).strokePath();
    g.fillStyle(OUTLINE).fillRect(2, 12, 9, 14).fillRect(19, 12, 9, 14);
    g.fillStyle(0xe53935).fillRect(3, 12, 7, 7).fillRect(20, 12, 7, 7);
    g.fillStyle(0xcfd8dc).fillRect(3, 19, 7, 6).fillRect(20, 19, 7, 6);
    g.generateTexture('pk-magnet', 30, 28).clear();

    // Бомба: чёрный шар с фитилём и искрой
    g.fillStyle(OUTLINE).fillCircle(14, 18, 12);
    g.fillStyle(0x37474f).fillCircle(14, 18, 10);
    g.fillStyle(0x90a4ae).fillCircle(10, 14, 3);
    g.fillStyle(0x8d6e63).fillRect(18, 3, 3, 6);
    g.fillStyle(0xffca28).fillCircle(21, 3, 3);
    g.generateTexture('pk-bomb', 28, 30).clear();

    // Частицы: белая точка (красится тинтом) и листик для разлетающихся растений
    g.fillStyle(0xffffff).fillCircle(4, 4, 4);
    g.generateTexture('spark', 8, 8).clear();
    g.fillStyle(0xffffff).fillEllipse(6, 3, 12, 6);
    g.generateTexture('leaf', 12, 6).destroy();

    // Ждём SDK площадки (облачные сохранения нужны уже в меню), но не дольше его таймаута
    // Шрифт интерфейса должен загрузиться до первого текста, иначе Phaser нарисует запасной
    const font = document.fonts
      ? Promise.all([document.fonts.load('32px "Lilita One"'), document.fonts.load('32px "Nunito Cyr"', 'Ая')]).catch(() => undefined)
      : Promise.resolve();
    void Promise.all([platform.init(), font]).then(() => {
      platform.loadingStop();
      this.scene.start('Menu');
    });
  }

  // Злая морда: нахмуренные брови, красные глаза, оскал с зубами
  private angryFace(g: Phaser.GameObjects.Graphics, cx: number, cy: number, s: number, eye: number) {
    g.lineStyle(2.5 * s, OUTLINE).lineBetween(cx - 8 * s, cy - 6 * s, cx - 2 * s, cy - 3 * s).lineBetween(cx + 8 * s, cy - 6 * s, cx + 2 * s, cy - 3 * s);
    g.fillStyle(eye).fillCircle(cx - 4 * s, cy - 1 * s, 2.2 * s).fillCircle(cx + 4 * s, cy - 1 * s, 2.2 * s);
    g.fillStyle(0x1b1b1b).fillCircle(cx - 4 * s, cy - 1 * s, 0.9 * s).fillCircle(cx + 4 * s, cy - 1 * s, 0.9 * s);
    g.fillStyle(0x1b1b1b).fillRect(cx - 6 * s, cy + 3 * s, 12 * s, 4 * s);
    g.fillStyle(0xffffff);
    for (let i = 0; i < 4; i++) {
      const x = cx - 6 * s + i * 3 * s;
      g.fillTriangle(x, cy + 3 * s, x + 3 * s, cy + 3 * s, x + 1.5 * s, cy + 6 * s);
    }
  }

  private points(flat: number[]) {
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < flat.length; i += 2) pts.push(new Phaser.Math.Vector2(flat[i], flat[i + 1]));
    return pts;
  }
}
