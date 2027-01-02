// Ethereal Knives và các bản biến thể của nó.
// Từng cấp lấy từ file game bản 3.30.0.9.2 (repoe-fork.github.io), đã đối chiếu với poedb và poewiki.

/** Phần giống nhau ở mọi bản của ngọc. */
export const ETHEREAL_KNIVES = {
  /** Cấp cao nhất tự nuôi được; 21 là nhờ Vaal Orb. Cao hơn nữa chỉ có nhờ đồ và ngọc hỗ trợ cộng cấp. */
  maxLevel: 20,
  corruptedLevel: 21,
  maxQuality: 20,
  /** Phần trăm. */
  critChance: 10,
  /** Mỗi con dao bay nhanh hơn hoặc chậm hơn ngẫu nhiên trong khoảng này. Nguồn: poewiki ("+/−40% base speed").
   *  Ảnh chụp trong game chủ dự án đưa cũng cho thấy vậy: con xa nhất bay gấp ít nhất 1,76 lần con gần nhất.
   *  File game ghi active_skill_projectile_speed_+%_variation_final = 50, chưa rõ game đổi ra ±40% thế nào. */
  speedVariation: 0.4,
  /** Dao chia đều trong cung rộng chừng này độ, rồi mỗi con lệch hướng ngẫu nhiên. Cung không phụ thuộc con trỏ.
   *  Đo từ một ảnh chụp 10 dao trong game: dao hai bên cách nhau khoảng 87 độ, khoảng cách giữa các dao rất không đều
   *  (từ 1 tới 23 độ). Hai số này là cặp khớp nhất, sai số chừng 5 độ vì chỉ có một ảnh và phải đoán góc máy quay. */
  arcDegrees: 85,
  arcJitter: 12,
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

/** Dex và Int ở cấp 5, 11, 14 lệch poewiki 1 điểm (riêng Int cấp 5 là 14 so với 0). Theo poedb và file game,
 *  vì một công thức duy nhất ra đúng mọi ô: round(0,7 × (20 + 3 × (cấp yêu cầu − 3)) × tỉ lệ^0,9), dưới 14 thì bỏ.
 *  Từ cấp 21 lấy theo bảng của poewiki.
 *
 *  [cấp yêu cầu, Dex, Int, mana, sát thương thấp nhất, cao nhất, số dao, hiệu quả sát thương cộng thêm] */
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
  [72, 100, 70, 20, 1235, 1853, 16, 250],
  [74, 100, 70, 21, 1381, 2072, 17, 250],
  [76, 100, 70, 21, 1544, 2315, 17, 250],
  [78, 100, 70, 21, 1724, 2586, 17, 250],
  [80, 100, 70, 22, 1924, 2887, 17, 250],
  [82, 100, 70, 22, 2147, 3221, 17, 250],
  [84, 100, 70, 23, 2394, 3592, 17, 250],
  [86, 100, 70, 23, 2669, 4003, 17, 250],
  [88, 100, 70, 24, 2974, 4461, 18, 250],
  [90, 100, 70, 24, 3312, 4968, 18, 250],
  [91, 100, 70, 24, 3495, 5242, 18, 250],
  [92, 100, 70, 25, 3687, 5531, 18, 250],
  [93, 100, 70, 25, 3890, 5835, 18, 250],
  [94, 100, 70, 25, 4103, 6155, 18, 250],
  [95, 100, 70, 25, 4328, 6492, 18, 250],
  [96, 100, 70, 25, 4564, 6847, 18, 250],
  [97, 100, 70, 26, 4813, 7220, 19, 250],
  [98, 100, 70, 26, 5076, 7614, 19, 250],
  [99, 100, 70, 26, 5352, 8028, 19, 250],
  [100, 100, 70, 26, 5642, 8464, 19, 250],
];

