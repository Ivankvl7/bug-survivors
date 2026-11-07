import Phaser from 'phaser';
import player from '../data/player.json';
import waves from '../data/waves.json';
import { Enemy } from '../entities/Enemy';
import { Fx } from '../systems/Fx';
import { platform } from '../systems/Platform';
import { sfx } from '../systems/Sfx';
import { Joystick } from '../ui/Joystick';
import { muteButton } from '../ui/button';
import { C, drawBar, textStyle } from '../ui/theme';
import { loadSave } from '../systems/Save';
import { Spawner } from '../systems/Spawner';
import { baseStats, Stats } from '../systems/Stats';
import { PASSIVES, PassiveId, rollUpgrades, UpgradeOption } from '../systems/Upgrades';
import { Projectile, Weapons } from '../systems/Weapons';
import type { LevelUpData } from './LevelUp';
import type { ReviveData } from './Revive';

const RUN_SECONDS = 10 * 60; // продержаться до прихода помощи

export type RunResult = {
  won: boolean;
  seconds: number;
  kills: number;
  level: number;
  bossKilled: boolean;
  revived: boolean;
  evolutions: number;
  chests: number;
};

const ELITE_EVERY_SEC = 120; // мини-босс каждые 2 минуты
const PICKUP_EVERY_SEC = 35; // предмет на газоне примерно раз в полминуты
const PUMPKIN_TRIGGER = 70; // насколько близко тыква подходит, прежде чем поджечь фитиль
const PUMPKIN_FUSE_MS = 700;
const PUMPKIN_RADIUS = 90;
const PUMPKIN_DAMAGE = 20;
type PickupKind = 'pk-heal' | 'pk-magnet' | 'pk-bomb';

