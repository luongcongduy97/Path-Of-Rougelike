// Toàn bộ con số cân bằng game nằm ở đây.

const DEG = Math.PI / 180;

export const PLAYER = {
  hp: 100,
  speed: 188,
  /** Bán kính trúng đạn (nhỏ, để né đạn dày) và bán kính chạm quái. */
  bulletRadius: 7,
  bodyRadius: 13,
  invulnerable: 0.55,
  regen: 0.6,
  magnet: 105,
};

/** Ethereal Knives: loại Projectile, sát thương vật lý. */
export const SKILL = {
  /** Góc vòng cung cố định, không đổi theo số dao hay vị trí con trỏ. */
  arc: 100 * DEG,
  interval: 0.6,
  damage: [20, 28] as const,
  critChance: 0.12,
  critMultiplier: 1.8,
  speed: 880,
  life: 0.64,
  radius: 9,
  /** Chỉ ra đòn khi có kẻ địch trong tầm này. */
  range: 500,
  knockback: 210,
};

export type UpgradeId = 'damage' | 'crit' | 'haste' | 'speed' | 'pierce' | 'knives' | 'ring';

/** Nâng cấp của Ethereal Knives: mỗi lần chọn cộng thêm `step`, chọn được tối đa `max` lần. */
export const UPGRADES: Record<UpgradeId, { step: number; max: number }> = {
  damage: { step: 0.25, max: Infinity },
  /** Cộng thẳng vào tỉ lệ chí mạng, dừng khi chạm 100%. */
  crit: { step: 0.08, max: 11 },
  /** Tốc độ tung chiêu: số lượt mỗi giây. */
  haste: { step: 0.15, max: 8 },
  speed: { step: 0.2, max: 6 },
  pierce: { step: 1, max: Infinity },
  /** Bắt đầu 1 dao, tối đa 20 dao. */
  knives: { step: 1, max: 19 },
  /** Ring of Blades, độc nhất: chỉ đổi hướng bay từ hình nón sang hình tròn. */
  ring: { step: 1, max: 1 },
};

/** Số thẻ mỗi lần lên cấp và xác suất một thẻ là Ring of Blades. */
export const DRAFT = { cards: 3, ringChance: 0.15 };

/** Kinh nghiệm nhân vật cần để từ cấp `level` lên cấp kế tiếp. Không có cấp tối đa. */
export const xpToNext = (level: number) => Math.round(3 + 1.4 * level + 0.18 * level * level);
export const LEVEL_UP_HEAL = 15;

export type EnemyKind = 'walker' | 'runner' | 'guard' | 'mage' | 'boss';

export interface EnemyStats {
  hp: number;
  speed: number;
  radius: number;
  /** Thân cao thêm về phía trên điểm chân: dao trúng đầu hay ngực boss đều tính. */
  tall: number;
  damage: number;
  xp: number;
  mass: number;
  scale: number;
}

export const ENEMIES: Record<EnemyKind, EnemyStats> = {
  walker: { hp: 20, speed: 62, radius: 15, tall: 0, damage: 9, xp: 1, mass: 1, scale: 0.78 },
  runner: { hp: 14, speed: 112, radius: 13, tall: 0, damage: 7, xp: 1, mass: 0.8, scale: 0.7 },
  guard: { hp: 66, speed: 50, radius: 17, tall: 0, damage: 14, xp: 3, mass: 2, scale: 0.9 },
  mage: { hp: 32, speed: 52, radius: 15, tall: 0, damage: 8, xp: 2, mass: 1, scale: 0.8 },
  boss: { hp: 1700, speed: 44, radius: 42, tall: 90, damage: 22, xp: 60, mass: 60, scale: 2.7 },
};

export const MAGE = { range: 300, cooldown: 3.4, windup: 0.7, bulletSpeed: 128 };
export const BULLET_DAMAGE = 9;

export const SPAWN = {
  /** Số quái sinh ra mỗi giây theo thời gian. */
  rate: (t: number) => Math.min(8, 1.3 + t * 0.03),
  /** Số quái sống tối đa cùng lúc. */
  cap: (t: number) => Math.min(170, 24 + t * 0.6),
  /** Tỉ lệ từng loại; loại chưa tới giờ có trọng số 0. */
  weights: (t: number) => ({
    walker: 10,
    runner: t > 25 ? 3 : 0,
    mage: t > 45 ? 1.5 : 0,
    guard: t > 80 ? 2.2 : 0,
  }),
  riseTime: 0.85,
};

export const BOSS = {
  firstAt: 150,
  every: 150,
  riseTime: 2.4,
  /** Máu tăng thêm cho mỗi lần boss quay lại ở chế độ vô tận. */
  hpGrowth: 0.6,
  spawnRateWhileAlive: 0.18,
};
