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

export const SKILL = {
  name: 'Ethereal Knives',
  tags: ['Projectile', 'Vật lý'],
  maxLevel: 20,
  /** Mỗi cấp thêm đúng 1 dao. */
  knives: (level: number) => level,
  /** Góc vòng cung cố định, không đổi theo cấp hay vị trí con trỏ. */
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

/** Kinh nghiệm cần để từ cấp `level` lên cấp kế tiếp. */
export const xpToNext = (level: number) => Math.round(2 + 1.9 * level + 0.27 * level * level);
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
  rate: (t: number) => Math.min(11, 1.3 + t * 0.062),
  /** Số quái sống tối đa cùng lúc. */
  cap: (t: number) => Math.min(230, 24 + t * 1.35),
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
  name: 'Cốt Vương',
  firstAt: 150,
  every: 150,
  riseTime: 2.4,
  /** Máu tăng thêm cho mỗi lần boss quay lại ở chế độ vô tận. */
  hpGrowth: 0.6,
  spawnRateWhileAlive: 0.18,
};
