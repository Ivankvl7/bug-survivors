import Phaser from 'phaser';

// Пока без внешней графики: все текстуры рисуются кодом.
// Позже заменить на спрайты (Kenney / ИИ) — ключи текстур останутся теми же.
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    const g = this.add.graphics();

    // Игрок: пожилой садовник в кепке, с белой бородой
    g.fillStyle(0xf1c27d).fillCircle(16, 17, 11);
    g.fillStyle(0xf5f5f5).fillEllipse(16, 25, 18, 10);
    g.fillStyle(0x2e6da4).fillEllipse(16, 9, 22, 10).fillRect(16, 9, 14, 4);
    g.fillStyle(0x2d2d2d).fillCircle(12, 16, 2).fillCircle(20, 16, 2);
    g.generateTexture('player', 32, 32).clear();

    // Злой подсолнух
    g.fillStyle(0x3f8f29).fillRect(13, 18, 3, 10);
    g.fillStyle(0xffc800);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.fillCircle(14 + Math.cos(a) * 8, 12 + Math.sin(a) * 8, 4);
    }
    g.fillStyle(0x6b3e1b).fillCircle(14, 12, 6);
    g.lineStyle(2, 0xda3633).lineBetween(10, 10, 13, 11).lineBetween(18, 10, 15, 11);
    g.generateTexture('sunflower', 28, 28).clear();

    // Кактус
    g.fillStyle(0x2e8b57).fillRoundedRect(10, 4, 10, 26, 5).fillRoundedRect(2, 12, 7, 10, 3).fillRoundedRect(21, 9, 7, 10, 3);
    g.fillStyle(0xffffff);
    for (const [x, y] of [[12, 8], [18, 13], [12, 19], [18, 24], [4, 15], [25, 12]]) g.fillRect(x, y, 2, 2);
    g.fillStyle(0xda3633).fillCircle(13, 11, 1.5).fillCircle(17, 11, 1.5);
    g.generateTexture('cactus', 30, 32).clear();

    // Гриб: быстрый, маленький
    g.fillStyle(0xd32f2f).fillEllipse(10, 7, 20, 12);
    g.fillStyle(0xffffff).fillCircle(5, 6, 2).fillCircle(13, 4, 2).fillCircle(15, 8, 1.5);
    g.fillStyle(0xf5e6c8).fillRect(6, 11, 8, 8);
    g.fillStyle(0x1b1b1b).fillCircle(8, 14, 1.2).fillCircle(12, 14, 1.2);
    g.generateTexture('mushroom', 20, 20).clear();

    // Мухоловка: толстая, медленная
    g.fillStyle(0x3f8f29).fillRect(15, 22, 4, 10);
    g.fillStyle(0x7cb342).fillEllipse(17, 10, 30, 12).fillEllipse(17, 20, 30, 12);
    g.fillStyle(0xc2185b).fillEllipse(17, 15, 24, 8);
    g.fillStyle(0xffffff).fillTriangle(6, 11, 8, 15, 10, 11).fillTriangle(14, 11, 16, 15, 18, 11).fillTriangle(22, 11, 24, 15, 26, 11);
    g.generateTexture('flytrap', 34, 32).clear();

    // Босс: древний дуб
    g.fillStyle(0x6d4c41).fillRect(30, 44, 20, 34);
    g.fillStyle(0x2e7d32).fillCircle(40, 30, 26).fillCircle(20, 38, 16).fillCircle(60, 38, 16);
    g.fillStyle(0x388e3c).fillCircle(32, 22, 12).fillCircle(50, 22, 12);
    g.fillStyle(0xffeb3b).fillCircle(34, 55, 3).fillCircle(46, 55, 3);
    g.lineStyle(3, 0x3e2723).lineBetween(34, 66, 46, 66);
    g.generateTexture('oak', 80, 80).clear();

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
    g.generateTexture('weeds', 64, 64).destroy();

    this.scene.start('Menu');
  }
}
