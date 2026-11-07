import Phaser from 'phaser';
import player from '../data/player.json';
import waves from '../data/waves.json';
import { Enemy } from '../entities/Enemy';
import { Fx } from '../systems/Fx';
import { platform } from '../systems/Platform';
import { sfx } from '../systems/Sfx';
import { Joystick } from '../ui/Joystick';
import { muteButton } from '../ui/button';
import { loadSave } from '../systems/Save';
import { Spawner } from '../systems/Spawner';
import { baseStats, Stats } from '../systems/Stats';
import { PASSIVES, PassiveId, rollUpgrades, UpgradeOption } from '../systems/Upgrades';
import { Projectile, Weapons } from '../systems/Weapons';
import type { LevelUpData } from './LevelUp';
import type { ReviveData } from './Revive';

const RUN_SECONDS = 10 * 60; // продержаться до прихода помощи

export type RunResult = { won: boolean; seconds: number; kills: number; level: number; bossKilled: boolean };

export class Game extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private enemies!: Phaser.Physics.Arcade.Group;
  private gems!: Phaser.Physics.Arcade.Group;
  private spawner!: Spawner;
  private weapons!: Weapons;
  private bg!: Phaser.GameObjects.TileSprite;
  private weeds!: Phaser.GameObjects.TileSprite;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private hud!: Phaser.GameObjects.Text;
  private bars!: Phaser.GameObjects.Graphics;
  private fx!: Fx;
  private joystick!: Joystick;

  private stats!: Stats;
  private passives = new Map<PassiveId, number>();
  private facing = new Phaser.Math.Vector2(1, 0);
  private hp = 0;
  private invulnUntil = 0;
  private elapsedMs = 0;
  private kills = 0;
  private xp = 0;
  private level = 1;
  private xpToNext = player.xpBase;
  private pendingLevelUps = 0;
  private boss: Enemy | null = null;
  private bossSpawned = false;
  private over = false;
  private revived = false;
  private dying = false;

  constructor() {
    super('Game');
  }

  create() {
    this.stats = baseStats(loadSave());
    this.passives = new Map();
    this.facing.set(1, 0);
    this.hp = this.stats.maxHp;
    this.invulnUntil = 0;
    this.elapsedMs = 0;
    this.kills = 0;
    this.xp = 0;
    this.level = 1;
    this.xpToNext = player.xpBase;
    this.pendingLevelUps = 0;
    this.boss = null;
    this.bossSpawned = false;
    this.over = false;
    this.revived = false;
    this.dying = false;

    const { width, height } = this.scale;
    this.bg = this.add.tileSprite(0, 0, width, height, 'bg').setOrigin(0).setScrollFactor(0);
    // Газон зарастает сорняками и темнеет к появлению босса
    this.weeds = this.add.tileSprite(0, 0, width, height, 'weeds').setOrigin(0).setScrollFactor(0).setAlpha(0);

    this.player = this.physics.add.sprite(0, 0, 'player').setDepth(10);
    const r = Math.min(this.player.width, this.player.height) * 0.35;
    this.player.body!.setCircle(r, this.player.width / 2 - r, this.player.height / 2 - r);
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

    // Пулы объектов: на экране сотни врагов, создавать их каждый раз заново слишком дорого
    this.enemies = this.physics.add.group({ classType: Enemy, maxSize: 400 });
    this.gems = this.physics.add.group({ maxSize: 500 });
    this.spawner = new Spawner(this, this.enemies);
    this.weapons = new Weapons(this, this.enemies, this.stats, (e, dmg) => this.damageEnemy(e, dmg));
    this.weapons.addOrUpgrade('shears');

    this.physics.add.overlap(this.weapons.projectiles, this.enemies, (p, e) => this.weapons.handleProjectileHit(p as Projectile, e as Enemy));
    this.physics.add.overlap(this.weapons.orbiters, this.enemies, (_c, e) => this.weapons.handleOrbitHit(e as Enemy, this.time.now));
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => this.onPlayerHit(e as Enemy));
    this.physics.add.overlap(this.player, this.gems, (_p, g) => this.onPickGem(g as Phaser.Physics.Arcade.Image));

    const kb = this.input.keyboard!;
    this.keys = {
      up: kb.addKey('UP'), down: kb.addKey('DOWN'), left: kb.addKey('LEFT'), right: kb.addKey('RIGHT'),
      w: kb.addKey('W'), a: kb.addKey('A'), s: kb.addKey('S'), d: kb.addKey('D'),
    };

    this.hud = this.add.text(16, 16, '', { fontFamily: 'monospace', fontSize: '18px', color: '#fff8e7', stroke: '#2b1d0e', strokeThickness: 4 })
      .setScrollFactor(0).setDepth(100);
    this.bars = this.add.graphics().setScrollFactor(0).setDepth(100);
    this.fx = new Fx(this);
    this.joystick = new Joystick(this);
    muteButton(this);

    sfx.startMusic();
    platform.gameplayStart();

    const onResize = (size: Phaser.Structs.Size) => {
      this.bg.setSize(size.width, size.height);
      this.weeds.setSize(size.width, size.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }

  update(_time: number, delta: number) {
    if (this.over) return;
    this.elapsedMs += delta;
    const elapsedSec = this.elapsedMs / 1000;
    if (elapsedSec >= RUN_SECONDS) return this.endRun(true);

    this.movePlayer();
    this.bg.setTilePosition(this.cameras.main.scrollX, this.cameras.main.scrollY);
    this.weeds.setTilePosition(this.cameras.main.scrollX, this.cameras.main.scrollY);
    this.weeds.setAlpha(Math.min(1, elapsedSec / waves.bossAtSec));

    if (!this.bossSpawned && elapsedSec >= waves.bossAtSec) this.spawnBoss();
    this.spawner.update(delta, elapsedSec, this.player);
    this.weapons.update(this.time.now, delta, this.player, this.facing);

    for (const obj of this.enemies.getChildren()) {
      const e = obj as Enemy;
      if (e.active) {
        e.chase(this.player);
        e.animate(this.time.now);
      }
    }
    this.attractGems();
    this.drawHud(elapsedSec);

    if (this.pendingLevelUps > 0) this.openLevelUp();
  }

  private movePlayer() {
    const k = this.keys;
    const dir = new Phaser.Math.Vector2(
      (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0),
      (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0),
    );

    dir.normalize();
    // Клавиатуры нет — берём сенсорный джойстик (его длина = доля скорости)
    if (dir.lengthSq() === 0 && this.joystick.active) dir.copy(this.joystick.vector);

    if (dir.lengthSq() > 0) this.facing.copy(dir);
    this.player.setVelocity(dir.x * this.stats.speed, dir.y * this.stats.speed);
    if (dir.x !== 0) this.player.setFlipX(dir.x < 0);
    this.animatePlayer(dir.lengthSq() > 0);
  }

  // Садовник идёт вперевалку, а стоя на месте дышит
  private animatePlayer(moving: boolean) {
    const t = this.time.now;
    if (moving) {
      const s = Math.sin(t * 0.018);
      const step = Math.abs(s);
      this.player.setScale(1 - step * 0.08, 1 + step * 0.1);
      this.player.rotation = s * 0.16;
      this.player.setOrigin(0.5, 0.5 + step * 0.08);
    } else {
      const b = Math.sin(t * 0.004);
      this.player.setScale(1 + b * 0.02, 1 - b * 0.03);
      this.player.rotation *= 0.8;
      this.player.setOrigin(0.5, 0.5);
    }
  }

  private damageEnemy(enemy: Enemy, damage: number) {
    if (!enemy.active) return;
    this.fx.damageNumber(enemy.x, enemy.y - enemy.displayHeight / 2, damage, damage >= 20);
    if (!enemy.hit(damage)) {
      sfx.play('hit');
      return;
    }

    this.kills++;
    sfx.play('kill');
    this.fx.burst(enemy.x, enemy.y, enemy.texture.key, enemy.boss);
    const gem = this.gems.get(enemy.x, enemy.y, 'xp') as Phaser.Physics.Arcade.Image | null;
    if (gem) {
      gem.enableBody(true, enemy.x, enemy.y, true, true);
      gem.setData('xp', enemy.xp);
      gem.setScale(enemy.boss ? 2.5 : 1);
    }
    const wasBoss = enemy.boss;
    enemy.die();
    if (wasBoss) this.endRun(true, true); // срубил древний дуб — газон спасён досрочно
  }

  private spawnBoss() {
    this.bossSpawned = true;
    this.boss = this.spawner.spawnBoss(this.player);
    sfx.play('boss');
    this.cameras.main.shake(600, 0.01);
    const { width, height } = this.scale;
    const warn = this.add.text(width / 2, height / 3, '⚠ THE ANCIENT OAK AWAKENS', { fontFamily: 'monospace', fontSize: '32px', color: '#ff6b6b', stroke: '#2b1d0e', strokeThickness: 6 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.tweens.add({ targets: warn, alpha: 0, delay: 1500, duration: 800, onComplete: () => warn.destroy() });
  }

  private onPlayerHit(enemy: Enemy) {
    if (!enemy.active || this.over || this.time.now < this.invulnUntil) return;
    this.invulnUntil = this.time.now + player.invulnMs;
    this.hp -= enemy.damage;
    this.cameras.main.shake(80, 0.004);
    sfx.play('hurt');
    this.fx.flash(0xff0000, 0.2, 150);
    this.player.setTint(0xff6b6b);
    this.time.delayedCall(player.invulnMs, () => this.player.clearTint());
    if (this.hp <= 0) this.onDeath();
  }

  // Первая смерть за забег: предлагаем воскреснуть за рекламу
  private onDeath() {
    if (this.dying) return;
    if (this.revived) return this.endRun(false);
    this.dying = true;
    this.scene.pause();
    platform.gameplayStop();
    sfx.stopMusic();
    const data: ReviveData = {
      onRevive: () => {
        void platform.rewarded().then((ok) => {
          this.scene.stop('Revive');
          this.scene.resume();
          if (ok) this.revive();
          else this.endRun(false);
        });
      },
      onGiveUp: () => {
        this.scene.stop('Revive');
        this.scene.resume();
        this.endRun(false);
      },
    };
    this.scene.launch('Revive', data);
  }

  private revive() {
    this.revived = true;
    this.dying = false;
    this.hp = Math.ceil(this.stats.maxHp / 2);
    this.invulnUntil = this.time.now + 2500;
    this.player.clearTint();
    this.tweens.add({ targets: this.player, alpha: 0.4, yoyo: true, repeat: 7, duration: 150, onComplete: () => this.player.setAlpha(1) });
    // Взрывная волна: обычные растения вокруг сметает, босса нет
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Enemy;
      if (e.active && !e.boss && Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < 260) {
        this.fx.burst(e.x, e.y, e.texture.key);
        e.die();
      }
    }
    this.fx.ring(this.player.x, this.player.y, 0xffe066);
    this.fx.flash(0xffffff, 0.5, 300);
    sfx.play('levelup');
    sfx.startMusic();
    platform.gameplayStart();
  }

  private onPickGem(gem: Phaser.Physics.Arcade.Image) {
    if (!gem.active) return;
    gem.disableBody(true, true);
    sfx.play('pickup');
    this.fx.pickupSpark(gem.x, gem.y);
    this.xp += (gem.getData('xp') as number) * this.stats.xpMul;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.pendingLevelUps++;
      sfx.play('levelup');
      this.fx.ring(this.player.x, this.player.y, 0xffe066);
      this.fx.flash(0xffe066, 0.25, 250);
      this.xpToNext = Math.ceil(this.xpToNext * player.xpGrowth);
    }
  }

  private openLevelUp() {
    const options = rollUpgrades(this.weapons, this.passives);
    if (options.length === 0) {
      // всё прокачано до максимума: просто лечим
      this.pendingLevelUps = 0;
      this.hp = Math.min(this.stats.maxHp, this.hp + 30);
      return;
    }
    this.scene.pause();
    platform.gameplayStop();
    const data: LevelUpData = {
      level: this.level - this.pendingLevelUps + 1,
      options,
      onPick: (o) => {
        this.applyUpgrade(o);
        this.pendingLevelUps--;
        this.scene.stop('LevelUp');
        this.scene.resume();
        platform.gameplayStart();
      },
    };
    this.scene.launch('LevelUp', data);
  }

  private applyUpgrade(o: UpgradeOption) {
    if (o.kind === 'weapon') {
      this.weapons.addOrUpgrade(o.id);
      return;
    }
    const cfg = PASSIVES[o.id];
    this.passives.set(o.id, (this.passives.get(o.id) ?? 0) + 1);
    this.stats[cfg.stat] += cfg.add;
    if (cfg.stat === 'maxHp') this.hp = Math.min(this.stats.maxHp, this.hp + cfg.add + 20);
  }

  private attractGems() {
    for (const obj of this.gems.getChildren()) {
      const g = obj as Phaser.Physics.Arcade.Image;
      if (!g.active) continue;
      g.rotation = Math.sin(this.time.now * 0.006 + g.x * 0.05) * 0.35; // семена покачиваются
      const d = Phaser.Math.Distance.Between(g.x, g.y, this.player.x, this.player.y);
      if (d < this.stats.magnet) this.physics.moveToObject(g, this.player, 360);
      else g.setVelocity(0, 0);
    }
  }

  private drawHud(elapsedSec: number) {
    const left = Math.max(0, RUN_SECONDS - elapsedSec);
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(Math.floor(left % 60)).padStart(2, '0');
    this.hud.setText(`rescue in ${mm}:${ss}   plants cut: ${this.kills}   lvl ${this.level}`);

    const w = this.scale.width - 32;
    this.bars.clear();
    this.bars.fillStyle(0x2b1d0e).fillRect(16, 44, 200, 10);
    this.bars.fillStyle(0xff6b6b).fillRect(16, 44, (200 * Math.max(0, this.hp)) / this.stats.maxHp, 10);
    this.bars.fillStyle(0x2b1d0e).fillRect(16, this.scale.height - 20, w, 8);
    this.bars.fillStyle(0xffe066).fillRect(16, this.scale.height - 20, (w * this.xp) / this.xpToNext, 8);

    if (this.boss?.active) {
      const bw = Math.min(400, w);
      const x = (this.scale.width - bw) / 2;
      this.bars.fillStyle(0x2b1d0e).fillRect(x, 70, bw, 12);
      this.bars.fillStyle(0xda3633).fillRect(x, 70, (bw * this.boss.hp) / this.boss.maxHp, 12);
    }
  }

  private endRun(won: boolean, bossKilled = false) {
    if (this.over) return;
    this.over = true;
    sfx.stopMusic();
    sfx.play(won ? 'win' : 'lose');
    platform.gameplayStop();
    if (won) platform.happytime();
    const result: RunResult = { won, seconds: Math.floor(this.elapsedMs / 1000), kills: this.kills, level: this.level, bossKilled };
    this.scene.start('GameOver', result);
  }
}
