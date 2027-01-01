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

/** Loại sát thương: vật lý hoặc phép. Phần tăng sát thương phép không ăn vào chiêu vật lý, và ngược lại. */
export type DamageType = 'physical' | 'spell';

/** Cách chiêu gây sát thương: đánh trúng từng mục tiêu, diện rộng, hay hào quang. */
export type SkillKind = 'hit' | 'area' | 'aura';

/** Ethereal Knives: loại Projectile, sát thương vật lý. */
export const SKILL = {
  type: 'physical' as DamageType,
  kind: 'hit' as SkillKind,
  /** Góc vòng cung cố định, không đổi theo số dao hay vị trí con trỏ. */
  arc: 100 * DEG,
  interval: 0.6,
  damage: [20, 28] as const,
  critChance: 0.12,
  critMultiplier: 1.8,
  speed: 880,
  /** Tầm bay. Dao còn luôn dừng cách mép màn hình ít nhất `edge`, nên không bay mất hút.
   *  Kẻ địch ngoài tầm này thì không ngắm tới. */
  reach: 380,
  edge: 34,
  radius: 9,
  knockback: 210,
};

/** Bậc của quái: thường, hiếm, hoặc độc nhất (boss). */
export type Rank = 'normal' | 'rare' | 'unique';

/** Frostblink: kỹ năng Blink, sát thương băng (thuộc sát thương phép). Tự dịch chuyển theo hướng người chơi đang chạy. */
export const FROSTBLINK = {
  type: 'spell' as DamageType,
  /** Diện rộng nên Spellblade không cộng thêm. */
  kind: 'area' as SkillKind,
  cooldown: 3,
  /** Đông quái tới đâu thì hồi chiêu cũng không ngắn hơn mức này. */
  minCooldown: 1,
  damage: [90, 120] as const,
  /** Chí mạng tính riêng cho từng kẻ địch trúng đòn. Đòn băng chí mạng thì đóng băng, xem `FREEZE`. */
  critChance: 0.12,
  critMultiplier: 1.8,
  /** Bán kính ngang của vùng băng ở điểm đi và điểm đến. Trên mặt đất nó bẹp theo chiều dọc. */
  radius: 120,
  distance: 150,
  /** Bề mặt băng giá tồn tại bao nhiêu giây. Nó làm lạnh quái, xem `CHILL.ground`. */
  life: 3,
  /** Mỗi lần nâng hồi chiêu: tốc độ hồi tăng thêm cho từng con quái trong vùng băng lúc dịch chuyển. */
  recovery: { normal: 0.03, rare: 0.08, unique: 0.2 } satisfies Record<Rank, number>,
};
/** Lạnh (Chill): mọi sát thương băng đều gây ra, làm quái chậm cả tốc độ đi lẫn tốc độ đánh.
 *  Mức chậm = `scale` × (sát thương băng / máu tối đa)^`power`, xem `chillEffect`. */
export const CHILL = {
  life: 2,
  scale: 0.5,
  power: 0.4,
  /** Yếu hơn `min` thì không bị lạnh, mạnh cỡ nào cũng không quá `max`. */
  min: 0.05,
  max: 0.3,
  /** Mức chậm khi đứng trên bề mặt băng giá. Không tuỳ sát thương, và không tính là chill do người chơi gây ra. */
  ground: 0.2,
};

/** Đóng băng (Freeze): đòn băng chí mạng luôn gây ra, đòn thường thì không. Kẻ địch đứng cứng, không đi và không đánh được. */
export const FREEZE = {
  /** Số giây đóng băng cho mỗi 1% máu tối đa bị đòn đó lấy đi. */
  perPercent: 0.06,
  /** Ngắn hơn `min` thì không đóng băng, mạnh cỡ nào cũng không quá `max` giây. */
  min: 0.3,
  max: 3,
  /** Kẻ địch độc nhất (boss) không bị chặn đứng hẳn, chỉ chậm đi chừng này. */
  unique: 0.5,
};

/** Chọn chỗ đáp cho Frostblink: thử lần lượt từng góc lệch so với hướng chạy, mỗi góc thử từng phần
 *  của quãng dịch chuyển, rồi lấy chỗ an toàn đầu tiên. An toàn là giữ nguyên hướng
 *  chạy thêm `ahead` giây nữa vẫn cách mép quái ít nhất `room` và không đụng viên đạn nào. */
export const LANDING = { angles: [0, 0.2, -0.2, 0.4, -0.4], parts: [1, 0.85, 0.7], room: 30, ahead: 0.4 };

