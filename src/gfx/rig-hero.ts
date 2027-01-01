import { PLAYER, SKILL } from '../config.ts';
import type { Game } from '../sim/game.ts';
import type { FxArt } from './art-fx.ts';
import type { HeroArt } from './art-hero.ts';
import type { Sprite } from './atlas.ts';
import { joint, xf, type Batch, type Sink, type Xf } from './batch.ts';
import { approach, clamp01, lerp, outCubic, smoothstep, turnWidth } from './ease.ts';

export const HERO_SCALE = 0.74;
/** Độ cao ngực: nơi dao bay ra và là tâm né đạn. */
export const HERO_CHEST = 26;

const THIGH = 18;
const SHIN = 19.4;

/** Dây vật lý Verlet: tóc và dải lụa tự đung đưa theo chuyển động thật. */
class Chain {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  private readonly px: Float32Array;
  private readonly py: Float32Array;
  private readonly seg: number;

  constructor(n: number, seg: number) {
    this.n = n;
    this.seg = seg;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
  }

  reset(ax: number, ay: number): void {
    for (let i = 0; i < this.n; i++) {
      this.x[i] = this.px[i] = ax;
      this.y[i] = this.py[i] = ay + i * this.seg;
    }
  }

  /** Dời cả dây theo cú dịch chuyển, để tóc không bị kéo dài qua màn hình. */
  shift(dx: number, dy: number): void {
    for (let i = 0; i < this.n; i++) {
      this.x[i] += dx;
      this.px[i] += dx;
      this.y[i] += dy;
      this.py[i] += dy;
    }
  }

  update(ax: number, ay: number, dt: number, gravity: number, wind: (i: number) => number): void {
    const { x, y, px, py, n, seg } = this;
    if (Math.hypot(ax - x[0], ay - y[0]) > 200) this.reset(ax, ay);
    const steps = Math.max(1, Math.round(dt * 120));
    const h = dt / steps;
    const damp = Math.exp(-h * 5.5);
    const fromX = x[0];
    const fromY = y[0];
    for (let s = 1; s <= steps; s++) {
      x[0] = px[0] = lerp(fromX, ax, s / steps);
      y[0] = py[0] = lerp(fromY, ay, s / steps);
      for (let i = 1; i < n; i++) {
        const vx = (x[i] - px[i]) * damp;
        const vy = (y[i] - py[i]) * damp;
        px[i] = x[i];
        py[i] = y[i];
        x[i] += vx + wind(i) * h * h;
        y[i] += vy + gravity * h * h;
      }
      for (let k = 0; k < 4; k++)
        for (let i = 1; i < n; i++) {
          const dx = x[i] - x[i - 1];
          const dy = y[i] - y[i - 1];
          const d = Math.hypot(dx, dy) || 1e-3;
          const e = (d - seg) / d;
          const w = i === 1 ? 0 : 0.35;
          x[i - 1] += dx * e * w;
          y[i - 1] += dy * e * w;
          x[i] -= dx * e * (1 - w);
          y[i] -= dy * e * (1 - w);
        }
    }
  }

  /** Vẽ dải liền mạch bằng các chấm tròn chồng nhau dọc đường cong Catmull-Rom. */
  draw(b: Batch, disc: Sprite, radius: (t: number) => number, grow: number, dx: number, dy: number, per: number): void {
    const { x, y, n } = this;
    const total = (n - 1) * per;
    for (let k = 0; k <= total; k++) {
      const f = k / per;
      const i = Math.min(n - 2, Math.floor(f));
      const t = f - i;
      const i0 = Math.max(0, i - 1);
      const i3 = Math.min(n - 1, i + 2);
      const t2 = t * t;
      const t3 = t2 * t;
      const c0 = -0.5 * t3 + t2 - 0.5 * t;
      const c1 = 1.5 * t3 - 2.5 * t2 + 1;
      const c2 = -1.5 * t3 + 2 * t2 + 0.5 * t;
      const c3 = 0.5 * t3 - 0.5 * t2;
      const qx = x[i0] * c0 + x[i] * c1 + x[i + 1] * c2 + x[i3] * c3;
      const qy = y[i0] * c0 + y[i] * c1 + y[i + 1] * c2 + y[i3] * c3;
      const r = radius(k / total) + grow;
      b.put(disc, qx + dx * r, qy + dy * r, 0, (r * (dx || dy ? 0.5 : 1)) / 8);
    }
  }
}

interface Part {
  s: Sprite;
  m: Xf;
}

