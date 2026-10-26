import Phaser from 'phaser';
import player from '../data/player.json';
import { Enemy } from '../entities/Enemy';
import { Spawner } from '../systems/Spawner';
import { Weapons } from '../systems/Weapons';

const RUN_SECONDS = 10 * 60; // продержаться до «релиза»

export class Game extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private enemies!: Phaser.Physics.Arcade.Group;
  private gems!: Phaser.Physics.Arcade.Group;
  private spawner!: Spawner;
  private weapons!: Weapons;
  private bg!: Phaser.GameObjects.TileSprite;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private hud!: Phaser.GameObjects.Text;
  private hpBar!: Phaser.GameObjects.Graphics;

  private hp = player.hp;
  private invulnUntil = 0;
  private elapsedMs = 0;
  private kills = 0;
  private xp = 0;
  private level = 1;
  private xpToNext = player.xpBase;

  constructor() {
    super('Game');
  }

  create() {
    this.hp = player.hp;
    this.invulnUntil = 0;
    this.elapsedMs = 0;
    this.kills = 0;
    this.xp = 0;
    this.level = 1;
    this.xpToNext = player.xpBase;

    const { width, height } = this.scale;
    this.bg = this.add.tileSprite(0, 0, width, height, 'bg').setOrigin(0).setScrollFactor(0);

    this.player = this.physics.add.sprite(0, 0, 'player').setDepth(10);
    this.player.body!.setCircle(14, 2, 2);
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

    // Пулы объектов: на экране сотни врагов, создавать их каждый раз заново слишком дорого
    this.enemies = this.physics.add.group({ classType: Enemy, maxSize: 400, runChildUpdate: false });
    this.gems = this.physics.add.group({ maxSize: 500 });
    this.spawner = new Spawner(this, this.enemies);
    this.weapons = new Weapons(this, this.enemies);

    this.physics.add.overlap(this.weapons.projectiles, this.enemies, (p, e) => this.onProjectileHit(p as Phaser.Physics.Arcade.Image & { damage: number }, e as Enemy));
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => this.onPlayerHit(e as Enemy));
    this.physics.add.overlap(this.player, this.gems, (_p, g) => this.onPickGem(g as Phaser.Physics.Arcade.Image));

    const kb = this.input.keyboard!;
    this.keys = {
      up: kb.addKey('UP'), down: kb.addKey('DOWN'), left: kb.addKey('LEFT'), right: kb.addKey('RIGHT'),
      w: kb.addKey('W'), a: kb.addKey('A'), s: kb.addKey('S'), d: kb.addKey('D'),
    };

    this.hud = this.add.text(16, 16, '', { fontFamily: 'monospace', fontSize: '18px', color: '#e6edf3' })
      .setScrollFactor(0).setDepth(100);
    this.hpBar = this.add.graphics().setScrollFactor(0).setDepth(100);

    this.scale.on('resize', (size: Phaser.Structs.Size) => this.bg.setSize(size.width, size.height));
  }

  update(time: number, delta: number) {
    this.elapsedMs += delta;
    const elapsedSec = this.elapsedMs / 1000;
    if (elapsedSec >= RUN_SECONDS) return this.endRun(true);

    this.movePlayer();
    this.bg.setTilePosition(this.cameras.main.scrollX, this.cameras.main.scrollY);

    this.spawner.update(delta, elapsedSec, this.player);
    this.weapons.update(time, this.player);

    for (const obj of this.enemies.getChildren()) {
      const e = obj as Enemy;
      if (e.active) e.chase(this.player);
    }
    this.attractGems();
    this.drawHud(elapsedSec);
  }

  private movePlayer() {
    const k = this.keys;
    const dir = new Phaser.Math.Vector2(
      (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0),
      (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0),
    );

    // Простейшее управление на телефоне: держишь палец — идёшь в его сторону.
    // Нормальный тач-джойстик — задача 3-й недели.
    const pointer = this.input.activePointer;
    if (dir.lengthSq() === 0 && pointer.isDown) {
      dir.set(pointer.worldX - this.player.x, pointer.worldY - this.player.y);
      if (dir.length() < 8) dir.set(0, 0);
    }

    dir.normalize().scale(player.speed);
    this.player.setVelocity(dir.x, dir.y);
    if (dir.x !== 0) this.player.setFlipX(dir.x < 0);
  }

  private onProjectileHit(p: Phaser.Physics.Arcade.Image & { damage: number }, enemy: Enemy) {
    if (!p.active || !enemy.active) return;
    p.disableBody(true, true);
    if (!enemy.hit(p.damage)) return;

    this.kills++;
    const gem = this.gems.get(enemy.x, enemy.y, 'xp') as Phaser.Physics.Arcade.Image | null;
    if (gem) {
      gem.enableBody(true, enemy.x, enemy.y, true, true);
      gem.setData('xp', enemy.xp);
    }
    enemy.die();
  }

  private onPlayerHit(enemy: Enemy) {
    if (!enemy.active || this.time.now < this.invulnUntil) return;
    this.invulnUntil = this.time.now + player.invulnMs;
    this.hp -= enemy.damage;
    this.cameras.main.shake(80, 0.004);
    this.player.setTint(0xff6b6b);
    this.time.delayedCall(player.invulnMs, () => this.player.clearTint());
    if (this.hp <= 0) this.endRun(false);
  }

  private onPickGem(gem: Phaser.Physics.Arcade.Image) {
    if (!gem.active) return;
    gem.disableBody(true, true);
    this.xp += gem.getData('xp') as number;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = Math.ceil(this.xpToNext * player.xpGrowth);
      // TODO неделя 2: пауза и выбор 1 из 3 улучшений (сцена LevelUp)
    }
  }

  private attractGems() {
    for (const obj of this.gems.getChildren()) {
      const g = obj as Phaser.Physics.Arcade.Image;
      if (!g.active) continue;
      const d = Phaser.Math.Distance.Between(g.x, g.y, this.player.x, this.player.y);
      if (d < player.magnetRadius) this.physics.moveToObject(g, this.player, 320);
      else g.setVelocity(0, 0);
    }
  }

  private drawHud(elapsedSec: number) {
    const left = Math.max(0, RUN_SECONDS - elapsedSec);
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(Math.floor(left % 60)).padStart(2, '0');
    this.hud.setText(`release in ${mm}:${ss}   bugs fixed: ${this.kills}   lvl ${this.level}`);

    const w = this.scale.width - 32;
    this.hpBar.clear();
    this.hpBar.fillStyle(0x30363d).fillRect(16, 44, 200, 10);
    this.hpBar.fillStyle(0xff6b6b).fillRect(16, 44, 200 * Math.max(0, this.hp) / player.hp, 10);
    this.hpBar.fillStyle(0x30363d).fillRect(16, this.scale.height - 20, w, 8);
    this.hpBar.fillStyle(0xf2cc60).fillRect(16, this.scale.height - 20, w * this.xp / this.xpToNext, 8);
  }

  private endRun(won: boolean) {
    this.scene.start('GameOver', { won, seconds: Math.floor(this.elapsedMs / 1000), kills: this.kills, level: this.level });
  }
}
