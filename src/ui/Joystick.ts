import Phaser from 'phaser';

// Плавающий сенсорный джойстик: где коснулся пальцем, там и центр.
// Работает и мышью (зажать и тянуть), но на компьютере удобнее WASD.
export class Joystick {
  readonly vector = new Phaser.Math.Vector2();
  private base: Phaser.GameObjects.Arc;
  private knob: Phaser.GameObjects.Arc;
  private pointerId: number | null = null;
  private readonly radius = 56;

  constructor(private scene: Phaser.Scene) {
    this.base = scene.add.circle(0, 0, this.radius, 0x000000, 0.25).setStrokeStyle(3, 0xfff8e7, 0.6)
      .setScrollFactor(0).setDepth(200).setVisible(false);
    this.knob = scene.add.circle(0, 0, 24, 0xfff8e7, 0.7).setScrollFactor(0).setDepth(201).setVisible(false);

    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
    scene.events.on('pause', this.reset, this);
    scene.events.once('shutdown', () => {
      scene.events.off('pause', this.reset, this);
      scene.input.off('pointerdown', this.onDown, this);
      scene.input.off('pointermove', this.onMove, this);
      scene.input.off('pointerup', this.onUp, this);
      scene.input.off('pointerupoutside', this.onUp, this);
    });
  }

  get active() {
    return this.pointerId !== null;
  }

  private onDown(p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    if (this.pointerId !== null || over.length > 0) return; // нажатие по кнопке не должно двигать героя
    this.pointerId = p.id;
    this.base.setPosition(p.x, p.y).setVisible(true);
    this.knob.setPosition(p.x, p.y).setVisible(true);
    this.vector.set(0, 0);
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (p.id !== this.pointerId) return;
    const dx = p.x - this.base.x;
    const dy = p.y - this.base.y;
    const len = Math.hypot(dx, dy);
    const k = len > this.radius ? this.radius / len : 1;
    this.knob.setPosition(this.base.x + dx * k, this.base.y + dy * k);
    // мёртвая зона 10px, дальше скорость растёт до максимума у края
    this.vector.set(dx, dy);
    if (len < 10) this.vector.set(0, 0);
    else this.vector.normalize().scale(Math.min(1, len / this.radius) < 0.5 ? 0.6 : 1);
  }

  private onUp(p: Phaser.Input.Pointer) {
    if (p.id === this.pointerId) this.reset();
  }

  // Если игра встала на паузу (выбор улучшения), палец мог быть отпущен уже в другой сцене
  private reset() {
    this.pointerId = null;
    this.vector.set(0, 0);
    this.base.setVisible(false);
    this.knob.setVisible(false);
  }
}
