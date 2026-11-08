// Звуки и музыка синтезируются WebAudio на лету: никаких аудиофайлов, архив игры остаётся лёгким.
// Контекст создаётся после первого клика/тапа: браузеры не дают играть звук без действия игрока.

type SfxName = 'hit' | 'kill' | 'pickup' | 'levelup' | 'hurt' | 'boss' | 'win' | 'lose' | 'click';

const MUTE_KEY = 'last-gardener-muted';

class SfxEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private lastPlayed = new Map<SfxName, number>();
  private musicTimer: number | null = null;
  private nextNoteAt = 0;
  private step = 0;
  private wantMusic = false;
  private adPaused = false;
  private hidden = false; // вкладка свёрнута: звук обязан молчать (требование Яндекса)
  muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      // нет доступа к localStorage: звук по умолчанию включён
    }
    const unlock = () => this.ensure();
    // iOS будит звук только внутри touchend/click, поэтому слушаем все жесты
    for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock);
    document.addEventListener('visibilitychange', () => {
      this.hidden = document.hidden;
      this.applyVolume();
      if (this.hidden) void this.ctx?.suspend();
      else if (!this.adPaused) void this.ctx?.resume();
    });
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.35;
      this.musicGain.connect(this.master);
      this.applyVolume();
      if (this.wantMusic) this.startMusic();
    }
    if (this.ctx.state === 'suspended' && !this.adPaused && !this.hidden) void this.ctx.resume();
    return this.ctx;
  }

  private applyVolume() {
    if (this.master) this.master.gain.value = this.muted || this.adPaused || this.hidden ? 0 : 0.5;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // не страшно
    }
    this.applyVolume();
    return this.muted;
  }

  // Во время рекламы звук игры обязан молчать (требование CrazyGames)
  setAdPause(paused: boolean) {
    this.adPaused = paused;
    this.applyVolume();
  }

  play(name: SfxName) {
    const ctx = this.ensure();
    if (!ctx || this.muted || this.adPaused || this.hidden) return;
    // не чаще раза в N мс: при сотне попаданий в секунду звук превращается в кашу
    const minGap = name === 'hit' ? 45 : name === 'pickup' ? 35 : name === 'kill' ? 30 : 0;
    const now = performance.now();
    if (now - (this.lastPlayed.get(name) ?? 0) < minGap) return;
    this.lastPlayed.set(name, now);

    const t = ctx.currentTime;
    switch (name) {
      case 'hit':
        this.noise(t, 0.05, 1800, 0.25);
        break;
      case 'kill':
        this.tone(t, 'square', 320 + Math.random() * 80, 90, 0.09, 0.12);
        this.noise(t, 0.07, 900, 0.2);
        break;
      case 'pickup':
        this.tone(t, 'sine', 880 + Math.random() * 120, 1400, 0.06, 0.12);
        break;
      case 'levelup':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * 0.08, 'triangle', f, f, 0.16, 0.22));
        break;
      case 'hurt':
        this.tone(t, 'sawtooth', 220, 70, 0.2, 0.25);
        break;
      case 'boss':
        this.tone(t, 'sawtooth', 70, 45, 1.2, 0.35);
        this.tone(t + 0.3, 'sawtooth', 65, 40, 1.2, 0.3);
        this.noise(t, 1.0, 300, 0.3);
        break;
      case 'win':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(t + i * 0.12, 'triangle', f, f, 0.25, 0.22));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => this.tone(t + i * 0.18, 'triangle', f, f * 0.97, 0.3, 0.22));
        break;
      case 'click':
        this.tone(t, 'square', 600, 600, 0.03, 0.08);
        break;
    }
  }

  private tone(t: number, type: OscillatorType, from: number, to: number, dur: number, vol: number, out?: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(out ?? this.master!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(t: number, dur: number, cutoff: number, vol: number) {
    const ctx = this.ctx!;
    const len = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(t);
  }

  // Фоновая музыка: короткий бодрый цикл бас + мелодия, играет только во время забега
  startMusic() {
    this.wantMusic = true;
    if (!this.ctx || this.musicTimer !== null) return;
    this.nextNoteAt = this.ctx.currentTime + 0.1;
    this.step = 0;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 50);
  }

  stopMusic() {
    this.wantMusic = false;
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private scheduleMusic() {
    const ctx = this.ctx!;
    const beat = 60 / 132 / 2; // восьмые на 132 bpm
    // ля минор: Am - F - C - G
    const bass = [110, 110, 87.3, 87.3, 130.8, 130.8, 98, 98];
    const melody = [440, 0, 523, 494, 440, 0, 392, 0, 349, 0, 440, 392, 349, 0, 330, 0, 392, 0, 523, 494, 523, 0, 587, 0, 494, 0, 392, 440, 494, 0, 392, 0];
    while (this.nextNoteAt < ctx.currentTime + 0.2) {
      const t = this.nextNoteAt;
      if (this.step % 4 === 0) this.tone(t, 'triangle', bass[Math.floor(this.step / 4) % 8], bass[Math.floor(this.step / 4) % 8], beat * 3.5, 0.28, this.musicGain!);
      const m = melody[this.step % melody.length];
      if (m) this.tone(t, 'square', m, m, beat * 0.9, 0.05, this.musicGain!);
      if (this.step % 2 === 0) this.tickNoise(t);
      this.nextNoteAt += beat;
      this.step++;
    }
  }

  private tickNoise(t: number) {
    const ctx = this.ctx!;
    const len = Math.ceil(ctx.sampleRate * 0.03);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    src.connect(f).connect(g).connect(this.musicGain!);
    src.start(t);
  }
}

export const sfx = new SfxEngine();
