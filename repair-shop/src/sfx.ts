// Крошечные звуки на WebAudio, без файлов.
class Sfx {
  private ctx: AudioContext | null = null;
  muted = false;
  private paused = false;
  setPaused(p: boolean) { this.paused = p; }
  toggleMute() { this.muted = !this.muted; }
  private beep(freq: number, dur: number, type: OscillatorType = 'sine', delay = 0) {
    if (this.muted || this.paused) return;
    try {
      this.ctx ??= new AudioContext();
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + delay;
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0); o.stop(t0 + dur);
    } catch { /* звук необязателен */ }
  }
  play(n: 'click' | 'ok' | 'bad' | 'win' | 'coin') {
    if (n === 'click') this.beep(520, 0.06, 'square');
    else if (n === 'ok') { this.beep(660, 0.08); this.beep(880, 0.1, 'sine', 0.08); }
    else if (n === 'bad') this.beep(150, 0.25, 'sawtooth');
    else if (n === 'coin') this.beep(1200, 0.1, 'triangle');
    else { [523, 659, 784, 1046].forEach((f, i) => this.beep(f, 0.15, 'triangle', i * 0.1)); }
  }
}
export const sfx = new Sfx();
