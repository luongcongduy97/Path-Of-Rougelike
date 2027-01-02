/** Mọi thứ mà đồ và cây nội tại cộng cho nhân vật. Các món cộng dồn với nhau trước rồi mới nhân. */
export interface Mods {
  /** Phần trăm increased Damage, gồm cả increased Physical Damage vì Ethereal Knives gây sát thương vật lý. */
  damage: number;
  /** Phần trăm increased Spell Damage. Chỉ cộng cho phép, không cộng cho đòn đánh hay sát thương theo thời gian. */
  spellDamage: number;
  /** Phần trăm increased Spell Critical Strike Chance. */
  spellCrit: number;
  /** Phần trăm Critical Strike Multiplier cho Spell Damage, cộng thẳng vào 150% gốc. */
  spellCritMultiplier: number;
  /** Phần trăm increased Cast Speed. */
  castSpeed: number;
  /** Phần trăm increased Projectile Speed. */
  projectileSpeed: number;
  /** Số mục tiêu xuyên thêm. */
  pierce: number;
  /** Phóng dao thành vòng tròn. */
  circle: boolean;
  str: number;
  int: number;
  /** Cộng thẳng vào năng lượng tối đa. */
  mana: number;
  /** Phần trăm increased maximum Mana. */
  manaIncreased: number;
}

export const NO_MODS: Mods = {
  damage: 0, spellDamage: 0, spellCrit: 0, spellCritMultiplier: 0, castSpeed: 0, projectileSpeed: 0, pierce: 0, circle: false, str: 0, int: 0, mana: 0, manaIncreased: 0,
};

/** Gộp nhiều món lại. Số thì cộng, còn phóng vòng tròn thì chỉ cần một món có. */
export function addMods(...parts: Partial<Mods>[]): Mods {
  const sum = { ...NO_MODS };
  for (const { circle, ...numbers } of parts) {
    sum.circle ||= circle ?? false;
    for (const [key, value] of Object.entries(numbers)) sum[key as keyof typeof numbers] += value;
  }
  return sum;
}
