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
      const type = Phaser.Utils.Array.GetRandom(available);
      if (!this.spawnAtEdge(type, center, hpMul, false, ENEMY_TYPES[type].pack ?? 1)) return;
    }
  }

  // Мини-босс: случайный из уже открытых видов, золотистый и огромный
  spawnElite(center: Phaser.Types.Math.Vector2Like, elapsedSec: number): Enemy | null {
    const available = (Object.keys(ENEMY_TYPES) as EnemyType[]).filter((t) => !ENEMY_TYPES[t].boss && ENEMY_TYPES[t].fromSec <= elapsedSec);
    return this.spawnAtEdge(Phaser.Utils.Array.GetRandom(available), center, this.hpMul(elapsedSec), true);
  }

  // Кольцо: плотный круг крепких растений сразу за краем экрана, сходится к игроку.
  // Аура его не удержит, надо прорубиться в одном месте и выбежать.
  spawnRing(center: Phaser.Types.Math.Vector2Like, elapsedSec: number): boolean {
    const available = (Object.keys(ENEMY_TYPES) as EnemyType[]).filter((t) => !ENEMY_TYPES[t].boss && ENEMY_TYPES[t].fromSec <= elapsedSec);
    // самый живучий из открытых видов, кроме медленной мухоловки
    const type = available.filter((t) => t !== 'flytrap').sort((a, b) => ENEMY_TYPES[b].hp - ENEMY_TYPES[a].hp)[0];
    if (!type) return false;
    const cam = this.scene.cameras.main;
    const radius = Math.max(cam.width, cam.height) / 2 + 30;
    const count = 28 + Math.floor(elapsedSec / 60) * 4;
    const hpMul = this.hpMul(elapsedSec) * 2;
    let spawned = 0;
    for (let i = 0; i < count; i++) {
      const enemy = this.enemies.get() as Enemy | null;
      if (!enemy) break;
      const angle = (i / count) * Math.PI * 2;
      enemy.spawn(type, center.x! + Math.cos(angle) * radius, center.y! + Math.sin(angle) * radius, hpMul);
      spawned++;
    }
    return spawned > 0;
  }

    // дуб толстеет вместе с волнами: к 8-й минуте около 14 тысяч HP
  spawnBoss(center: Phaser.Types.Math.Vector2Like, elapsedSec: number): Enemy | null {
    return this.spawnAtEdge('oak', center, this.hpMul(elapsedSec));
  }

  private hpMul(elapsedSec: number) {
    return 1 + (elapsedSec / 60) * waves.hpGrowthPerMin;
  }

  // pack > 1: стайка (плющ) вылезает кучкой в одной точке
  private spawnAtEdge(type: EnemyType, center: Phaser.Types.Math.Vector2Like, hpMul: number, elite = false, pack = 1): Enemy | null {
    const cam = this.scene.cameras.main;
    const radius = Math.hypot(cam.width, cam.height) / 2 + 40; // сразу за краем экрана
    const angle = Math.random() * Math.PI * 2;
    const x = center.x! + Math.cos(angle) * radius;
    const y = center.y! + Math.sin(angle) * radius;
    let first: Enemy | null = null;
    for (let i = 0; i < pack; i++) {
      const enemy = this.enemies.get() as Enemy | null;
      if (!enemy) break; // пул заполнен
      const ox = i === 0 ? 0 : Phaser.Math.Between(-40, 40);
      const oy = i === 0 ? 0 : Phaser.Math.Between(-40, 40);
      enemy.spawn(type, x + ox, y + oy, hpMul, elite);
      first ??= enemy;
    }
    return first;
  }
}
