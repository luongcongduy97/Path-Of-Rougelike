import { CHARACTER } from '../data/character.ts';
import { ETHEREAL_KNIVES, GEMS, type Gem, type GemId } from '../data/ethereal-knives.ts';
import { addMods } from '../data/mods.ts';
import { MONSTER, RESTLESS_SKELETON } from '../data/restless-skeleton.ts';
import { SPELL_SUPPRESSION } from '../data/spell.ts';
import { UNVERIFIED } from '../data/unverified.ts';
import { Entropy, hitChance } from './formulas.ts';
import { characterSheet, gearMods, monsterSheet, passiveMods, physicalHit, skillSheet, type CharacterSheet, type Hit, type MonsterSheet, type SkillSheet } from './stats.ts';

// Luật chơi. Toạ độ nằm trên mặt đất, tính bằng đơn vị của Path of Exile (10 đơn vị là 1 mét).
// Không đụng tới three.js hay DOM, nên chạy thử được bằng Node.

/** Cấu hình của một ván thử. */
export interface Setup {
  /** Cấp nhân vật, cấp ngọc và chất lượng luôn ở mức cao nhất; chỉ test mới đặt khác đi. */
  characterLevel: number;
  gem: GemId;
  gemLevel: number;
  quality: number;
  ringOfBlades: boolean;
  /** `id` trong `ENCHANTS`, rỗng là mũ không có enchant. */
  enchant: string;
  /** `id` trong `PASSIVES` của các điểm nội tại đã lấy. */
  passives: readonly string[];
  monsterLevel: number;
  /** Số quái luôn có trên sân. */
  monsterCount: number;
  /** Bản đồ có mod Oppressive: quái suppress sát thương phép. */
  oppressive: boolean;
  /** Đứng yên thì tự phóng vào con quái gần nhất trong tầm dao. */
  autoCast: boolean;
  immortal: boolean;
  freeMana: boolean;
}

export const DEFAULT_SETUP: Setup = {
  characterLevel: CHARACTER.maxLevel,
  gem: 'knives',
  gemLevel: ETHEREAL_KNIVES.maxLevel,
  quality: ETHEREAL_KNIVES.maxQuality,
  ringOfBlades: false,
  enchant: '',
  passives: [],
  // Cấp 68 là nơi bắt đầu đánh bản đồ
  monsterLevel: 68,
  monsterCount: 6,
  oppressive: false,
  autoCast: true,
  immortal: false,
  freeMana: false,
};

/** Những thứ chỉnh được trong bảng, và được nhớ lại sau khi tải lại trang. */
export const ADJUSTABLE = ['gem', 'ringOfBlades', 'enchant', 'passives', 'monsterLevel', 'monsterCount', 'oppressive', 'autoCast', 'immortal', 'freeMana'] as const satisfies readonly (keyof Setup)[];

export interface Point {
  x: number;
  y: number;
}

export interface Player extends Point {
  vx: number;
  vy: number;
  life: number;
  mana: number;
  /** Lần niệm đang diễn ra. Chí mạng gieo một lần cho cả lượt dao. */
  cast: { t: number; angle: number; crit: boolean; launched: boolean } | null;
  /** Hướng niệm gần nhất. */
  aim: number;
  casts: number;
  sinceLaunch: number;
  sinceHurt: number;
  dead: boolean;
}

/** Các dao phóng cùng một lượt: một mục tiêu chỉ trúng một dao trong lượt. */
interface Volley {
  crit: boolean;
  lingering: Gem['lingering'];
  struck: Set<Monster>;
}

export interface Knife extends Point {
  angle: number;
  speed: number;
  /** Số giây còn bay. */
  left: number;
  age: number;
  /** Còn xuyên được bao nhiêu mục tiêu. */
  pierce: number;
  volley: Volley;
}

/** Lingering Blade: dao cắm lại trên đất, chờ kỹ năng khác dùng. Tự nó không gây sát thương. */
export interface Blade extends Point {
  angle: number;
  age: number;
  /** Số giây còn lại. */
  left: number;
}

export interface Monster extends Point {
  vx: number;
  vy: number;
  life: number;
  /** Số giây còn lại để trồi hẳn lên. Lúc này chưa đánh ai và chưa bị trúng đòn. */
  rise: number;
  /** Đã vung kiếm được bao nhiêu giây; -1 là không đánh. */
  attack: number;
  struck: boolean;
  /** Vào gần chừng này thì vung kiếm. */
  reach: number;
  walked: number;
  sinceHit: number;
  hitAngle: number;
  seed: number;
}

