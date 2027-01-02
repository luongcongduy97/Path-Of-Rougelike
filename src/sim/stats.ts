import { CHARACTER, SHADOW } from '../data/character.ts';
import { ETHEREAL_KNIVES, GEMS, type Gem, type GemLevel } from '../data/ethereal-knives.ts';
import { ENCHANTS, NO_MODS, RING_OF_BLADES, type Mods } from '../data/gear.ts';
import { MAP_LIFE, MONSTER_LEVELS } from '../data/monster-levels.ts';
import { MONSTER, RESTLESS_SKELETON } from '../data/restless-skeleton.ts';
import { OPPRESSIVE } from '../data/spell.ts';
import { armourReduction } from './formulas.ts';

/** Chỉ số nhân vật sau khi tính cấp và thuộc tính. Chưa có đồ và cây nội tại nên chưa có gì cộng thêm. */
export interface CharacterSheet {
  level: number;
  str: number;
  dex: number;
  int: number;
  life: number;
  mana: number;
  /** Năng lượng hồi mỗi giây. */
  manaRegen: number;
  evasion: number;
  armour: number;
  moveSpeed: number;
  critMultiplier: number;
}

export function characterSheet(level: number): CharacterSheet {
  const { str, dex, int } = SHADOW;
  const mana = SHADOW.mana + CHARACTER.manaPerLevel * level + Math.floor(int / 2);
  return {
    level, str, dex, int, mana,
    life: SHADOW.life + CHARACTER.lifePerLevel * level + Math.floor(str / 2),
    manaRegen: (mana * CHARACTER.manaRegen) / 100,
    // Mỗi 5 Dex tăng 1% né tránh, phần lẻ làm tròn lên
    evasion: Math.round(CHARACTER.evasion * (1 + Math.ceil(dex / 5) / 100)),
    armour: 0,
    moveSpeed: CHARACTER.moveSpeed,
    critMultiplier: CHARACTER.critMultiplier,
  };
}

/** Cộng mọi món đồ đang mang. Chỉ số có khoảng thì luôn lấy mức cao nhất. */
export function gearMods(ring: boolean, enchant: string): Mods {
  const e = ENCHANTS.find((x) => x.id === enchant)?.mods;
  return {
    damage: (ring ? RING_OF_BLADES.roll[1] : 0) + (e?.damage ?? 0),
    projectileSpeed: e?.projectileSpeed ?? 0,
    pierce: e?.pierce ?? 0,
    circle: ring || (e?.circle ?? false),
  };
}

/** Ethereal Knives ở một cấp và chất lượng, trong tay nhân vật đang chơi.
 *  `min`, `max` là số ghi trên ngọc; `hitMin`, `hitMax` là sát thương thật của một dao sau khi tính đồ.
 *  `projectiles` đã gồm dao thêm nhờ chất lượng. */
export interface SkillSheet extends GemLevel {
  gem: Gem;
  level: number;
  quality: number;
  hitMin: number;
  hitMax: number;
  mods: Mods;
  /** Phóng thành vòng tròn, nhờ đồ hoặc do chính viên ngọc. */
  circle: boolean;
  castTime: number;
  critChance: number;
  critMultiplier: number;
  /** Đơn vị mỗi giây, chưa tính phần nhanh chậm ngẫu nhiên của từng dao. */
  speed: number;
  /** Quãng đường dao bay được: con chậm nhất, trung bình, con nhanh nhất. */
  range: { least: number; mean: number; most: number };
  /** Sát thương trung bình một dao, đã tính chí mạng, chưa trừ giáp và suppress của quái. */
  average: number;
  /** Như ô DPS trong game: sát thương trung bình nhân số lần niệm mỗi giây, lên một mục tiêu. */
  dps: number;
}