export class HeroRig {
  private readonly art: HeroArt;
  private readonly fx: FxArt;
  private readonly root = xf();
  private readonly pelvis = xf();
  private readonly torso = xf();
  private readonly head = xf();
  private readonly bangs = xf();
  private readonly eyes = xf();
  private readonly skirt = xf();
  private readonly legN = [xf(), xf()];
  private readonly legF = [xf(), xf()];
  private readonly armN = [xf(), xf()];
  private readonly armF = [xf(), xf()];
  private readonly far: Part[];
  private readonly body: Part[];
  private readonly near: Part[];

  private readonly hair = new Chain(11, 5.7);
  private readonly sash = [new Chain(8, 4.6), new Chain(7, 4.2)];

  private face = 1;
  private turn = 1;
  private run = 0;
  private phase = 0;
  private lean = 0;
  /** Số giây giữa hai lượt tung chiêu, sau khi tính nâng cấp. */
  private interval = SKILL.interval;
  private pitch = 0;
  /** Góc tay đã làm mượt: [vai gần, khuỷu gần, vai xa, khuỷu xa]. */
  private readonly arms = [0, 0.5, 0.4, 0.7];
  private blink = 2;
  private fallen = 0;
  private t = 0;
  private ready = false;

  constructor(art: HeroArt, fx: FxArt) {
    this.art = art;
    this.fx = fx;
    this.far = [
      { s: art.claw, m: this.armF[1] },
      { s: art.arm, m: this.armF[0] },
      { s: art.shin, m: this.legF[1] },
      { s: art.thigh, m: this.legF[0] },
    ];
    this.body = [
      { s: art.shin, m: this.legN[1] },
      { s: art.thigh, m: this.legN[0] },
      { s: art.skirt, m: this.skirt },
      { s: art.torso, m: this.torso },
      { s: art.head, m: this.head },
      { s: art.bangs, m: this.bangs },
    ];
    this.near = [
      { s: art.claw, m: this.armN[1] },
      { s: art.arm, m: this.armN[0] },
    ];
  }

  update(g: Game, dt: number): void {
    const p = g.player;
    this.t += dt;
    const t = this.t;
    this.interval = g.stats.interval;
    const speed = Math.hypot(p.vx, p.vy);
    const amount = clamp01(speed / PLAYER.speed);
    this.run += (amount - this.run) * approach(14, dt);

    // Luôn quay mặt về kẻ địch đang ngắm, nên khi rút lui thì chân chạy lùi
    if (p.hasTarget && !p.dead) {
      if (Math.abs(Math.cos(p.aim)) > 0.22) this.face = Math.cos(p.aim) > 0 ? 1 : -1;
    } else if (Math.abs(p.vx) > 25) this.face = p.vx > 0 ? 1 : -1;
    this.turn += (this.face - this.turn) * approach(26, dt);
    const forward = p.vx * this.face;
    const dirSign = forward < -20 ? -1 : 1;
    this.phase += dt * dirSign * speed * 0.068;
    this.lean += ((forward / PLAYER.speed) * 0.34 - this.lean) * approach(10, dt);
    this.fallen += ((p.dead ? 1 : 0) - this.fallen) * approach(5, dt);
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = 1.6 + Math.random() * 3.2;

    const run = this.run;
    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);
    const breathe = Math.sin(t * 2.3);
    const fall = this.fallen;

    // Chân: chạy sải dài, đứng thì hơi khuỵu một bên
    const thighN = lerp(0.1, s * 0.95 + 0.12, run);
    const thighF = lerp(-0.14, -s * 0.95 + 0.12, run);
    const kneeN = lerp(0.16 + breathe * 0.02, 0.2 + smoothstep(-0.35, 1, c) * 1.45, run) + fall * 0.9;
    const kneeF = lerp(0.1 + breathe * 0.02, 0.2 + smoothstep(-0.35, 1, -c) * 1.45, run) + fall * 0.5;
    const footN = Math.cos(thighN) * THIGH + Math.cos(thighN - kneeN) * SHIN;
    const footF = Math.cos(thighF) * THIGH + Math.cos(thighF - kneeF) * SHIN;
    const hop = Math.abs(c) ** 2 * 3.4 * run;

