import Phaser from 'phaser';

// Пока без внешней графики: все текстуры рисуются кодом.
// Позже заменить на спрайты (Kenney / ИИ) — ключи текстур останутся теми же.
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    const g = this.add.graphics();

    // Игрок: садовник в соломенной шляпе
    g.fillStyle(0xf1c27d).fillCircle(16, 19, 11);
    g.fillStyle(0xe3b24f).fillEllipse(16, 11, 32, 10).fillCircle(16, 8, 8);
    g.fillStyle(0xc0392b).fillRect(9, 9, 14, 3);
    g.fillStyle(0x2d2d2d).fillCircle(12, 20, 2).fillCircle(20, 20, 2);
    g.generateTexture('player', 32, 32).clear();

    // Тля: маленькая светло-зелёная
    g.fillStyle(0x9be564).fillEllipse(12, 13, 16, 20);
    g.lineStyle(2, 0x5a8f29).lineBetween(4, 8, 7, 10).lineBetween(20, 8, 17, 10);
    g.lineBetween(3, 15, 6, 15).lineBetween(21, 15, 18, 15);
    g.fillStyle(0x1b1b1b).fillCircle(9, 8, 2).fillCircle(15, 8, 2);
    g.generateTexture('aphid', 24, 24).clear();

    // Слизень: коричневый, с рожками
    g.fillStyle(0xa0703c).fillEllipse(16, 20, 30, 14);
    g.lineStyle(2, 0xa0703c).lineBetween(24, 15, 27, 6).lineBetween(20, 15, 21, 6);
    g.fillStyle(0x1b1b1b).fillCircle(27, 6, 2).fillCircle(21, 6, 2);
    g.generateTexture('slug', 32, 28).clear();

    // Оса: быстрая, жёлто-чёрная
    g.fillStyle(0xf5c518).fillEllipse(10, 12, 18, 12);
    g.fillStyle(0x1b1b1b).fillRect(7, 6, 3, 12).fillRect(13, 6, 3, 12);
    g.fillStyle(0xffffff, 0.8).fillEllipse(8, 4, 8, 6).fillEllipse(14, 4, 8, 6);
    g.generateTexture('wasp', 20, 20).clear();

    // Крот: толстый, медленный
    g.fillStyle(0x4a3b33).fillCircle(15, 16, 14);
    g.fillStyle(0xf4a6a6).fillCircle(15, 22, 4);
    g.fillStyle(0xf4a6a6).fillEllipse(5, 26, 8, 5).fillEllipse(25, 26, 8, 5);
    g.fillStyle(0x1b1b1b).fillCircle(10, 13, 2).fillCircle(20, 13, 2);
    g.generateTexture('mole', 30, 30).clear();

    // Босс: король саранчи
    g.fillStyle(0x6b8e23).fillEllipse(40, 45, 56, 64);
    g.fillStyle(0x556b2f).fillEllipse(18, 50, 20, 48).fillEllipse(62, 50, 20, 48);
    g.fillStyle(0xffd700).fillTriangle(24, 16, 32, 2, 40, 16).fillTriangle(40, 16, 48, 2, 56, 16);
    g.fillStyle(0xda3633).fillCircle(32, 30, 6).fillCircle(48, 30, 6);
    g.generateTexture('locust', 80, 80).clear();

    // Семечко
    g.fillStyle(0x8b5a2b).fillEllipse(7, 5, 14, 9);
    g.fillStyle(0xd9a066).fillEllipse(5, 4, 5, 3);
    g.generateTexture('seed', 14, 10).clear();

    // Пчела-помощник
    g.fillStyle(0xffd23f).fillCircle(11, 12, 8);
    g.fillStyle(0x1b1b1b).fillRect(8, 5, 2, 14).fillRect(13, 5, 2, 14);
    g.fillStyle(0xffffff, 0.85).fillEllipse(7, 3, 8, 6).fillEllipse(15, 3, 8, 6);
    g.generateTexture('bee', 22, 20).clear();

    // Шип
    g.fillStyle(0x2e7d32).fillTriangle(0, 3, 0, 9, 16, 6);
    g.generateTexture('thorn', 16, 12).clear();

    // Грабли
    g.fillStyle(0x8b5a2b).fillRect(0, 9, 30, 4);
    g.fillStyle(0x9e9e9e).fillRect(28, 0, 4, 22);
    for (let y = 1; y < 22; y += 5) g.fillRect(32, y, 6, 2);
    g.generateTexture('rake', 38, 22).clear();

    // Опыт: капля солнца
    g.fillStyle(0xffe066).fillCircle(5, 5, 5);
    g.fillStyle(0xfff3b0).fillCircle(4, 4, 2);
    g.generateTexture('xp', 10, 10).clear();

    // Фон: трава с пятнами
    g.fillStyle(0x3a7d32).fillRect(0, 0, 64, 64);
    g.fillStyle(0x34722d).fillRect(0, 0, 32, 32).fillRect(32, 32, 32, 32);
    g.fillStyle(0x4c9a40).fillRect(10, 14, 2, 5).fillRect(44, 6, 2, 5).fillRect(24, 46, 2, 5).fillRect(54, 40, 2, 5);
    g.generateTexture('bg', 64, 64).destroy();

    this.scene.start('Menu');
  }
}
