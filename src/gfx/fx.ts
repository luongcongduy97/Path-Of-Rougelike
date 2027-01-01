import { SQUASH } from '../sim/world.ts';
import type { FxArt } from './art-fx.ts';
import type { Sprite } from './atlas.ts';
import { xf, type Batch, type Sink, type Xf } from './batch.ts';
import { clamp01, lerp, outBack, outCubic, smoothstep } from './ease.ts';

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Particle {
  s: Sprite;
  x: number;
  y: number;
  /** Độ cao so với mặt đất; chỉ hạt có trọng lực mới dùng. */
  h: number;
  vx: number;
  vy: number;
  vh: number;
  gravity: number;
  drag: number;
  age: number;
  life: number;
  size0: number;
  size1: number;
  rot: number;
  spin: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  glow: number;
  /** Kéo dài theo hướng bay. */
  streak: number;
  /** Tỉ lệ bề cao, nhỏ hơn 1 để vòng sóng nằm bẹp trên mặt đất. */
  flat: number;
}

/** Một mảnh xương văng ra: có trọng lực, nảy và lăn trên mặt đất. */
interface Debris {
  s: Sprite;
  a: number;
  b: number;
  c: number;
  d: number;
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  rot: number;
  spin: number;
  age: number;
  life: number;
}

interface Slash {
  angle: number;
  age: number;
  flip: number;
  size: number;
}

interface Num {
  text: string;
  /** Phần sát thương phép, viết nhỏ hơn bên cạnh; rỗng thì không có. */
  spell: string;
  x: number;
  y: number;
  vx: number;
  age: number;
  crit: boolean;
  /** Chỉ có sát thương phép: số chính viết màu xanh lam. */
  magic: boolean;
}

/** Bóng hình còn lại ở chỗ vừa dịch chuyển đi. */
interface Ghost {
  parts: { s: Sprite; m: Xf }[];
  age: number;
}

const MAX_PARTICLES = 1600;
const MAX_DEBRIS = 1100;
const SLASH_LIFE = 0.24;
const NUM_LIFE = 0.7;
const GHOST_LIFE = 0.42;

export class Fx {
  private readonly art: FxArt;
  private readonly particles: Particle[] = [];
  readonly debris: Debris[] = [];
  private readonly slashes: Slash[] = [];
  private readonly nums: Num[] = [];
  private readonly ghosts: Ghost[] = [];
  private readonly m = xf();

  constructor(art: FxArt) {
    this.art = art;
  }

  clear(): void {
    this.particles.length = this.debris.length = this.slashes.length = this.nums.length = this.ghosts.length = 0;
  }

  private add(s: Sprite, x: number, y: number, life: number, o: Partial<Particle>): void {
    if (this.particles.length >= MAX_PARTICLES) return;
    this.particles.push({
      s, x, y, life,
      h: 0, vx: 0, vy: 0, vh: 0, gravity: 0, drag: 0, age: 0, size0: 1, size1: 0, rot: 0, spin: 0,
      r: 1, g: 1, b: 1, alpha: 1, glow: 0, streak: 0, flat: 1,
      ...o,
    });
  }

  slash(angle: number, flip: number, size: number): void {
    this.slashes.push({ angle, age: 0, flip, size });
  }

  number(value: number, spell: number, x: number, y: number, crit: boolean): void {
    if (this.nums.length > 110) this.nums.shift();
    this.nums.push({ text: String(value || spell), spell: value && spell ? String(spell) : '', magic: !value, x: x + rnd(-7, 7), y, vx: rnd(-14, 14), age: 0, crit });
  }

  /** Giữ lại tư thế hiện tại thành một bóng băng tan dần. */
  ghost(collect: (sink: Sink) => void): void {
    const parts: Ghost['parts'] = [];
    collect({ draw: (s, m) => parts.push({ s, m: { ...m } }) });
    this.ghosts.push({ parts, age: 0 });
  }

