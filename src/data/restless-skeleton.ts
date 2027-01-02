/** Restless Skeleton, bộ xương cầm kiếm. Nguồn: poedb.tw/us/Restless_Skeleton. Các hệ số nhân với bảng theo cấp. */
export const RESTLESS_SKELETON = {
  name: 'Restless Skeleton',
  category: 'Undead',
  life: 0.9,
  armour: 1.25,
  damage: 1.6,
  /** Sát thương dao động ±30%. */
  damageSpread: 0.3,
  accuracy: 1,
  /** Phần trăm. */
  critChance: 5,
  /** Giây mỗi đòn. */
  attackTime: 0.975,
  /** Tầm đánh 4 ~ 11 đơn vị, tính từ mép người tới mép người. */
  attackRange: [4, 11],
  /** Phần trăm suppress sát thương phép. Trang của nó không ghi mod nào cho khả năng này. */
  suppressChance: 0,
  /** Chưa dùng tới vì mới chỉ có sát thương vật lý. */
  resistances: { fire: 0, cold: 0, lightning: 40, chaos: 0 },
};

/** Chung cho mọi quái. Nguồn: bảng monsterConstants trong file game. */
export const MONSTER = { maxLevel: 100, critMultiplier: 1.3, maxPhysicalReduction: 0.75 };
