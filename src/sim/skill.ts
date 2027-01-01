import { CHILL, CRIT_POWER, DRAFT, EMPOWER, FREEZE, FROSTBLINK, INSPIRE, OVERLOAD, PINPOINT, SKILL, SPELLBLADE, UPGRADES, type DamageType, type Rank, type SkillKind, type UpgradeId } from '../config.ts';

const IDS = Object.keys(UPGRADES) as UpgradeId[];

/** Số lần đã chọn từng nâng cấp, của mọi kỹ năng. */
export type Upgrades = Record<UpgradeId, number>;

export const noUpgrades = () => Object.fromEntries(IDS.map((id) => [id, 0])) as Upgrades;

/** Cấp thật của các nâng cấp khi có ngọc Empower. Thẻ độc nhất và thẻ học kỹ năng không được cộng. */
export function empowered(u: Upgrades): Upgrades {
  const levels = { ...u };
  for (const id of IDS) if (UPGRADES[id].max > 1) levels[id] += EMPOWER.levels;
  return levels;
}

export interface KnifeStats {
  knives: number;
  /** Hệ số nhân sát thương. */
  damage: number;
  /** Mỗi cú đánh gây thêm sát thương phép bằng bao nhiêu phần sát thương vật lý (ngọc Spellblade). */
  blade: number;
  /** Số tầng Cường độ lúc phóng (ngọc Pinpoint). */
  intensity: number;
  critChance: number;
  /** Chí mạng gây gấp bao nhiêu lần sát thương. */
  critMultiplier: number;
  /** Số giây giữa hai lượt tung chiêu. */
  interval: number;
  speed: number;
  reach: number;
  /** Số kẻ địch dao xuyên qua trước khi biến mất. */
  pierce: number;
  /** Ring of Blades: dao bay ra theo hình tròn thay vì hình nón. */
  ring: boolean;
  /** Lingering Blades: dao nằm lại nơi nó trúng đích hoặc nơi xa nhất nó bay tới. */
  linger: boolean;
}

/** Phần của ngọc hỗ trợ. */
export interface Support {
  pinpoint: boolean;
  /** Số tầng Cường độ, Quá tải và Cảm hứng. */
  intensity: number;
  overload: number;
  inspiration: boolean;
  charges: number;
  spellblade: boolean;
}

const BARE: Support = { pinpoint: false, intensity: 0, overload: 0, inspiration: false, charges: 0, spellblade: false };

/** Hệ số tăng riêng cho từng loại sát thương. */
export const typeBonus = (type: DamageType, charges: number) => 1 + (type === 'spell' ? charges * INSPIRE.spell : 0);

/** Phần sát thương phép Spellblade thêm vào mỗi cú đánh, đã tính Cảm hứng. Chiêu diện rộng và hào quang thì không có. */
export const bladeShare = (kind: SkillKind, charges: number) => (kind === 'hit' ? SPELLBLADE.share * typeBonus('spell', charges) : 0);

/** `u` là cấp thật, đã tính ngọc Empower. */
export function knifeStats(u: Upgrades, { pinpoint, intensity, overload, inspiration, charges, spellblade } = BARE): KnifeStats {
  return {
    knives: Math.max(1, 1 + u.knives * UPGRADES.knives.step + (pinpoint ? PINPOINT.knives - intensity : 0)),
    damage: (1 + u.damage * UPGRADES.damage.step) * (pinpoint ? (1 - PINPOINT.less) * (1 + intensity * PINPOINT.more) : 1) * typeBonus(SKILL.type, charges),
    blade: spellblade ? bladeShare(SKILL.kind, charges) : 0,
    intensity,
    critChance: Math.min(1, SKILL.critChance + u.crit * UPGRADES.crit.step + overload * OVERLOAD.crit + charges * INSPIRE.crit),
    critMultiplier: SKILL.critMultiplier + u.crit * CRIT_POWER + overload * OVERLOAD.power,
    interval: SKILL.interval / (1 + u.haste * UPGRADES.haste.step) / (inspiration ? 1 + INSPIRE.haste : 1),
    speed: SKILL.speed * (1 + u.speed * UPGRADES.speed.step),
    reach: SKILL.reach * (1 + u.speed * UPGRADES.speed.step),
    pierce: u.pierce * UPGRADES.pierce.step,
    ring: u.ring > 0,
    linger: u.linger > 0,
  };
}

/** Góc của từng dao so với hướng ngắm, trải đều trong vòng cung cố định.
 *  Luôn có một dao bay thẳng vào mục tiêu; số dao chẵn thì lệch nửa bước sang `side`. */
export function fanAngles(knives: number, side: number): number[] {
  const step = SKILL.arc / knives;
  const first = -(SKILL.arc - step) / 2 + (knives % 2 === 0 ? (side * step) / 2 : 0);
  return Array.from({ length: knives }, (_, i) => first + i * step);
}

