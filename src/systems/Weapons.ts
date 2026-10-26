import Phaser from 'phaser';
import weapons from '../data/weapons.json';
import type { Enemy } from '../entities/Enemy';

export type WeaponId = keyof typeof weapons;

type Projectile = Phaser.Physics.Arcade.Image & { damage: number; dieAt: number };

// Автострельба: каждое оружие само стреляет в ближайшего врага
export class Weapons {
  readonly projectiles: Phaser.Physics.Arcade.Group;
  private cooldowns = new Map<WeaponId, number>();
  private owned: WeaponId[] = ['keyboard'];

  constructor(
    private scene: Phaser.Scene,
    private enemies: Phaser.Physics.Arcade.Group,
  ) {
    this.projectiles = scene.physics.add.group({ maxSize: 300 });
  }

  update(now: number, from: Phaser.Types.Math.Vector2Like) {
    for (const id of this.owned) {
      const cfg = weapons[id];
      if (now < (this.cooldowns.get(id) ?? 0)) continue;
      const target = this.nearestEnemy(from);
      if (!target) continue;
      this.cooldowns.set(id, now + cfg.cooldownMs);

      for (let i = 0; i < cfg.count; i++) {
        const p = this.projectiles.get(from.x, from.y, cfg.texture) as Projectile | null;
        if (!p) break;
        p.enableBody(true, from.x, from.y, true, true);
        p.damage = cfg.damage;
        p.dieAt = now + cfg.lifetimeMs;
        this.scene.physics.moveToObject(p, target, cfg.speed);
        p.setRotation(Math.atan2(p.body!.velocity.y, p.body!.velocity.x));
      }
    }

    for (const obj of this.projectiles.getChildren()) {
      const p = obj as Projectile;
      if (p.active && now > p.dieAt) p.disableBody(true, true);
    }
  }

  private nearestEnemy(from: Phaser.Types.Math.Vector2Like): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = Infinity;
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Enemy;
      if (!e.active) continue;
      const d = Phaser.Math.Distance.Squared(from.x!, from.y!, e.x, e.y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }
}
