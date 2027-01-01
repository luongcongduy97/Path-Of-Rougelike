import { BOSS, BULLET_DAMAGE, CHILL, ENEMIES, FREEZE, FROSTBLINK, INSPIRE, LANDING, LEVEL_UP_HEAL, LINGER, MAGE, OVERLOAD, PINPOINT, PLAYER, SKILL, SPAWN, SUPPORT_IDS, SUPPORT_NEEDS, SUPPORT_REST, SUPPORT_SKILL, UPGRADES, xpToNext, type DamageType, type EnemyKind, type SkillId, type SupportId, type UpgradeId } from '../config.ts';
import { SLAM, updateBoss, type BossMind, newBossMind } from './boss.ts';
import { Grid } from './grid.ts';
import { chillEffect, draftCards, empowered, fanAngles, freezeTime, frostCooldown, frostStats, knifeStats, noUpgrades, picksLeft, ringAngles, type FrostStats, type KnifeStats, type Upgrades } from './skill.ts';
import { inZone, pushOutOfProps, type Zone } from './world.ts';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  /** Vận tốc tự đi và vận tốc bị đánh bật. */
  vx: number;
  vy: number;
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  radius: number;
  tall: number;
  speed: number;
  damage: number;
  mass: number;
  xp: number;
  scale: number;
  face: number;
  /** `face` đã làm mượt, đi liên tục từ -1 tới 1 khi quay người. */
  turn: number;
  seed: number;
  /** Còn đang trồi lên khỏi mặt đất khi rise > 0. */
  rise: number;
  riseTotal: number;
  /** Thời gian từ lần trúng đòn gần nhất. */
  sinceHit: number;
  hitAngle: number;
  /** Đếm ngược lần niệm kế tiếp (pháp sư). */
  cooldown: number;
  /** Thời gian đã niệm, -1 khi không niệm. */
  casting: number;
  /** Thời gian từ lần bắn gần nhất. */
  sinceShot: number;
  /** Quãng đường đã đi, để bước chân khớp với tốc độ thật. */
  walked: number;
  /** Còn phải nghỉ bao lâu mới đánh được cú chạm kế tiếp. */
  rest: number;
  /** Các lần bị lạnh còn hiệu lực. Chỉ lần mạnh nhất có tác dụng. */
  chills: { effect: number; left: number }[];
  /** Mức lạnh đang chịu: 0,3 là chậm 30%. */
  chill: number;
  /** Còn bị đóng băng bao nhiêu giây, và lần đóng băng này dài bao nhiêu. */
  frozen: number;
  frozenTotal: number;
  /** Hệ số tốc độ đi và đánh, tiến dần tới 1 - `chill`. Đóng băng thì về 0, riêng boss thì còn một nửa. */
  pace: number;
  /** Động tác đã trễ bao nhiêu giây so với quái bình thường vì bị lạnh. */
  lag: number;
  /** Khoảng cách tới người chơi dùng cho tư thế, đứng lại khi bị đóng băng. */
  gap: number;
  dead: boolean;
}

/** Một lần tung chiêu. Mọi dao cùng lượt dùng chung chỉ số và danh sách mục tiêu đã trúng. */
export interface Cast {
  hit: Set<number>;
  stats: KnifeStats;
}

export interface Knife {
  x: number;
  y: number;
  angle: number;
  age: number;
  /** Còn bay được bao xa nữa. */
  left: number;
  /** Còn xuyên được bao nhiêu kẻ địch nữa. */
  pierce: number;
  cast: Cast;
}

/** Dao nằm lại trên mặt đất nhờ Lingering Blades. */
export interface Blade {
  x: number;
  y: number;
  /** Hướng bay trước khi dừng. */
  angle: number;
  age: number;
  cast: Cast;
}

/** Bề mặt băng giá do Frostblink để lại. */
export interface Ice extends Zone {
  age: number;
}

export type BulletKind = 'orb' | 'dart';

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  r: number;
  kind: BulletKind;
  boss: boolean;
}

export interface Gem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  value: number;
  /** Ngọc hỗ trợ boss làm rơi; null thì là kinh nghiệm bình thường. */
  support: SupportId | null;
  /** Đang bị hút về phía người chơi. */
  pulled: boolean;
  pull: number;
}

/** Sát thương của một cú đánh, tách theo loại. */
export type Damage = Record<DamageType, number>;

/** Sự kiện để phần hình ảnh và âm thanh phản ứng; luật chơi không phụ thuộc vào chúng. */
export interface Listener {
  cast(angle: number, stats: KnifeStats): void;
  hit(e: Enemy, damage: Damage, crit: boolean, x: number, y: number, angle: number): void;
  /** Nhân vật vừa dịch chuyển từ vùng băng này sang vùng băng kia. */
  blink(from: Ice, to: Ice): void;
  /** Quái dính sát thương băng. */
  cold(e: Enemy, damage: number, crit: boolean): void;
  /** Quái vừa bị đóng băng, và vừa hết đóng băng mà còn sống. */
  freeze(e: Enemy): void;
  thaw(e: Enemy): void;
  kill(e: Enemy, angle: number): void;
  knifeGone(k: Knife): void;
  gem(value: number): void;
  level(level: number): void;
  upgrade(id: UpgradeId): void;
  /** Vừa nhặt được một viên ngọc hỗ trợ. */
  support(id: SupportId): void;
  /** Cường độ vừa tăng hoặc giảm, còn `stacks` tầng. */
  intensity(stacks: number, gained: boolean): void;
  /** Quá tải vừa nhận thêm (hoặc được làm mới khi đã đầy), hay vừa hết giờ. */
  overload(stacks: number, gained: boolean): void;
  /** Cảm hứng vừa nhận thêm một tầng (hoặc đã đầy), hay vừa mất một tầng. */
  inspire(charges: number, gained: boolean): void;
  hurt(damage: number): void;
  playerDead(): void;
  shoot(x: number, y: number, boss: boolean): void;
  rise(e: Enemy): void;
  bossRoar(e: Enemy): void;
  bossSlam(x: number, y: number, radius: number): void;
  bossPhase(e: Enemy): void;
}