export class Game extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private enemies!: Phaser.Physics.Arcade.Group;
  private gems!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private spawner!: Spawner;
  private weapons!: Weapons;
  private bg!: Phaser.GameObjects.TileSprite;
  private weeds!: Phaser.GameObjects.TileSprite;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private hud!: Phaser.GameObjects.Text;
  private hudTimer!: Phaser.GameObjects.Text;
  private hudTimerLabel!: Phaser.GameObjects.Text;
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
  private evolutions = 0;
  private chests = 0;
  private chestRewards = 0;
  private nextEliteAt = ELITE_EVERY_SEC;
  private nextPickupAt = PICKUP_EVERY_SEC;
  private magnetUntil = 0;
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
    this.evolutions = 0;
    this.chests = 0;
    this.chestRewards = 0;
    this.nextEliteAt = ELITE_EVERY_SEC;
    this.nextPickupAt = PICKUP_EVERY_SEC;
    this.magnetUntil = 0;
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
    this.pickups = this.physics.add.group({ maxSize: 12 });
    this.physics.add.overlap(this.player, this.pickups, (_p, it) => this.onPickItem(it as Phaser.Physics.Arcade.Image));

    const kb = this.input.keyboard!;
    this.keys = {
      up: kb.addKey('UP'), down: kb.addKey('DOWN'), left: kb.addKey('LEFT'), right: kb.addKey('RIGHT'),
      w: kb.addKey('W'), a: kb.addKey('A'), s: kb.addKey('S'), d: kb.addKey('D'),
    };

    this.hud = this.add.text(20, 44, '', textStyle(18, C.cream, 4)).setScrollFactor(0).setDepth(100);
    this.hudTimerLabel = this.add.text(0, 8, 'RESCUE IN', textStyle(14, C.leaf, 3)).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);
    this.hudTimer = this.add.text(0, 24, '', textStyle(34, C.cream, 6)).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);
    this.bars = this.add.graphics().setScrollFactor(0).setDepth(100);
    this.fx = new Fx(this);
    this.joystick = new Joystick(this);
    muteButton(this);

    sfx.startMusic();
    platform.gameplayStart();
    this.showHint();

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
    if (elapsedSec >= this.nextEliteAt) {
      this.nextEliteAt += ELITE_EVERY_SEC;
      if (!this.bossSpawned) this.spawnElite(elapsedSec);
    }
    if (elapsedSec >= this.nextPickupAt) {
      this.nextPickupAt += PICKUP_EVERY_SEC;
      this.spawnPickup(Phaser.Utils.Array.GetRandom(['pk-heal', 'pk-magnet', 'pk-bomb'] as PickupKind[]));
    }
    this.animatePickups();
    this.spawner.update(delta, elapsedSec, this.player);
    this.weapons.update(this.time.now, delta, this.player, this.facing);

    for (const obj of this.enemies.getChildren()) {
      const e = obj as Enemy;
      if (e.active) {
        if (e.explode) this.updatePumpkin(e);
        if (!e.active) continue;
        e.chase(this.player);
        e.animate(this.time.now);
      }
    }
    this.attractGems();
    this.drawHud(elapsedSec);

    if (this.pendingLevelUps > 0 || this.chestRewards > 0) this.openLevelUp();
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

  // Подсказка в первые секунды: что нажимать и что оружие стреляет само
  private showHint() {
    const { width, height } = this.scale;
    const touch = this.sys.game.device.input.touch;
    const lines = [touch ? 'Drag anywhere to move' : 'Move with WASD or arrows', 'Your tools attack on their own. Survive until rescue!'];
    const t = this.add.text(width / 2, height * 0.68, lines.join('\n'), { ...textStyle(Math.min(26, width / 22), C.cream, 6), align: 'center', lineSpacing: 6 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(120).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 300 });
    this.tweens.add({ targets: t, alpha: 0, delay: 5000, duration: 700, onComplete: () => t.destroy() });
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
    // из мини-босса падает сундук, из обычных растений изредка предмет
    if (enemy.elite) this.spawnPickupAt('chest', enemy.x, enemy.y);
    else if (!enemy.boss && Math.random() < 0.004) this.spawnPickupAt(Phaser.Utils.Array.GetRandom(['pk-heal', 'pk-magnet', 'pk-bomb']), enemy.x, enemy.y);
    const wasBoss = enemy.boss;
    const blast = enemy.explode;
    enemy.die();
    // срубленная тыква всё равно лопается, но бьёт только по растениям вокруг
    if (blast) this.pumpkinBlast(enemy.x, enemy.y, false);
    if (wasBoss) this.endRun(true, true); // срубил древний дуб — газон спасён досрочно
  }

  // Тыква: рядом с игроком поджигает фитиль, через 0.7 с взрывается
  private updatePumpkin(e: Enemy) {
    const now = this.time.now;
    if (!e.fuseAt) {
      if (Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < PUMPKIN_TRIGGER) {
        e.fuseAt = now;
        sfx.play('click');
      }
      return;
    }
    if (now - e.fuseAt < PUMPKIN_FUSE_MS) return;
    e.die();
    this.pumpkinBlast(e.x, e.y, true);
  }

  private pumpkinBlast(x: number, y: number, hurtsPlayer: boolean) {
    this.fx.ring(x, y, 0xff8a3d);
    this.fx.burst(x, y, 'pumpkin', true);
    this.cameras.main.shake(150, 0.008);
    sfx.play('boss');
    if (hurtsPlayer && Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < PUMPKIN_RADIUS) this.hurtPlayer(PUMPKIN_DAMAGE);
    for (const obj of this.enemies.getChildren()) {
      const o = obj as Enemy;
      if (o.active && Phaser.Math.Distance.Between(x, y, o.x, o.y) < PUMPKIN_RADIUS) this.damageEnemy(o, PUMPKIN_DAMAGE);
    }
  }

  private spawnElite(elapsedSec: number) {
    if (!this.spawner.spawnElite(this.player, elapsedSec)) return;
    sfx.play('boss');
    this.banner('A GIANT PLANT APPEARS!', C.gold);
  }

  private banner(text: string, color: string) {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height / 3, text, textStyle(Math.min(38, width / 18), color, 7)).setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.tweens.add({ targets: t, alpha: 0, delay: 1400, duration: 700, onComplete: () => t.destroy() });
  }

  // Предмет появляется недалеко от игрока, но не под ногами
  private spawnPickup(kind: PickupKind) {
    const a = Math.random() * Math.PI * 2;
    const r = Phaser.Math.Between(180, 320);
    this.spawnPickupAt(kind, this.player.x + Math.cos(a) * r, this.player.y + Math.sin(a) * r);
  }

  private spawnPickupAt(kind: PickupKind | 'chest', x: number, y: number) {
    const it = this.pickups.get(x, y, kind) as Phaser.Physics.Arcade.Image | null;
    if (!it) return;
    it.setTexture(kind).enableBody(true, x, y, true, true).setDepth(6).setData('kind', kind).setData('born', this.time.now);
    it.setScale(0);
    this.tweens.add({ targets: it, scale: 1, duration: 300, ease: 'Back.Out' });
  }

  private animatePickups() {
    const t = this.time.now;
    for (const obj of this.pickups.getChildren()) {
      const it = obj as Phaser.Physics.Arcade.Image;
      if (!it.active || t - (it.getData('born') as number) < 300) continue;
      it.setScale(1 + Math.sin(t * 0.008) * 0.1);
      it.rotation = Math.sin(t * 0.004) * 0.15;
    }
  }

  private onPickItem(it: Phaser.Physics.Arcade.Image) {
    if (!it.active) return;
    const kind = it.getData('kind') as PickupKind | 'chest';
    it.disableBody(true, true);
    this.fx.ring(this.player.x, this.player.y, 0xffffff);
    switch (kind) {
      case 'chest':
        this.chests++;
        this.chestRewards++;
        sfx.play('win');
        this.fx.flash(0xffd84a, 0.35, 300);
        break;
      case 'pk-heal':
        this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.4);
        sfx.play('levelup');
        this.fx.flash(0x66ff66, 0.25, 250);
        break;
      case 'pk-magnet':
        this.magnetUntil = this.time.now + 2500; // все семена на карте летят к игроку
        sfx.play('levelup');
        this.fx.flash(0x7fd8ff, 0.25, 250);
        break;
      case 'pk-bomb': {
        // бомба: всё обычное на экране срезано, мини-боссу и дубу просто больно
        sfx.play('boss');
        this.cameras.main.shake(300, 0.012);
        this.fx.flash(0xffffff, 0.6, 350);
        const reach = Math.hypot(this.scale.width, this.scale.height) / 2;
        for (const obj of [...this.enemies.getChildren()]) {
          const e = obj as Enemy;
          if (!e.active || Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) > reach) continue;
          this.damageEnemy(e, e.boss || e.elite ? 60 : 99999);
        }
        break;
      }
    }
  }

  private spawnBoss() {
    this.bossSpawned = true;
    this.boss = this.spawner.spawnBoss(this.player);
    sfx.play('boss');
    this.cameras.main.shake(600, 0.01);
    const { width, height } = this.scale;
    const warn = this.add.text(width / 2, height / 3, 'THE ANCIENT OAK AWAKENS!', textStyle(Math.min(44, width / 16), C.red, 8))
      .setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.tweens.add({ targets: warn, alpha: 0, delay: 1500, duration: 800, onComplete: () => warn.destroy() });
  }

  private onPlayerHit(enemy: Enemy) {
    if (!enemy.active || enemy.explode) return; // тыква ранит только взрывом
    this.hurtPlayer(enemy.damage);
  }

  private hurtPlayer(damage: number) {
    if (this.over || this.dying || this.time.now < this.invulnUntil) return;
    this.invulnUntil = this.time.now + player.invulnMs;
    this.hp -= damage;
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
      if (e.active && !e.boss && !e.elite && Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < 260) {
        this.fx.burst(e.x, e.y, e.texture.key);
        e.die();
      }
    }
    this.fx.ring(this.player.x, this.player.y, 0xffe066);
    this.fx.flash(0xffffff, 0.5, 300);
    sfx.play('levelup');
    sfx.startMusic();
    platform.gameplayStart();
    this.showHint();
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
    const fromChest = this.chestRewards > 0;
    const options = rollUpgrades(this.weapons, this.passives);
    if (options.length === 0) {
      // всё прокачано до максимума: просто лечим
      this.pendingLevelUps = 0;
      this.chestRewards = 0;
      this.hp = Math.min(this.stats.maxHp, this.hp + 30);
      return;
    }
    this.scene.pause();
    platform.gameplayStop();
    const data: LevelUpData = {
      level: this.level - this.pendingLevelUps + 1,
      title: fromChest ? 'TREASURE CHEST!' : undefined,
      options,
      onPick: (o) => {
        this.applyUpgrade(o);
        if (fromChest) this.chestRewards--;
        else this.pendingLevelUps--;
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
    if (o.kind === 'evolve') {
      this.weapons.evolve(o.from, o.id);
      this.evolutions++;
      sfx.play('win');
      this.fx.flash(0xffd84a, 0.45, 400);
      this.fx.ring(this.player.x, this.player.y, 0xffd84a);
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
      if (this.time.now < this.magnetUntil) this.physics.moveToObject(g, this.player, 700);
      else if (d < this.stats.magnet) this.physics.moveToObject(g, this.player, 360);
      else g.setVelocity(0, 0);
    }
  }

  private drawHud(elapsedSec: number) {
    const left = Math.max(0, RUN_SECONDS - elapsedSec);
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(Math.floor(left % 60)).padStart(2, '0');
    const cx = this.scale.width / 2;
    this.hudTimer.setText(`${mm}:${ss}`).setX(cx);
    this.hudTimerLabel.setX(cx);
    this.hud.setText(`LV ${this.level}    ✂ ${this.kills}`);

    const w = this.scale.width - 40;
    this.bars.clear();
    drawBar(this.bars, 20, 18, 200, 16, Math.max(0, this.hp) / this.stats.maxHp, 0xe8463a);
    drawBar(this.bars, 20, this.scale.height - 22, w, 10, this.xp / this.xpToNext, 0x7fd8ff);

    if (this.boss?.active) {
      const bw = Math.min(420, w);
      drawBar(this.bars, cx - bw / 2, 76, bw, 14, this.boss.hp / this.boss.maxHp, 0x8bc34a);
    }
  }

  private endRun(won: boolean, bossKilled = false) {
    if (this.over) return;
    this.over = true;
    sfx.stopMusic();
    sfx.play(won ? 'win' : 'lose');
    platform.gameplayStop();
    if (won) platform.happytime();
    const result: RunResult = {
      won,
      seconds: Math.floor(this.elapsedMs / 1000),
      kills: this.kills,
      level: this.level,
      bossKilled,
      revived: this.revived,
      evolutions: this.evolutions,
      chests: this.chests,
    };
    this.scene.start('GameOver', result);
  }
}