export function skillSheet(level: number, quality: number, who: CharacterSheet, mods: Mods = NO_MODS, gem: Gem = GEMS.knives): SkillSheet {
  // Cấp cộng thêm từ đồ không làm tăng yêu cầu, nên yêu cầu dừng ở cấp cao nhất của chính viên ngọc
  const { requiredLevel, dex, int } = gem.levels[Math.min(level, ETHEREAL_KNIVES.corruptedLevel) - 1];
  const at = gem.levels[level - 1];
  const { castTime } = gem;
  const { critChance, projectileSpeed, projectileLife, speedVariation } = ETHEREAL_KNIVES;
  // "increased" của đồ cộng dồn, rồi mới nhân với "more" của chất lượng
  const speed = projectileSpeed * (1 + mods.projectileSpeed / 100) * (1 + (quality * gem.quality.speed) / 100);
  const hitMin = Math.round(at.min * (1 + mods.damage / 100));
  const hitMax = Math.round(at.max * (1 + mods.damage / 100));
  const average = ((hitMin + hitMax) / 2) * (1 + (critChance / 100) * (who.critMultiplier - 1));
  return {
    ...at, requiredLevel, dex, int, gem,
    projectiles: at.projectiles + Math.floor(quality * gem.quality.projectiles + 1e-9),
    level, quality, hitMin, hitMax, mods, circle: gem.circle || mods.circle, castTime, critChance, average, speed,
    range: { least: speed * projectileLife * (1 - speedVariation), mean: speed * projectileLife, most: speed * projectileLife * (1 + speedVariation) },
    critMultiplier: who.critMultiplier,
    dps: average / castTime,
  };
}

/** Những yêu cầu của ngọc mà nhân vật chưa đạt. */
export function unmet(gem: GemLevel, who: CharacterSheet): { level: boolean; dex: boolean; int: boolean } {
  return { level: who.level < gem.requiredLevel, dex: who.dex < gem.dex, int: who.int < gem.int };
}

export interface MonsterSheet {
  level: number;
  life: number;
  armour: number;
  evasion: number;
  accuracy: number;
  /** Phần trăm suppress sát thương phép, gieo cho từng dao trúng. */
  suppressChance: number;
  min: number;
  max: number;
  critChance: number;
  critMultiplier: number;
}

/** `oppressive`: bản đồ có mod Oppressive. */
export function monsterSheet(level: number, oppressive = false): MonsterSheet {
  const i = level - 1;
  const base = RESTLESS_SKELETON;
  const damage = MONSTER_LEVELS.damage[i] * base.damage;
  const inMap = level < 66 ? 1 : MAP_LIFE[Math.min(level, 90)];
  return {
    level,
    life: Math.round(MONSTER_LEVELS.life[i] * base.life * inMap),
    armour: Math.round(MONSTER_LEVELS.armour[i] * base.armour),
    evasion: MONSTER_LEVELS.evasion[i],
    accuracy: Math.round(MONSTER_LEVELS.accuracy[i] * base.accuracy),
    suppressChance: Math.min(100, base.suppressChance + (oppressive ? OPPRESSIVE.chance : 0)),
    min: Math.round(damage * (1 - base.damageSpread)),
    max: Math.round(damage * (1 + base.damageSpread)),
    critChance: base.critChance,
    critMultiplier: MONSTER.critMultiplier,
  };
}

/** Một cú đánh, tách từng bước để xem lại được. */
export interface Hit {
  /** Sát thương gieo được trong khoảng thấp nhất tới cao nhất. */
  roll: number;
  crit: boolean;
  /** Sau chí mạng, trước giáp. */
  raw: number;
  /** Phần bị giáp chặn, 0..1. */
  reduction: number;
  /** Phần bị suppress chặn, 0..1. Chỉ có ở sát thương phép. */
  suppressed: number;
  final: number;
}

/** `luck` trong 0..1 quyết định sát thương rơi vào đâu giữa `min` và `max`.
 *  Suppress tính sau giáp, nên giáp vẫn so với cả đòn: "Suppressing damage happens after armour because
 *  it's a modifier to damage taken" (Mark_GGG, reddit r/pathofexile, chủ đề wg8y6e, 2022). */
export function physicalHit(min: number, max: number, luck: number, crit: number | null, armour: number, cap: number, suppressed = 0): Hit {
  const roll = Math.min(max, min + Math.floor(luck * (max - min + 1)));
  const raw = roll * (crit ?? 1);
  const reduction = armourReduction(armour, raw, cap);
  return { roll, crit: crit !== null, raw, reduction, suppressed, final: Math.round(raw * (1 - reduction) * (1 - suppressed)) };
}