/** Kỹ năng. Vào ván chọn một trong số này, các kỹ năng còn lại học được qua thẻ lên cấp. */
export type SkillId = 'ethereal' | 'frostblink';
export const SKILL_IDS: SkillId[] = ['ethereal', 'frostblink'];

export type UpgradeId =
  | SkillId
  | 'damage' | 'crit' | 'haste' | 'speed' | 'pierce' | 'knives' | 'ring' | 'linger'
  | 'frostDamage' | 'frostCrit' | 'frostArea' | 'frostRecovery' | 'frostDistance';

export interface Upgrade {
  step: number;
  max: number;
  /** Thẻ độc nhất: thỉnh thoảng mới ra, chỉ nhận được một lần. */
  unique?: true;
  /** Thẻ học một kỹ năng. */
  skill?: true;
  /** Nâng cấp của kỹ năng nào: chỉ ra sau khi đã học, và thẻ có ghi tên kỹ năng đó. */
  of?: SkillId;
}

/** Mỗi nâng cấp thường chọn được tối đa chừng này lần, đủ rồi thì thẻ đó không ra nữa.
 *  Ngọc Empower cộng thêm ở ngoài giới hạn này. */
export const MAX_PICKS = 15;

/** Mỗi lần chọn cộng thêm `step`. Mỗi kỹ năng đứng đầu nhóm nâng cấp của nó. */
export const UPGRADES: Record<UpgradeId, Upgrade> = {
  ethereal: { step: 1, max: 1, skill: true },
  damage: { step: 0.25, max: MAX_PICKS, of: 'ethereal' },
  /** Tỉ lệ chí mạng. Mỗi lần chọn còn cộng `CRIT_POWER` vào mức nhân sát thương chí mạng. */
  crit: { step: 0.04, max: MAX_PICKS, of: 'ethereal' },
  /** Tốc độ tung chiêu: số lượt mỗi giây. */
  haste: { step: 0.1, max: MAX_PICKS, of: 'ethereal' },
  /** Tăng cả tốc độ lẫn tầm bay, nhưng không vượt mép màn hình. */
  speed: { step: 0.1, max: MAX_PICKS, of: 'ethereal' },
  pierce: { step: 1, max: MAX_PICKS, of: 'ethereal' },
  knives: { step: 1, max: MAX_PICKS, of: 'ethereal' },
  /** Ring of Blades: chỉ đổi hướng bay từ hình nón sang hình tròn. */
  ring: { step: 1, max: 1, unique: true, of: 'ethereal' },
  /** Lingering Blades: dao nằm lại nơi nó dừng. */
  linger: { step: 1, max: 1, unique: true, of: 'ethereal' },

  frostblink: { step: 1, max: 1, skill: true },
  frostDamage: { step: 0.25, max: MAX_PICKS, of: 'frostblink' },
  /** Tỉ lệ chí mạng, cũng là tỉ lệ đóng băng. Mỗi lần chọn còn cộng `CRIT_POWER` như thẻ của dao. */
  frostCrit: { step: 0.04, max: MAX_PICKS, of: 'frostblink' },
  frostArea: { step: 0.06, max: MAX_PICKS, of: 'frostblink' },
  /** Nhân với `FROSTBLINK.recovery` theo bậc của từng con quái. */
  frostRecovery: { step: 1, max: MAX_PICKS, of: 'frostblink' },
  frostDistance: { step: 0.06, max: MAX_PICKS, of: 'frostblink' },
};
export const CRIT_POWER = 0.1;

/** Dao nằm lại của Lingering Blades: số giây tồn tại và số dao tối đa trên sân. */
export const LINGER = { life: 3, max: 320 };

/** Ngọc hỗ trợ. Mỗi boss rơi ngẫu nhiên một viên chưa có. */
export type SupportId = 'pinpoint' | 'overload' | 'empower' | 'inspire' | 'spellblade';
export const SUPPORT_IDS: SupportId[] = ['pinpoint', 'overload', 'empower', 'inspire', 'spellblade'];
/** Ngọc chỉ rơi khi đã có một ngọc khác. */
export const SUPPORT_NEEDS: Partial<Record<SupportId, SupportId>> = { overload: 'pinpoint' };
/** Ngọc chỉ có ích cho một kỹ năng thì chưa học kỹ năng đó boss không làm rơi. */
export const SUPPORT_SKILL: Partial<Record<SupportId, SkillId>> = { pinpoint: 'ethereal', overload: 'ethereal', inspire: 'ethereal', spellblade: 'ethereal' };

/** Ngọc nằm trên đất chừng này giây rồi mới bay về nhân vật. */
export const SUPPORT_REST = 0.9;