    // Đòn chém: lấy đà trước khi ra chiêu, bung ra đúng lúc dao bay, rồi hạ tay
    // Tung chiêu nhanh hơn thì cả nhịp chém co lại theo, để hai nhát không giẫm lên nhau
    const pace = this.interval / SKILL.interval;
    const pre = p.hasTarget && !p.dead ? smoothstep(0.25 * pace, 0, p.cooldown) : 0;
    const k = clamp01(p.sinceCast / (0.2 * pace));
    const post = 1 - smoothstep(0.17 * pace, 0.35 * pace, p.sinceCast);
    const w = Math.max(pre, post);
    const cut = post > pre ? outCubic(k) : 0;
    const lead = (p.casts + (pre > post ? 1 : 0)) % 2 === 0;
    // Giữ nguyên hướng trong lúc chém; giữa hai nhát mới xoay dần sang mục tiêu khác
    if (post < 0.5) this.pitch += (Math.asin(Math.sin(p.aim)) * 0.55 - this.pitch) * approach(18, dt);
    const pitch = this.pitch;

    const restN = lerp(0.12 + breathe * 0.04, -0.7 - s * 0.3, run);
    const restF = lerp(0.42 - breathe * 0.04, -0.6 + s * 0.3, run);
    const high = lerp(2.5, 0.35, cut) - pitch;
    const low = lerp(-0.75, 1.95, cut) - pitch;
    const armN = lerp(restN, lead ? high : low, w);
    const armF = lerp(restF, lead ? low : high, w);
    const elbowN = lerp(lerp(0.5, 0.35, run), lerp(1.1, 0.12, cut), w);
    const elbowF = lerp(lerp(0.7, 0.4, run), lerp(1.1, 0.12, cut), w);
    const twist = (lead ? 1 : -1) * lerp(-0.14, 0.2, cut) * w;
    const lunge = lerp(-0.08, 0.16, cut) * w;

    // Gốc: lật mặt, nén giãn theo nhịp chạy, ngã xuống khi gục
    const R = this.root;
    const flip = turnWidth(this.turn);
    const squash = 1 + (Math.abs(s) - 0.5) * 0.035 * run + breathe * 0.006;
    const rot = -1.42 * fall;
    // Vừa dịch chuyển tới thì người vươn cao rồi co lại dần
    const arrive = Math.exp(-p.sinceBlink * 13);
    const S = HERO_SCALE * (1 - arrive * 0.16);
    const tall = HERO_SCALE * (1 + arrive * 0.24);
    R.a = Math.cos(rot) * S * flip;
    R.b = Math.sin(rot) * S;
    R.c = -Math.sin(rot) * tall * flip;
    R.d = Math.cos(rot) * tall;
    R.x = p.x + fall * 14 * this.face;
    R.y = p.y - fall * 3;

    joint(this.pelvis, R, R, 0, -Math.max(footN, footF) - hop, this.lean * 0.4 + twist * 0.3, 1 / squash, squash);
    joint(this.torso, R, this.pelvis, 0, 0.5, this.lean + lunge + breathe * 0.012, 1 / squash, squash);
    joint(this.head, R, this.torso, 0.8, -23.5, this.lean * 0.35 - lunge * 0.5 + Math.sin(this.phase * 2) * 0.035 * run + breathe * 0.012);
    Object.assign(this.bangs, this.head);
    const lid = this.blink < 0 ? Math.abs(1 + this.blink / 0.08) : 1;
    joint(this.eyes, R, this.head, 5.6, -13.4, this.lean * 0.35 - lunge * 0.5, 1, Math.max(0.08, lid * (1 - fall * 0.95)));
    joint(this.skirt, R, this.pelvis, 0, 0, this.lean * 0.3 - s * 0.06 * run, 1 + run * 0.06, 1);
    const leg = (m: Xf[], x: number, th: number, kn: number) => {
      joint(m[0], R, this.pelvis, x, 3, -th);
      joint(m[1], R, m[0], 0, THIGH - 1, -(th - kn));
    };
    leg(this.legN, -2.8, thighN, kneeN);
    leg(this.legF, 3.4, thighF, kneeF);
    const arm = (m: Xf[], x: number, a: number, e: number) => {
      joint(m[0], R, this.torso, x, -21, -a);
      joint(m[1], R, m[0], 0, 11.6, -(a + e));
    };
    // Có trần tốc độ xoay: mục tiêu biến mất giữa chừng thì tay vẫn lướt về chứ không nhảy
    const soft = approach(48, dt);
    const limit = 30 * dt;
    const A = this.arms;
    [armN, elbowN, armF, elbowF].forEach((v, i) => (A[i] += Math.min(limit, Math.max(-limit, (v - A[i]) * soft))));
    arm(this.armN, -6 + twist * 9, A[0], A[1]);
    arm(this.armF, 8 + twist * 9, A[2], A[3]);