  /** Vệt sáng rút từ chỗ đi về chỗ đến. */
  dash(x: number, y: number, angle: number, length: number): void {
    const size = length / 100;
    this.add(this.art.trail, x, y, 0.34, { rot: angle, size0: size, size1: size * 0.1, flat: 3.4 / size, r: 0.35, g: 0.85, b: 1, glow: 1 });
    this.add(this.art.trail, x, y, 0.26, { rot: angle, size0: size, size1: size * 0.1, flat: 1.2 / size, r: 0.9, g: 1, b: 1, glow: 1 });
  }

  /** Mảnh băng và hơi lạnh bung ra khắp một vùng băng. */
  frost(x: number, y: number, r: number): void {
    this.flare(x, y - 10, r / 20, 0.3, [0.3, 0.62, 0.72]);
    this.dust(x, y, 9, r * 2.6, r / 60, [0.72, 0.92, 1]);
    for (let i = 0; i < 16; i++) {
      const a = rnd(0, TAU);
      const v = rnd(0.9, 2.9) * r;
      this.add(this.art.spark, x, y - 8, rnd(0.25, 0.5), {
        vx: Math.cos(a) * v, vy: (Math.sin(a) * v) / SQUASH - 20, drag: 4.5, rot: a, streak: 1, size0: rnd(0.6, 1.15), size1: 0, r: 0.72, g: 0.96, b: 1, glow: 1,
      });
    }
  }

  impact(x: number, y: number, angle: number, crit: boolean): void {
    const { glow, spark } = this.art;
    this.add(glow, x, y, 0.16, { size0: crit ? 1.7 : 1.15, size1: 0.3, r: 0.6, g: 0.95, b: 1, glow: 1 });
    // Chí mạng: tia chéo màu vàng, cùng màu với số sát thương chí mạng
    if (crit) for (const a of [angle + 0.75, angle - 0.75]) this.add(spark, x, y, 0.22, { rot: a, size0: 3, size1: 0.3, r: 1, g: 0.82, b: 0.32, glow: 1 });
    const n = crit ? 11 : 6;
    for (let i = 0; i < n; i++) {
      const a = angle + rnd(-0.75, 0.75);
      const v = rnd(180, crit ? 620 : 440);
      this.add(spark, x, y, rnd(0.16, 0.34), {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 7, rot: a, streak: 1,
        size0: rnd(0.6, 1.1), size1: 0, r: 0.75, g: 0.98, b: 1, glow: 1,
      });
    }
  }

