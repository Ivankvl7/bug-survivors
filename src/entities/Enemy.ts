import Phaser from 'phaser';
import enemies from '../data/enemies.json';

export type EnemyType = keyof typeof enemies;
export const ENEMY_TYPES = enemies;

// Один класс на всех врагов, различия задаются данными из enemies.json
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  hp = 1;
  speed = 0;
  damage = 0;
  xp = 1;

  spawn(type: EnemyType, x: number, y: number) {
    const cfg = ENEMY_TYPES[type];
    this.setTexture(cfg.texture);
    this.enableBody(true, x, y, true, true);
    this.hp = cfg.hp;
    this.speed = cfg.speed;
    this.damage = cfg.damage;
    this.xp = cfg.xp;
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
