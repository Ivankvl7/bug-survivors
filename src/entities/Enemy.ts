import Phaser from 'phaser';
import enemies from '../data/enemies.json';

export type EnemyType = keyof typeof enemies;
export type EnemyCfg = { texture: string; hp: number; speed: number; damage: number; xp: number; fromSec: number; scale: number; boss?: boolean };
export const ENEMY_TYPES = enemies as Record<EnemyType, EnemyCfg>;

// Один класс на всех врагов, различия задаются данными из enemies.json
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  hp = 1;
  maxHp = 1;
  speed = 0;
  damage = 0;
  xp = 1;
  boss = false;
  orbitHitAt = 0; // когда в последний раз задели лезвия газонокосилки

  spawn(type: EnemyType, x: number, y: number, hpMul = 1) {
    const cfg = ENEMY_TYPES[type];
    this.setTexture(cfg.texture);
    this.enableBody(true, x, y, true, true);
    this.setScale(cfg.scale);
    // хитбокс меньше картинки: прозрачные края и торчащие листья не должны ранить
    this.body!.setSize(this.width * 0.7, this.height * 0.7, true);
    this.hp = this.maxHp = Math.ceil(cfg.hp * hpMul);
    this.speed = cfg.speed;
    this.damage = cfg.damage;
    this.xp = cfg.xp;
    this.boss = !!cfg.boss;
    this.orbitHitAt = 0;
    this.setDepth(this.boss ? 9 : 5);
    this.clearTint();
  }

  chase(target: Phaser.Types.Math.Vector2Like) {
    this.scene.physics.moveToObject(this, target, this.speed);
    this.setFlipX((this.body?.velocity.x ?? 0) < 0);
  }

  hit(damage: number): boolean {
    this.hp -= damage;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => this.active && this.clearTint());
    return this.hp <= 0;
  }

  die() {
    this.disableBody(true, true);
  }
}
