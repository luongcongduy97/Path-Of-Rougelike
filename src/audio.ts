// Âm thanh tổng hợp bằng WebAudio, không cần tải tệp nào.

type Shape = OscillatorType;

export class Sfx {
  on = true;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private readonly last = new Map<string, number>();
  private gemStep = 0;
  private gemAt = 0;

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

  /** Dịch chuyển băng: tiếng rít hụt hơi, tiếng nổ trầm rồi chuỗi leng keng của băng vỡ. */
  blink(): void {
    if (!this.ready('blink', 0.1)) return;
    this.hiss('bandpass', 5200, 700, 1.1, 0.26, 0.42);
    this.tone('sine', 190, 52, 0.26, 0.34, 0.03);
    for (let i = 0; i < 5; i++) {
      const f = 1900 + Math.random() * 2300;
      this.tone('sine', f, f * 0.94, 0.16, 0.055, 0.04 + i * 0.035 + Math.random() * 0.015);
    }
  }

  /** Đóng băng: tiếng băng kết lại, vút lên rồi chặn đứng. */
  freeze(): void {
    if (!this.ready('freeze', 0.12)) return;
    this.hiss('highpass', 2600, 8200, 1.4, 0.2, 0.26);
    this.tone('triangle', 1250, 2700, 0.11, 0.11);
    this.tone('sine', 3100, 3050, 0.3, 0.05, 0.08);
  }

  /** Khối băng vỡ: loạt tiếng leng keng cao, rơi dần. */
  shatter(): void {
    if (!this.ready('shatter', 0.07)) return;
    this.hiss('highpass', 6400, 3000, 1, 0.14, 0.24);
    for (let i = 0; i < 4; i++) {
      const f = 1700 + Math.random() * 2600;
      this.tone('triangle', f, f * 0.82, 0.07, 0.07, i * 0.022 + Math.random() * 0.012);
    }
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

  /** Nhặt liên tiếp thì cao độ leo dần theo thang ngũ cung. */
  gem(): void {
    if (!this.ready('gem', 0.04)) return;
    const now = this.ctx!.currentTime;
    this.gemStep = now - this.gemAt < 0.5 ? Math.min(this.gemStep + 1, 15) : 0;
    this.gemAt = now;
    const n = [0, 2, 4, 7, 9][this.gemStep % 5] + 12 * Math.floor(this.gemStep / 5);
    this.tone('sine', 660 * 2 ** (n / 12), 670 * 2 ** (n / 12), 0.12, 0.1);
  }

  level(): void {
    if (!this.ready('level', 0.1)) return;
    [0, 4, 7, 12, 16].forEach((n, i) => {
      const f = 440 * 2 ** (n / 12);
      this.tone('triangle', f, f, 0.42, 0.15, i * 0.062);
      this.tone('sine', f * 2, f * 2, 0.3, 0.05, i * 0.062);
    });
    this.hiss('highpass', 2000, 9000, 0.7, 0.5, 0.09);
  }

  /** Chốt thẻ nâng cấp. Thẻ độc nhất ngân dài và dày hơn. */
  pick(rare: boolean): void {
    if (!this.ready('pick', 0.1)) return;
    this.tone('sine', 180, 90, 0.18, 0.35);
    (rare ? [0, 5, 7, 12, 17, 19, 24] : [7, 12]).forEach((n, i) => this.tone('triangle', 392 * 2 ** (n / 12), 392 * 2 ** (n / 12), rare ? 0.7 : 0.26, 0.13, i * 0.05));
    if (rare) this.hiss('bandpass', 900, 7000, 1.2, 0.8, 0.3);
  }

  /** Cường độ của Pinpoint: tích thì cao dần, mất thì trầm xuống. */
  intensity(stacks: number, gained: boolean): void {
    if (!this.ready('intensity', 0.05)) return;
    const f = 523 * 2 ** ((stacks * 5) / 12);
    if (gained) this.tone('triangle', f, f * 1.02, 0.22, 0.11, 0.04);
    else this.tone('sine', f, f * 0.7, 0.16, 0.08);
  }

  /** Quá tải: tiếng điện nổ lách tách, càng nhiều tầng càng cao; hết giờ thì xì nhẹ. */
  overload(stacks: number, gained: boolean): void {
    if (!this.ready('overload', 0.08)) return;
    if (!gained) return this.hiss('bandpass', 2400, 500, 1.4, 0.35, 0.12);
    const f = 440 * 2 ** ((stacks * 4) / 12);
    this.tone('sawtooth', f * 3, f, 0.16, 0.07);
    this.tone('triangle', f * 2, f * 2, 0.4, 0.13, 0.05);
    for (let i = 0; i < 3; i++) this.hiss('highpass', 5200, 3200, 2, 0.04, 0.22, i * 0.055 + Math.random() * 0.02);
  }

  /** Cảm hứng: tiếng chuông trong, mỗi tầng cao hơn một bậc; hết giờ thì tắt dần. */
  inspire(charges: number, gained: boolean): void {
    if (!this.ready('inspire', 0.08)) return;
    if (!gained) return this.tone('sine', 880, 520, 0.4, 0.07);
    const f = 587 * 2 ** ([0, 2, 4, 7, 9][charges - 1] / 12);
    this.tone('sine', f, f, 0.6, 0.14);
    this.tone('sine', f * 3, f * 3, 0.35, 0.04, 0.02);
    this.tone('triangle', f * 1.5, f * 1.5, 0.45, 0.07, 0.08);
  }

  hurt(): void {
    if (!this.ready('hurt', 0.1)) return;
    this.tone('sawtooth', 260, 70, 0.24, 0.2);
    this.hiss('lowpass', 900, 150, 1, 0.22, 0.4);
  }

  shoot(boss: boolean): void {
    if (!this.ready('shoot', 0.09)) return;
    this.tone('sine', boss ? 420 : 560, boss ? 110 : 190, 0.2, boss ? 0.15 : 0.09);
  }

  rumble(): void {
    if (!this.ready('rumble', 0.5)) return;
    this.hiss('lowpass', 120, 420, 1, 2.2, 0.75);
    this.tone('sine', 42, 64, 2.2, 0.4);
  }

  roar(): void {
    if (!this.ready('roar', 0.3)) return;
    this.tone('sawtooth', 150, 48, 1.1, 0.24);
    this.tone('sawtooth', 157, 44, 1.2, 0.2);
    this.hiss('bandpass', 700, 220, 1.2, 1.1, 0.6);
  }

  slam(): void {
    if (!this.ready('slam', 0.1)) return;
    this.tone('sine', 150, 32, 0.55, 0.75);
    this.hiss('lowpass', 2400, 90, 0.8, 0.5, 0.8);
  }

  bossDeath(): void {
    if (!this.ready('bossDeath', 1)) return;
    this.roar();
    this.slam();
    for (let i = 0; i < 16; i++) {
      const f = 300 + Math.random() * 800;
      this.tone('triangle', f, f * 0.5, 0.07, 0.16, 0.15 + i * 0.055 + Math.random() * 0.03);
    }
  }

  lose(): void {
    if (!this.ready('lose', 1)) return;
    [0, -3, -7, -12].forEach((n, i) => this.tone('triangle', 330 * 2 ** (n / 12), 326 * 2 ** (n / 12), 0.6, 0.16, i * 0.2));
  }
}
