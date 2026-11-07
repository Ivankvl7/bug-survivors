import Phaser from 'phaser';
import { FONT } from '../ui/theme';

// Визуальные эффекты: вылетающие цифры урона, брызги листьев, вспышки.
// Всё из пулов, чтобы при сотнях попаданий в секунду не плодить объекты.
const LEAF_COLORS: Record<string, number[]> = {
  sunflower: [0xffc107, 0xff9800, 0x6d4c41],
  cactus: [0x43a047, 0x2e7d32, 0xfff9c4],
  mushroom: [0xe53935, 0xfafafa, 0x8d6e63],
  flytrap: [0x7cb342, 0xc62828, 0x33691e],
  oak: [0x6d4c41, 0x4e342e, 0x558b2f],
};

export class Fx {
  private numbers: Phaser.GameObjects.Text[] = [];
  private leaves: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private lastNumberAt = 0;

  constructor(private scene: Phaser.Scene) {
    this.leaves = scene.add.particles(0, 0, 'leaf', {
      emitting: false,
      speed: { min: 60, max: 220 },
      angle: { min: 0, max: 360 },
      rotate: { start: 0, end: 360 },
      scale: { start: 1, end: 0.3 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 300, max: 600 },
      gravityY: 200,
    }).setDepth(7);
    this.sparks = scene.add.particles(0, 0, 'spark', {
      emitting: false,
      speed: { min: 40, max: 140 },
      scale: { start: 0.8, end: 0 },
      lifespan: 350,
      blendMode: 'ADD',
    }).setDepth(12);
  }

  // Цифра урона подлетает и тает. Ограничение по частоте, иначе экран тонет в цифрах.
  damageNumber(x: number, y: number, amount: number, crit = false) {
    const now = this.scene.time.now;
    if (!crit && now - this.lastNumberAt < 25) return;
    this.lastNumberAt = now;
    let t = this.numbers.find((n) => !n.active);
    if (!t) {
      if (this.numbers.length >= 60) return;
      t = this.scene.add.text(0, 0, '', { fontFamily: FONT, stroke: '#2b1608', strokeThickness: 4 }).setOrigin(0.5).setDepth(50);
      this.numbers.push(t);
    }
    const shown = amount >= 10 ? Math.round(amount) : Math.round(amount * 10) / 10;
    t.setActive(true).setVisible(true).setAlpha(1).setScale(1)
      .setPosition(x + Phaser.Math.Between(-8, 8), y - 10)
      .setText(String(shown))
      .setFontSize(crit ? 22 : 15)
      .setColor(crit ? '#ffe066' : '#ffffff');
    this.scene.tweens.add({
      targets: t,
      y: t.y - 28,
      alpha: 0,
      scale: crit ? 1.3 : 1,
      duration: 550,
      ease: 'Cubic.easeOut',
      onComplete: () => t.setActive(false).setVisible(false),
    });
  }

  // Растение разлетается листьями своего цвета
  burst(x: number, y: number, texture: string, big = false) {
    const colors = LEAF_COLORS[texture] ?? [0x66bb6a];
    this.leaves.setParticleTint(Phaser.Utils.Array.GetRandom(colors));
    this.leaves.explode(big ? 60 : 8, x, y);
  }

  pickupSpark(x: number, y: number) {
    this.sparks.setParticleTint(0x8fd3ff);
    this.sparks.explode(4, x, y);
  }

  // Короткая вспышка всего экрана: уровень, удар по игроку
  flash(color: number, alpha = 0.35, duration = 180) {
    const { width, height } = this.scene.scale;
    const r = this.scene.add.rectangle(0, 0, width, height, color, alpha).setOrigin(0).setScrollFactor(0).setDepth(90);
    this.scene.tweens.add({ targets: r, alpha: 0, duration, onComplete: () => r.destroy() });
  }

  // Кольцо вокруг игрока при новом уровне
  ring(x: number, y: number, color: number) {
    const c = this.scene.add.circle(x, y, 20).setStrokeStyle(4, color).setDepth(11);
    this.scene.tweens.add({ targets: c, scale: 5, alpha: 0, duration: 450, ease: 'Cubic.easeOut', onComplete: () => c.destroy() });
  }
}
