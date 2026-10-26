import Phaser from 'phaser';

// Пока без внешней графики: все текстуры рисуются кодом.
// Позже заменить на спрайты (Kenney / ИИ) — ключи текстур останутся теми же.
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    const g = this.add.graphics();

    // Игрок: разработчик в худи
    g.fillStyle(0x58a6ff).fillCircle(16, 16, 15);
    g.fillStyle(0xffffff).fillCircle(11, 13, 3).fillCircle(21, 13, 3);
    g.generateTexture('player', 32, 32).clear();

    // Баг: зелёный жук
    g.fillStyle(0x3fb950).fillEllipse(12, 12, 18, 22);
    g.lineStyle(2, 0x3fb950).lineBetween(2, 6, 6, 9).lineBetween(22, 6, 18, 9);
    g.lineBetween(1, 14, 5, 14).lineBetween(23, 14, 19, 14);
    g.fillStyle(0xff4d4d).fillCircle(9, 8, 2).fillCircle(15, 8, 2);
    g.generateTexture('bug', 24, 24).clear();

    // NullPointer: фиолетовый «∅»
    g.lineStyle(4, 0xbc8cff).strokeCircle(16, 16, 12).lineBetween(6, 26, 26, 6);
    g.generateTexture('nullptr', 32, 32).clear();

    // Утечка памяти: оранжевая капля
    g.fillStyle(0xf0883e).fillCircle(9, 12, 7).fillTriangle(3, 10, 15, 10, 9, 1);
    g.generateTexture('leak', 18, 20).clear();

    // Снаряд: клавиша
    g.fillStyle(0xe6edf3).fillRoundedRect(0, 0, 12, 12, 3);
    g.fillStyle(0x8b949e).fillRect(3, 3, 6, 6);
    g.generateTexture('key', 12, 12).clear();

    // Опыт: «коммит»
    g.fillStyle(0xf2cc60).fillCircle(5, 5, 5);
    g.generateTexture('xp', 10, 10).clear();

    // Фон: сетка, как в редакторе кода
    g.fillStyle(0x0d1117).fillRect(0, 0, 64, 64);
    g.lineStyle(1, 0x1f2630).strokeRect(0, 0, 64, 64);
    g.generateTexture('bg', 64, 64).destroy();

    this.scene.start('Game');
  }
}
