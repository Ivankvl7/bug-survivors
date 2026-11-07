import Phaser from 'phaser';
import weaponData from '../data/weapons.json';
import type { Enemy } from '../entities/Enemy';
import type { Stats } from './Stats';

type Level = { damage: number; cooldownMs?: number; count?: number; pierce?: number; radius?: number };
export type WeaponCfg = {
  name: string;
  desc: string;
  kind: 'projectile' | 'orbit' | 'aura' | 'nova' | 'beam';
  texture?: string;
  speed?: number;
  lifetimeMs?: number;
  rotationSpeed?: number;
  hitCooldownMs?: number;
  tint?: string; // цвет эволюционировавшего оружия, hex без #
  evolvesFrom?: string; // эволюция: из какого оружия получается
  requires?: string; // эволюция: какой перк нужен
  levels: Level[];
};

export const tintOf = (cfg: WeaponCfg) => (cfg.tint ? parseInt(cfg.tint, 16) : undefined);
export type WeaponId = keyof typeof weaponData;
export const WEAPONS = weaponData as Record<WeaponId, WeaponCfg>;

export type Projectile = Phaser.Physics.Arcade.Image & {
  damage: number;
  pierce: number;
  dieAt: number;
  hits: Set<Enemy>;
};

type Vec = Phaser.Types.Math.Vector2Like;
type HitFn = (enemy: Enemy, damage: number) => void;

// Всё оружие стреляет само. Уровень оружия = индекс в levels из weapons.json
export class Weapons {
  readonly projectiles: Phaser.Physics.Arcade.Group;
  readonly orbiters: Phaser.Physics.Arcade.Group;
  readonly levels = new Map<WeaponId, number>();
  private cooldowns = new Map<WeaponId, number>();
  private orbitAngle = 0;

  constructor(
    private scene: Phaser.Scene,
    private enemies: Phaser.Physics.Arcade.Group,
    private stats: Stats,
    private onHit: HitFn,
  ) {
    this.projectiles = scene.physics.add.group({ maxSize: 400 });
    this.orbiters = scene.physics.add.group({ maxSize: 10 });
  }

  owned(): WeaponId[] {
    return [...this.levels.keys()];
  }

  // Эволюция: базовое оружие заменяется усиленным, место в слотах не тратится
  evolve(from: WeaponId, to: WeaponId) {
    this.levels.delete(from);
    this.cooldowns.delete(from);
    this.levels.set(to, 0);
    if (WEAPONS[to].kind === 'orbit') this.rebuildOrbiters(to);
  }

  // Новое оружие получает уровень 0, повторный выбор повышает уровень
  addOrUpgrade(id: WeaponId) {
    const lvl = this.levels.get(id);
    this.levels.set(id, lvl === undefined ? 0 : Math.min(lvl + 1, WEAPONS[id].levels.length - 1));
    if (WEAPONS[id].kind === 'orbit') this.rebuildOrbiters(id);
  }

  update(now: number, deltaMs: number, from: Vec, facing: Phaser.Math.Vector2) {
    for (const [id, lvl] of this.levels) {
      const cfg = WEAPONS[id];
      const stats = cfg.levels[lvl];
      const damage = stats.damage * this.stats.damageMul;

      if (cfg.kind === 'orbit') {
        this.updateOrbit(cfg, stats, deltaMs, from);
        continue;
      }
      if (now < (this.cooldowns.get(id) ?? 0)) continue;

      const fired = this.fire(cfg, stats, damage, now, from, facing);
      if (fired) this.cooldowns.set(id, now + (stats.cooldownMs ?? 1000) * this.stats.cooldownMul);
    }

    for (const obj of this.projectiles.getChildren()) {
      const p = obj as Projectile;
      if (p.active && now > p.dieAt) p.disableBody(true, true);
    }
  }

  // Попадание снаряда: каждый снаряд бьёт врага один раз и пробивает pierce врагов
  handleProjectileHit(p: Projectile, enemy: Enemy) {
    if (!p.active || !enemy.active || p.hits.has(enemy)) return;
    p.hits.add(enemy);
    this.onHit(enemy, p.damage);
    if (--p.pierce <= 0) p.disableBody(true, true);
  }

  handleOrbitHit(enemy: Enemy, now: number) {
    const id = this.owned().find((w) => WEAPONS[w].kind === 'orbit');
    if (id === undefined || !enemy.active || now < enemy.orbitHitAt) return;
    const cfg = WEAPONS[id];
    const lvl = this.levels.get(id)!;
    enemy.orbitHitAt = now + (cfg.hitCooldownMs ?? 400);
    this.onHit(enemy, cfg.levels[lvl].damage * this.stats.damageMul);
  }

