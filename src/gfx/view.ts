import * as THREE from 'three';
import { RESTLESS_SKELETON } from '../data/restless-skeleton.ts';
import { ETHEREAL_KNIVES } from '../data/ethereal-knives.ts';
import type { SkinId } from '../data/skins.ts';
import { UNVERIFIED } from '../data/unverified.ts';
import { RISE_TIME, type Blade, type Game, type Listener, type Monster, type Point } from '../sim/game.ts';
import type { Hit } from '../sim/stats.ts';
import { drawBoneArt, type BoneArt } from './art-bones.ts';
import { drawFxArt, type FxArt } from './art-fx.ts';
import { drawHeroArt } from './art-hero.ts';
import { drawKnifeArt, type KnifeLook } from './art-knives.ts';
import { Atlas } from './atlas.ts';
import { Batch, xf } from './batch.ts';
import { approach, clamp01, lerp, outBack, outCubic, smoothstep } from './ease.ts';
import { Fx } from './fx.ts';
import { Ground, Vignette } from './ground.ts';
import { drawBones, drawEyes, type BonePose } from './rig-bones.ts';
import { HERO_CHEST, HeroRig, type HeroPose } from './rig-hero.ts';
import { fromX, fromY, SQUASH, toAngle, toX, toY, UNIT } from './space.ts';

/** Dao bay cao chừng này so với mặt đất. */
const FLY = 24;
const HEAD = 62;

/** Phần chuyển động đã làm mượt của từng con quái. */
interface Look {
  turn: number;
  moving: number;
}

/** Mọi thứ nhìn thấy được. Nghe sự kiện từ luật chơi để bắn hiệu ứng, không can thiệp vào luật. */
export class View implements Partial<Listener> {
  readonly renderer: THREE.WebGLRenderer;
  pixelRatio = 1;
  /** Con quái đang được trỏ chuột vào. */
  hovered: Monster | null = null;
  /** Hình của dao. Chỉ để nhìn, không ảnh hưởng luật chơi. */
  skin: SkinId = 'standard';

  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera();
  private readonly batch: Batch;
  private readonly ground: Ground;
  private readonly vignette = new Vignette();
  private readonly art: FxArt;
  private readonly bones: BoneArt;
  private readonly knives: Record<SkinId, KnifeLook>;
  private readonly hero: HeroRig;
  private readonly fx: Fx;
  private readonly m = xf();
  private readonly looks = new WeakMap<Monster, Look>();
  private readonly heroPose: HeroPose = { x: 0, y: 0, vx: 0, vy: 0, topSpeed: 1, aim: 0, aiming: false, release: Infinity, sinceCast: 9, castTime: 1, casts: 0, sinceHurt: 9, dead: false };

  private readonly g: Game;
  private t = 0;
  private cam = { x: 0, y: 0 };
  private hurtGlow = 0;
  /** Độ đậm của bóng nhân vật vẽ đè lên đám quái. */
  private veiled = 0;
  private scale = 1;
  private size = { w: 1, h: 1 };

