import Phaser from 'phaser';
import waves from '../data/waves.json';
import { Enemy, ENEMY_TYPES, EnemyType } from '../entities/Enemy';

// Волны по таймеру: чем дольше живёшь, тем чаще, больше и толще враги
export class Spawner {
  private acc = 0;

  constructor(
    private scene: Phaser.Scene,
    private enemies: Phaser.Physics.Arcade.Group,
  ) {}

  update(deltaMs: number, elapsedSec: number, center: Phaser.Types.Math.Vector2Like) {
    const intervalMs = Math.max(waves.minIntervalMs, waves.startIntervalMs - elapsedSec * waves.intervalDropPerSec);
    const batch = 1 + Math.floor(elapsedSec / waves.batchEverySec);
    this.acc += deltaMs;
    if (this.acc < intervalMs) return;
    this.acc = 0;

    const available = (Object.keys(ENEMY_TYPES) as EnemyType[]).filter((t) => {
      const cfg = ENEMY_TYPES[t];
      return !cfg.boss && cfg.fromSec <= elapsedSec;
    });
    const hpMul = this.hpMul(elapsedSec);
    for (let i = 0; i < batch; i++) {
      if (!this.spawnAtEdge(Phaser.Utils.Array.GetRandom(available), center, hpMul)) return;
    }
  }

  spawnBoss(center: Phaser.Types.Math.Vector2Like): Enemy | null {
    return this.spawnAtEdge('deadline', center, 1);
  }

  private hpMul(elapsedSec: number) {
    return 1 + (elapsedSec / 60) * waves.hpGrowthPerMin;
  }

  private spawnAtEdge(type: EnemyType, center: Phaser.Types.Math.Vector2Like, hpMul: number): Enemy | null {
    const enemy = this.enemies.get() as Enemy | null;
    if (!enemy) return null; // пул заполнен
    const cam = this.scene.cameras.main;
    const radius = Math.hypot(cam.width, cam.height) / 2 + 40; // сразу за краем экрана
    const angle = Math.random() * Math.PI * 2;
    enemy.spawn(type, center.x! + Math.cos(angle) * radius, center.y! + Math.sin(angle) * radius, hpMul);
    return enemy;
  }
}