/** Ring of Blades: trải đều cả vòng tròn, dao đầu tiên bay thẳng vào mục tiêu. */
export function ringAngles(knives: number): number[] {
  return Array.from({ length: knives }, (_, i) => (i / knives) * Math.PI * 2);
}

export interface FrostStats {
  /** Hệ số nhân sát thương. */
  damage: number;
  critChance: number;
  critMultiplier: number;
  /** Bán kính ngang của mỗi vùng băng. */
  radius: number;
  distance: number;
  /** Tốc độ hồi chiêu tăng thêm cho mỗi con quái trong vùng băng, theo bậc. */
  recovery: Record<Rank, number>;
}

/** Chỉ số Frostblink, hoặc `null` khi chưa học kỹ năng này. `u` là cấp thật.
 *  Cảm hứng (`charges`) và Quá tải (`overload`) là hiệu ứng trên người nhân vật nên tính cho cả kỹ năng này. */
export function frostStats(u: Upgrades, charges = 0, overload = 0): FrostStats | null {
  if (!u.frostblink) return null;
  const picks = u.frostRecovery * UPGRADES.frostRecovery.step;
  const { normal, rare, unique } = FROSTBLINK.recovery;
  return {
    damage: (1 + u.frostDamage * UPGRADES.frostDamage.step) * typeBonus(FROSTBLINK.type, charges),
    critChance: Math.min(1, FROSTBLINK.critChance + u.frostCrit * UPGRADES.frostCrit.step + overload * OVERLOAD.crit + charges * INSPIRE.crit),
    critMultiplier: FROSTBLINK.critMultiplier + u.frostCrit * CRIT_POWER + overload * OVERLOAD.power,
    radius: FROSTBLINK.radius * (1 + u.frostArea * UPGRADES.frostArea.step),
    distance: FROSTBLINK.distance * (1 + u.frostDistance * UPGRADES.frostDistance.step),
    recovery: { normal: normal * picks, rare: rare * picks, unique: unique * picks },
  };
}

/** Hồi chiêu của một lần Frostblink, tính theo bậc của những con quái nằm trong vùng băng. */
export function frostCooldown(s: FrostStats, ranks: Rank[]): number {
  const faster = ranks.reduce((sum, r) => sum + s.recovery[r], 0);
  return Math.max(FROSTBLINK.minCooldown, FROSTBLINK.cooldown / (1 + faster));
}

/** Mức chậm do một đòn băng gây ra, 0 là quá yếu nên không bị lạnh. `threshold` là máu tối đa của quái,
 *  `more` là phần tăng hiệu quả làm lạnh của người đánh, tính trước khi áp sàn và trần. */
export function chillEffect(damage: number, threshold: number, more = 0): number {
  const effect = CHILL.scale * (damage / threshold) ** CHILL.power * (1 + more);
  return effect < CHILL.min ? 0 : Math.min(CHILL.max, effect);
}

/** Số giây đóng băng do một đòn băng chí mạng, 0 là quá yếu nên không đóng băng được. */
export function freezeTime(damage: number, threshold: number): number {
  const time = (damage / threshold) * 100 * FREEZE.perPercent;
  return time < FREEZE.min ? 0 : Math.min(FREEZE.max, time);
}

/** Chiều ngược lại của `chillEffect`: muốn chậm `effect` thì đòn băng phải lấy đi bao nhiêu phần máu tối đa. */
export const chillCost = (effect: number) => (effect / CHILL.scale) ** (1 / CHILL.power);

const isOpen = (u: Upgrades, id: UpgradeId) => {
  const { max, of } = UPGRADES[id];
  return u[id] < max && (!of || u[of] > 0);
};

/** Còn chọn được bao nhiêu lần nữa, tính gộp mọi nâng cấp, kể cả của kỹ năng chưa học. */
export const picksLeft = (u: Upgrades) => IDS.reduce((n, id) => n + UPGRADES[id].max - u[id], 0);

function shuffle<T>(list: T[], rand: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Bốc các thẻ cho một lần lên cấp: không trùng nhau, bỏ nâng cấp đã đạt tối đa hoặc của kỹ năng chưa học.
 *  Mỗi lần có nhiều nhất một thẻ độc nhất, và thẻ đã nhận thì không bao giờ ra lại.
 *  Lần lên cấp đầu tiên (`first`) luôn có thẻ học kỹ năng chưa chọn, đứng đầu. */
export function draftCards(u: Upgrades, rand: () => number, first = false): UpgradeId[] {
  const open = shuffle(IDS.filter((id) => isOpen(u, id)), rand);
  const common = open.filter((id) => !UPGRADES[id].unique);
  if (first) common.sort((a, b) => Number(UPGRADES[b].skill ?? false) - Number(UPGRADES[a].skill ?? false));
  const cards = common.slice(0, DRAFT.cards);
  const uniques = open.filter((id) => UPGRADES[id].unique);
  if (cards.length === 0) return uniques;
  const lucky = uniques.find(() => rand() < DRAFT.uniqueChance);
  if (lucky) cards[Math.min(cards.length, DRAFT.cards - 1)] = lucky;
  return cards;
}