export interface Listener {
  cast(): void;
  launch(angle: number): void;
  hit(m: Monster, hit: Hit, angle: number): void;
  kill(m: Monster, angle: number): void;
  hurt(hit: Hit): void;
  evade(): void;
  rise(m: Monster): void;
  noMana(): void;
  died(): void;
}

export const RISE_TIME = 0.8;
/** DPS đo được tính trên chừng này giây gần nhất. */
export const METER_SPAN = 5;

const LOST_DISTANCE = 170;
const TAU = Math.PI * 2;

export class Game {
  setup!: Setup;
  character!: CharacterSheet;
  skill!: SkillSheet;
  monster!: MonsterSheet;

  time = 0;
  readonly player: Player = { x: 0, y: 0, vx: 0, vy: 0, life: 0, mana: 0, cast: null, aim: 0, casts: 0, sinceLaunch: 9, sinceHurt: 9, dead: false };
  readonly monsters: Monster[] = [];
  readonly knives: Knife[] = [];
  /** Cũ trước, mới sau. */
  readonly blades: Blade[] = [];

  /** Ý muốn của người chơi: hướng phím, điểm bấm chuột, điểm ngắm, có đang giữ nút kỹ năng không. */
  readonly steer: Point = { x: 0, y: 0 };
  goal: Point | null = null;
  readonly aimAt: Point = { x: 1, y: 0 };
  casting = false;

  kills = 0;
  lastHit: Hit | null = null;
  private damage: { at: number; amount: number }[] = [];
  private meterStart = -1;

  private readonly on: Partial<Listener>;
  private readonly random: () => number;
  private readonly entropy: Entropy;
  private spawnWait = 0;
  private sinceNoMana = 9;
  /** Số giây bị chặn đường liên tục khi đang đi tới điểm đã bấm. */
  private stuck = 0;

  constructor(setup: Setup, on: Partial<Listener> = {}, random: () => number = Math.random) {
    this.on = on;
    this.random = random;
    this.entropy = new Entropy(random);
    this.apply(setup);
  }

  /** Đổi cấp nhân vật, ngọc hoặc quái giữa chừng. */
  apply(next: Setup): void {
    const old = this.setup as Setup | undefined;
    this.setup = { ...next };
    const mods = addMods(gearMods(next.ringOfBlades, next.enchant), passiveMods(next.passives));
    this.character = characterSheet(next.characterLevel, mods);
    this.skill = skillSheet(next.gemLevel, next.quality, this.character, mods, GEMS[next.gem]);
    this.monster = monsterSheet(next.monsterLevel, next.oppressive);
    if (old?.characterLevel !== next.characterLevel) this.refill();
    // Bỏ bớt điểm nội tại thì máu và năng lượng không được vượt mức tối đa mới
    this.player.life = Math.min(this.player.life, this.character.life);
    this.player.mana = Math.min(this.player.mana, this.character.mana);
    if (old?.monsterLevel !== next.monsterLevel) this.monsters.length = 0;
    else this.monsters.length = Math.min(this.monsters.length, next.monsterCount);
    this.resetMeter();
  }

  revive(): void {
    this.player.dead = false;
    this.player.cast = null;
    this.player.sinceHurt = 9;
    this.goal = null;
    this.monsters.length = this.knives.length = this.blades.length = 0;
    this.refill();
  }

  private refill(): void {
    this.player.life = this.character.life;
    this.player.mana = this.character.mana;
  }

  resetMeter(): void {
    this.damage.length = 0;
    this.meterStart = -1;
    this.kills = 0;
    this.lastHit = null;
  }

  /** Tổng sát thương mỗi giây lên mọi mục tiêu, trong mấy giây gần nhất. */
  get measuredDps(): number {
    while (this.damage.length && this.damage[0].at < this.time - METER_SPAN) this.damage.shift();
    if (this.meterStart < 0) return 0;
    const span = Math.min(METER_SPAN, Math.max(1, this.time - this.meterStart));
    return this.damage.reduce((sum, d) => sum + d.amount, 0) / span;
  }

  update(dt: number): void {
    this.time += dt;
    this.updatePlayer(dt);
    this.updateBlades(dt);
    this.updateKnives(dt);
    this.updateMonsters(dt);
    this.spawn(dt);
  }