/** Điểm trên thân quái gần độ cao `y` nhất. */
const bodyY = (e: Enemy, y: number) => Math.min(e.y, Math.max(e.y - e.tall, y));

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAX_BULLETS = 700;
const MAX_GEMS = 380;

export class Game {
  readonly on: Listener;
  readonly rand: () => number;

  time = 0;
  kills = 0;
  /** Tắt để giữ màn hình tiêu đề yên tĩnh. */
  running = false;
  godMode = false;

  player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    hp: PLAYER.hp,
    invulnerable: 0,
    dead: false,
    level: 1,
    xp: 0,
    /** Hướng ngắm: kẻ địch gần nhất. */
    aim: 0,
    hasTarget: false,
    cooldown: 0.5,
    sinceCast: 99,
    casts: 0,
    /** Đang bấm di chuyển. */
    moving: false,
    /** Số tầng Cường độ, và số giây đã di chuyển tính vào lần mất tầng kế tiếp. */
    intensity: 0,
    drain: 0,
    /** Số tầng Quá tải, số giây còn lại, và số tầng Cường độ đã mất tính vào tầng kế tiếp. */
    overload: 0,
    overloadLeft: 0,
    spilled: 0,
    /** Số tầng Cảm hứng, số giây tới lúc mất một tầng, và số lần tung chiêu tính vào tầng kế tiếp. */
    charges: 0,
    chargesLeft: 0,
    chants: 0,
    /** Hồi chiêu dùng chung của mọi kỹ năng Blink, và độ dài của lần hồi đang chạy. */
    blinkCooldown: 0,
    blinkWait: FROSTBLINK.cooldown,
    sinceBlink: 99,
  };
  move = { x: 0, y: 0 };

  /** Số lần đã chọn từng nâng cấp, tách khỏi cấp nhân vật. Cấp có tác dụng thật là `levels`. */
  upgrades = noUpgrades();
  /** Các ngọc đang hỗ trợ Ethereal Knives. */
  supports: Record<SupportId, boolean> = { pinpoint: false, overload: false, empower: false, inspire: false, spellblade: false };
  /** Số lần lên cấp chưa chọn thẻ. */
  pending = 0;
  /** Số thẻ đã chọn từ đầu ván. */
  chosen = 0;

  enemies: Enemy[] = [];
  boss: Enemy | null = null;
  bossMind: BossMind = newBossMind();
  bossesKilled = 0;
  nextBossAt = BOSS.firstAt;

  knives: Knife[] = [];
  /** Xếp theo thứ tự cắm xuống: cũ trước, mới sau. */
  blades: Blade[] = [];
  ice: Ice[] = [];
  bullets: Bullet[] = [];
  gems: Gem[] = [];

  /** Vùng nhìn thấy: nửa bề rộng, nửa bề cao, và tâm nhìn lệch bao nhiêu so với người chơi.
   *  Quái sinh ra ngay bên ngoài, còn dao dừng lại bên trong. */
  view = { w: 560, h: 320, dx: 0, dy: 0 };

  private readonly grid = new Grid(64);
  private readonly near: number[] = [];
  private nextId = 1;
  private spawnDebt = 0;
  /** Quãng từ dao tới điểm chạm của lần `knifeTarget` gần nhất. */
  private contact = 0;

  constructor(on: Listener, seed = (Math.random() * 2 ** 32) >>> 0) {
    this.on = on;
    this.rand = mulberry32(seed);
  }

  /** Cấp thật của từng nâng cấp, gồm cả phần ngọc Empower cộng thêm. */
  get levels(): Upgrades {
    return this.supports.empower ? empowered(this.upgrades) : this.upgrades;
  }

  /** Chỉ số Ethereal Knives ngay lúc này, gồm cả thẻ nâng cấp lẫn ngọc hỗ trợ. */
  get stats(): KnifeStats {
    const { intensity, overload, charges } = this.player;
    const { pinpoint, inspire, spellblade } = this.supports;
    return knifeStats(this.levels, { pinpoint, intensity, overload, inspiration: inspire, charges, spellblade });
  }

  /** Chỉ số Frostblink ngay lúc này, hoặc `null` khi chưa học. */
  get frost(): FrostStats | null {
    return frostStats(this.levels, this.player.charges, this.player.overload);
  }

  range(a: number, b: number): number {
    return a + (b - a) * this.rand();
  }

  update(dt: number): void {
    const p = this.player;
    if (this.running && !p.dead) this.time += dt;
    this.updatePlayer(dt);
    if (this.running && !p.dead) {
      this.updateSpawns(dt);
      this.updateBuffs(dt);
      this.updateIntensity(dt);
      this.updateSkill(dt);
      this.updateBlink(dt);
    }
    this.updateIce(dt);
    this.grid.build(this.enemies);
    this.updateEnemies(dt);
    if (this.boss) updateBoss(this, this.boss, this.bossMind, dt);
    this.updateKnives(dt);
    this.updateBlades(dt);
    this.updateBullets(dt);
    this.updateGems(dt);
    this.sweepDead();
  }

  // --- Người chơi -----------------------------------------------------------

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.sinceCast += dt;
    p.sinceBlink += dt;
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    let mx = p.dead ? 0 : this.move.x;
    let my = p.dead ? 0 : this.move.y;
    const m = Math.hypot(mx, my);
    p.moving = m > 0;
    if (m > 1) {
      mx /= m;
      my /= m;
    }
    const k = 1 - Math.exp(-dt * 16);
    p.vx += (mx * PLAYER.speed - p.vx) * k;
    p.vy += (my * PLAYER.speed - p.vy) * k;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    pushOutOfProps(p, 9);
    if (!p.dead && this.running) p.hp = Math.min(PLAYER.hp, p.hp + PLAYER.regen * dt);
  }

  /** Trả về `true` nếu đòn đánh trúng, kể cả khi đang bật bất tử thử nghiệm. */
  damagePlayer(amount: number): boolean {
    const p = this.player;
    if (p.dead || p.invulnerable > 0) return false;
    p.invulnerable = PLAYER.invulnerable;
    if (!this.godMode) p.hp -= amount;
    this.on.hurt(amount);
    if (p.hp <= 0) {
      p.hp = 0;
      p.dead = true;
      this.on.playerDead();
    }
    return true;
  }

  /** Quái chạm vào người chơi. Đánh trúng rồi phải nghỉ một nhịp; bị lạnh thì nhịp nghỉ dài ra. */
  bite(e: Enemy): void {
    if (e.rest <= 0 && this.damagePlayer(e.damage)) e.rest = PLAYER.invulnerable;
  }

  // --- Ethereal Knives ------------------------------------------------------

  /** Dao phóng theo hướng này bay được bao xa: hết tầm, hoặc gần chạm mép màn hình. */
  private reach(angle: number, limit: number): number {
    const { w, h, dx, dy } = this.view;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const toX = (dx + Math.sign(cos) * (w - SKILL.edge)) / cos;
    const toY = (dy + Math.sign(sin) * (h - SKILL.edge)) / sin;
    return Math.max(60, Math.min(limit, cos ? toX : Infinity, sin ? toY : Infinity));
  }

  private nearestTarget(stats: KnifeStats): Enemy | null {
    const p = this.player;
    let best: Enemy | null = null;
    let bestD = stats.reach;
    const consider = (e: Enemy) => {
      if (e.rise > 0 || e.dead) return;
      const dx = e.x - p.x;
      const dy = bodyY(e, p.y) - p.y;
      const d = Math.hypot(dx, dy) - e.radius;
      if (d < bestD && d < this.reach(Math.atan2(dy, dx), stats.reach)) {
        bestD = d;
        best = e;
      }
    };
    for (const e of this.enemies) consider(e);
    if (this.boss) consider(this.boss);
    return best;
  }

  private setIntensity(stacks: number): void {
    const before = this.player.intensity;
    if (stacks === before) return;
    this.player.intensity = stacks;
    this.on.intensity(stacks, stacks > before);
  }

  /** Mất Cường độ do di chuyển hoặc dịch chuyển. Có Overloaded Intensity thì mất đủ số tầng sẽ nhận Quá tải. */
  private loseIntensity(stacks: number): void {
    const p = this.player;
    if (this.supports.overload) p.spilled += stacks;
    this.setIntensity(p.intensity - stacks);
    if (p.spilled < OVERLOAD.every) return;
    p.spilled -= OVERLOAD.every;
    p.overload = Math.min(OVERLOAD.stacks, p.overload + 1);
    p.overloadLeft = OVERLOAD.life;
    this.on.overload(p.overload, true);
  }

  /** Quá tải hết giờ thì mất sạch. Cảm hứng thì cứ đủ giờ lại mất một tầng, nhận thêm tầng cũng không hoãn được. */
  private updateBuffs(dt: number): void {
    const p = this.player;
    if (p.overload > 0 && (p.overloadLeft -= dt) <= 0) {
      p.overload = p.overloadLeft = 0;
      this.on.overload(0, false);
    }
    if (p.charges > 0 && (p.chargesLeft -= dt) <= 0) {
      p.charges--;
      p.chargesLeft = p.charges > 0 ? p.chargesLeft + INSPIRE.decay : 0;
      this.on.inspire(p.charges, false);
    }
  }

  /** Mỗi lần tung chiêu được đếm một lần; đủ số thì nhận một tầng Cảm hứng. */
  private countCast(): void {
    const p = this.player;
    if (++p.chants < INSPIRE.every) return;
    p.chants = 0;
    if (p.charges === 0) p.chargesLeft = INSPIRE.decay;
    p.charges = Math.min(INSPIRE.stacks, p.charges + 1);
    this.on.inspire(p.charges, true);
  }

  /** Di chuyển thì Cường độ hao dần; đứng yên thì giữ nguyên. */
  private updateIntensity(dt: number): void {
    const p = this.player;
    if (!p.moving || p.intensity === 0) return;
    p.drain += dt;
    if (p.drain < PINPOINT.decay) return;
    p.drain = p.intensity > 1 ? p.drain - PINPOINT.decay : 0;
    this.loseIntensity(1);
  }

  private updateSkill(dt: number): void {
    const p = this.player;
    if (!this.upgrades.ethereal) {
      p.hasTarget = false;
      return;
    }
    p.cooldown -= dt;
    const stats = this.stats;
    const target = this.nearestTarget(stats);
    p.hasTarget = target !== null;
    if (!target) {
      p.cooldown = Math.max(0, p.cooldown);
      return;
    }
    p.aim = Math.atan2(target.y - target.tall / 2 - p.y, target.x - p.x);
    if (p.cooldown > 0) return;
    // Phần lẻ của khung hình được tính sang lượt sau, để nhịp phóng đúng ở mọi tốc độ khung hình
    p.cooldown += stats.interval;
    p.sinceCast = 0;
    p.casts++;
    const cast: Cast = { hit: new Set(), stats };
    for (const off of stats.ring ? ringAngles(stats.knives) : fanAngles(stats.knives, p.casts % 2 ? 1 : -1)) {
      const angle = p.aim + off;
      this.knives.push({
        x: p.x + Math.cos(angle) * 14,
        y: p.y + Math.sin(angle) * 14,
        angle,
        age: 0,
        left: this.reach(angle, stats.reach) - 14,
        pierce: stats.pierce,
        cast,
      });
    }
    this.on.cast(p.aim, stats);
    if (this.supports.inspire) this.countCast();
    // Lượt này đã bay ra với số tầng cũ; tầng mới có tác dụng từ lượt sau
    if (!this.supports.pinpoint || p.moving) return;
    p.drain = 0;
    this.setIntensity(Math.min(PINPOINT.stacks, p.intensity + 1));
  }

  private updateKnives(dt: number): void {
    for (let i = this.knives.length - 1; i >= 0; i--) {
      const k = this.knives[i];
      k.age += dt;
      const dx = Math.cos(k.angle);
      const dy = Math.sin(k.angle);
      const step = Math.min(k.left, k.cast.stats.speed * dt);
      // Xuyên thì xét tiếp mục tiêu kế trên cùng đoạn đường, đứng sát nhau cũng không bị sót
      let stuck = false;
      while (!stuck) {
        const e = this.knifeTarget(k, dx, dy, step);
        if (!e) break;
        stuck = k.pierce-- <= 0;
        if (stuck) {
          k.x += dx * this.contact;
          k.y += dy * this.contact;
        }
        this.strike(e, k);
      }
      if (!stuck) {
        k.x += dx * step;
        k.y += dy * step;
        k.left -= step;
        if (k.left > 0) continue;
        if (!k.cast.stats.linger) this.on.knifeGone(k);
      }
      if (k.cast.stats.linger) this.blades.push({ x: k.x, y: k.y, angle: k.angle, age: 0, cast: k.cast });
      this.knives[i] = this.knives[this.knives.length - 1];
      this.knives.pop();
    }
  }

  /** Quét cả đoạn đường bay trong khung hình này nên dao nhanh không xuyên qua quái.
   *  Mục tiêu đã trúng dao cùng lượt thì dao sau bay xuyên qua. */
  private knifeTarget(k: Knife, dx: number, dy: number, step: number): Enemy | null {
    let best: Enemy | null = null;
    let bestT = Infinity;
    const test = (e: Enemy) => {
      if (e.dead || e.rise > 0 || k.cast.hit.has(e.id)) return;
      const ox = e.x - k.x;
      const oy = bodyY(e, k.y) - k.y;
      const t = Math.min(step, Math.max(0, ox * dx + oy * dy));
      const cx = ox - dx * t;
      const cy = oy - dy * t;
      const r = e.radius + SKILL.radius;
      if (cx * cx + cy * cy < r * r && t < bestT) {
        bestT = t;
        best = e;
      }
    };
    const n = this.grid.near(k.x + (dx * step) / 2, k.y + (dy * step) / 2, this.near);
    for (let j = 0; j < n; j++) test(this.enemies[this.near[j]]);
    if (this.boss) test(this.boss);
    this.contact = bestT;
    return best;
  }

  /** Dao nằm lại gây sát thương như dao bay, và dùng chung danh sách đã trúng của lượt phóng:
   *  mỗi lượt, một mục tiêu vẫn chỉ dính một dao dù là dao bay hay dao nằm. */
  private updateBlades(dt: number): void {
    const list = this.blades;
    const from = Math.max(0, list.length - LINGER.max);
    let kept = 0;
    for (let i = from; i < list.length; i++) {
      const b = list[i];
      b.age += dt;
      if (b.age >= LINGER.life) continue;
      list[kept++] = b;
      const touch = (e: Enemy) => {
        if (e.dead || e.rise > 0 || b.cast.hit.has(e.id)) return;
        const r = e.radius + SKILL.radius;
        if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < r * r) this.strike(e, b);
      };
      const n = this.grid.near(b.x, b.y, this.near);
      for (let j = 0; j < n; j++) touch(this.enemies[this.near[j]]);
      if (this.boss) touch(this.boss);
    }
    list.length = kept;
  }

  // --- Frostblink -----------------------------------------------------------

  /** Hồi xong thì tự dịch chuyển theo hướng người chơi đang chạy, miễn là có quái để đánh ở một
   *  trong hai đầu. Đứng yên thì giữ chiêu lại. */
  private updateBlink(dt: number): void {
    const p = this.player;
    p.blinkCooldown = Math.max(0, p.blinkCooldown - dt);
    const stats = this.frost;
    if (!stats || p.blinkCooldown > 0 || Math.hypot(this.move.x, this.move.y) < 0.2) return;
    const spot = this.landing(Math.atan2(this.move.y, this.move.x), stats);
    if (!spot) return;
    const from: Ice = { x: p.x, y: p.y, r: stats.radius, age: 0 };
    const to: Ice = { ...spot, r: stats.radius, age: 0 };
    const targets = [...this.enemies, ...(this.boss ? [this.boss] : [])].filter(
      (e) => !e.dead && e.rise <= 0 && (inZone(from, e, e.radius) || inZone(to, e, e.radius)),
    );
    if (targets.length === 0) return;

    p.blinkCooldown = p.blinkWait = frostCooldown(stats, targets.map((e) => ENEMIES[e.kind].rank));
    p.sinceBlink = 0;
    if (this.supports.inspire) this.countCast();
    // Dịch chuyển thì mất sạch Cường độ
    if (p.intensity > 0) this.loseIntensity(p.intensity);
    p.drain = 0;
    p.x = to.x;
    p.y = to.y;
    // Camera trượt theo sau, nên lúc này tâm nhìn vẫn còn ở chỗ cũ
    this.view.dx += from.x - to.x;
    this.view.dy += from.y - to.y;
    this.ice.push(from, to);
    this.on.blink(from, to);
    // Mỗi con chỉ dính một lần, dù đứng trong cả hai vùng
    for (const e of targets) {
      const end = inZone(to, e, e.radius) ? to : from;
      const crit = this.rand() < stats.critChance;
      const damage = Math.round(this.range(FROSTBLINK.damage[0], FROSTBLINK.damage[1]) * stats.damage * (crit ? stats.critMultiplier : 1));
      this.hitCold(e, damage, crit, Math.atan2(e.y - end.y, e.x - end.x));
    }
  }

  /** Chỗ đáp theo hướng chạy, vẫn trong màn hình. Không có chỗ nào an toàn thì trả về `null`. */
  private landing(angle: number, stats: FrostStats): { x: number; y: number } | null {
    const p = this.player;
    for (const off of LANDING.angles)
      for (const part of LANDING.parts) {
        const a = angle + off;
        const d = this.reach(a, stats.distance * part);
        const spot = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d };
        pushOutOfProps(spot, 9);
        if (this.isSafe(spot, angle, stats)) return spot;
      }
    return null;
  }

  /** Người chơi không tự chọn lúc dịch chuyển, nên không được thả họ vào quái, đạn hay chỗ boss sắp
   *  giáng kiếm, kể cả khi họ chưa kịp đổi hướng. Quái chắc chắn chết vì cú dịch chuyển thì không tính. */
  private isSafe(at: { x: number; y: number }, angle: number, stats: FrostStats): boolean {
    const vx = Math.cos(angle) * PLAYER.speed;
    const vy = Math.sin(angle) * PLAYER.speed;
    /** Lúc gần nhau nhất trong `ahead` giây tới, vật ở (x, y) bay với vận tốc (ux, uy) cách người chơi bao xa. */
    const closest = (x: number, y: number, ux: number, uy: number) => {
      const dx = x - at.x;
      const dy = y - at.y;
      const wx = ux - vx;
      const wy = uy - vy;
      const t = Math.min(LANDING.ahead, Math.max(0, -(dx * wx + dy * wy) / (wx * wx + wy * wy || 1)));
      return Math.hypot(dx + wx * t, dy + wy * t);
    };
    const dies = FROSTBLINK.damage[0] * stats.damage;
    const blocks = (e: Enemy) =>
      (e.rise > 0 || e.hp > dies) && closest(e.x, e.y, 0, 0) < e.radius + PLAYER.bodyRadius + LANDING.room;
    if (this.enemies.some(blocks) || (this.boss && blocks(this.boss))) return false;
    const mind = this.bossMind;
    if (this.boss && mind.attack === 'slam' && mind.t < SLAM.windup && inZone(mind.slam, at, PLAYER.bodyRadius)) return false;
    return !this.bullets.some((b) => closest(b.x, b.y, b.vx, b.vy) < b.r + PLAYER.bodyRadius);
  }

  private updateIce(dt: number): void {
    for (const z of this.ice) z.age += dt;
    // Xếp theo thứ tự tạo ra nên vùng hết hạn luôn nằm đầu
    while (this.ice.length && this.ice[0].age >= FROSTBLINK.life) this.ice.shift();
    if (this.boss) this.updateChill(this.boss, dt);
  }

  // --- Sát thương băng, trạng thái lạnh và đóng băng ------------------------

  /** Mọi chiêu gây sát thương băng đều đi qua đây: luôn có thể làm lạnh, và chí mạng thì có thể đóng băng. */
  private hitCold(e: Enemy, damage: number, crit: boolean, angle: number): void {
    e.hp -= damage;
    e.sinceHit = 0;
    e.hitAngle = angle;
    const effect = chillEffect(damage, e.maxHp);
    if (effect > 0) e.chills.push({ effect, left: CHILL.life });
    const freeze = crit ? freezeTime(damage, e.maxHp) : 0;
    this.on.cold(e, damage, crit);
    // Đang bị đóng băng mà dính lần nữa thì lấy lần còn dài hơn
    if (freeze > e.frozen) {
      e.frozen = e.frozenTotal = freeze;
      this.on.freeze(e);
    }
    if (e.hp <= 0) this.kill(e, angle);
  }

  /** Nhiều nguồn lạnh không cộng dồn, chỉ nguồn mạnh nhất có tác dụng. Tốc độ hạ xuống và hồi lại dần dần. */
  private updateChill(e: Enemy, dt: number): void {
    e.chill = this.ice.some((z) => inZone(z, e)) ? CHILL.ground : 0;
    for (const c of e.chills) {
      e.chill = Math.max(e.chill, c.effect);
      c.left -= dt;
    }
    if (e.chills.some((c) => c.left <= 0)) e.chills = e.chills.filter((c) => c.left > 0);
    if (e.frozen > 0) {
      // Đông cứng ngay lập tức; tan băng rồi thì mới nhanh dần lên
      e.pace = Math.min(e.pace, ENEMIES[e.kind].rank === 'unique' ? 1 - FREEZE.unique : 0);
      e.frozen = Math.max(0, e.frozen - dt);
      if (e.frozen === 0) this.on.thaw(e);
    } else e.pace += (1 - e.chill - e.pace) * (1 - Math.exp(-dt * 10));
    e.lag += dt * (1 - e.pace);
  }

  // --- Trúng đòn và chết ----------------------------------------------------

  private strike(e: Enemy, k: Knife | Blade): void {
    k.cast.hit.add(e.id);
    const { critChance, critMultiplier, damage: scale, blade } = k.cast.stats;
    const crit = this.rand() < critChance;
    const damage: Damage = { physical: 0, spell: 0 };
    damage[SKILL.type] = Math.round(this.range(SKILL.damage[0], SKILL.damage[1]) * scale * (crit ? critMultiplier : 1));
    damage.spell += Math.round(damage.physical * blade);
    e.hp -= damage.physical + damage.spell;
    e.sinceHit = 0;
    e.hitAngle = k.angle;
    const push = SKILL.knockback / e.mass;
    e.kx += Math.cos(k.angle) * push;
    e.ky += Math.sin(k.angle) * push;
    this.on.hit(e, damage, crit, k.x, k.y, k.angle);
    if (e.hp <= 0) this.kill(e, k.angle);
  }

  private kill(e: Enemy, angle: number): void {
    if (e.dead) return;
    e.dead = true;
    this.kills++;
    this.dropGems(e, angle);
    this.on.kill(e, angle);
    if (e !== this.boss) return;
    this.boss = null;
    this.bossesKilled++;
    this.nextBossAt = this.time + BOSS.every;
    this.bullets.length = 0;
    for (const g of this.gems) g.pulled = true;
  }

  private sweepDead(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (!this.enemies[i].dead) continue;
      this.enemies[i] = this.enemies[this.enemies.length - 1];
      this.enemies.pop();
    }
  }

  // --- Kinh nghiệm ----------------------------------------------------------

  private dropGems(e: Enemy, angle: number): void {
    const pieces = e.kind === 'boss' ? 30 : 1;
    const value = e.xp / pieces;
    const support = e.kind === 'boss' && this.pickSupport();
    if (support) this.gems.push({ x: e.x, y: e.y, vx: 0, vy: 0, age: 0, value: 0, support, pulled: false, pull: 0 });
    if (this.gems.length + pieces > MAX_GEMS) {
      this.gems[Math.floor(this.rand() * this.gems.length)].value += e.xp;
      return;
    }
    for (let i = 0; i < pieces; i++) {
      const a = pieces > 1 ? this.range(0, Math.PI * 2) : angle + this.range(-0.7, 0.7);
      const s = pieces > 1 ? this.range(80, 330) : this.range(50, 120);
      this.gems.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, value, support: null, pulled: false, pull: 0 });
    }
  }

  /** Bốc ngẫu nhiên một viên ngọc chưa có và đủ điều kiện rơi. */
  private pickSupport(): SupportId | undefined {
    const pool = SUPPORT_IDS.filter((id) => {
      const need = SUPPORT_NEEDS[id];
      const skill = SUPPORT_SKILL[id];
      return !this.supports[id] && (!need || this.supports[need]) && (!skill || this.upgrades[skill] > 0);
    });
    return pool[Math.floor(this.rand() * pool.length)];
  }

  private updateGems(dt: number): void {
    const p = this.player;
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      g.age += dt;
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const d = Math.hypot(dx, dy) || 1;
      const ready = g.age > (g.support ? SUPPORT_REST : 0.35);
      if (!g.pulled && ready && d < PLAYER.magnet && !p.dead) g.pulled = true;
      if (g.pulled && ready) {
        // Lùi nhẹ một nhịp rồi lao vút về phía nhân vật.
        g.pull += dt;
        const speed = -120 + g.pull * 1500;
        g.x += (dx / d) * speed * dt;
        g.y += (dy / d) * speed * dt;
        if (d < 14 + Math.max(0, speed * dt)) {
          this.gems[i] = this.gems[this.gems.length - 1];
          this.gems.pop();
          if (g.support) {
            this.setSupport(g.support, true);
            this.on.support(g.support);
          }
          if (g.value === 0) continue;
          this.on.gem(g.value);
          this.gainXp(g.value);
        }
      } else {
        const f = Math.exp(-dt * 5);
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.vx *= f;
        g.vy *= f;
      }
    }
  }

  gainXp(amount: number): void {
    const p = this.player;
    p.xp += amount;
    while (p.xp >= xpToNext(p.level)) {
      p.xp -= xpToNext(p.level);
      this.levelUp();
    }
  }

  levelUp(): void {
    const p = this.player;
    p.level++;
    // Đã nâng hết mọi thứ thì lên cấp không còn gì để chọn
    if (this.pending < picksLeft(this.upgrades)) this.pending++;
    p.hp = Math.min(PLAYER.hp, p.hp + LEVEL_UP_HEAL);
    for (const e of this.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 190) continue;
      const push = (460 * (1 - d / 240)) / e.mass;
      e.kx += (dx / d) * push;
      e.ky += (dy / d) * push;
    }
    this.on.level(p.level);
  }

  /** Học kỹ năng khởi đầu. Chưa học kỹ năng nào thì nhân vật không có đòn đánh. */
  learn(id: SkillId): void {
    this.upgrades[id] = 1;
  }

  /** Bốc thẻ cho lần lên cấp đang chờ. Người gọi hiện thẻ rồi báo lại bằng `choose`. */
  draft(): UpgradeId[] {
    return draftCards(this.upgrades, this.rand, this.chosen === 0);
  }

  choose(id: UpgradeId): void {
    this.pending--;
    this.chosen++;
    this.upgrades[id]++;
    this.on.upgrade(id);
  }

  /** Đặt thẳng số lần nâng của một nâng cấp (công cụ thử nghiệm). */
  setUpgrade(id: UpgradeId, times: number): void {
    this.upgrades[id] = Math.max(0, Math.min(UPGRADES[id].max, Math.round(times)));
    this.pending = Math.min(this.pending, picksLeft(this.upgrades));
  }

  /** Gắn hoặc tháo một viên ngọc. Overloaded Intensity vô dụng nếu thiếu Pinpoint, nên hai viên kéo theo nhau. */
  setSupport(id: SupportId, on: boolean): void {
    const p = this.player;
    this.supports[id] = on;
    if (id === 'overload' && on) this.supports.pinpoint = true;
    if (id === 'pinpoint' && !on) this.supports.overload = false;
    if (!this.supports.pinpoint) p.intensity = p.drain = 0;
    if (!this.supports.overload) p.overload = p.overloadLeft = p.spilled = 0;
    if (!this.supports.inspire) p.charges = p.chargesLeft = p.chants = 0;
  }

  // --- Quái -----------------------------------------------------------------

  makeEnemy(kind: EnemyKind, x: number, y: number, rise: number): Enemy {
    const s = ENEMIES[kind];
    const hp = kind === 'boss' ? s.hp * (1 + this.bossesKilled * BOSS.hpGrowth) : s.hp * SPAWN.toughness(this.time);
    return {
      id: this.nextId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      kx: 0,
      ky: 0,
      hp: Math.round(hp),
      maxHp: Math.round(hp),
      radius: s.radius,
      tall: s.tall,
      speed: s.speed * this.range(0.85, 1.18),
      damage: s.damage,
      mass: s.mass,
      xp: s.xp,
      scale: s.scale * (kind === 'boss' ? 1 : this.range(0.93, 1.08)),
      face: this.player.x > x ? 1 : -1,
      turn: this.player.x > x ? 1 : -1,
      seed: this.rand(),
      rise,
      riseTotal: rise,
      sinceHit: 99,
      hitAngle: 0,
      cooldown: this.range(1, MAGE.cooldown),
      casting: -1,
      sinceShot: 99,
      walked: 0,
      rest: 0,
      chills: [],
      chill: 0,
      pace: 1,
      lag: 0,
      frozen: 0,
      frozenTotal: 0,
      gap: Math.hypot(this.player.x - x, this.player.y - y),
      dead: false,
    };
  }

  spawn(kind: EnemyKind, x: number, y: number, rise = 0): void {
    const e = this.makeEnemy(kind, x, y, rise);
    this.enemies.push(e);
    if (rise > 0) this.on.rise(e);
  }

  spawnBoss(): void {
    if (this.boss) return;
    const p = this.player;
    const side = this.rand() < 0.5 ? -1 : 1;
    const e = this.makeEnemy('boss', p.x + side * Math.min(260, this.view.w * 0.6), p.y - 70, BOSS.riseTime);
    e.speed = ENEMIES.boss.speed;
    this.boss = e;
    this.bossMind = newBossMind();
    this.on.rise(e);
  }

  private pickKind(): EnemyKind {
    const w = SPAWN.weights(this.time);
    let r = this.rand() * (w.walker + w.runner + w.mage + w.guard);
    if ((r -= w.runner) < 0) return 'runner';
    if ((r -= w.mage) < 0) return 'mage';
    if ((r -= w.guard) < 0) return 'guard';
    return 'walker';
  }

  private updateSpawns(dt: number): void {
    if (!this.boss && this.time >= this.nextBossAt) this.spawnBoss();
    const rate = SPAWN.rate(this.time) * (this.boss ? BOSS.spawnRateWhileAlive : 1);
    if (this.enemies.length >= SPAWN.cap(this.time)) return;
    this.spawnDebt += rate * dt;
    while (this.spawnDebt >= 1) {
      this.spawnDebt--;
      const p = this.player;
      const a = this.range(0, Math.PI * 2);
      if (this.rand() < (this.time < 12 ? 0.85 : 0.4)) {
        const d = this.range(170, 330);
        this.spawn(this.pickKind(), p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, SPAWN.riseTime);
      } else {
        this.spawn(this.pickKind(), p.x + Math.cos(a) * (this.view.w + 60), p.y + Math.sin(a) * (this.view.h + 90));
      }
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const far = Math.max(this.view.w, this.view.h) + 420;
    const decay = Math.exp(-dt * 8);
    const steer = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      // Vừa chết vì Frostblink trong khung hình này, chưa kịp dọn khỏi danh sách
      if (e.dead) continue;
      e.sinceHit += dt;
      if (e.rise > 0) {
        e.rise = Math.max(0, e.rise - dt);
        continue;
      }
      let dx = p.x - e.x;
      let dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > far) {
        // Bị bỏ lại quá xa: vòng ra phía trước mặt người chơi.
        e.x = p.x + (dx / d) * (this.view.w + 60);
        e.y = p.y + (dy / d) * (this.view.h + 90);
        continue;
      }
      dx /= d;
      dy /= d;
      this.updateChill(e, dt);
      const act = dt * e.pace;
      if (act === 0) {
        // Đông cứng: giữ nguyên tư thế giữa chừng bước đi, chỉ còn trượt theo lực đẩy
        e.x += e.kx * dt;
        e.y += e.ky * dt;
        e.kx *= decay;
        e.ky *= decay;
        this.separate(e, i, dt);
        pushOutOfProps(e, e.radius * 0.6);
        continue;
      }
      e.rest -= act;
      e.sinceShot += act;
      e.gap += (d - e.gap) * (1 - Math.exp(-act * 14));
      let want = p.dead || !this.running ? 0 : e.speed;
      if (e.kind === 'mage' && this.running) want = this.updateMage(e, dx, dy, d, act);
      want *= e.pace;

      e.vx += (dx * want - e.vx) * steer;
      e.vy += (dy * want - e.vy) * steer;
      e.x += (e.vx + e.kx) * dt;
      e.y += (e.vy + e.ky) * dt;
      e.walked += Math.hypot(e.vx, e.vy) * dt;
      e.kx *= decay;
      e.ky *= decay;
      if (Math.abs(p.x - e.x) > 12) e.face = p.x > e.x ? 1 : -1;
      e.turn += (e.face - e.turn) * (1 - Math.exp(-dt * 12));

      this.separate(e, i, dt);
      pushOutOfProps(e, e.radius * 0.6);
      if (d < e.radius + PLAYER.bodyRadius) this.bite(e);
    }
  }

  private separate(e: Enemy, index: number, dt: number): void {
    const n = this.grid.near(e.x, e.y, this.near);
    for (let j = 0; j < n; j++) {
      const k = this.near[j];
      if (k === index) continue;
      const o = this.enemies[k];
      if (o.rise > 0) continue;
      const dx = e.x - o.x;
      const dy = e.y - o.y;
      const min = (e.radius + o.radius) * 1.05;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = Math.min(1, dt * 7) * (min - d) * (o.mass / (o.mass + e.mass));
      e.x += (dx / d) * push;
      e.y += (dy / d) * push;
    }
  }

  /** Pháp sư giữ khoảng cách, giơ trượng niệm rồi bắn. Trả về tốc độ tiến (âm là lùi).
   *  `dt` đã nhân với tốc độ hành động, nên bị lạnh thì niệm lâu hơn và bắn thưa hơn. */
  private updateMage(e: Enemy, dx: number, dy: number, d: number, dt: number): number {
    if (e.casting >= 0) {
      e.casting += dt;
      if (e.casting >= MAGE.windup) {
        e.casting = -1;
        e.sinceShot = 0;
        e.cooldown = MAGE.cooldown * this.range(0.85, 1.25);
        const aim = Math.atan2(dy, dx);
        const shots = this.time > 100 ? 3 : 1;
        for (let i = 0; i < shots; i++)
          this.shoot(e.x + dx * 16, e.y + dy * 16, aim + (i - (shots - 1) / 2) * 0.26, MAGE.bulletSpeed, 'orb', false);
        this.on.shoot(e.x, e.y, false);
      }
      return 0;
    }
    e.cooldown -= dt;
    if (e.cooldown <= 0 && d < MAGE.range + 90 && !this.player.dead) e.casting = 0;
    if (this.player.dead) return 0;
    return d > MAGE.range ? e.speed : d < MAGE.range * 0.6 ? -e.speed * 0.8 : 0;
  }

  // --- Đạn của quái ---------------------------------------------------------

  shoot(x: number, y: number, angle: number, speed: number, kind: BulletKind, boss: boolean): void {
    if (this.bullets.length >= MAX_BULLETS) return;
    const r = kind === 'orb' ? (boss ? 8 : 7) : 5;
    this.bullets.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 6.5, r, kind, boss });
  }

  private updateBullets(dt: number): void {
    const p = this.player;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const hit = Math.hypot(b.x - p.x, b.y - p.y) < b.r + PLAYER.bulletRadius;
      if (hit && !p.dead) this.damagePlayer(BULLET_DAMAGE);
      if (b.age < b.life && !(hit && !p.dead)) continue;
      this.bullets[i] = this.bullets[this.bullets.length - 1];
      this.bullets.pop();
    }
  }
}