  private fire(cfg: WeaponCfg, lvl: Level, damage: number, now: number, from: Vec, facing: Phaser.Math.Vector2): boolean {
    switch (cfg.kind) {
      case 'projectile': {
        const target = this.nearestEnemy(from);
        if (!target) return false;
        const base = Math.atan2(target.y - from.y!, target.x - from.x!);
        const count = lvl.count ?? 1;
        for (let i = 0; i < count; i++) {
          this.shoot(cfg, damage, lvl.pierce ?? 1, now, from, base + (i - (count - 1) / 2) * 0.15);
        }
        return true;
      }
      case 'nova': {
        const count = lvl.count ?? 8;
        for (let i = 0; i < count; i++) this.shoot(cfg, damage, lvl.pierce ?? 1, now, from, (i / count) * Math.PI * 2);
        return true;
      }
      case 'beam': {
        const base = Math.atan2(facing.y, facing.x);
        const count = lvl.count ?? 1;
        for (let i = 0; i < count; i++) {
          this.shoot(cfg, damage, lvl.pierce ?? 99, now, from, base + (i - (count - 1) / 2) * 0.25);
        }
        return true;
      }
      case 'aura': {
        const r = lvl.radius ?? 100;
        for (const obj of this.enemies.getChildren()) {
          const e = obj as Enemy;
          if (e.active && Phaser.Math.Distance.Between(from.x!, from.y!, e.x, e.y) <= r) this.onHit(e, damage);
        }
        this.pulseEffect(from, r, tintOf(cfg));
        return true;
      }
      default:
        return false;
    }
  }

  private shoot(cfg: WeaponCfg, damage: number, pierce: number, now: number, from: Vec, angle: number) {
    const p = this.projectiles.get(from.x, from.y, cfg.texture) as Projectile | null;
    if (!p) return;
    p.setTexture(cfg.texture!);
    const tint = tintOf(cfg);
    if (tint !== undefined) p.setTint(tint);
    else p.clearTint();
    p.setScale(cfg.tint ? 1.3 : 1);
    p.enableBody(true, from.x!, from.y!, true, true);
    p.body!.setSize(p.width, p.height, true);
    p.damage = damage;
    p.pierce = pierce;
    p.dieAt = now + (cfg.lifetimeMs ?? 1000);
    p.hits = new Set();
    p.setDepth(8);
    p.setRotation(angle);
    this.scene.physics.velocityFromRotation(angle, cfg.speed ?? 400, p.body!.velocity);
  }

  private updateOrbit(cfg: WeaponCfg, lvl: Level, deltaMs: number, from: Vec) {
    this.orbitAngle += (cfg.rotationSpeed ?? 3) * (deltaMs / 1000);
    const cups = this.orbiters.getChildren().filter((o) => o.active) as Phaser.Physics.Arcade.Image[];
    cups.forEach((cup, i) => {
      const a = this.orbitAngle + (i / cups.length) * Math.PI * 2;
      cup.setPosition(from.x! + Math.cos(a) * (lvl.radius ?? 70), from.y! + Math.sin(a) * (lvl.radius ?? 70));
      cup.rotation += 18 * (deltaMs / 1000); // лезвия крутятся с одной скоростью при любой частоте экрана
    });
  }

  private rebuildOrbiters(id: WeaponId) {
    const cfg = WEAPONS[id];
    const count = cfg.levels[this.levels.get(id)!].count ?? 1;
    this.orbiters.getChildren().forEach((o) => (o as Phaser.Physics.Arcade.Image).disableBody(true, true));
    for (let i = 0; i < count; i++) {
      const cup = this.orbiters.get(0, 0, cfg.texture) as Phaser.Physics.Arcade.Image | null;
      cup?.enableBody(true, 0, 0, true, true).setDepth(8);
      const tint = tintOf(cfg);
      if (tint !== undefined) cup?.setTint(tint).setScale(1.3);
      else cup?.clearTint().setScale(1);
    }
  }

  private pulseEffect(at: Vec, radius: number, tint?: number) {
    const ring = this.scene.add.circle(at.x, at.y, radius, tint ?? 0x9ccc65, 0.25).setStrokeStyle(2, tint ?? 0x76ff03, 0.9).setDepth(4);
    ring.setScale(0.2);
    this.scene.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
  }

  private nearestEnemy(from: Vec): Enemy | null {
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
