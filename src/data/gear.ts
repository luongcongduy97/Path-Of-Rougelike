// Đồ chỉ tác động tới Ethereal Knives. Chữ trên đồ giữ nguyên như trong game.
// Nguồn: trang poewiki chủ dự án gửi, đã đối chiếu từng dòng với file game 3.30.0.9.2 (mods của repoe-fork.github.io).

/** Phần đồ cộng cho kỹ năng. "increased" cộng dồn với nhau trước rồi mới nhân. */
export interface Mods {
  /** Phần trăm increased Damage, gồm cả increased Physical Damage vì Ethereal Knives gây sát thương vật lý. */
  damage: number;
  /** Phần trăm increased Projectile Speed. */
  projectileSpeed: number;
  /** Số mục tiêu xuyên thêm. */
  pierce: number;
  /** Phóng dao thành vòng tròn. */
  circle: boolean;
}

export const NO_MODS: Mods = { damage: 0, projectileSpeed: 0, pierce: 0, circle: false };

/** Ngọc nội tại độc nhất, không còn rơi ra nữa. Cần 40 Dexterity trong vùng ảnh hưởng trên cây nội tại. */
export const RING_OF_BLADES = {
  name: 'Ring of Blades',
  base: 'Viridian Jewel',
  limit: 1,
  radius: 'Medium',
  /** increased Global Physical Damage, gieo trong khoảng này. */
  roll: [10, 15] as const,
  threshold: 'With at least 40 Dexterity in Radius, Ethereal Knives fires Projectiles in a circle',
};

/** Một chiếc mũ chỉ mang được một enchant. */
export interface Enchant {
  id: string;
  text: string;
  /** Cấp đồ thấp nhất. */
  level: number;
  labyrinth: string;
  /** Đã bị bỏ từ bản này. Cả hệ enchant mũ ngừng rơi từ bản 3.23. */
  removed: string;
  mods: Partial<Mods>;
}

const MERCILESS = 'Merciless Labyrinth';
const ETERNAL = 'Eternal Labyrinth';

export const ENCHANTS: Enchant[] = [
  { id: 'damage1', text: '25% increased Ethereal Knives Damage', level: 66, labyrinth: MERCILESS, removed: '3.23', mods: { damage: 25 } },
  { id: 'damage2', text: '40% increased Ethereal Knives Damage', level: 75, labyrinth: ETERNAL, removed: '3.23', mods: { damage: 40 } },
  { id: 'speed1', text: '20% increased Ethereal Knives Projectile Speed', level: 66, labyrinth: MERCILESS, removed: '3.23', mods: { projectileSpeed: 20 } },
  { id: 'speed2', text: '30% increased Ethereal Knives Projectile Speed', level: 75, labyrinth: ETERNAL, removed: '3.23', mods: { projectileSpeed: 30 } },
  { id: 'circle', text: 'Ethereal Knives fires Projectiles in a circle', level: 75, labyrinth: ETERNAL, removed: '3.23', mods: { circle: true } },
  { id: 'pierce', text: 'Ethereal Knives Pierces an additional Target', level: 75, labyrinth: ETERNAL, removed: '3.20', mods: { pierce: 1 } },
];
