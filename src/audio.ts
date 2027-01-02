// Âm thanh tổng hợp bằng WebAudio, không cần tải tệp nào.

type Shape = OscillatorType;

export class Sfx {
  on = true;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private readonly last = new Map<string, number>();

  /** Trình duyệt chỉ cho phát tiếng sau một thao tác của người chơi. */
  unlock(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      const c = this.ctx;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 7;
      this.out = c.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(comp).connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume();
  }

  /** Chặn cùng một loại tiếng chồng lên nhau quá dày. */
  private ready(key: string, gap: number): boolean {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return false;
    const now = this.ctx.currentTime;
    if (now - (this.last.get(key) ?? -9) < gap) return false;
    this.last.set(key, now);
    return true;
  }

  private tone(shape: Shape, f0: number, f1: number, time: number, vol: number, delay = 0): void {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = shape;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + time);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + time);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + time + 0.02);
  }

  private hiss(type: BiquadFilterType, f0: number, f1: number, q: number, time: number, vol: number, delay = 0): void {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + time);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + time);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + time + 0.02);
  }

  cast(knives: number): void {
    if (!this.ready('cast', 0.05)) return;
    this.hiss('bandpass', 1500, 5200, 1.4, 0.16, 0.26 + knives * 0.006);
    this.hiss('highpass', 5200, 8800, 0.8, 0.11, 0.1, 0.02);
    this.tone('triangle', 1900 + Math.random() * 200, 900, 0.12, 0.045);
  }

  hit(crit: boolean): void {
    if (!this.ready('hit', 0.028)) return;
    this.hiss('bandpass', 2600 + Math.random() * 900, 900, 2.4, 0.07, 0.3);
    this.tone('square', 220 + Math.random() * 60, 90, 0.06, 0.07);
    if (crit) this.tone('triangle', 1400, 2500, 0.14, 0.13);
  }

  /** Tiếng xương vỡ: vài tiếng gõ khô liên tiếp. */
  kill(): void {
    if (!this.ready('kill', 0.045)) return;
    for (let i = 0; i < 3; i++) {
      const f = 520 + Math.random() * 900;
      this.tone('triangle', f, f * 0.55, 0.05, 0.16, i * 0.028 + Math.random() * 0.012);
    }
    this.hiss('lowpass', 1500, 280, 1, 0.16, 0.26);
  }

  hurt(): void {
    if (!this.ready('hurt', 0.1)) return;
    this.tone('sawtooth', 260, 70, 0.24, 0.2);
    this.hiss('lowpass', 900, 150, 1, 0.22, 0.4);
  }

  lose(): void {
    if (!this.ready('lose', 1)) return;
    [0, -3, -7, -12].forEach((n, i) => this.tone('triangle', 330 * 2 ** (n / 12), 326 * 2 ** (n / 12), 0.6, 0.16, i * 0.2));
  }
}