  constructor(canvas: HTMLCanvasElement, game: Game) {
    this.g = game;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.setClearColor(0x0c1719);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const atlas = new Atlas();
    const hero = drawHeroArt(atlas);
    this.bones = drawBoneArt(atlas);
    this.art = drawFxArt(atlas);
    this.knives = drawKnifeArt(atlas);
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

  resize(w: number, h: number): void {
    this.size = { w, h };
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    // Như trong game: chiều dọc nhìn thấy luôn bằng nhau, màn hình rộng hơn thì thấy xa hơn hai bên
    this.scale = h / ((UNVERIFIED.viewHeight * UNIT) / SQUASH);
  }

  /** Điểm trên mặt đất nằm dưới con trỏ, và con quái mà con trỏ đang chạm vào. */
  pick(px: number, py: number): { ground: Point; monster: Monster | null } {
    const x = this.cam.x + (px - this.size.w / 2) / this.scale;
    const y = this.cam.y + (py - this.size.h / 2) / this.scale;
    let monster: Monster | null = null;
    for (const m of this.g.monsters) {
      const dx = Math.abs(x - toX(m.x));
      const dy = toY(m.y) - y;
      if (m.rise <= 0 && dx < 15 && dy > -6 && dy < HEAD && (!monster || m.y > monster.y)) monster = m;
    }
    return { ground: { x: fromX(x), y: fromY(y) }, monster };
  }

  // --- Phản ứng với sự kiện ---------------------------------------------------

  launch(angle: number): void {
    const p = this.g.player;
    const a = toAngle(angle);
    const flip = p.casts % 2 ? 1 : -1;
    const { cast, flash } = this.knives[this.skin];
    this.fx.slash(a, flip, 0.8, cast);
    this.fx.slash(a, -flip, 0.6, cast);
    this.fx.flare(toX(p.x) + Math.cos(a) * 16, toY(p.y) - HERO_CHEST + Math.sin(a) * 16, flash, 0.16, cast);
  }

  hit(m: Monster, hit: Hit, angle: number): void {
    this.fx.impact(toX(m.x), toY(m.y) - FLY, toAngle(angle), hit.crit, this.knives[this.skin].spark);
    this.fx.number(hit.final, toX(m.x), toY(m.y) - HEAD, hit.crit);
  }

  kill(m: Monster, angle: number): void {
    const a = toAngle(angle);
    this.fx.shatter((sink) => drawBones(sink, this.bones, this.bonePose(m), this.t), toY(m.y), a, 190, 1.35);
    this.fx.killBurst(toX(m.x), toY(m.y), 26, a, 1, this.knives[this.skin].spark);
  }

  hurt(): void {
    this.hurtGlow = 1;
  }

  rise(m: Monster): void {
    this.fx.clods(toX(m.x), toY(m.y), 7, 0.8);
    this.fx.dust(toX(m.x), toY(m.y), 2, 40, 0.8, [0.42, 0.5, 0.44]);
  }

  // --- Mỗi khung hình ---------------------------------------------------------

  /** `dt` là thời gian trong ván (0 khi tạm dừng), `real` là thời gian thật. */
  render(dt: number, real: number): void {
    const p = this.g.player;
    this.t += dt;
    this.updateHero(dt);
    this.fx.update(dt);

    const c = this.cam;
    const f = approach(14, real);
    c.x += (toX(p.x) - c.x) * f;
    c.y += (toY(p.y) - 20 - c.y) * f;
    const s = this.scale;
    this.batch.view.set(c.x, c.y, (2 * s) / this.size.w, (-2 * s) / this.size.h);

    this.hurtGlow = Math.max(0, this.hurtGlow - real * 2.2);
    const low = p.dead ? 0 : smoothstep(0.35, 0.1, p.life / this.g.character.life) * 0.5;
    this.vignette.uniforms.uHurt.value = Math.max(this.hurtGlow * 0.5, low);
    this.ground.uniforms.uLight.value.set(toX(p.x), toY(p.y));

    this.batch.begin();
    this.drawWorld(dt);
    this.batch.end();
    this.renderer.render(this.scene, this.camera);
  }

  private updateHero(dt: number): void {
    const { player: p, skill, character } = this.g;
    const c = p.cast;
    const windup = skill.castTime * UNVERIFIED.castPoint;
    Object.assign(this.heroPose, {
      x: toX(p.x), y: toY(p.y), vx: toX(p.vx), vy: toY(p.vy),
      topSpeed: toX(character.moveSpeed),
      aim: toAngle(p.aim),
      aiming: c !== null || p.sinceLaunch < 0.35,
      release: c && !c.launched ? windup - c.t : Infinity,
      sinceCast: p.sinceLaunch,
      castTime: skill.castTime,
      casts: p.casts, sinceHurt: p.sinceHurt, dead: p.dead,
    });
    this.hero.update(this.heroPose, dt);
  }

  private look(m: Monster): Look {
    let l = this.looks.get(m);
    if (!l) this.looks.set(m, (l = { turn: this.g.player.x >= m.x ? 1 : -1, moving: 0 }));
    return l;
  }

  private bonePose(m: Monster): BonePose {
    const l = this.look(m);
    return {
      x: toX(m.x), y: toY(m.y), walked: toX(m.walked), turn: l.turn, moving: l.moving,
      attack: m.attack < 0 ? -1 : m.attack / RESTLESS_SKELETON.attackTime,
      strikeAt: UNVERIFIED.attackPoint,
      risen: clamp01(1 - m.rise / RISE_TIME),
      sinceHit: m.sinceHit, hitAngle: m.hitAngle, seed: m.seed,
    };
  }

  private drawWorld(dt: number): void {
    const { g, art, fx, batch: b } = this;
    const p = g.player;
    const shadow = (x: number, y: number, r: number) => b.put(art.shadow, toX(x), toY(y), 0, r / 15, r / 34);

    for (const m of g.monsters) {
      const l = this.look(m);
      if (Math.abs(p.x - m.x) > 1) l.turn += ((p.x > m.x ? 1 : -1) - l.turn) * approach(12, dt);
      l.moving += ((m.vx || m.vy ? 1 : 0) - l.moving) * approach(10, dt);
      shadow(m.x, m.y, 16 * clamp01(1 - m.rise / RISE_TIME));
    }
    shadow(p.x, p.y, 17);

    // Dao hắt sáng xuống đất
    b.glow = 1;
    const { halo } = this.knives[this.skin];
    b.tint(...halo.color, halo.alpha * 0.55);
    for (const k of g.knives) b.put(art.glow, toX(k.x), toY(k.y), 0, 0.7, 0.36);
    b.reset();

    // Ai đứng thấp hơn trên màn hình thì che người phía sau
    const items: { y: number; draw: () => void }[] = [{ y: toY(p.y), draw: () => this.hero.draw(b, this.heroPose) }];
    for (const m of g.monsters) items.push({ y: toY(m.y), draw: () => this.drawMonster(m) });
    for (const o of g.blades) items.push({ y: toY(o.y), draw: () => this.drawBlade(o) });
    for (const d of fx.debris) items.push({ y: d.y, draw: () => fx.drawDebris(b, d) });
    items.sort((u, v) => u.y - v.y);
    for (const it of items) it.draw();
    // Bị vây kín thì vẫn thấy được nhân vật mình đứng đâu
    const hidden = g.monsters.some((m) => m.y > p.y && m.y - p.y < 20 && Math.abs(m.x - p.x) < 6);
    this.veiled += ((hidden ? 0.42 : 0) - this.veiled) * approach(12, dt);
    if (this.veiled > 0.02) this.hero.draw(b, this.heroPose, this.veiled);

    this.drawKnives();
    fx.drawSlashes(b, toX(p.x), toY(p.y) - HERO_CHEST);
    fx.drawParticles(b);
    for (const m of g.monsters) this.drawLifeBar(m);
    fx.drawNumbers(b);
  }

  private drawMonster(m: Monster): void {
    const b = this.batch;
    b.flash = Math.max((1 - smoothstep(0, 0.14, m.sinceHit)) * 0.95, m === this.hovered ? 0.22 : 0);
    if (m.rise > 0) b.clip = toY(m.y) + 3;
    drawBones(b, this.bones, this.bonePose(m), this.t);
    b.flash = 0;
    drawEyes(b, this.art, m.seed, this.t);
  }

  private drawLifeBar(m: Monster): void {
    const full = this.g.monster.life;
    if (m.rise > 0 || (m.life >= full && m !== this.hovered)) return;
    const b = this.batch;
    const bar = (x: number, y: number, w: number, h: number) => b.put(this.art.bar, x, y, 0, w / 4, h / 4);
    const x = toX(m.x) - 13;
    const y = toY(m.y) - HEAD - 7;
    b.tint(0.04, 0.03, 0.03, 0.85);
    bar(x - 1, y - 1, 28, 4.6);
    b.tint(0.72, 0.1, 0.09);
    bar(x, y, 26 * clamp01(m.life / full), 2.6);
    b.reset();
  }

  /** Dao cắm nghiêng trên đất, mũi chúc xuống; đĩa xoay thì cắm dựng đứng. */
  private drawBlade(o: Blade): void {
    const b = this.batch;
    const { sprite, size, spin, halo } = this.knives[this.skin];
    const drop = outCubic(clamp01(o.age / 0.14));
    const fade = smoothstep(0, 0.5, o.left);
    const x = toX(o.x);
    const y = toY(o.y);
    // Cắm xong còn rung nhẹ một nhịp
    const wobble = Math.sin(o.age * 42) * 0.14 * Math.exp(-o.age * 9) * drop;
    b.glow = 1;
    b.tint(...halo.color, halo.alpha * 0.5 * fade * drop);
    b.put(this.art.glow, x, y, 0, 0.42, 0.22);
    b.glow = 0;
    b.tint(1, 1, 1, fade);
    b.clip = y + 1.5;
    if (spin) b.put(sprite, x, y - 5, o.angle * 3 + wobble, size);
    else {
      const lean = Math.PI / 2 - Math.cos(o.angle) * 0.5;
      const turn = Math.atan2(Math.sin(lean - toAngle(o.angle)), Math.cos(lean - toAngle(o.angle)));
      b.put(sprite, x, y - lerp(4, 8, drop), toAngle(o.angle) + turn * drop + wobble, size);
    }
    b.reset();
  }

  private drawKnives(): void {
    const { art, batch: b, m } = this;
    const { sprite, size, spin, trail, halo } = this.knives[this.skin];
    for (const k of this.g.knives) {
      const grow = outBack(clamp01(k.age / 0.07));
      const fade = smoothstep(0, 0.06, k.left);
      const x = toX(k.x);
      // Bản Lingering Blades phóng chúc dần xuống đất
      const y = toY(k.y) - (k.volley.lingering ? FLY * clamp01(k.left / ETHEREAL_KNIVES.projectileLife) : FLY);
      const a = toAngle(k.angle);
      // Vệt kéo ngược về phía người phóng, dài theo quãng đường đã bay
      const flown = k.speed * k.age * UNIT * Math.hypot(Math.cos(k.angle), Math.sin(k.angle) / SQUASH);
      b.glow = trail.dark ? 0 : 1;
      b.tint(...trail.color, trail.alpha * fade);
      b.put(art.trail, x, y, a, (flown * trail.reach) / 100, trail.width);
      b.glow = 1;
      b.tint(...halo.color, halo.alpha * fade);
      b.put(art.glow, x, y, a, halo.size * grow, halo.size * (spin ? 0.8 : 0.6) * grow);
      b.glow = 0;
      b.tint(1, 1, 1, fade);
      if (!spin) {
        b.put(sprite, x, y, a, size * grow);
        continue;
      }
      // Đĩa xoay nằm ngang trên mặt đất nên bị ép dẹt theo góc nhìn
      const r = k.angle + k.age * spin;
      const s = size * grow;
      m.a = Math.cos(r) * s;
      m.b = (Math.sin(r) * s) / SQUASH;
      m.c = -Math.sin(r) * s;
      m.d = (Math.cos(r) * s) / SQUASH;
      m.x = x;
      m.y = y;
      b.draw(sprite, m);
    }
    b.reset();
  }
}
