import Phaser from 'phaser';
import { Enemy, ENEMY_TYPES, EnemyType } from '../entities/Enemy';

// Волны по таймеру: чем дольше живёшь, тем чаще и больше врагов
export class Spawner {
  private acc = 0;

  constructor(
    private scene: Phaser.Scene,
    private enemies: Phaser.Physics.Arcade.Group,
  ) {}

  update(deltaMs: number, elapsedSec: number, center: Phaser.Types.Math.Vector2Like) {
    const intervalMs = Math.max(120, 900 - elapsedSec * 6);
    const batch = 1 + Math.floor(elapsedSec / 45);
    this.acc += deltaMs;
    if (this.acc < intervalMs) return;
    this.acc = 0;

    const available = (Object.keys(ENEMY_TYPES) as EnemyType[]).filter(
      (t) => ENEMY_TYPES[t].fromSec <= elapsedSec,
    );
    const cam = this.scene.cameras.main;
    const radius = Math.hypot(cam.width, cam.height) / 2 + 40; // сразу за краем экрана

    for (let i = 0; i < batch; i++) {
      const enemy = this.enemies.get() as Enemy | null;
      if (!enemy) return; // пул заполнен
      const angle = Math.random() * Math.PI * 2;
      enemy.spawn(
        Phaser.Utils.Array.GetRandom(available),
        center.x + Math.cos(angle) * radius,
        center.y + Math.sin(angle) * radius,
      );
    }
  }
}