    // Tóc và dải lụa
    const H = this.head;
    const hx = H.a * -12.4 + H.c * -31 + H.x;
    const hy = H.b * -12.4 + H.d * -31 + H.y;
    const V = this.pelvis;
    const sx = V.a * -6.5 + V.x;
    const sy = V.b * -6.5 + V.y;
    if (!this.ready) {
      this.ready = true;
      this.hair.reset(hx, hy);
      for (const q of this.sash) q.reset(sx, sy);
    }
    const back = -this.face;
    this.hair.update(hx, hy, dt, 620, (i) => back * (190 - i * 6) + Math.sin(t * 2.6 - i * 0.55) * 150 + Math.sin(t * 1.1) * 60);
    this.sash[0].update(sx, sy, dt, 520, (i) => back * 210 + Math.sin(t * 3.4 - i * 0.7) * 170);
    this.sash[1].update(sx, sy + 1.5, dt, 560, (i) => back * 90 + Math.sin(t * 3 - i * 0.8 + 1.3) * 150);
  }

  draw(b: Batch, g: Game): void {
    const p = g.player;
    const blinkA = p.invulnerable > 0 && !p.dead ? 0.72 + 0.28 * Math.cos(p.invulnerable * 34) : 1;
    const flash = p.dead ? 0 : Math.max(smoothstep(PLAYER.invulnerable - 0.14, PLAYER.invulnerable, p.invulnerable), 1 - smoothstep(0, 0.2, p.sinceBlink));
    const group = (parts: Part[], shade: number) => {
      b.tint(1, 1, 1, blinkA);
      b.flash = 0;
      for (const q of parts) b.draw(q.s.outline!, q.m);
      b.tint(shade, shade, shade * 1.04, blinkA);
      b.flash = flash;
      for (const q of parts) b.draw(q.s, q.m);
    };

    group(this.far, 0.74);

    const disc = this.fx.disc;
    b.flash = 0;
    const sashR = (u: number) => 2.6 * (1 - u ** 3 * 0.8);
    b.tint(0.08, 0.06, 0.09, blinkA);
    for (const q of this.sash) q.draw(b, disc, sashR, 1.1, 0, 0, 5);
    b.tint(0.12, 0.52, 0.5, blinkA);
    this.sash[1].draw(b, disc, sashR, 0, 0, 0, 5);
    b.tint(0.2, 0.74, 0.67, blinkA);
    this.sash[0].draw(b, disc, sashR, 0, 0, 0, 5);

    const hairR = (u: number) => (u < 0.2 ? lerp(3, 5.3, u / 0.2) : 5.3 * (1 - ((u - 0.2) / 0.8) ** 1.5) + 0.35);
    b.tint(0.08, 0.06, 0.09, blinkA);
    this.hair.draw(b, disc, hairR, 1.2, 0, 0, 5);
    b.tint(0.56, 0.08, 0.2, blinkA);
    this.hair.draw(b, disc, hairR, 0, 0, 0, 5);
    b.tint(0.81, 0.14, 0.25, blinkA);
    this.hair.draw(b, disc, hairR, 0, 0.18 * this.face, -0.3, 5);

    group(this.body, 1);
    b.flash = flash;
    b.draw(this.art.eyes, this.eyes);
    group(this.near, 1);
    b.reset();
  }

  /** Gửi tư thế của khung hình trước tới `sink`, gồm cả tóc. */
  snapshot(sink: Sink): void {
    const m = xf();
    const { x, y, n } = this.hair;
    for (let i = 0; i < n; i++) {
      m.a = m.d = (5.4 - i * 0.4) / 8;
      m.x = x[i];
      m.y = y[i];
      sink.draw(this.fx.disc, m);
    }
    for (const q of [...this.far, ...this.body, ...this.near]) sink.draw(q.s, q.m);
  }

  shift(dx: number, dy: number): void {
    for (const q of [this.hair, ...this.sash]) q.shift(dx, dy);
  }

  /** Vị trí đầu vuốt gần và vuốt xa, để vệt sáng bám theo tay. */
  clawTip(near: boolean): [number, number] {
    const m = (near ? this.armN : this.armF)[1];
    return [m.c * 30 + m.x, m.d * 30 + m.y];
  }

  get facing(): number {
    return this.face;
  }

  /** Độ sẵn sàng của chiêu, để vuốt sáng dần trước khi tung dao. */
  charge(g: Game): number {
    return g.player.hasTarget ? 1 - clamp01(g.player.cooldown / this.interval) : 0;
  }
}
