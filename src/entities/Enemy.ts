import Phaser from 'phaser';
import enemies from '../data/enemies.json';

export type EnemyType = keyof typeof enemies;
export type EnemyCfg = { texture: string; hp: number; speed: number; damage: number; xp: number; fromSec: number; scale: number; boss?: boolean; pack?: number; explode?: boolean };
export const ENEMY_TYPES = enemies as Record<EnemyType, EnemyCfg>;
const ELITE_TINT = 0xffc95c;

// Один класс на всех врагов, различия задаются данными из enemies.json
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  hp = 1;
  maxHp = 1;
  speed = 0;
  damage = 0;
  xp = 1;
  boss = false;
  elite = false; // мини-босс: крупнее, толще, из него падает сундук
  explode = false; // тыква: подбегает, шипит фитилём и взрывается
  fuseAt = 0; // когда подожгли фитиль, 0 — не горит
  orbitHitAt = 0; // когда в последний раз задели лезвия газонокосилки
  private baseScale = 1;
  private phase = 0; // у каждого свой такт шага, чтобы толпа не качалась в унисон
  private spawnedAt = 0;
  private hitAt = -1000;

  spawn(type: EnemyType, x: number, y: number, hpMul = 1, elite = false) {
    const cfg = ENEMY_TYPES[type];
    this.setTexture(cfg.texture);
    this.enableBody(true, x, y, true, true);
    this.elite = elite;
    this.baseScale = cfg.scale * (elite ? 1.9 : 1);
    this.setScale(this.baseScale);
    this.phase = Math.random() * Math.PI * 2;
    this.spawnedAt = this.scene.time.now;
    this.hitAt = -1000;
    this.rotation = 0;
    this.setOrigin(0.5, 0.5);
    // хитбокс меньше картинки: прозрачные края и торчащие листья не должны ранить
    this.body!.setSize(this.width * 0.7, this.height * 0.7, true);
    this.hp = this.maxHp = Math.ceil(cfg.hp * hpMul * (elite ? 25 : 1));
    this.speed = cfg.speed * (elite ? 0.8 : 1);
    this.damage = cfg.damage * (elite ? 2 : 1);
    this.xp = cfg.xp * (elite ? 10 : 1);
    this.boss = !!cfg.boss;
    this.explode = !!cfg.explode;
    this.fuseAt = 0;
    this.orbitHitAt = 0;
    this.setDepth(this.boss ? 9 : elite ? 7 : 5);
    this.restoreTint();
  }

  chase(target: Phaser.Types.Math.Vector2Like) {
    if (this.fuseAt) {
      this.setVelocity(0, 0); // фитиль горит: тыква замерла и раздувается
      return;
    }
    this.scene.physics.moveToObject(this, target, this.speed);
    this.setFlipX((this.body?.velocity.x ?? 0) < 0);
  }

  // Анимация кодом, без покадровых спрайтов: вперевалку, сплющивание на шаге,
  // появление «из земли» и отдача от удара. Считается каждый кадр, это дёшево.
  animate(now: number) {
    // частота шага зависит от скорости: грибы семенят, мухоловка и дуб топают
    const freq = 0.004 + this.speed * 0.00009;
    const s = Math.sin(now * freq + this.phase);
    const step = Math.abs(s);
    let sx = 1 - step * 0.12;
    let sy = 1 + step * 0.15;
    // удар: короткое сплющивание 120 мс
    const sinceHit = now - this.hitAt;
    if (sinceHit < 120) {
      const k = 1 - sinceHit / 120;
      sx += 0.25 * k;
      sy -= 0.2 * k;
    }
    // появление: вырастает из земли за 250 мс с лёгким перескоком
    const grow = Math.min(1, (now - this.spawnedAt) / 250);
    const pop = grow < 1 ? Phaser.Math.Easing.Back.Out(grow) : 1;
    if (this.fuseAt) {
      // раздувается и мигает красным перед взрывом
      const k = Math.min(1, (now - this.fuseAt) / 700);
      sx = sy = 1 + k * 0.35;
      if (sinceHit > 60) {
        if (Math.floor((now - this.fuseAt) / 90) % 2) this.setTint(0xff4a3a);
        else this.restoreTint();
      }
    }
    this.setScale(this.baseScale * sx * pop, this.baseScale * sy * pop);
    this.rotation = s * (this.boss || this.elite ? 0.08 : 0.22);
    // подпрыгивание на каждом шаге: сдвигаем точку привязки картинки, позиция в физике не меняется
    this.setOrigin(0.5, 0.5 + step * (this.boss ? 0.04 : 0.1));
  }

  hit(damage: number): boolean {
    this.hitAt = this.scene.time.now;
    this.hp -= damage;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => this.active && this.restoreTint());
    return this.hp <= 0;
  }

  private restoreTint() {
    if (this.elite) this.setTint(ELITE_TINT);
    else this.clearTint();
  }

  die() {
    this.disableBody(true, true);
  }
}
