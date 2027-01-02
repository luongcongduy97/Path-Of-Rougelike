/** Shadow: lớp nhân vật được tặng Ethereal Knives ở nhiệm vụ đầu tiên. Nguồn: file game bản 3.30.0.9.2. */
export const SHADOW = { name: 'Shadow', str: 14, dex: 23, int: 23, life: 38, mana: 34 };

/** Chỉ số gốc chung của mọi nhân vật. Nguồn: bảng characterConstants trong file game. */
export const CHARACTER = {
  maxLevel: 100,
  lifePerLevel: 12,
  manaPerLevel: 6,
  evasion: 15,
  /** Phần trăm năng lượng tối đa hồi mỗi giây (105% mỗi phút). */
  manaRegen: 1.75,
  critMultiplier: 1.5,
  /** Đơn vị mỗi giây. */
  moveSpeed: 37,
  maxPhysicalReduction: 0.9,
  /** Bán kính thân người. Nguồn: wiki, mục Distance. */
  radius: 2,
};
