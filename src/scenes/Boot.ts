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

    // Кофе: кружка
    g.fillStyle(0xd29922).fillRoundedRect(2, 4, 14, 14, 3);
    g.lineStyle(3, 0xd29922).strokeCircle(18, 11, 4);
    g.fillStyle(0x6e4a1f).fillRect(4, 5, 10, 3);
    g.generateTexture('coffee', 24, 22).clear();

    // Рефакторинг: фигурная скобка
    g.lineStyle(3, 0x79c0ff).beginPath();
    g.moveTo(10, 1).lineTo(5, 3).lineTo(5, 7).lineTo(1, 8).lineTo(5, 9).lineTo(5, 13).lineTo(10, 15).strokePath();
    g.generateTexture('bracket', 12, 16).clear();

    // git push --force: стрелка
    g.fillStyle(0xff7b72).fillRect(0, 7, 26, 6).fillTriangle(24, 0, 24, 20, 38, 10);
    g.generateTexture('arrow', 38, 20).clear();

    // Deadlock: серый замок
    g.lineStyle(4, 0x8b949e).strokeCircle(14, 11, 7);
    g.fillStyle(0x8b949e).fillRoundedRect(3, 12, 22, 16, 3);
    g.fillStyle(0x0d1117).fillCircle(14, 19, 3);
    g.generateTexture('deadlock', 28, 30).clear();

    // Босс «Дедлайн»: красные часы
    g.fillStyle(0xda3633).fillCircle(40, 40, 38);
    g.fillStyle(0xffffff).fillCircle(40, 40, 30);
    g.lineStyle(5, 0x0d1117).lineBetween(40, 40, 40, 18).lineBetween(40, 40, 56, 48);
    g.fillStyle(0xda3633).fillCircle(40, 40, 4);
    g.generateTexture('deadline', 80, 80).clear();

    // Фон: сетка, как в редакторе кода
    g.fillStyle(0x0d1117).fillRect(0, 0, 64, 64);
    g.lineStyle(1, 0x1f2630).strokeRect(0, 0, 64, 64);
    g.generateTexture('bg', 64, 64).destroy();

    this.scene.start('Menu');
  }
}
