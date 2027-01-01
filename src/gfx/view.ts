import * as THREE from 'three';
import { CHILL, FROSTBLINK, INSPIRE, LINGER, OVERLOAD, PINPOINT, SKILL, UPGRADES, type SupportId, type UpgradeId } from '../config.ts';
import { SLAM } from '../sim/boss.ts';
import type { Blade, Damage, Enemy, Game, Gem, Ice, Knife, Listener } from '../sim/game.ts';
import type { KnifeStats } from '../sim/skill.ts';
import { PROP_CELL, propsInCell, SQUASH, type Prop } from '../sim/world.ts';
import { drawBoneArt } from './art-bones.ts';
import { drawFxArt, drawPropArt, type FxArt, type PropArt } from './art-fx.ts';
import { drawHeroArt } from './art-hero.ts';
import { Atlas, type Sprite } from './atlas.ts';
import { Batch, xf } from './batch.ts';
import { approach, clamp01, lerp, outBack, outCubic, smoothstep } from './ease.ts';
import { Fx } from './fx.ts';
import { Ground, Vignette } from './ground.ts';
import { drawBoneGlow, drawBones, type EnemyArt } from './rig-bones.ts';
import { HERO_CHEST, HeroRig } from './rig-hero.ts';

/** Độ cao đường bay của dao và đạn so với mặt đất. */
const FLY = 24;

/** Các tầng Cảm hứng lơ lửng trên đầu nhân vật, cao chừng này so với chân. */
const WISP_Y = 86;

/** Pinpoint và Cường độ màu xanh băng; Overloaded Intensity và Quá tải màu vàng chí mạng; Empower màu tím;
 *  Inspiration và Cảm hứng màu ngọc lục; Spellblade và sát thương phép màu xanh lam. */
const GLOW: Record<SupportId, [number, number, number]> = { pinpoint: [0.4, 0.88, 1], overload: [1, 0.76, 0.28], empower: [0.7, 0.48, 1], inspire: [0.3, 0.95, 0.7], spellblade: [0.36, 0.55, 1] };

type Item =
  | { y: number; kind: 0; ref: Enemy }
  | { y: number; kind: 1; ref: Prop }
  | { y: number; kind: 2; ref: Fx['debris'][number] }
  | { y: number; kind: 3; ref: null }
  | { y: number; kind: 4; ref: Blade }
  | { y: number; kind: 5; ref: Ice; i: number };

/** Gai băng mọc quanh vùng băng lúc dịch chuyển: góc, khoảng cách tới tâm, cỡ, độ nghiêng. */
const SPIKES = Array.from({ length: 13 }, (_, i) => {
  const k = (i * 0.618) % 1;
  return { a: (i / 13) * Math.PI * 2 + k * 0.3, d: 0.5 + k * 0.42, size: 0.62 + ((i * 0.37) % 1) * 0.5, lean: (k - 0.5) * 0.5 };
});
const SPIKE_LIFE = 0.8;

/** Mọi thứ nhìn thấy được. Nghe sự kiện từ luật chơi để bắn hiệu ứng, không can thiệp vào luật. */
export class View implements Partial<Listener> {
  readonly renderer: THREE.WebGLRenderer;
  readonly fx: Fx;
  shakeOn = true;
  /** Mức phóng đang hướng tới; camera trượt mềm về đó. */
  zoomTarget = 1;
  /** Dịch tâm nhìn (đơn vị thế giới), dùng cho màn hình tiêu đề. */
  shift = { x: 0, y: 0 };
  pixelRatio = 1;

  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera();
  private readonly batch: Batch;
  private readonly ground: Ground;
  private readonly vignette = new Vignette();
  private readonly art: FxArt;
  private readonly props: PropArt;
  private readonly bones: EnemyArt;
  private readonly hero: HeroRig;
  private readonly items: Item[] = [];
  private readonly m = xf();

  private g!: Game;
  private t = 0;
  private cam = { x: 0, y: 0, lookX: 0, lookY: 0, sx: 0, sy: 0 };
  private zoom = 1;
  private trauma = 0;
  private hurtGlow = 0;
  private dread = 0;
  /** Độ đầy đã làm mượt của từng tầng Cường độ, và độ hiện của cả dãy. */
  private readonly stacks = new Array<number>(PINPOINT.stacks).fill(0);
  private stacksShown = 0;
  /** Tương tự cho các tầng Quá tải. */
  private readonly bolts = new Array<number>(OVERLOAD.stacks).fill(0);
  /** Và Cảm hứng. */
  private readonly wisps = new Array<number>(INSPIRE.stacks).fill(0);
  private scale = 1;
  private size = { w: 1, h: 1 };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.setClearColor(0x0c1719);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const atlas = new Atlas();
    const hero = drawHeroArt(atlas);
    this.bones = drawBoneArt(atlas);
    this.art = drawFxArt(atlas);
    this.props = drawPropArt(atlas);
    atlas.pack();
    const aniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    const tex = new THREE.CanvasTexture(atlas.canvas);
    tex.flipY = false;
    tex.premultiplyAlpha = true;
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = aniso;