/** Bản Massacre, cùng thứ tự cột. Dex và Int lệch poewiki ở đúng ba cấp như trên. */
const MASSACRE_ROWS = [
  [1, 0, 0, 6, 7, 10, 12, 190],
  [2, 0, 0, 6, 9, 12, 12, 190],
  [4, 0, 0, 6, 10, 15, 12, 190],
  [7, 14, 0, 8, 14, 20, 13, 190],
  [11, 19, 14, 9, 20, 30, 13, 190],
  [16, 26, 18, 10, 31, 46, 13, 200],
  [20, 31, 22, 11, 42, 63, 13, 200],
  [24, 37, 25, 13, 56, 85, 13, 200],
  [28, 42, 29, 14, 75, 112, 14, 200],
  [32, 47, 33, 14, 98, 147, 14, 200],
  [36, 53, 37, 15, 128, 191, 14, 200],
  [40, 58, 40, 16, 165, 247, 14, 200],
  [44, 63, 44, 18, 211, 316, 15, 200],
  [48, 69, 48, 19, 269, 403, 15, 210],
  [52, 74, 51, 20, 341, 511, 15, 210],
  [56, 79, 55, 21, 431, 646, 15, 210],
  [60, 84, 59, 23, 542, 813, 15, 210],
  [64, 90, 62, 23, 679, 1019, 16, 210],
  [67, 94, 65, 24, 804, 1205, 16, 210],
  [70, 98, 68, 25, 949, 1423, 16, 220],
  [72, 100, 70, 25, 1059, 1589, 16, 220],
  [74, 100, 70, 26, 1182, 1773, 16, 220],
  [76, 100, 70, 26, 1318, 1977, 17, 220],
  [78, 100, 70, 26, 1469, 2204, 17, 220],
  [80, 100, 70, 28, 1636, 2455, 17, 220],
  [82, 100, 70, 28, 1822, 2733, 17, 220],
  [84, 100, 70, 29, 2027, 3041, 17, 220],
  [86, 100, 70, 29, 2255, 3383, 18, 220],
  [88, 100, 70, 30, 2507, 3761, 18, 220],
  [90, 100, 70, 30, 2787, 4180, 18, 220],
  [91, 100, 70, 30, 2937, 4406, 18, 220],
  [92, 100, 70, 31, 3096, 4644, 18, 220],
  [93, 100, 70, 31, 3263, 4894, 18, 220],
  [94, 100, 70, 31, 3438, 5157, 19, 220],
  [95, 100, 70, 31, 3622, 5434, 19, 220],
  [96, 100, 70, 31, 3816, 5725, 19, 220],
  [97, 100, 70, 33, 4020, 6031, 19, 220],
  [98, 100, 70, 33, 4235, 6352, 19, 220],
  [99, 100, 70, 33, 4461, 6691, 19, 220],
  [100, 100, 70, 33, 4698, 7047, 19, 220],
];

const toLevels = (rows: number[][]): GemLevel[] => rows.map(([requiredLevel, dex, int, mana, min, max, projectiles, effectiveness]) => ({
  requiredLevel, dex, int, mana, min, max, projectiles, effectiveness,
}));
const LEVELS = toLevels(ROWS);

/** Số dao của bản Lingering Blades theo cấp 1–40. Mọi cột khác giống hệt bản thường. */
const LINGERING_PROJECTILES = [
  7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10,
  11, 11, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12,
];

export type GemId = 'knives' | 'lingering' | 'massacre';

export interface Gem {
  name: string;
  tags: string[];
  /** Mỗi phần tử là một dòng mô tả. */
  description: string[];
  levels: GemLevel[];
  /** Giây. */
  castTime: number;
  /** Tự phóng thành vòng tròn, không cần đồ. */
  circle: boolean;
  /** Mỗi 1% chất lượng cho bao nhiêu phần trăm "more Projectile Speed", và bao nhiêu dao. */
  quality: { speed: number; projectiles: number };
  /** Dao nằm lại trên đất: số giây, và số dao nhiều nhất cùng lúc. Mọi dao phóng ra đều nằm lại.
   *  Chúng không tự gây sát thương, chỉ để kỹ năng khác dùng (Blade Blast, Animate Weapon). */
  lingering: { duration: number; max: number } | null;
}

export const GEMS: Record<GemId, Gem> = {
  knives: {
    name: 'Ethereal Knives',
    tags: ['Spell', 'Projectile', 'Physical'],
    description: ['Fires an arc of knives outwards in front of the caster which deal physical damage.'],
    levels: LEVELS,
    castTime: 0.6,
    circle: false,
    quality: { speed: 1, projectiles: 0 },
    lingering: null,
  },
  lingering: {
    name: 'Ethereal Knives of Lingering Blades',
    tags: ['Spell', 'Projectile', 'Physical', 'Duration'],
    description: ['Fires an arc of knives down into the ground in front of the caster which deal physical damage.', 'Cannot be supported by Volley.'],
    levels: LEVELS.map((l, i) => ({ ...l, projectiles: LINGERING_PROJECTILES[i] })),
    castTime: 0.6,
    circle: false,
    quality: { speed: 0, projectiles: 0.1 },
    lingering: { duration: 6, max: 40 },
  },
  massacre: {
    name: 'Ethereal Knives of the Massacre',
    tags: ['Spell', 'Projectile', 'Physical'],
    description: ['Fires a circle of knives outwards around the caster which deal physical damage.'],
    levels: toLevels(MASSACRE_ROWS),
    castTime: 0.75,
    circle: true,
    quality: { speed: 0, projectiles: 0.15 },
    lingering: null,
  },
};