/** Pinpoint: ngọc hỗ trợ rơi ra từ boss, gắn vào Ethereal Knives. Thêm dao nhưng mỗi dao yếu đi.
 *  Phóng dao lúc đứng yên thì tích Cường độ: mỗi tầng bớt 1 dao, đổi lại mỗi dao mạnh lên. */
export const PINPOINT = {
  knives: 3,
  /** Sát thương mỗi dao giảm chừng này, nhân sau mọi thẻ nâng cấp. */
  less: 0.1,
  /** Số tầng Cường độ tối đa. */
  stacks: 3,
  /** Mỗi tầng tăng sát thương mỗi dao chừng này. */
  more: 0.2,
  /** Cứ di chuyển đủ chừng này giây thì mất một tầng. */
  decay: 0.5,
};

/** Overloaded Intensity: chỉ rơi khi đã có ngọc tạo Cường độ. Mất Cường độ thì đổi lấy chí mạng. */
export const OVERLOAD = {
  /** Mất đủ chừng này tầng Cường độ thì nhận một tầng Quá tải. */
  every: 6,
  stacks: 3,
  /** Số giây tồn tại, tính lại từ đầu mỗi khi nhận thêm tầng. */
  life: 10,
  /** Tỉ lệ chí mạng cộng thêm mỗi tầng. */
  crit: 0.015,
  /** Cộng vào mức nhân sát thương chí mạng mỗi tầng. */
  power: 0.5,
};

/** Empower: mọi nâng cấp thường được cộng chừng này cấp, kể cả nâng cấp chưa chọn lần nào. */
export const EMPOWER = { levels: 3 };

/** Inspiration: tung chiêu nhanh hơn chút, và tung đủ số lần thì nhận một tầng Cảm hứng. */
export const INSPIRE = {
  /** Tốc độ tung chiêu tăng thêm, nhân sau thẻ nâng cấp. */
  haste: 0.1,
  /** Số lần tung chiêu cho mỗi tầng. */
  every: 20,
  stacks: 5,
  /** Cứ chừng này giây thì mất một tầng, dù vẫn đang tung chiêu và nhận thêm tầng. */
  decay: 10,
  /** Tỉ lệ chí mạng và sát thương phép cộng thêm mỗi tầng. */
  crit: 0.08,
  spell: 0.05,
};

/** Spellblade: mỗi cú đánh gây thêm sát thương phép bằng `share` sát thương vật lý của chính nó.
 *  Chỉ dành cho chiêu loại `hit`. */
export const SPELLBLADE = { share: 0.6 };

/** Số thẻ mỗi lần lên cấp, và xác suất ra của từng thẻ độc nhất chưa nhận. */
export const DRAFT = { cards: 3, uniqueChance: 0.15 };

/** Kinh nghiệm nhân vật cần để từ cấp `level` lên cấp kế tiếp. Không có cấp tối đa. */
export const xpToNext = (level: number) => Math.round(3 + 1.2 * level + 0.12 * level * level);
export const LEVEL_UP_HEAL = 15;

export type EnemyKind = 'walker' | 'runner' | 'guard' | 'mage' | 'boss';

export interface EnemyStats {
  rank: Rank;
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
  walker: { rank: 'normal', hp: 22, speed: 62, radius: 15, tall: 0, damage: 9, xp: 1, mass: 1, scale: 0.78 },
  runner: { rank: 'normal', hp: 15, speed: 112, radius: 13, tall: 0, damage: 7, xp: 1, mass: 0.8, scale: 0.7 },
  guard: { rank: 'rare', hp: 110, speed: 50, radius: 17, tall: 0, damage: 14, xp: 3, mass: 2, scale: 0.9 },
  mage: { rank: 'normal', hp: 42, speed: 52, radius: 15, tall: 0, damage: 8, xp: 2, mass: 1, scale: 0.8 },
  boss: { rank: 'unique', hp: 2000, speed: 44, radius: 42, tall: 90, damage: 22, xp: 60, mass: 60, scale: 2.7 },
};

export const MAGE = { range: 300, cooldown: 3.4, windup: 0.7, bulletSpeed: 128 };
export const BULLET_DAMAGE = 9;

export const SPAWN = {
  /** Số quái sinh ra mỗi giây theo thời gian. */
  rate: (t: number) => Math.min(6.5, 1.3 + t * 0.022),
  /** Số quái sống tối đa cùng lúc. */
  cap: (t: number) => Math.min(135, 22 + t * 0.45),
  /** Máu của quái thường sinh ra lúc `t` gấp mấy lần máu gốc. Boss không dùng, xem `BOSS.hpGrowth`. */
  toughness: (t: number) => 1 + (t / 170) ** 1.5,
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
  hpGrowth: 1.3,
  spawnRateWhileAlive: 0.12,
};