    this.batch = new Batch(tex);
    this.ground = new Ground(this.batch.view, aniso);
    this.fx = new Fx(this.art);
    this.hero = new HeroRig(hero, this.art);
    this.ground.mesh.renderOrder = 0;
    this.batch.mesh.renderOrder = 1;
    this.vignette.mesh.renderOrder = 2;
    this.scene.add(this.ground.mesh, this.batch.mesh, this.vignette.mesh);
  }

  attach(g: Game): void {
    this.g = g;
    this.fx.clear();
    this.trauma = this.hurtGlow = this.stacksShown = 0;
    this.stacks.fill(0);
    this.bolts.fill(0);
    this.wisps.fill(0);
    this.cam.x = g.player.x;
    this.cam.y = g.player.y;
  }

  snapZoom(z: number): void {
    this.zoom = this.zoomTarget = z;
  }

  resize(w: number, h: number): void {
    this.size = { w, h };
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    // Giữ diện tích nhìn thấy gần như nhau giữa màn hình ngang và dọc
    this.scale = Math.max(0.74, Math.sqrt(w * h) / 830);
    if (this.g) Object.assign(this.g.view, { w: w / this.scale / 2, h: h / this.scale / 2 });
  }

  /** Số pixel CSS mỗi đơn vị thế giới ở mức phóng 1. */
  get baseScale(): number {
    return this.scale;
  }

  shake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  // --- Phản ứng với sự kiện ---------------------------------------------------

  cast(angle: number, stats: KnifeStats): void {
    const flip = this.g.player.casts % 2 ? 1 : -1;
    const p = this.g.player;
    const size = 0.95 + stats.knives * 0.012;
    this.fx.slash(angle, flip, size);
    this.fx.slash(angle, -flip, size * 0.76);
    this.fx.flare(p.x + Math.cos(angle) * 16, p.y - HERO_CHEST + Math.sin(angle) * 16, 1.5, 0.16, [0.4, 0.85, 1]);
  }

  hit(e: Enemy, damage: Damage, crit: boolean, x: number, y: number, angle: number): void {
    const boss = e.kind === 'boss';
    this.fx.impact(x, y - FLY, angle, crit);
    if (damage.spell) this.fx.flare(x, y - FLY, 1.5, 0.22, GLOW.spellblade);
    this.fx.number(damage.physical, damage.spell, boss ? x : e.x, (boss ? y - 46 : e.y - 62 * e.scale) + 4, crit);
    if (crit) this.shake(0.06);
  }

  blink(from: Ice, to: Ice): void {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    this.fx.ghost((sink) => this.hero.snapshot(sink));
    this.hero.shift(dx, dy);
    this.fx.dash(to.x, to.y - HERO_CHEST, Math.atan2(dy, dx), Math.hypot(dx, dy));
    for (const z of [from, to]) this.fx.frost(z.x, z.y, z.r);
    this.shake(0.22);
  }

  cold(e: Enemy, damage: number, crit: boolean): void {
    const boss = e.kind === 'boss';
    this.fx.flare(e.x, e.y - 24 * e.scale, (boss ? 3 : 1.2) * (crit ? 1.4 : 1), 0.24, [0.4, 0.75, 0.85]);
    this.fx.number(0, damage, e.x, e.y - (boss ? 90 : 62 * e.scale) + 4, crit);
  }

  freeze(e: Enemy): void {
    if (e.hp <= 0) return;
    this.fx.burst(e.x, e.y - 30 * e.scale, e.kind === 'boss' ? 22 : 8, e.kind === 'boss' ? 420 : 190, [0.7, 0.95, 1]);
    this.shake(e.kind === 'boss' ? 0.3 : 0.05);
  }

  thaw(e: Enemy): void {
    this.fx.iceBreak(e.x, e.y, 60 * e.scale, e.kind === 'boss' ? 16 : 7, e.kind === 'boss' ? 1.7 : 0.9);
  }

  kill(e: Enemy, angle: number): void {
    const boss = e.kind === 'boss';
    const collect = (sink: Parameters<typeof drawBones>[0]) => drawBones(sink, this.bones, e, this.g.bossMind, this.t - e.lag);
    this.fx.shatter(collect, e.y, angle, boss ? 260 : 190, boss ? 4.5 : 1.35);
    this.fx.killBurst(e.x, e.y, 30 * e.scale, angle, boss ? 3 : 1);
    if (e.frozen > 0) this.fx.iceBreak(e.x, e.y, 60 * e.scale, boss ? 30 : 13, boss ? 2.2 : 1.15);
    if (!boss) return this.shake(e.frozen > 0 ? 0.08 : 0.035);
    this.shake(1);
    for (let i = 0; i < 4; i++) this.fx.shock(e.x, e.y - 70, 7 + i * 5, 0.7 + i * 0.28, i % 2 ? [1, 0.9, 0.6] : [1, 0.4, 0.3]);
    this.fx.flare(e.x, e.y - 70, 14, 1.1, [1, 0.6, 0.35]);
    this.fx.dust(e.x, e.y, 26, 340, 3, [0.92, 0.86, 0.72]);
  }

  knifeGone(k: Knife): void {
    this.fx.knifeFade(k.x, k.y - FLY, k.angle);
  }

  gem(): void {
    const p = this.g.player;
    this.fx.gemPop(p.x + (Math.random() - 0.5) * 14, p.y - 18 - Math.random() * 14);
  }

  level(): void {
    const p = this.g.player;
    this.fx.levelUp(p.x, p.y);
    this.shake(0.16);
  }

  upgrade(id: UpgradeId): void {
    const p = this.g.player;
    const rare = UPGRADES[id].max === 1;
    const big = rare ? 2 : 1;
    this.fx.shock(p.x, p.y, 4 * big, 0.45 * big, [0.45, 0.9, 1], 0.7);
    this.fx.flare(p.x, p.y - HERO_CHEST, 3 * big, 0.35 * big, [0.45, 0.9, 1]);
    if (rare) this.shake(0.4);
  }

  support(id: SupportId): void {
    const p = this.g.player;
    this.fx.shock(p.x, p.y, 9, 0.8, GLOW[id], 0.7);
    this.fx.flare(p.x, p.y - HERO_CHEST, 7, 0.7, GLOW[id]);
    this.fx.burst(p.x, p.y - HERO_CHEST, 34, 520, GLOW[id]);
    this.shake(0.4);
  }

  intensity(stacks: number, gained: boolean): void {
    // Tầng vừa đầy, hoặc tầng vừa mất
    const [x, y] = this.stackAt(gained ? stacks - 1 : stacks);
    if (gained) this.fx.flare(x, y, 1.1 + stacks * 0.3, 0.3, GLOW.pinpoint);
    this.fx.burst(x, y, gained ? 5 : 3, gained ? 170 : 90, GLOW.pinpoint);
  }

  overload(stacks: number, gained: boolean): void {
    const p = this.g.player;
    if (!gained) return this.fx.burst(p.x, p.y - HERO_CHEST, 6, 110, GLOW.overload);
    this.fx.flare(p.x, p.y - HERO_CHEST, 2.4 + stacks * 0.6, 0.4, GLOW.overload);
    this.fx.burst(p.x, p.y - HERO_CHEST, 8 + stacks * 5, 330, GLOW.overload);
    this.shake(0.08 * stacks);
  }

  inspire(charges: number, gained: boolean): void {
    const [x, y] = this.wispAt(gained ? charges - 1 : charges);
    if (!gained) return this.fx.burst(x, y, 4, 80, GLOW.inspire);
    this.fx.flare(x, y, 1.6 + charges * 0.3, 0.4, GLOW.inspire);
    this.fx.burst(x, y, 6 + charges * 2, 210, GLOW.inspire);
  }

  hurt(): void {
    this.hurtGlow = 1;
    this.shake(0.42);
  }

  shoot(x: number, y: number, boss: boolean): void {
    this.fx.flare(x, y - FLY, boss ? 3.4 : 1.6, 0.25, boss ? [1, 0.25, 0.35] : [1, 0.5, 0.2]);
  }

  rise(e: Enemy): void {
    const boss = e.kind === 'boss';
    this.fx.clods(e.x, e.y, boss ? 40 : 7, boss ? 1.8 : 0.8);
    this.fx.dust(e.x, e.y, boss ? 14 : 2, boss ? 130 : 40, boss ? 2.2 : 0.8, [0.42, 0.5, 0.44]);
  }

  bossRoar(e: Enemy): void {
    this.shake(0.8);
    for (let i = 0; i < 3; i++) this.fx.shock(e.x, e.y - 130, 8 + i * 5, 0.6 + i * 0.22, [1, 0.45, 0.25]);
  }

  bossPhase(e: Enemy): void {
    this.bossRoar(e);
    this.fx.flare(e.x, e.y - 110, 9, 0.7, [1, 0.15, 0.3]);
  }

  bossSlam(x: number, y: number, radius: number): void {
    this.shake(0.75);
    this.fx.shock(x, y, radius / 22, 0.5, [1, 0.7, 0.4], 1 / SQUASH);
    this.fx.flare(x, y, 5, 0.35, [1, 0.5, 0.25]);
    this.fx.dust(x, y, 18, 300, 2, [0.62, 0.64, 0.54]);
    this.fx.clods(x, y, 26, 1.7);
  }

  // --- Mỗi khung hình ---------------------------------------------------------

  /** `dt` là thời gian đã qua slow-motion, `real` là thời gian thật. */
  render(dt: number, real: number): void {
    const g = this.g;
    const p = g.player;
    this.t += dt;
    this.hero.update(g, dt);
    this.fx.update(dt);

    // Camera
    const c = this.cam;
    const k = approach(3.2, real);
    c.lookX += (p.vx * 0.2 - c.lookX) * k;
    c.lookY += (p.vy * 0.2 - c.lookY) * k;
    const f = approach(9, real);
    c.x += (p.x + c.lookX - c.x) * f;
    c.y += (p.y - 22 + c.lookY - c.y) * f;
    this.zoom += (this.zoomTarget - this.zoom) * approach(2.6, real);
    c.sx += (this.shift.x - c.sx) * approach(2.6, real);
    c.sy += (this.shift.y - c.sy) * approach(2.6, real);
    this.trauma = Math.max(0, this.trauma - real * 1.7);
    const q = this.shakeOn ? this.trauma ** 2 * 15 : 0;
    const w = this.t * 1;
    const shx = q * (Math.sin(w * 53) * 0.6 + Math.sin(w * 31 + 2) * 0.4);
    const shy = q * (Math.sin(w * 47 + 1) * 0.6 + Math.sin(w * 37 + 4) * 0.4);
    const s = this.scale * this.zoom;
    this.batch.view.set(c.x + c.sx + shx, c.y + c.sy + shy, (2 * s) / this.size.w, (-2 * s) / this.size.h);

    g.view.dx = c.x + c.sx - p.x;
    g.view.dy = c.y + c.sy - p.y;

    this.hurtGlow = Math.max(0, this.hurtGlow - real * 2.2);
    const low = g.running && !p.dead ? smoothstep(35, 10, p.hp) * (0.55 + Math.sin(this.t * 5) * 0.12) : 0;
    this.vignette.uniforms.uHurt.value = Math.max(this.hurtGlow * 0.5, low * 0.8);
    this.dread += ((g.boss ? 1 : 0) - this.dread) * approach(1.4, real);
    this.ground.uniforms.uDread.value = this.dread * 0.75;
    this.ground.uniforms.uLight.value.set(p.x, p.y);

    const b = this.batch;
    b.begin();
    const hw = this.size.w / s / 2;
    const hh = this.size.h / s / 2;
    this.drawWorld(b, c.x + c.sx, c.y + c.sy, hw, hh, dt);
    b.end();
    this.renderer.render(this.scene, this.camera);
  }

  private drawWorld(b: Batch, cx: number, cy: number, hw: number, hh: number, dt: number): void {
    const g = this.g;
    const p = g.player;
    const { art, items, t } = this;
    const seen = (x: number, y: number, m: number) => Math.abs(x - cx) < hw + m && Math.abs(y - cy) < hh + m;
    items.length = 0;

    // Bóng đổ và vật nằm sát đất
    const shadow = (x: number, y: number, r: number, a = 1) => {
      b.alpha = a;
      b.put(art.shadow, x, y, 0, r / 15, r / 34);
    };
    const x0 = Math.floor((cx - hw - 60) / PROP_CELL);
    const x1 = Math.floor((cx + hw + 60) / PROP_CELL);
    const y0 = Math.floor((cy - hh - 20) / PROP_CELL);
    const y1 = Math.floor((cy + hh + 120) / PROP_CELL);
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++)
        for (const o of propsInCell(i, j)) {
          if (o.kind === 'crack' || o.kind === 'bones') {
            b.alpha = 0.85;
            b.put(this.props[o.kind], o.x, o.y, o.seed * 6.28, o.scale * o.flip, o.scale);
            b.alpha = 1;
          } else {
            if (o.r) shadow(o.x + 3, o.y + 1, o.r * 2.3 * o.scale, 0.9);
            items.push({ y: o.y, kind: 1, ref: o });
          }
        }
    for (const z of g.ice) {
      if (!seen(z.x, z.y, z.r)) continue;
      const r = (z.r / 100) * outCubic(clamp01(z.age / 0.28));
      b.alpha = 1 - smoothstep(FROSTBLINK.life - 0.6, FROSTBLINK.life, z.age);
      b.put(art.ice, z.x, z.y, 0, r, r / SQUASH);
      if (z.age < SPIKE_LIFE) SPIKES.forEach((k, i) => items.push({ y: z.y + (Math.sin(k.a) * k.d * z.r) / SQUASH, kind: 5, ref: z, i }));
    }
    b.alpha = 1;
    if (g.boss && g.bossMind.attack === 'slam' && g.bossMind.t < SLAM.windup) this.drawSlamWarning(b);

    for (const e of g.enemies)
      if (seen(e.x, e.y, 80)) {
        shadow(e.x, e.y, 19 * e.scale * (1 - e.rise / (e.riseTotal || 1)), 0.95);
        items.push({ y: e.y, kind: 0, ref: e });
      }
    if (g.boss) {
      const e = g.boss;
      shadow(e.x, e.y + 2, 64 * (1 - e.rise / e.riseTotal), 1);
      items.push({ y: e.y, kind: 0, ref: e });
      if (e.rise > 0 && Math.random() < dt * 40) {
        this.fx.clods(e.x + (Math.random() - 0.5) * 70, e.y, 2, 1.3);
        this.shake(0.05);
      }
      if (Math.random() < dt * 14) this.fx.ember(e.x + (Math.random() - 0.5) * 80, e.y - Math.random() * 150, g.bossMind.enraged ? [1, 0.2, 0.35] : [1, 0.5, 0.2]);
    }
    shadow(p.x, p.y, 17, 1);
    b.reset();
    items.push({ y: p.y, kind: 3, ref: null });
    for (const d of g.blades) if (seen(d.x, d.y, 40)) items.push({ y: d.y, kind: 4, ref: d });
    for (const d of this.fx.debris) if (seen(d.x, d.y, 60)) items.push({ y: d.y, kind: 2, ref: d });

    // Ánh sáng hắt xuống đất
    b.glow = 1;
    for (const n of g.knives) {
      b.tint(0.12, 0.42, 0.55, 0.55);
      b.put(art.glow, n.x, n.y, 0, 1.15, 0.6);
    }
    for (const n of g.bullets) {
      if (!seen(n.x, n.y, 20)) continue;
      b.tint(0.6, n.boss ? 0.1 : 0.2, n.boss ? 0.2 : 0.06, 0.4);
      b.put(art.glow, n.x, n.y, 0, 0.8, 0.42);
    }
    b.reset();

    this.drawGems(b, seen);

    items.sort((u, v) => u.y - v.y);
    for (const it of items) {
      if (it.kind === 0) {
        const e = it.ref;
        const boss = e.kind === 'boss';
        b.flash = (1 - smoothstep(0, boss ? 0.09 : 0.14, e.sinceHit)) * (boss ? 0.55 : 0.95);
        if (e.rise > 0) b.clip = e.y + 3;
        // Bị lạnh thì xương ngả xanh
        const cold = Math.sqrt(clamp01((1 - e.pace) / CHILL.max));
        b.tint(1 - cold * 0.45, 1 - cold * 0.14, 1);
        if (Math.random() < dt * cold * (boss ? 14 : 2.5)) this.fx.flake(e.x + (Math.random() - 0.5) * 34 * e.scale, e.y - (0.15 + Math.random() * 0.75) * 64 * e.scale, boss ? 1.1 : 0.75);
        drawBones(b, this.bones, e, g.bossMind, this.t - e.lag);
        b.flash = 0;
        drawBoneGlow(b, art, e, g.bossMind, this.t - e.lag);
        if (e.frozen > 0) this.drawFrozen(b, e);
      } else if (it.kind === 1) this.drawProp(b, it.ref);
      else if (it.kind === 2) this.fx.drawDebris(b, it.ref);
      else if (it.kind === 4) this.drawBlade(b, it.ref);
      else if (it.kind === 5) this.drawSpike(b, it.ref, it.i, it.y);
      else {
        this.hero.draw(b, g);
        this.drawClawGlow(b);
      }
    }

    this.fx.drawGhosts(b);

    // Dao bay
    for (const n of g.knives) {
      const grow = outBack(clamp01(n.age / 0.11));
      // Dao sắp hết tầm thì mờ dần, trừ khi nó sẽ cắm lại xuống đất
      const fade = n.cast.stats.linger ? 1 : smoothstep(0, 110, n.left);
      const x = n.x;
      const y = n.y - FLY;
      b.glow = 1;
      b.tint(0.3, 0.82, 1, 0.8 * fade);
      // Cường độ càng cao thì dao càng lớn
      const size = (1 + n.cast.stats.intensity * 0.12) * grow;
      b.put(art.trail, x, y, n.angle, Math.min(1.05, n.age * 5.5) * (0.6 + (0.4 * n.cast.stats.speed) / SKILL.speed), 0.95 * size);
      // Có Spellblade thì lưỡi dao bọc lửa phép xanh lam
      if (n.cast.stats.blade) b.tint(...GLOW.spellblade, 0.95 * fade);
      else b.tint(0.35, 0.85, 1, 0.55 * fade);
      b.put(art.glow, x, y, n.angle, 0.95 * size, 0.6 * size);
      b.glow = 0;
      b.tint(1, 1, 1, fade);
      b.put(art.knife, x, y, n.angle, 0.92 * size);
    }
    b.reset();

    this.fx.drawSlashes(b, p.x, p.y - HERO_CHEST);
    this.fx.drawParticles(b);
    this.drawStacks(b, dt);
    this.drawBolts(b, dt);
    this.drawWisps(b, dt);

    // Đạn của quái luôn nằm trên cùng để dễ nhìn mà né
    for (const n of g.bullets) {
      if (!seen(n.x, n.y, 30)) continue;
      const grow = outBack(clamp01(n.age / 0.18)) * (1 - smoothstep(n.life - 0.3, n.life, n.age));
      if (n.kind === 'dart') b.put(art.dart, n.x, n.y - FLY, Math.atan2(n.vy, n.vx), 1.02 * grow);
      else b.put(n.boss ? art.bossOrb : art.orb, n.x, n.y - FLY, 0, grow * (n.boss ? 0.95 : 0.86) * (1 + Math.sin(t * 11 + n.x * 0.05) * 0.06));
    }
    if (g.bullets.length && !p.dead) {
      // Lõi trúng đạn: đúng điểm này chạm đạn mới mất máu
      b.put(art.disc, p.x, p.y - FLY, 0, 0.46);
      b.tint(1, 0.25, 0.4);
      b.put(art.disc, p.x, p.y - FLY, 0, 0.3);
      b.reset();
    }
    this.fx.drawNumbers(b);
  }

  /** Dao rơi từ độ cao đang bay, xoay mũi xuống rồi cắm vào đất; hết giờ thì mờ dần. */
  private drawBlade(b: Batch, o: Blade): void {
    const drop = outCubic(clamp01(o.age / 0.16));
    const fade = 1 - smoothstep(LINGER.life - 0.4, LINGER.life, o.age);
    const stand = Math.PI / 2 - Math.cos(o.angle) * 0.5;
    let turn = (stand - o.angle) % (Math.PI * 2);
    if (turn > Math.PI) turn -= Math.PI * 2;
    if (turn < -Math.PI) turn += Math.PI * 2;
    // Cắm xong còn rung nhẹ một nhịp
    const wobble = Math.sin(o.age * 42) * 0.16 * Math.exp(-o.age * 9) * drop;
    b.glow = 1;
    b.tint(0.2, 0.62, 0.8, 0.42 * fade * drop);
    b.put(this.art.glow, o.x, o.y, 0, 0.5, 0.26);
    b.glow = 0;
    b.tint(1, 1, 1, fade);
    b.clip = o.y + 2;
    b.put(this.art.knife, o.x, o.y - lerp(FLY, 12, drop), o.angle + turn * drop + wobble, 0.86 * (1 + o.cast.stats.intensity * 0.12));
    b.reset();
  }

  /** Gai băng đâm lên khỏi mặt đất, từ tâm ra rìa, rồi lún xuống. */
  private drawSpike(b: Batch, z: Ice, i: number, y: number): void {
    const k = SPIKES[i];
    const up = outBack(clamp01((z.age - k.d * 0.09) / 0.15)) * (1 - smoothstep(0.34, SPIKE_LIFE, z.age));
    if (up <= 0) return;
    const size = k.size * Math.sqrt(z.r / 90);
    b.put(this.art.shard, z.x + Math.cos(k.a) * k.d * z.r, y, Math.cos(k.a) * 0.3 + k.lean, size * lerp(0.7, 1, up) * (i % 2 ? 1 : -1), size * up);
  }

  /** Quái đông cứng trong một khối băng, sắp tan thì rung lên. Boss vẫn cử động được nên chỉ bị băng bám quanh chân. */
  private drawFrozen(b: Batch, e: Enemy): void {
    const grow = outBack(clamp01((e.frozenTotal - e.frozen) / 0.14));
    const loose = 1 - smoothstep(0, 0.4, e.frozen);
    const shake = Math.sin(this.t * 70 + e.seed * 9) * loose;
    if (e.kind !== 'boss') {
      b.alpha = 0.95;
      b.put(this.art.block, e.x + shake * 1.4, e.y + 1, shake * 0.03, e.scale * 1.2 * lerp(0.8, 1, grow), e.scale * 1.06 * grow);
      b.alpha = 1;
      return;
    }
    for (let i = 0; i < 9; i++) {
      const k = i / 8 - 0.5;
      const size = (1.5 - Math.abs(k) * 1.1 + (i % 3) * 0.24) * grow * (1 - loose * 0.35);
      b.put(this.art.shard, e.x + k * 124 + shake * 1.5, e.y + 9 - Math.abs(k) * 22 + (i % 2) * 5, k * 0.9, size * (i % 2 ? 1 : -1), size);
    }
  }

  private drawClawGlow(b: Batch): void {
    const c = this.hero.charge(this.g);
    b.glow = 1;
    b.tint(0.3, 0.85, 1, 0.18 + c * 0.4);
    for (const near of [true, false]) {
      const [x, y] = this.hero.clawTip(near);
      b.put(this.art.glow, x, y, 0, 0.3 + c * 0.3);
    }
    b.reset();
  }

  /** Vị trí của tầng thứ `i`: xếp thành vòng cung trước chân nhân vật. Cường độ ở trong, Quá tải ở ngoài. */
  private stackAt(i: number, count = PINPOINT.stacks, rx = 34, ry = 16): [number, number] {
    const p = this.g.player;
    const a = Math.PI / 2 + ((count - 1) / 2 - i) * 0.62;
    return [p.x + Math.cos(a) * rx, p.y + 4 + Math.sin(a) * ry];
  }

  /** Tầng Cảm hứng thứ `i`: xếp thành vòng cung trên đầu, bay bổng nhẹ. */
  private wispAt(i: number): [number, number] {
    const p = this.g.player;
    const k = i - (INSPIRE.stacks - 1) / 2;
    return [p.x + k * 13, p.y - WISP_Y + k * k * 1.8 + Math.sin(this.t * 2.6 + i * 1.1) * 2];
  }

  /** Các tầng Cảm hứng: đốm lửa ngọc lục. Đốm sắp mất thì nhỏ dần rồi nhấp nháy, các đốm khác vẫn đầy. */
  private drawWisps(b: Batch, dt: number): void {
    const p = this.g.player;
    const left = p.chargesLeft / INSPIRE.decay;
    const fading = 1 - 0.45 * smoothstep(2.6, 2, p.chargesLeft) * (0.5 + 0.5 * Math.sin(this.t * 13));
    for (let i = 0; i < INSPIRE.stacks; i++) {
      const last = i === p.charges - 1;
      const blink = last ? fading : 1;
      const want = i < p.charges && !p.dead ? (last ? 0.5 + 0.5 * left : 1) : 0;
      const full = (this.wisps[i] += (want - this.wisps[i]) * approach(14, dt));
      if (full < 0.02) continue;
      const [x, y] = this.wispAt(i);
      b.glow = 1;
      b.tint(...GLOW.inspire, 0.6 * full * blink);
      b.put(this.art.glow, x, y, 0, 0.5 + Math.sin(this.t * 6 + i * 2) * 0.05);
      b.glow = 0;
      b.tint(1, 1, 1, blink);
      b.put(this.art.wisp, x, y, Math.sin(this.t * 4 + i * 1.7) * 0.12, 0.72 * full);
    }
    b.reset();
  }

  /** Các tầng Quá tải: tia sét nhỏ dần theo thời gian còn lại, sắp hết thì nhấp nháy. */
  private drawBolts(b: Batch, dt: number): void {
    const p = this.g.player;
    const left = p.overloadLeft / OVERLOAD.life;
    const blink = 1 - 0.45 * smoothstep(2.6, 2, p.overloadLeft) * (0.5 + 0.5 * Math.sin(this.t * 13));
    for (let i = 0; i < OVERLOAD.stacks; i++) {
      const want = i < p.overload && !p.dead ? 0.55 + 0.45 * left : 0;
      const full = (this.bolts[i] += (want - this.bolts[i]) * approach(14, dt));
      if (full < 0.02) continue;
      const [x, y] = this.stackAt(i, OVERLOAD.stacks, 44, 33);
      b.glow = 1;
      b.tint(...GLOW.overload, 0.7 * full * blink);
      b.put(this.art.glow, x, y, 0, 0.6 + Math.sin(this.t * 9 + i * 2) * 0.06);
      b.glow = 0;
      b.tint(1, 1, 1, blink);
      b.put(this.art.bolt, x, y, Math.sin(this.t * 7 + i * 2) * 0.06, 0.78 * full);
    }
    b.reset();
    // Tàn lửa vàng bay lên từ người, càng nhiều tầng càng dày
    if (!p.dead && Math.random() < dt * 7 * p.overload) this.fx.ember(p.x + (Math.random() - 0.5) * 30, p.y - Math.random() * 48, GLOW.overload);
  }

  /** Các tầng Cường độ dưới chân. Đang di chuyển thì tầng trên cùng vơi dần rồi mất. */
  private drawStacks(b: Batch, dt: number): void {
    const { supports, player: p } = this.g;
    this.stacksShown += ((supports.pinpoint && !p.dead ? 1 : 0) - this.stacksShown) * approach(9, dt);
    if (this.stacksShown < 0.01) return;
    for (let i = 0; i < PINPOINT.stacks; i++) {
      const want = i >= p.intensity ? 0 : i === p.intensity - 1 ? 1 - p.drain / PINPOINT.decay : 1;
      const full = (this.stacks[i] += (want - this.stacks[i]) * approach(18, dt));
      const [x, y] = this.stackAt(i);
      b.tint(0.1, 0.13, 0.17, 0.72 * this.stacksShown);
      b.put(this.art.pinpoint, x, y, 0, 0.54 * this.stacksShown);
      if (full < 0.02) continue;
      b.glow = 1;
      b.tint(0.25, 0.72, 0.95, 0.75 * full);
      b.put(this.art.glow, x, y, 0, 0.56 + Math.sin(this.t * 5 + i) * 0.04);
      b.glow = 0;
      b.tint(1, 1, 1, this.stacksShown);
      b.put(this.art.pinpoint, x, y, 0, 0.62 * full);
    }
    b.reset();
  }

  private drawSlamWarning(b: Batch): void {
    const m = this.g.bossMind;
    const s = m.slam;
    const k = clamp01(m.t / SLAM.windup);
    const r = s.r / 47;
    b.tint(1, 0.2, 0.18, 0.35 + 0.45 * outCubic(clamp01(k * 3)));
    b.put(this.art.warn, s.x, s.y, 0, r, r / SQUASH);
    b.tint(1, 0.36, 0.2, 0.75);
    b.put(this.art.warn, s.x, s.y, 0, r * k, (r * k) / SQUASH);
    b.reset();
  }

  private drawGems(b: Batch, seen: (x: number, y: number, m: number) => boolean): void {
    const { art, t } = this;
    for (const n of this.g.gems) {
      if (n.support) this.drawSupport(b, n, n.support);
      if (n.support || !seen(n.x, n.y, 20)) continue;
      const born = clamp01(n.age / 0.38);
      const hop = Math.sin(born * Math.PI) * 26;
      const bob = Math.sin(t * 3.4 + n.x) * 1.8 + 6;
      const big = Math.min(1.25, 0.62 + n.value * 0.1);
      const y = n.y - hop - (n.pulled ? 14 : bob);
      b.alpha = 0.7;
      b.put(art.shadow, n.x, n.y, 0, 0.36, 0.17);
      b.glow = 1;
      b.tint(0.45, 0.85, 0.2, 0.5);
      b.put(art.glow, n.x, y, 0, 0.42 * big + 0.12);
      b.reset();
      const spin = Math.cos(t * 2.6 + n.y);
      b.put(art.gem, n.x, y, 0, big * lerp(0.62, 1, Math.abs(spin)) * born, big * born);
    }
  }

  /** Ngọc hỗ trợ vọt lên khỏi xác boss, đứng lơ lửng trong cột sáng rồi bay về nhân vật. */
  private drawSupport(b: Batch, n: Gem, id: SupportId): void {
    const { art, t } = this;
    const born = clamp01(n.age / 0.55);
    const rest = smoothstep(0.3, 0.6, n.age) * (1 - smoothstep(0, 0.22, n.pull));
    const y = n.y - 20 - Math.sin(born * Math.PI) * 60 - Math.sin(t * 3.2) * 2.5;
    b.alpha = 0.8;
    b.put(art.shadow, n.x, n.y, 0, 0.8, 0.36);
    b.glow = 1;
    b.tint(...GLOW[id], 0.6 * rest);
    b.put(art.beam, n.x, n.y, 0, 2.6, 1.9);
    b.put(art.glow, n.x, n.y, 0, 1.7 * rest, 0.8 * rest);
    b.tint(...GLOW[id], 0.85);
    b.put(art.glow, n.x, y, 0, 1.5 + Math.sin(t * 6) * 0.12);
    for (const turn of [0.5, -0.4]) b.put(art.spark, n.x, y, t * turn, 2.4 + Math.sin(t * 7) * 0.3, 0.8);
    b.reset();
    b.put(art[id], n.x, y, 0, 1.5 * outBack(clamp01(n.age / 0.3)));
  }

  private drawProp(b: Batch, o: Prop): void {
    const p = this.g.player;
    const m = this.m;
    let sprite: Sprite;
    let shear = 0;
    if (o.kind === 'grass') {
      sprite = this.props.grass[Math.floor(o.seed * 3)];
      shear = Math.sin(this.t * 1.7 + o.x * 0.02 + o.y * 0.013) * 0.16 + Math.sin(this.t * 3.1 + o.seed * 9) * 0.05;
      // Cỏ rạp sang bên khi có người đi qua
      const dx = o.x - p.x;
      const near = 1 - smoothstep(8, 34, Math.hypot(dx, (o.y - p.y) * 1.5));
      shear -= near * Math.sign(dx || 1) * 0.7;
    } else {
      sprite = this.props[o.kind as Exclude<Prop['kind'], 'grass'>];
      if (o.kind === 'tree') shear = Math.sin(this.t * 0.9 + o.seed * 9) * 0.018;
      // Mờ đi khi che mất nhân vật
      const behind = smoothstep(o.y - sprite.h * o.scale, o.y - sprite.h * o.scale + 30, p.y) * (p.y < o.y ? 1 : 0);
      b.alpha = 1 - 0.55 * behind * (1 - smoothstep(16, 40, Math.abs(p.x - o.x)));
    }
    m.a = o.scale * o.flip;
    m.b = 0;
    m.c = shear * o.scale;
    m.d = o.scale;
    m.x = o.x;
    m.y = o.y;
    b.draw(sprite, m);
    b.alpha = 1;
  }
}
