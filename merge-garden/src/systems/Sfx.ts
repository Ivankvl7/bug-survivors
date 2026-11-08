// Звуки и музыка синтезируются WebAudio на лету: никаких аудиофайлов, архив игры остаётся лёгким.
// Контекст создаётся после первого клика/тапа: браузеры не дают играть звук без действия игрока.

type SfxName = 'plant' | 'merge' | 'discover' | 'coin' | 'click' | 'error' | 'sell' | 'buy' | 'prestige';

const MUTE_KEY = 'merge-garden-muted';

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
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.25;
      this.musicGain.connect(this.master);
      this.applyVolume();
      if (this.wantMusic) this.startMusic();
    }
    if (this.ctx.state === 'suspended' && !this.adPaused) void this.ctx.resume();
    return this.ctx;
  }

  private applyVolume() {
    if (this.master) this.master.gain.value = this.muted || this.adPaused ? 0 : 0.5;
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

  // tier: для слияния звук тем выше, чем выше растение
  play(name: SfxName, tier = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted || this.adPaused) return;
    const minGap = name === 'coin' ? 90 : name === 'plant' ? 40 : 0;
    const now = performance.now();
    if (now - (this.lastPlayed.get(name) ?? 0) < minGap) return;
    this.lastPlayed.set(name, now);

    const t = ctx.currentTime;
    // пентатоника: слияния подряд звучат как мелодия, а не как одинаковый писк
    const penta = [523, 587, 659, 784, 880];
    switch (name) {
      case 'plant':
        this.tone(t, 'sine', 300, 520, 0.12, 0.2);
        this.noise(t, 0.06, 1200, 0.12);
        break;
      case 'merge': {
        const f = penta[tier % 5] * Math.pow(2, Math.floor(tier / 5) * 0.5);
        this.tone(t, 'triangle', f, f, 0.14, 0.22);
        this.tone(t + 0.07, 'triangle', f * 1.5, f * 1.5, 0.18, 0.18);
        break;
      }
      case 'discover':
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(t + i * 0.08, 'triangle', f, f, 0.22, 0.2));
        break;
      case 'coin':
        this.tone(t, 'sine', 1300 + Math.random() * 200, 1900, 0.05, 0.05);
        break;
      case 'click':
        this.tone(t, 'square', 600, 600, 0.03, 0.08);
        break;
      case 'error':
        this.tone(t, 'square', 180, 140, 0.15, 0.12);
        break;
      case 'sell':
        this.noise(t, 0.2, 500, 0.25);
        this.tone(t + 0.05, 'sine', 900, 1400, 0.1, 0.12);
        break;
      case 'buy':
        [660, 880, 1100].forEach((f, i) => this.tone(t + i * 0.05, 'sine', f, f, 0.1, 0.15));
        break;
      case 'prestige':
        [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(t + i * 0.1, 'triangle', f, f, 0.35, 0.2));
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

  // Фоновая музыка: спокойный цикл для огорода, тихо, чтобы не надоедала за долгую сессию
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
    const beat = 60 / 92 / 2; // восьмые на 92 bpm
    // до мажор: C - Am - F - G
    const bass = [130.8, 130.8, 110, 110, 87.3, 87.3, 98, 98];
    const melody = [659, 0, 784, 0, 659, 0, 523, 0, 659, 0, 523, 0, 440, 0, 0, 0, 523, 0, 440, 0, 349, 0, 440, 0, 494, 0, 587, 0, 392, 0, 0, 0];
    while (this.nextNoteAt < ctx.currentTime + 0.2) {
      const t = this.nextNoteAt;
      if (this.step % 4 === 0) this.tone(t, 'triangle', bass[Math.floor(this.step / 4) % 8], bass[Math.floor(this.step / 4) % 8], beat * 3.5, 0.28, this.musicGain!);
      const m = melody[this.step % melody.length];
      if (m) this.tone(t, 'sine', m, m, beat * 1.6, 0.07, this.musicGain!);
      if (this.step % 4 === 2) this.tickNoise(t);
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
