import { CRIT_POWER, PINPOINT, UPGRADES, type UpgradeId } from '../config.ts';
import { knifeStats, type Upgrades } from '../sim/skill.ts';

// Mọi chữ hiện ra trên màn hình nằm ở đây.
// Bản tiếng Việt dịch hết, kể cả tên chiêu. Bản tiếng Anh giữ đúng tên chủ dự án đặt.

export type Lang = 'vi' | 'en';

interface UpgradeText {
  name: string;
  effect: string;
  /** Giá trị hiện có, dùng cho dòng "trước → sau" và thông báo sau khi chọn. */
  value: (u: Upgrades) => string;
}

interface Strings {
  title: string;
  intro: string;
  loading: string;
  start: string;
  keys: string;
  skill: string;
  boss: string;
  levelWord: string;
  xp: (have: number, need: number) => string;
  fps: (n: number) => string;
  draftTitle: (level: number) => string;
  draftHint: string;
  unique: string;
  upgrades: Record<UpgradeId, UpgradeText>;
  /** Ngọc Pinpoint: `short` hiện lúc nhặt, `rules` hiện trong bảng tạm dừng và bảng thắng. */
  pinpoint: { name: string; short: string; rules: string[] };
  bossRise: string;
  bossRage: string;
  bossDown: string;
  paused: string;
  dead: string;
  win: string;
  time: string;
  kills: string;
  resume: string;
  endless: string;
  restart: string;
  sound: string;
  shake: string;
  showFps: string;
  language: string;
  tools: string;
  god: string;
  addLevel: string;
  callBoss: string;
  tune: string;
  tuneMax: string;
  tuneZero: string;
  tuneDone: string;
  less: string;
  more: string;
  pauseLabel: string;
}

const share = (x: number) => `${Math.round(x * 100)}%`;
const percent = (x: number) => `+${share(x)}`;
const crit = (u: Upgrades) => `${Math.round(knifeStats(u).critChance * 100)}% ×${knifeStats(u).critMultiplier.toFixed(1)}`;

const vi: Strings = {
  title: 'Con đường Rougelike',
  intro: 'Nhân vật tự đánh kẻ địch gần nhất. Bạn chỉ cần di chuyển.',
  loading: 'Đang tải…',
  start: 'Bắt đầu',
  keys: 'hoặc phím mũi tên. Trên điện thoại: giữ và kéo.',
  skill: 'Phi Đao Hư Ảo',
  boss: 'Cốt Vương',
  levelWord: 'Cấp',
  xp: (a, b) => `Kinh nghiệm ${a}/${b}`,
  fps: (n) => `${n} hình/giây`,
  draftTitle: (n) => `Lên cấp ${n}`,
  draftHint: 'Chọn một nâng cấp cho Phi Đao Hư Ảo',
  unique: 'Độc nhất',
  upgrades: {
    damage: { name: 'Sát thương', effect: `${percent(UPGRADES.damage.step)} sát thương mỗi dao`, value: (u) => percent(u.damage * UPGRADES.damage.step) },
    crit: { name: 'Chí mạng', effect: `${percent(UPGRADES.crit.step)} tỉ lệ, ${percent(CRIT_POWER)} sát thương chí mạng`, value: (u) => crit(u).replace('.', ',') },
    haste: { name: 'Tốc độ tung chiêu', effect: `${percent(UPGRADES.haste.step)} số lượt phóng dao mỗi giây`, value: (u) => percent(u.haste * UPGRADES.haste.step) },
    speed: { name: 'Tốc độ dao', effect: `${percent(UPGRADES.speed.step)} tốc độ bay, dao bay xa hơn`, value: (u) => percent(u.speed * UPGRADES.speed.step) },
    pierce: { name: 'Xuyên thấu', effect: 'Dao xuyên qua thêm 1 kẻ địch', value: (u) => `xuyên ${knifeStats(u).pierce}` },
    knives: { name: 'Thêm dao', effect: 'Phóng thêm 1 dao mỗi lượt', value: (u) => `${knifeStats(u).knives} dao` },
    ring: { name: 'Vòng Lưỡi Đao', effect: 'Dao phóng ra theo hình tròn, thay cho hình nón', value: (u) => (u.ring ? 'hình tròn' : 'hình nón') },
    linger: { name: 'Lưỡi Đao Lưu Lại', effect: 'Dao nằm lại nơi trúng địch hoặc nơi xa nhất nó bay tới', value: () => '' },
  },
  pinpoint: {
    name: 'Ngọc Nhất Điểm',
    short: `Phóng thêm ${PINPOINT.knives} dao. Đứng yên để dồn sức vào ít dao hơn`,
    rules: [
      `Hỗ trợ Phi Đao Hư Ảo: thêm ${PINPOINT.knives} dao, mỗi dao giảm ${share(PINPOINT.less)} sát thương.`,
      `Phóng dao khi đứng yên tích 1 tầng Cường độ, tối đa ${PINPOINT.stacks}. Mỗi tầng bớt 1 dao và tăng ${share(PINPOINT.more)} sát thương mỗi dao.`,
      `Cứ di chuyển ${String(PINPOINT.decay).replace('.', ',')} giây thì mất 1 tầng.`,
    ],
  },
  bossRise: 'Mặt đất rung chuyển',
  bossRage: 'Cốt Vương nổi giận',
  bossDown: 'Cốt Vương đã gục ngã',
  paused: 'Tạm dừng',
  dead: 'Bạn đã gục ngã',
  win: 'Đã hạ Cốt Vương',
  time: 'Thời gian',
  kills: 'Hạ gục',
  resume: 'Chơi tiếp',
  endless: 'Chơi vô tận',
  restart: 'Chơi lại từ đầu',
  sound: 'Âm thanh',
  shake: 'Rung màn hình',
  showFps: 'Hiện số khung hình',
  language: 'Ngôn ngữ',
  tools: 'Công cụ thử nghiệm',
  god: 'Bất tử',
  addLevel: 'Tăng 1 cấp',
  callBoss: 'Gọi trùm',
  tune: 'Chỉnh nâng cấp',
  tuneMax: 'Tối đa tất cả',
  tuneZero: 'Về 0 tất cả',
  tuneDone: 'Xong',
  less: 'Giảm',
  more: 'Tăng',
  pauseLabel: 'Tạm dừng',
};