  dust(x: number, y: number, n: number, speed: number, size: number, tone: [number, number, number] = [0.72, 0.74, 0.66]): void {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      const v = rnd(0.25, 1) * speed;
      this.add(this.art.puff, x, y, rnd(0.45, 0.85), {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 12, drag: 4.5, rot: rnd(0, TAU), spin: rnd(-1.5, 1.5),
        size0: size * 0.5, size1: size * rnd(1.1, 1.7), r: tone[0], g: tone[1], b: tone[2], alpha: 0.5,
      });
    }
  }

  clods(x: number, y: number, n: number, power: number): void {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      const v = rnd(20, 90) * power;
      this.add(this.art.clod, x + rnd(-8, 8), y + rnd(-3, 3), rnd(0.5, 0.9), {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55, vh: rnd(90, 240) * power, gravity: 720,
        rot: rnd(0, TAU), spin: rnd(-9, 9), size0: rnd(0.45, 1.05), size1: 0.25,
      });
    }
  }

  /** Biến tư thế cuối cùng của con quái thành các mảnh xương bay theo hướng dao. */
  shatter(parts: (sink: Sink) => void, groundY: number, angle: number, power: number, life: number): void {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    parts({
      draw: (s: Sprite, m: Xf) => {
        if (this.debris.length >= MAX_DEBRIS) this.debris.shift();
        const cx = s.w / 2 - s.px;
        const cy = s.h / 2 - s.py;
        const x = m.a * cx + m.c * cy + m.x;
        const y = m.b * cx + m.d * cy + m.y;
        const v = rnd(0.35, 1.25) * power;
        const h = Math.max(1, groundY - y);
        this.debris.push({
          s, a: m.a, b: m.b, c: m.c, d: m.d,
          x, y: groundY + rnd(-5, 5), h,
          vx: dx * v + rnd(-0.4, 0.4) * power, vy: dy * v * 0.7 + rnd(-0.25, 0.25) * power,
          vh: rnd(0.25, 0.95) * power + h * 0.8,
          rot: 0, spin: rnd(-13, 13), age: 0, life: life * rnd(0.75, 1.2),
        });
      },
    });
  }

  killBurst(x: number, y: number, h: number, angle: number, scale: number): void {
    this.dust(x, y - h * 0.5, 4, 90 * scale, 0.9 * scale, [0.9, 0.87, 0.76]);
    // Chớp hình sao tại điểm vỡ
    this.add(this.art.glow, x, y - h, 0.2, { size0: 1.5 * scale, size1: 0.2, r: 0.75, g: 0.95, b: 1, glow: 1 });
    for (const a of [angle, angle + Math.PI / 2])
      this.add(this.art.spark, x, y - h, 0.18, { rot: a, size0: 2.6 * scale, size1: 0.2, r: 0.9, g: 1, b: 1, glow: 1 });
    for (let i = 0; i < 5; i++) {
      const a = angle + rnd(-1, 1);
      const v = rnd(90, 300) * scale;
      this.add(this.art.chip, x, y, rnd(0.45, 0.9), {
        h, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vh: rnd(60, 260), gravity: 760,
        rot: rnd(0, TAU), spin: rnd(-16, 16), size0: rnd(0.6, 1.1) * scale, size1: 0.3,
      });
    }
  }

  shock(x: number, y: number, size: number, life: number, color: [number, number, number], flat = 1): void {
    this.add(this.art.ring, x, y, life, { flat, size0: size * 0.12, size1: size, r: color[0], g: color[1], b: color[2], glow: 1 });
  }

  flare(x: number, y: number, size: number, life: number, color: [number, number, number]): void {
    this.add(this.art.glow, x, y, life, { size0: size, size1: size * 0.2, r: color[0], g: color[1], b: color[2], glow: 1 });
  }

  levelUp(x: number, y: number): void {
    this.shock(x, y, 6.6, 0.6, [0.65, 1, 0.45], 0.7);
    this.shock(x, y, 4.2, 0.42, [0.95, 1, 0.75], 0.7);
    this.flare(x, y - 20, 5, 0.5, [0.55, 0.9, 0.35]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const r = rnd(14, 46);
      this.add(this.art.beam, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, rnd(0.45, 0.9), {
        vy: -rnd(20, 90), size0: rnd(0.4, 1), size1: 0.15, r: 0.7, g: 1, b: 0.5, glow: 1, alpha: 0.75,
      });
    }
    for (let i = 0; i < 26; i++) {
      const a = rnd(0, TAU);
      const v = rnd(120, 460);
      this.add(this.art.spark, x, y - 24, rnd(0.35, 0.8), {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, rot: a, streak: 1, size0: rnd(0.6, 1.2), size1: 0, r: 0.85, g: 1, b: 0.6, glow: 1,
      });
    }
  }

  gemPop(x: number, y: number): void {
    this.add(this.art.glow, x, y, 0.2, { size0: 0.75, size1: 0.1, r: 0.7, g: 1, b: 0.4, glow: 1 });
    for (let i = 0; i < 2; i++) {
      const a = rnd(0, TAU);
      this.add(this.art.spark, x, y, 0.24, { vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, drag: 5, rot: a, streak: 1, size0: 0.55, size1: 0, r: 0.85, g: 1, b: 0.6, glow: 1 });
    }
  }

  knifeFade(x: number, y: number, angle: number): void {
    for (let i = 0; i < 3; i++) {
      const a = angle + rnd(-0.5, 0.5);
      const v = rnd(60, 200);
      this.add(this.art.spark, x, y, rnd(0.18, 0.32), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 5, rot: a, streak: 1, size0: 0.6, size1: 0, r: 0.5, g: 0.9, b: 1, glow: 1 });
    }
  }

  /** Tia sáng toả đều quanh một điểm. */
  burst(x: number, y: number, n: number, speed: number, color: [number, number, number]): void {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      const v = rnd(0.35, 1) * speed;
      this.add(this.art.spark, x, y, rnd(0.25, 0.6), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 5, rot: a, streak: 1, size0: rnd(0.5, 1), size1: 0, r: color[0], g: color[1], b: color[2], glow: 1 });
    }
  }

  /** Khối băng vỡ: mảnh băng văng ra, nảy trên đất rồi tan. */
  iceBreak(x: number, y: number, h: number, n: number, power: number): void {
    this.add(this.art.glow, x, y - h * 0.5, 0.22, { size0: 1.5 * power, size1: 0.3, r: 0.6, g: 0.92, b: 1, glow: 1 });
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      const v = rnd(50, 200) * power;
      this.add(this.art.shard, x + rnd(-10, 10), y + rnd(-4, 4), rnd(0.45, 0.85), {
        h: rnd(0.15, 1) * h, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vh: rnd(40, 230) * power, gravity: 780,
        rot: rnd(0, TAU), spin: rnd(-14, 14), size0: rnd(0.18, 0.44) * power, size1: 0.08,
      });
    }
  }

  /** Bông tuyết lả tả rơi khỏi quái đang bị lạnh. */
  flake(x: number, y: number, size: number): void {
    this.add(this.art.flake, x, y, rnd(0.6, 1.1), {
      vx: rnd(-10, 10), vy: rnd(14, 34), rot: rnd(0, TAU), spin: rnd(-2.5, 2.5), size0: size * rnd(0.6, 1), size1: size * 0.25, r: 0.8, g: 0.97, b: 1,
    });
  }

  ember(x: number, y: number, color: [number, number, number]): void {
    this.add(this.art.disc, x, y, rnd(0.6, 1.3), {
      vx: rnd(-18, 18), vy: -rnd(24, 80), size0: rnd(0.12, 0.3), size1: 0, r: color[0], g: color[1], b: color[2], glow: 1,
    });
  }

  update(dt: number): void {
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.age += dt;
      if (p.age >= p.life) {
        ps[i] = ps[ps.length - 1];
        ps.pop();
        continue;
      }
      if (p.drag) {
        const f = Math.exp(-p.drag * dt);
        p.vx *= f;
        p.vy *= f;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (p.gravity) {
        p.vh -= p.gravity * dt;
        p.h += p.vh * dt;
        if (p.h < 0) {
          p.h = 0;
          p.vh *= -0.35;
          p.vx *= 0.55;
          p.vy *= 0.55;
          p.spin *= 0.4;
        }
      }
    }
    const ds = this.debris;
    for (let i = ds.length - 1; i >= 0; i--) {
      const p = ds[i];
      p.age += dt;
      if (p.age >= p.life) {
        ds[i] = ds[ds.length - 1];
        ds.pop();
        continue;
      }
      p.vh -= 880 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.h += p.vh * dt;
      p.rot += p.spin * dt;
      if (p.h <= 0) {
        p.h = 0;
        p.vh = p.vh < -60 ? p.vh * -0.42 : 0;
        const f = p.vh === 0 ? Math.exp(-dt * 9) : 0.62;
        p.vx *= f;
        p.vy *= f;
        p.spin *= f;
      }
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) if ((this.slashes[i].age += dt) > SLASH_LIFE) this.slashes.splice(i, 1);
    for (let i = this.ghosts.length - 1; i >= 0; i--) if ((this.ghosts[i].age += dt) > GHOST_LIFE) this.ghosts.splice(i, 1);
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.x += n.vx * dt;
      if ((n.age += dt) > NUM_LIFE) this.nums.splice(i, 1);
    }
  }

  drawDebris(b: Batch, p: Debris): void {
    const cos = Math.cos(p.rot);
    const sin = Math.sin(p.rot);
    const m = this.m;
    m.a = p.a * cos - p.b * sin;
    m.b = p.a * sin + p.b * cos;
    m.c = p.c * cos - p.d * sin;
    m.d = p.c * sin + p.d * cos;
    const cx = p.s.w / 2 - p.s.px;
    const cy = p.s.h / 2 - p.s.py;
    m.x = p.x - m.a * cx - m.c * cy;
    m.y = p.y - p.h - m.b * cx - m.d * cy;
    // Trắng loé lúc vỡ rồi tan dần
    b.flash = 1 - smoothstep(0, 0.12, p.age);
    b.alpha = 1 - smoothstep(p.life - 0.4, p.life, p.age);
    b.draw(p.s, m);
    b.flash = 0;
    b.alpha = 1;
  }

  drawGhosts(b: Batch): void {
    for (const g of this.ghosts) {
      const a = (1 - g.age / GHOST_LIFE) ** 1.5;
      b.flash = 0.35;
      b.glow = 0.55;
      b.tint(0.3, 0.8, 1, a * 0.85);
      for (const q of g.parts) b.draw(q.s, q.m);
    }
    b.reset();
  }

  /** Vệt vuốt cong quét theo tay, gắn với vị trí nhân vật. */
  drawSlashes(b: Batch, x: number, y: number): void {
    b.glow = 1;
    for (const s of this.slashes) {
      const t = s.age / SLASH_LIFE;
      const k = outCubic(t);
      const a = (1 - t) ** 1.6;
      const rot = s.angle + s.flip * lerp(-1.05, 0.35, k);
      const size = s.size * lerp(0.75, 1.3, k);
      b.tint(0.35, 0.85, 1, a * 0.75);
      b.put(this.art.slash, x, y, rot, size * 1.08, size * s.flip * 1.08);
      b.tint(0.95, 1, 1, a);
      b.put(this.art.slash, x, y, rot, size, size * s.flip * 0.92);
    }
    b.reset();
  }

  drawParticles(b: Batch): void {
    for (const p of this.particles) {
      const t = p.age / p.life;
      const size = lerp(p.size0, p.size1, p.glow ? outCubic(t) : t);
      b.tint(p.r, p.g, p.b, p.alpha * (1 - t * t));
      b.glow = p.glow;
      const stretch = p.streak ? 0.45 + Math.min(1.6, Math.hypot(p.vx, p.vy) / 260) : 1;
      b.put(p.s, p.x, p.y - p.h, p.rot, size * stretch, size * p.flat);
    }
    b.reset();
  }

  drawNumbers(b: Batch): void {
    for (const n of this.nums) {
      const t = n.age / NUM_LIFE;
      const pop = outBack(clamp01(n.age / 0.16));
      const s = (n.crit ? 1.02 : 0.62) * pop * (1 - smoothstep(0.7, 1, t) * 0.3);
      const y = n.y - outCubic(t) * (n.crit ? 44 : 30);
      const a = 1 - smoothstep(0.62, 1, t);
      if (n.crit) b.tint(1, 0.86, 0.32, a);
      else if (n.magic) b.tint(0.52, 0.7, 1, a);
      else b.tint(1, 1, 1, a);
      const step = 12.2 * s;
      const small = s * 0.8;
      const wide = n.spell ? n.spell.length * 12.2 * small + 3 * s : 0;
      const x0 = n.x - ((n.text.length - 1) * step + wide) / 2;
      for (let i = 0; i < n.text.length; i++) b.put(this.art.digits[n.text.charCodeAt(i) - 48], x0 + i * step, y, n.crit ? -0.06 : 0, s);
      if (!n.spell) continue;
      b.tint(0.52, 0.7, 1, a);
      const x1 = x0 + (n.text.length - 0.5) * step + 3 * s + 6.1 * small;
      for (let i = 0; i < n.spell.length; i++) b.put(this.art.digits[n.spell.charCodeAt(i) - 48], x1 + i * 12.2 * small, y + 2.5 * s, 0, small);
    }
    b.reset();
  }
}
