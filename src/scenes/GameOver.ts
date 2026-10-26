import Phaser from 'phaser';

type Result = { won: boolean; seconds: number; kills: number; level: number };

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(r: Result) {
    const { width, height } = this.scale;
    const mm = Math.floor(r.seconds / 60);
    const ss = String(r.seconds % 60).padStart(2, '0');
    const title = r.won ? 'RELEASED! 🚀' : 'PRODUCTION IS DOWN';

    this.add.text(width / 2, height / 2 - 70, title, {
      fontFamily: 'monospace', fontSize: '40px', color: r.won ? '#3fb950' : '#ff6b6b',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2, `survived ${mm}:${ss}   bugs fixed ${r.kills}   level ${r.level}`, {
      fontFamily: 'monospace', fontSize: '20px', color: '#e6edf3',
    }).setOrigin(0.5);

    // TODO неделя 3: «воскреснуть за просмотр рекламы» через SDK CrazyGames
    this.add.text(width / 2, height / 2 + 70, '[ click or press SPACE to retry ]', {
      fontFamily: 'monospace', fontSize: '18px', color: '#8b949e',
    }).setOrigin(0.5);

    const restart = () => this.scene.start('Game');
    this.input.once('pointerdown', restart);
    this.input.keyboard!.once('keydown-SPACE', restart);
  }
}
