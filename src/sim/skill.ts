import { CRIT_POWER, DRAFT, EMPOWER, INSPIRE, OVERLOAD, PINPOINT, SKILL, SPELLBLADE, UPGRADES, type DamageType, type SkillKind, type UpgradeId } from '../config.ts';

const IDS = Object.keys(UPGRADES) as UpgradeId[];

/** Số lần đã chọn từng nâng cấp của Ethereal Knives. */
export type Upgrades = Record<UpgradeId, number>;

export const noUpgrades = (): Upgrades => ({ damage: 0, crit: 0, haste: 0, speed: 0, pierce: 0, knives: 0, ring: 0, linger: 0 });

/** Cấp thật của các nâng cấp khi có ngọc Empower. Thẻ độc nhất không được cộng. */
export function empowered(u: Upgrades): Upgrades {
  const levels = { ...u };
  for (const id of IDS) if (!UPGRADES[id].unique) levels[id] += EMPOWER.levels;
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

const isOpen = (u: Upgrades, id: UpgradeId) => u[id] < UPGRADES[id].max;

/** Còn chọn được bao nhiêu lần nữa, tính gộp mọi nâng cấp. */
export const picksLeft = (u: Upgrades) => IDS.reduce((n, id) => n + UPGRADES[id].max - u[id], 0);

function shuffle<T>(list: T[], rand: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Bốc các thẻ cho một lần lên cấp: không trùng nhau, bỏ nâng cấp đã đạt tối đa.
 *  Mỗi lần có nhiều nhất một thẻ độc nhất, và thẻ đã nhận thì không bao giờ ra lại. */
export function draftCards(u: Upgrades, rand: () => number): UpgradeId[] {
  const open = shuffle(IDS.filter((id) => isOpen(u, id)), rand);
  const cards = open.filter((id) => !UPGRADES[id].unique).slice(0, DRAFT.cards);
  const uniques = open.filter((id) => UPGRADES[id].unique);
  if (cards.length === 0) return uniques;
  const lucky = uniques.find(() => rand() < DRAFT.uniqueChance);
  if (lucky) cards[Math.min(cards.length, DRAFT.cards - 1)] = lucky;
  return cards;
}
