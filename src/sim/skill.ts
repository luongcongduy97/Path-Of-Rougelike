import { DRAFT, SKILL, UPGRADES, type UpgradeId } from '../config.ts';

/** Số lần đã chọn từng nâng cấp của Ethereal Knives. */
export type Upgrades = Record<UpgradeId, number>;

export const noUpgrades = (): Upgrades => ({ damage: 0, crit: 0, haste: 0, speed: 0, pierce: 0, knives: 0, ring: 0 });

export interface KnifeStats {
  knives: number;
  /** Hệ số nhân sát thương. */
  damage: number;
  critChance: number;
  /** Số giây giữa hai lượt tung chiêu. */
  interval: number;
  speed: number;
  /** Số kẻ địch dao xuyên qua trước khi biến mất. */
  pierce: number;
  /** Ring of Blades: dao bay ra theo hình tròn thay vì hình nón. */
  ring: boolean;
}

export function knifeStats(u: Upgrades): KnifeStats {
  return {
    knives: 1 + u.knives * UPGRADES.knives.step,
    damage: 1 + u.damage * UPGRADES.damage.step,
    critChance: Math.min(1, SKILL.critChance + u.crit * UPGRADES.crit.step),
    interval: SKILL.interval / (1 + u.haste * UPGRADES.haste.step),
    speed: SKILL.speed * (1 + u.speed * UPGRADES.speed.step),
    pierce: u.pierce * UPGRADES.pierce.step,
    ring: u.ring > 0,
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

/** Bốc các thẻ cho một lần lên cấp: không trùng nhau, bỏ nâng cấp đã đạt tối đa.
 *  Ring of Blades chỉ thỉnh thoảng xuất hiện, và không bao giờ ra lại sau khi đã nhận. */
export function draftCards(u: Upgrades, rand: () => number): UpgradeId[] {
  const open = (id: UpgradeId) => u[id] < UPGRADES[id].max;
  const pool = (['damage', 'crit', 'haste', 'speed', 'pierce', 'knives'] as UpgradeId[]).filter(open);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const cards = pool.slice(0, DRAFT.cards);
  if (open('ring') && rand() < DRAFT.ringChance) cards[Math.min(cards.length, DRAFT.cards - 1)] = 'ring';
  return cards;
}