const en: Strings = {
  title: 'Path of Rougelike',
  intro: 'Your hero attacks the nearest enemy automatically. You only move.',
  loading: 'Loading…',
  start: 'Start',
  keys: 'or arrow keys. On a phone: hold and drag.',
  skill: 'Ethereal Knives',
  boss: 'Bone King',
  levelWord: 'Level',
  xp: (a, b) => `Experience ${a}/${b}`,
  fps: (n) => `${n} FPS`,
  draftTitle: (n) => `Level ${n}`,
  draftHint: 'Choose an upgrade for Ethereal Knives',
  unique: 'Unique',
  upgrades: {
    damage: { name: 'Damage', effect: `${percent(UPGRADES.damage.step)} damage per knife`, value: (u) => percent(u.damage * UPGRADES.damage.step) },
    crit: { name: 'Critical Strike', effect: `${percent(UPGRADES.crit.step)} chance, ${percent(CRIT_POWER)} critical damage`, value: crit },
    haste: { name: 'Cast Speed', effect: `${percent(UPGRADES.haste.step)} casts per second`, value: (u) => percent(u.haste * UPGRADES.haste.step) },
    speed: { name: 'Projectile Speed', effect: `${percent(UPGRADES.speed.step)} projectile speed, knives fly farther`, value: (u) => percent(u.speed * UPGRADES.speed.step) },
    pierce: { name: 'Pierce', effect: 'Projectiles pierce 1 additional enemy', value: (u) => `pierce ${knifeStats(u).pierce}` },
    knives: { name: 'Extra Projectile', effect: 'Throw 1 additional projectile', value: (u) => String(knifeStats(u).knives) },
    ring: { name: 'Ring of Blades', effect: 'Ethereal Knives fires projectiles in a circle instead of a cone', value: (u) => (u.ring ? 'circle' : 'cone') },
    linger: { name: 'Lingering Blades', effect: 'Knives stay where they hit an enemy, or at the farthest point they reach', value: () => '' },
  },
  pinpoint: {
    name: 'Pinpoint',
    short: `+${PINPOINT.knives} projectiles. Stand still to focus them into fewer, stronger knives`,
    rules: [
      `Supports Ethereal Knives: +${PINPOINT.knives} projectiles, each deals ${share(PINPOINT.less)} less damage.`,
      `Casting while stationary grants 1 Intensity, up to ${PINPOINT.stacks}. Each Intensity: 1 fewer projectile, ${share(PINPOINT.more)} more damage per projectile.`,
      `Lose 1 Intensity for every ${PINPOINT.decay} seconds of movement.`,
    ],
  },
  bossRise: 'The ground trembles',
  bossRage: 'The Bone King is enraged',
  bossDown: 'The Bone King has fallen',
  paused: 'Paused',
  dead: 'You have fallen',
  win: 'Bone King slain',
  time: 'Time',
  kills: 'Kills',
  resume: 'Resume',
  endless: 'Endless mode',
  restart: 'Start over',
  sound: 'Sound',
  shake: 'Screen shake',
  showFps: 'Show FPS',
  language: 'Language',
  tools: 'Test tools',
  god: 'Invincible',
  addLevel: 'Gain 1 level',
  callBoss: 'Summon boss',
  tune: 'Edit upgrades',
  tuneMax: 'Max all',
  tuneZero: 'Clear all',
  tuneDone: 'Done',
  less: 'Less',
  more: 'More',
  pauseLabel: 'Pause',
};

const STORE = 'rougelike-lang';

/** Bộ chữ của ngôn ngữ đang chọn. */
export let t: Strings = vi;

export function savedLang(): Lang {
  try {
    return localStorage.getItem(STORE) === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

/** Đổi ngôn ngữ và thay mọi chữ tĩnh có gắn `data-t` trong trang. */
export function setLang(lang: Lang): void {
  t = lang === 'en' ? en : vi;
  try {
    localStorage.setItem(STORE, lang);
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn đổi được, chỉ là lần sau không nhớ
  }
  document.documentElement.lang = lang;
  document.title = t.title;
  const pick = (key: string | undefined) => String(t[key as keyof Strings]);
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) el.textContent = pick(el.dataset.t);
  for (const el of document.querySelectorAll<HTMLElement>('[data-label]')) el.setAttribute('aria-label', pick(el.dataset.label));
  for (const el of document.querySelectorAll<HTMLElement>('[data-lang]')) el.setAttribute('aria-pressed', String(el.dataset.lang === lang));
}
