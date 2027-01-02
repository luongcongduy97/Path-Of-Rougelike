/** Ngọc Ethereal Knives đúng như ảnh chủ dự án đưa (poedb, bản 3.29 trở đi).
 *  Từng cấp lấy từ file game bản 3.30.0.9.2 (repoe-fork.github.io), đã khớp với bảng của poedb. */
export const ETHEREAL_KNIVES = {
  name: 'Ethereal Knives',
  tags: ['Spell', 'Projectile', 'Physical'],
  description: 'Fires an arc of knives outwards in front of the caster which deal physical damage.',
  maxLevel: 20,
  maxQuality: 20,
  /** Giây. */
  castTime: 0.6,
  /** Phần trăm. */
  critChance: 10,
  /** Phần trăm "more Projectile Speed" cho mỗi 1% chất lượng. */
  speedPerQuality: 1,
  /** Mỗi con dao bay nhanh hơn hoặc chậm hơn ngẫu nhiên trong khoảng này. File game ghi biến thiên 50,
   *  và câu mô tả của chỉ số đó chia đôi: "between 25% more and 25% less Projectile Speed". */
  speedVariation: 0.25,
  /** Đơn vị mỗi giây, và số giây bay. Nguồn: wiki ("close to 120 units/s for roughly 0.25 seconds"). */
  projectileSpeed: 120,
  projectileLife: 0.25,
};

export interface GemLevel {
  requiredLevel: number;
  dex: number;
  int: number;
  mana: number;
  min: number;
  max: number;
  projectiles: number;
  /** Phần trăm sát thương cộng thêm được hưởng. Chưa dùng tới vì chưa có nguồn nào cộng sát thương. */
  effectiveness: number;
}

/** [cấp yêu cầu, Dex, Int, mana, sát thương thấp nhất, cao nhất, số dao, hiệu quả sát thương cộng thêm] */
const ROWS = [
  [1, 0, 0, 5, 7, 11, 10, 210],
  [2, 0, 0, 5, 9, 13, 10, 210],
  [4, 0, 0, 5, 11, 16, 11, 210],
  [7, 14, 0, 6, 15, 22, 11, 210],
  [11, 19, 14, 7, 22, 33, 11, 210],
  [16, 26, 18, 8, 34, 50, 11, 220],
  [20, 31, 22, 9, 46, 69, 12, 220],
  [24, 37, 25, 10, 63, 94, 12, 220],
  [28, 42, 29, 11, 83, 125, 12, 220],
  [32, 47, 33, 11, 110, 165, 12, 220],
  [36, 53, 37, 12, 143, 215, 13, 230],
  [40, 58, 40, 13, 186, 278, 13, 230],
  [44, 63, 44, 14, 239, 358, 13, 230],
  [48, 69, 48, 15, 306, 458, 13, 230],
  [52, 74, 51, 16, 389, 584, 14, 240],
  [56, 79, 55, 17, 494, 740, 14, 240],
  [60, 84, 59, 18, 624, 936, 14, 240],
  [64, 90, 62, 18, 786, 1178, 14, 240],
  [67, 94, 65, 19, 932, 1398, 15, 250],
  [70, 98, 68, 20, 1104, 1656, 15, 250],
];

export const GEM_LEVELS: GemLevel[] = ROWS.map(([requiredLevel, dex, int, mana, min, max, projectiles, effectiveness]) => ({
  requiredLevel, dex, int, mana, min, max, projectiles, effectiveness,
}));