  // --- Nhân vật ----------------------------------------------------------------

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.vx = p.vy = 0;
    p.sinceLaunch += dt;
    p.sinceHurt += dt;
    this.sinceNoMana += dt;
    if (p.dead) return;
    p.mana = Math.min(this.character.mana, p.mana + this.character.manaRegen * dt);

    // Niệm phép thì đứng yên. Phần thời gian lẻ của khung hình được chuyển sang lượt niệm sau,
    // để tốc độ niệm đúng từng phần nghìn giây ở mọi tốc độ khung hình.
    const { castTime } = this.skill;
    let left = dt;
    while (left > 1e-9) {
      if (!p.cast && !this.decideCast()) break;
      const c = p.cast!;
      const step = Math.min(left, castTime - c.t);
      c.t += step;
      left -= step;
      if (!c.launched && c.t >= castTime * UNVERIFIED.castPoint - 1e-9) this.launch(left);
      if (c.t >= castTime - 1e-9) p.cast = null;
    }
    if (left > 1e-9) this.walk(left);
  }

  /** Giữ nút thì phóng về phía con trỏ. Không thì tự đánh, nhưng chỉ khi người chơi không muốn đi. */
  private decideCast(): boolean {
    if (this.casting) return this.startCast(this.aimAt, true);
    if (!this.setup.autoCast || this.steer.x || this.steer.y || this.goal) return false;
    // Chờ quái vào tới tầm của con dao chậm nhất, như cách game chọn khoảng cách dùng kỹ năng này:
    // "where you'll (almost) always hit something at that range" (Mark_GGG, diễn đàn chủ đề 30765)
    const target = this.nearest(this.skill.range.least + UNVERIFIED.knifeRadius + UNVERIFIED.skeletonRadius);
    return target !== null && this.startCast(target, false);
  }

  private nearest(within: number): Monster | null {
    let best: Monster | null = null;
    for (const m of this.monsters) {
      const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      if (m.rise > 0 || d > within) continue;
      within = d;
      best = m;
    }
    return best;
  }

  private startCast(at: Point, manual: boolean): boolean {
    const p = this.player;
    const free = this.setup.freeMana;
    if (!free && p.mana < this.skill.mana) {
      if (manual && this.sinceNoMana > 1) {
        this.sinceNoMana = 0;
        this.on.noMana?.();
      }
      return false;
    }
    if (!free) p.mana -= this.skill.mana;
    p.aim = Math.atan2(at.y - p.y, at.x - p.x);
    p.cast = { t: 0, angle: p.aim, crit: this.random() * 100 < this.skill.critChance, launched: false };
    this.goal = null;
    this.on.cast?.();
    return true;
  }

  /** `late` là số giây đã trôi qua kể từ đúng lúc dao phải rời tay. */
  private launch(late: number): void {
    const p = this.player;
    const c = p.cast!;
    const { projectiles: n, speed, mods, circle } = this.skill;
    const { arcDegrees, arcJitter, speedVariation, projectileLife } = ETHEREAL_KNIVES;
    const either = () => this.random() * 2 - 1;
    const volley: Volley = { crit: c.crit, lingering: this.skill.gem.lingering, struck: new Set() };
    c.launched = true;
    p.casts++;
    p.sinceLaunch = late;
    for (let i = 0; i < n; i++) {
      // Vòng tròn thì chia đều 360 độ, con đầu tiên bay về phía đang ngắm
      const degrees = (circle ? (i / n) * 360 : (i / (n - 1) - 0.5) * arcDegrees) + either() * arcJitter;
      this.knives.push({ x: p.x, y: p.y, angle: c.angle + (degrees * Math.PI) / 180, speed: speed * (1 + either() * speedVariation), left: projectileLife, age: 0, pierce: mods.pierce, volley });
    }
    this.on.launch?.(c.angle);
  }

  private walk(dt: number): void {
    const p = this.player;
    let { x, y } = this.steer;
    let most = Infinity;
    if (x || y) this.goal = null;
    else if (this.goal) {
      x = this.goal.x - p.x;
      y = this.goal.y - p.y;
      most = Math.hypot(x, y);
      if (most < 0.3) {
        this.goal = null;
        return;
      }
    } else return;
    const d = Math.hypot(x, y);
    const step = Math.min(most, this.character.moveSpeed * dt);
    const from = { x: p.x, y: p.y };
    p.x += (x / d) * step;
    p.y += (y / d) * step;
    p.vx = (x / d) * this.character.moveSpeed;
    p.vy = (y / d) * this.character.moveSpeed;
    // Quái chặn đường: không đi xuyên qua thân chúng được
    const min = CHARACTER.radius + UNVERIFIED.skeletonRadius;
    for (const m of this.monsters) {
      const dx = p.x - m.x;
      const dy = p.y - m.y;
      const gap = Math.hypot(dx, dy);
      if (m.rise > 0 || gap >= min || gap === 0) continue;
      p.x = m.x + (dx / gap) * min;
      p.y = m.y + (dy / gap) * min;
    }
    // Bị quái chặn không tới được điểm đã bấm thì thôi đi nữa, để còn đứng lại đánh
    const moved = Math.hypot(p.x - from.x, p.y - from.y);
    this.stuck = this.goal && moved < step * 0.3 ? this.stuck + dt : 0;
    if (this.stuck > 0.25) this.goal = null;
  }

  // --- Dao ---------------------------------------------------------------------

  private updateKnives(dt: number): void {
    for (let i = this.knives.length - 1; i >= 0; i--) {
      const k = this.knives[i];
      let length = k.speed * Math.min(dt, k.left);
      let gone = false;
      while (!gone) {
        const { target, at } = this.firstOnPath(k, length);
        k.x += Math.cos(k.angle) * at;
        k.y += Math.sin(k.angle) * at;
        length -= at;
        if (!target) break;
        k.volley.struck.add(target);
        this.strike(target, k);
        // Xuyên thì bay tiếp, hết lượt xuyên thì mất dao
        gone = k.pierce-- <= 0;
      }
      k.left -= dt;
      k.age += dt;
      if (!gone && k.left > 0) continue;
      this.knives.splice(i, 1);
      if (k.volley.lingering) this.plant(k, k.volley.lingering);
    }
  }

  /** Dao cắm lại ở chỗ nó dừng: nơi trúng đích hoặc cuối đường bay. Quá số lượng thì con cũ nhất biến mất. */
  private plant(k: Knife, { duration, max }: { duration: number; max: number }): void {
    this.blades.push({ x: k.x, y: k.y, angle: k.angle, age: 0, left: duration });
    if (this.blades.length > max) this.blades.splice(0, this.blades.length - max);
  }

  /** Đổi sang ngọc khác thì dao đã cắm vẫn còn cho tới khi hết giờ, như trong game. */
  private updateBlades(dt: number): void {
    for (const b of this.blades) {
      b.age += dt;
      b.left -= dt;
    }
    while (this.blades.length && this.blades[0].left <= 0) this.blades.shift();
  }

  /** Mục tiêu đầu tiên trên đoạn đường `length` sắp bay, bỏ qua kẻ đã trúng dao cùng lượt. */
  private firstOnPath(k: Knife, length: number): { target: Monster | null; at: number } {
    const reach = UNVERIFIED.knifeRadius + UNVERIFIED.skeletonRadius;
    const ux = Math.cos(k.angle);
    const uy = Math.sin(k.angle);
    let target: Monster | null = null;
    let at = length;
    for (const m of this.monsters) {
      if (m.rise > 0 || k.volley.struck.has(m)) continue;
      const dx = m.x - k.x;
      const dy = m.y - k.y;
      const along = Math.min(length, Math.max(0, dx * ux + dy * uy));
      if ((along < at || (!target && along <= at)) && Math.hypot(dx - ux * along, dy - uy * along) <= reach) {
        target = m;
        at = along;
      }
    }
    return { target, at };
  }

  /** Dao là phép: chạm là trúng, không xét chính xác hay né tránh. Chỉ suppress mới chặn riêng được nó. */
  private strike(m: Monster, k: Knife): void {
    const { hitMin, hitMax, critMultiplier } = this.skill;
    const suppressed = this.random() * 100 < this.monster.suppressChance ? SPELL_SUPPRESSION.prevented : 0;
    const hit = physicalHit(hitMin, hitMax, this.random(), k.volley.crit ? critMultiplier : null, this.monster.armour, MONSTER.maxPhysicalReduction, suppressed);
    m.life -= hit.final;
    m.sinceHit = 0;
    m.hitAngle = k.angle;
    this.lastHit = hit;
    if (this.meterStart < 0) this.meterStart = this.time;
    this.damage.push({ at: this.time, amount: hit.final });
    this.on.hit?.(m, hit, k.angle);
    if (m.life > 0) return;
    this.kills++;
    this.monsters.splice(this.monsters.indexOf(m), 1);
    this.on.kill?.(m, k.angle);
  }

  // --- Quái --------------------------------------------------------------------

  private updateMonsters(dt: number): void {
    const p = this.player;
    const list = this.monsters;
    const { attackTime, attackRange } = RESTLESS_SKELETON;
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      m.sinceHit += dt;
      m.vx = m.vy = 0;
      if (m.rise > 0) {
        m.rise -= dt;
        continue;
      }
      const dx = p.x - m.x;
      const dy = p.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > LOST_DISTANCE) {
        list.splice(i, 1);
        continue;
      }
      const gap = d - CHARACTER.radius - UNVERIFIED.skeletonRadius;
      if (m.attack >= 0) {
        m.attack += dt;
        if (!m.struck && m.attack >= attackTime * UNVERIFIED.attackPoint) {
          m.struck = true;
          if (gap <= attackRange[1]) this.swing();
        }
        if (m.attack < attackTime) continue;
        m.struck = false;
        m.attack = !p.dead && gap <= m.reach ? m.attack - attackTime : -1;
      } else if (!p.dead && gap <= m.reach) m.attack = 0;
      if (m.attack >= 0 || p.dead) continue;
      const v = UNVERIFIED.skeletonSpeed;
      const step = Math.min(v * dt, gap);
      m.x += (dx / d) * step;
      m.y += (dy / d) * step;
      m.vx = (dx / d) * v;
      m.vy = (dy / d) * v;
      m.walked += step;
    }
    this.separate();
  }

  /** Quái không đứng chồng lên nhau, và không bị đồng bọn đẩy vào trong người chơi. */
  private separate(): void {
    const list = this.monsters;
    const min = UNVERIFIED.skeletonSpacing;
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const dx = list[j].x - list[i].x;
        const dy = list[j].y - list[i].y;
        const d = Math.hypot(dx, dy);
        if (d >= min || d === 0) continue;
        const push = ((min - d) / d) * 0.25;
        list[i].x -= dx * push;
        list[i].y -= dy * push;
        list[j].x += dx * push;
        list[j].y += dy * push;
      }
    const p = this.player;
    const body = CHARACTER.radius + UNVERIFIED.skeletonRadius;
    for (const m of list) {
      const dx = m.x - p.x;
      const dy = m.y - p.y;
      const d = Math.hypot(dx, dy);
      if (m.rise > 0 || d >= body || d === 0) continue;
      m.x = p.x + (dx / d) * body;
      m.y = p.y + (dy / d) * body;
    }
  }

  /** Một nhát kiếm của quái vung tới người chơi. Đây là đòn đánh: né được, và không suppress được. */
  private swing(): void {
    const p = this.player;
    if (p.dead) return;
    const m = this.monster;
    const chance = hitChance(m.accuracy, this.character.evasion);
    if (!this.entropy.hits(chance, this.time)) return this.on.evade?.();
    // Chí mạng của đòn đánh phải qua thêm một lần kiểm tra chính xác
    const crit = this.random() * 100 < m.critChance && this.random() * 100 < chance;
    const hit = physicalHit(m.min, m.max, this.random(), crit ? m.critMultiplier : null, this.character.armour, CHARACTER.maxPhysicalReduction);
    p.sinceHurt = 0;
    if (!this.setup.immortal) p.life = Math.max(0, p.life - hit.final);
    this.on.hurt?.(hit);
    if (p.life > 0) return;
    p.dead = true;
    p.cast = null;
    this.goal = null;
    this.on.died?.();
  }

  private spawn(dt: number): void {
    this.spawnWait -= dt;
    if (this.player.dead || this.spawnWait > 0 || this.monsters.length >= this.setup.monsterCount) return;
    this.spawnWait = 0.1;
    const a = this.random() * TAU;
    const d = 50 + this.random() * 30;
    this.addMonster(this.player.x + Math.cos(a) * d, this.player.y + Math.sin(a) * d);
  }

  addMonster(x: number, y: number, rise = RISE_TIME): Monster {
    const [near, far] = RESTLESS_SKELETON.attackRange;
    const m: Monster = {
      x, y, vx: 0, vy: 0, rise,
      life: this.monster.life,
      attack: -1, struck: false,
      reach: near + this.random() * (far - near),
      walked: 0, sinceHit: 9, hitAngle: 0,
      seed: this.random(),
    };
    this.monsters.push(m);
    if (rise > 0) this.on.rise?.(m);
    return m;
  }
}
