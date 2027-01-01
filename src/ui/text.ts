import { CHILL, CRIT_POWER, EMPOWER, FREEZE, FROSTBLINK, INSPIRE, MAX_PICKS, OVERLOAD, PINPOINT, SKILL, SPELLBLADE, UPGRADES, type SupportId, type UpgradeId } from '../config.ts';
import { chillCost, frostStats, knifeStats, type Upgrades } from '../sim/skill.ts';

// Mọi chữ hiện ra trên màn hình nằm ở đây.
// Bản tiếng Việt dịch hết, kể cả tên chiêu. Bản tiếng Anh giữ đúng tên chủ dự án đặt.

export type Lang = 'vi' | 'en';

interface UpgradeText {
  name: string;
  effect: string;
  /** Giá trị hiện có, dùng cho dòng "trước → sau" và thông báo sau khi chọn. */
  value: (u: Upgrades) => string;
}

interface SupportText {
  name: string;
  /** Hiện lúc nhặt được. */
  short: string;
  /** Hiện trong bảng tạm dừng và bảng thắng. */
  rules: string[];
}

interface Strings {
  /** Số lẻ nhiều nhất một chữ số, viết theo kiểu của ngôn ngữ. */
  num: (x: number) => string;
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
  startTitle: string;
  startHint: string;
  unique: string;
  newSkill: string;
  upgrades: Record<UpgradeId, UpgradeText>;
  supports: Record<SupportId, SupportText>;
  /** Giải thích trạng thái lạnh trong bảng tạm dừng. */
  chill: { name: string; rules: string[] };
  /** Hiện cạnh tên boss khi nó đang bị lạnh. */
  chilled: (x: number) => string;
  freeze: { name: string; rules: string[] };
  frozen: (x: number) => string;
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
const en1 = (x: number) => String(Math.round(x * 10) / 10);
const vi1 = (x: number) => en1(x).replace('.', ',');
const crit = (u: Upgrades) => `${Math.round(knifeStats(u).critChance * 100)}% ×${knifeStats(u).critMultiplier.toFixed(1)}`;

/** Tên loại sát thương của chiêu, ghép vào giữa câu. */
const viType = { physical: 'sát thương vật lý', spell: 'sát thương phép' }[SKILL.type];
const enType = { physical: 'physical damage', spell: 'spell damage' }[SKILL.type];
const frostCrit = (u: Upgrades) => {
  const s = frostStats({ ...u, frostblink: 1 })!;
  return `${Math.round(s.critChance * 100)}% ×${s.critMultiplier.toFixed(1)}`;
};
const gain = (id: UpgradeId) => (u: Upgrades) => percent(u[id] * UPGRADES[id].step);
/** Các mốc ví dụ trong mục giải thích trạng thái lạnh. */
const chillSteps = [0.1, 0.2, CHILL.max];
/** Mức hồi chiêu nhanh hơn cho mỗi con quái, lần lượt theo bậc: thường, hiếm, độc nhất. */
const ranks = (times: number) => Object.values(FROSTBLINK.recovery).map((x) => Math.round(x * times * 100));

const vi: Strings = {
  num: vi1,
  title: 'Con đường Rougelike',
  intro: 'Nhân vật tự tung chiêu. Bạn chỉ cần di chuyển.',
  loading: 'Đang tải…',
  start: 'Bắt đầu',
  keys: 'hoặc phím mũi tên. Trên điện thoại: giữ và kéo.',
  skill: 'Phi Đao Hư Ảo',
  boss: 'Cốt Vương',
  levelWord: 'Cấp',
  xp: (a, b) => `Kinh nghiệm ${a}/${b}`,
  fps: (n) => `${n} hình/giây`,
  draftTitle: (n) => `Lên cấp ${n}`,
  draftHint: 'Chọn một nâng cấp',
  startTitle: 'Chọn kỹ năng',
  startHint: 'Kỹ năng còn lại học được sau, khi lên cấp',
  unique: 'Độc nhất',
  newSkill: 'Kỹ năng mới',
  upgrades: {
    ethereal: { name: 'Phi Đao Hư Ảo', effect: 'Liên tục phóng dao vào kẻ địch gần nhất trong tầm. Mỗi lượt, một kẻ địch chỉ trúng một dao', value: () => 'Sát thương vật lý' },
    damage: { name: 'Sát thương', effect: `${percent(UPGRADES.damage.step)} ${viType} mỗi dao`, value: (u) => percent(u.damage * UPGRADES.damage.step) },
    crit: { name: 'Chí mạng', effect: `${percent(UPGRADES.crit.step)} tỉ lệ, ${percent(CRIT_POWER)} sát thương chí mạng`, value: (u) => crit(u).replace('.', ',') },
    haste: { name: 'Tốc độ tung chiêu', effect: `${percent(UPGRADES.haste.step)} số lượt phóng dao mỗi giây`, value: (u) => percent(u.haste * UPGRADES.haste.step) },
    speed: { name: 'Tốc độ dao', effect: `${percent(UPGRADES.speed.step)} tốc độ bay, dao bay xa hơn`, value: (u) => percent(u.speed * UPGRADES.speed.step) },
    pierce: { name: 'Xuyên thấu', effect: 'Dao xuyên qua thêm 1 kẻ địch', value: (u) => `xuyên ${knifeStats(u).pierce}` },
    knives: { name: 'Thêm dao', effect: 'Phóng thêm 1 dao mỗi lượt', value: (u) => `${knifeStats(u).knives} dao` },
    ring: { name: 'Vòng Lưỡi Đao', effect: 'Dao phóng ra theo hình tròn, thay cho hình nón', value: (u) => (u.ring ? 'hình tròn' : 'hình nón') },
    linger: { name: 'Lưỡi Đao Lưu Lại', effect: 'Dao nằm lại nơi trúng địch hoặc nơi xa nhất nó bay tới', value: () => '' },
    frostblink: {
      name: 'Dịch Chuyển Băng Giá',
      effect: `Cứ ${FROSTBLINK.cooldown} giây, dịch chuyển theo hướng đang chạy. Gây sát thương, làm lạnh hoặc đóng băng kẻ địch ở cả hai đầu, để lại bề mặt băng giá`,
      value: () => 'Sát thương băng',
    },
    frostDamage: { name: 'Sát thương băng', effect: `${percent(UPGRADES.frostDamage.step)} sát thương mỗi lần dịch chuyển, làm lạnh mạnh hơn`, value: gain('frostDamage') },
    frostCrit: { name: 'Chí mạng băng', effect: `${percent(UPGRADES.frostCrit.step)} tỉ lệ, ${percent(CRIT_POWER)} sát thương chí mạng. Chí mạng thì đóng băng`, value: (u) => frostCrit(u).replaceAll('.', ',') },
    frostArea: { name: 'Mở rộng vùng băng', effect: `${percent(UPGRADES.frostArea.step)} độ rộng của cả hai vùng băng`, value: gain('frostArea') },
    frostRecovery: {
      name: 'Hồi dịch chuyển',
      effect: `Hồi nhanh hơn theo quái trong vùng băng: ${ranks(1)[0]}% mỗi quái thường, ${ranks(1)[1]}% mỗi quái hiếm, ${ranks(1)[2]}% nếu có trùm`,
      value: (u) => `${ranks(u.frostRecovery).join('/')}%`,
    },
    frostDistance: { name: 'Dịch chuyển xa hơn', effect: `${percent(UPGRADES.frostDistance.step)} quãng dịch chuyển`, value: gain('frostDistance') },
  },
  chill: {
    name: 'Trạng thái lạnh',
    rules: [
      `Sát thương băng làm kẻ địch lạnh trong ${CHILL.life} giây: đi chậm lại và đánh chậm lại.`,
      'Đòn băng lấy đi càng nhiều phần máu tối đa thì kẻ địch càng chậm:',
      ...chillSteps.map((e, i) => `Mất ${share(chillCost(e))} máu${i === chillSteps.length - 1 ? ' trở lên' : ''}: chậm ${share(e)}${i === chillSteps.length - 1 ? ', mức cao nhất' : ''}.`),
      `Mất dưới ${vi1(chillCost(CHILL.min) * 100)}% máu thì không bị lạnh.`,
      `Đứng trên bề mặt băng giá thì chậm ${share(CHILL.ground)}, rời khỏi là hết. Mức này không tuỳ vào sát thương băng.`,
      'Lạnh không cộng dồn, chỉ mức mạnh nhất có tác dụng.',
    ],
  },
  chilled: (x) => `Lạnh ${share(x)}`,
  freeze: {
    name: 'Trạng thái đóng băng',
    rules: [
      'Đòn băng chí mạng làm kẻ địch đóng băng: đứng cứng, không di chuyển và không đánh được.',
      `Dịch Chuyển Băng Giá khởi đầu có ${share(FROSTBLINK.critChance)} tỉ lệ chí mạng, tính riêng cho từng kẻ địch. Chí mạng băng, Quá tải và Cảm hứng làm tăng tỉ lệ này.`,
      `Cứ mất 10% máu thì đóng băng ${vi1(FREEZE.perPercent * 10)} giây, lâu nhất ${FREEZE.max} giây. Đòn lấy dưới ${vi1(FREEZE.min / FREEZE.perPercent)}% máu thì không đóng băng được.`,
      `Trùm không đứng cứng hẳn mà chậm ${share(FREEZE.unique)}.`,
    ],
  },
  frozen: (x) => `Đóng băng ${share(x)}`,
  supports: {
    pinpoint: {
      name: 'Ngọc Nhất Điểm',
      short: `Phóng thêm ${PINPOINT.knives} dao. Đứng yên để dồn sức vào ít dao hơn`,
      rules: [
        `Hỗ trợ Phi Đao Hư Ảo: thêm ${PINPOINT.knives} dao, mỗi dao giảm ${share(PINPOINT.less)} sát thương.`,
        `Phóng dao khi đứng yên tích 1 tầng Cường độ, tối đa ${PINPOINT.stacks}. Mỗi tầng bớt 1 dao và tăng ${share(PINPOINT.more)} sát thương mỗi dao.`,
        `Cứ di chuyển ${vi1(PINPOINT.decay)} giây thì mất 1 tầng. Dịch Chuyển Băng Giá làm mất sạch.`,
      ],
    },
    overload: {
      name: 'Ngọc Cường Độ Quá Tải',
      short: 'Mất Cường độ khi di chuyển thì tăng chí mạng',
      rules: [
        `Cứ mất đủ ${OVERLOAD.every} tầng Cường độ do di chuyển hoặc dịch chuyển thì nhận 1 tầng Quá tải, tối đa ${OVERLOAD.stacks}.`,
        `Mỗi tầng: +${vi1(OVERLOAD.crit * 100)}% tỉ lệ chí mạng, ${percent(OVERLOAD.power)} sát thương chí mạng. Đủ ${OVERLOAD.stacks} tầng: +${vi1(OVERLOAD.crit * OVERLOAD.stacks * 100)}% và ${percent(OVERLOAD.power * OVERLOAD.stacks)}.`,
        `Kéo dài ${OVERLOAD.life} giây, nhận thêm tầng thì tính lại từ đầu.`,
      ],
    },
    empower: {
      name: 'Ngọc Cường Hoá',
      short: `Mọi nâng cấp thường tăng thêm ${EMPOWER.levels} cấp`,
      rules: [
        `Mọi nâng cấp thường của mọi kỹ năng tăng thêm ${EMPOWER.levels} cấp, kể cả nâng cấp chưa chọn lần nào.`,
        `Cộng ở ngoài giới hạn ${MAX_PICKS} lần chọn: nâng cấp đã đủ ${MAX_PICKS} sẽ thành cấp ${MAX_PICKS + EMPOWER.levels}.`,
      ],
    },
    inspire: {
      name: 'Ngọc Cảm Hứng',
      short: `Tung chiêu nhanh hơn ${share(INSPIRE.haste)}. Cứ ${INSPIRE.every} lần tung chiêu được 1 tầng Cảm hứng`,
      rules: [
        `Tốc độ tung chiêu ${percent(INSPIRE.haste)}.`,
        `Cứ tung chiêu ${INSPIRE.every} lần thì nhận 1 tầng Cảm hứng, tối đa ${INSPIRE.stacks}. Cứ ${INSPIRE.decay} giây thì mất 1 tầng, dù có tung chiêu hay không.`,
        `Mỗi tầng: ${percent(INSPIRE.crit)} tỉ lệ chí mạng, ${percent(INSPIRE.spell)} sát thương phép. Đủ ${INSPIRE.stacks} tầng: ${percent(INSPIRE.crit * INSPIRE.stacks)} và ${percent(INSPIRE.spell * INSPIRE.stacks)}.`,
        ...(SKILL.type === 'spell' ? [] : [`Phi Đao Hư Ảo gây ${viType}, chỉ hưởng phần sát thương phép khi có Ngọc Kiếm Phép.`]),
        'Dịch Chuyển Băng Giá gây sát thương phép nên được hưởng, và mỗi lần dịch chuyển cũng là một lần tung chiêu.',
      ],
    },
    spellblade: {
      name: 'Ngọc Kiếm Phép',
      short: `Mỗi cú đánh thêm sát thương phép bằng ${share(SPELLBLADE.share)} sát thương vật lý`,
      rules: [
        `Mỗi cú đánh của Phi Đao Hư Ảo gây thêm sát thương phép bằng ${share(SPELLBLADE.share)} sát thương vật lý của nó, tính cả nâng cấp và chí mạng.`,
        'Phần sát thương phép này được Ngọc Cảm Hứng tăng thêm.',
        'Chỉ dành cho chiêu đánh trúng từng mục tiêu, không áp dụng cho chiêu diện rộng hay hào quang.',
      ],
    },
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
  num: en1,
  title: 'Path of Rougelike',
  intro: 'Your hero uses skills automatically. You only move.',
  loading: 'Loading…',
  start: 'Start',
  keys: 'or arrow keys. On a phone: hold and drag.',
  skill: 'Ethereal Knives',
  boss: 'Bone King',
  levelWord: 'Level',
  xp: (a, b) => `Experience ${a}/${b}`,
  fps: (n) => `${n} FPS`,
  draftTitle: (n) => `Level ${n}`,
  draftHint: 'Choose an upgrade',
  startTitle: 'Choose a skill',
  startHint: 'You can learn the other one later, by leveling up',
  unique: 'Unique',
  newSkill: 'New skill',
  upgrades: {
    ethereal: { name: 'Ethereal Knives', effect: 'Keeps throwing knives at the nearest enemy in range. Each throw hits an enemy only once', value: () => 'Physical damage' },
    damage: { name: 'Damage', effect: `${percent(UPGRADES.damage.step)} ${enType} per knife`, value: (u) => percent(u.damage * UPGRADES.damage.step) },
    crit: { name: 'Critical Strike', effect: `${percent(UPGRADES.crit.step)} chance, ${percent(CRIT_POWER)} critical damage`, value: crit },
    haste: { name: 'Cast Speed', effect: `${percent(UPGRADES.haste.step)} casts per second`, value: (u) => percent(u.haste * UPGRADES.haste.step) },
    speed: { name: 'Projectile Speed', effect: `${percent(UPGRADES.speed.step)} projectile speed, knives fly farther`, value: (u) => percent(u.speed * UPGRADES.speed.step) },
    pierce: { name: 'Pierce', effect: 'Projectiles pierce 1 additional enemy', value: (u) => `pierce ${knifeStats(u).pierce}` },
    knives: { name: 'Extra Projectile', effect: 'Throw 1 additional projectile', value: (u) => String(knifeStats(u).knives) },
    ring: { name: 'Ring of Blades', effect: 'Ethereal Knives fires projectiles in a circle instead of a cone', value: (u) => (u.ring ? 'circle' : 'cone') },
    linger: { name: 'Lingering Blades', effect: 'Knives stay where they hit an enemy, or at the farthest point they reach', value: () => '' },
    frostblink: {
      name: 'Frostblink',
      effect: `Every ${FROSTBLINK.cooldown} seconds, teleport the way you are running. Damages, chills or freezes enemies at both ends and leaves chilled ground`,
      value: () => 'Cold damage',
    },
    frostDamage: { name: 'Cold Damage', effect: `${percent(UPGRADES.frostDamage.step)} damage per blink, stronger Chill`, value: gain('frostDamage') },
    frostCrit: { name: 'Cold Critical Strike', effect: `${percent(UPGRADES.frostCrit.step)} chance, ${percent(CRIT_POWER)} critical damage. Critical strikes freeze`, value: frostCrit },
    frostArea: { name: 'Frost Area', effect: `${percent(UPGRADES.frostArea.step)} width of both chilled areas`, value: gain('frostArea') },
    frostRecovery: {
      name: 'Blink Recovery',
      effect: `Recovers faster per enemy in the chilled areas: ${ranks(1)[0]}% per normal, ${ranks(1)[1]}% per rare, ${ranks(1)[2]}% per unique`,
      value: (u) => `${ranks(u.frostRecovery).join('/')}%`,
    },
    frostDistance: { name: 'Blink Distance', effect: `${percent(UPGRADES.frostDistance.step)} teleport distance`, value: gain('frostDistance') },
  },
  chill: {
    name: 'Chill',
    rules: [
      `Cold damage chills enemies for ${CHILL.life} seconds: they move and attack more slowly.`,
      'The larger the share of maximum life a cold hit takes, the stronger the slow:',
      ...chillSteps.map((e, i) => `${share(chillCost(e))} of life${i === chillSteps.length - 1 ? ' or more' : ''}: slowed by ${share(e)}${i === chillSteps.length - 1 ? ', the maximum' : ''}.`),
      `Hits below ${en1(chillCost(CHILL.min) * 100)}% of life do not chill.`,
      `Chilled ground slows by ${share(CHILL.ground)} while standing on it, regardless of cold damage.`,
      'Chills do not stack. Only the strongest applies.',
    ],
  },
  chilled: (x) => `Chilled ${share(x)}`,
  freeze: {
    name: 'Freeze',
    rules: [
      'Critical strikes with cold damage freeze enemies: they cannot move or attack.',
      `Frostblink starts with ${share(FROSTBLINK.critChance)} critical strike chance, rolled for each enemy. Cold Critical Strike, Overloaded Intensity and Inspiration Charges raise it.`,
      `Freezes for ${en1(FREEZE.perPercent * 10)} seconds per 10% of maximum life dealt, up to ${FREEZE.max} seconds. Hits below ${en1(FREEZE.min / FREEZE.perPercent)}% of life do not freeze.`,
      `Bosses are not stopped completely. They are slowed by ${share(FREEZE.unique)}.`,
    ],
  },
  frozen: (x) => `Frozen ${share(x)}`,
  supports: {
    pinpoint: {
      name: 'Pinpoint',
      short: `+${PINPOINT.knives} projectiles. Stand still to focus them into fewer, stronger knives`,
      rules: [
        `Supports Ethereal Knives: +${PINPOINT.knives} projectiles, each deals ${share(PINPOINT.less)} less damage.`,
        `Casting while stationary grants 1 Intensity, up to ${PINPOINT.stacks}. Each Intensity: 1 fewer projectile, ${share(PINPOINT.more)} more damage per projectile.`,
        `Lose 1 Intensity for every ${PINPOINT.decay} seconds of movement. Frostblink removes all Intensity.`,
      ],
    },
    overload: {
      name: 'Overloaded Intensity',
      short: 'Losing Intensity while moving boosts critical strikes',
      rules: [
        `Every ${OVERLOAD.every} Intensity lost by moving or blinking grants 1 Overloaded Intensity, up to ${OVERLOAD.stacks}.`,
        `Each stack: +${en1(OVERLOAD.crit * 100)}% critical strike chance, ${percent(OVERLOAD.power)} critical damage. At ${OVERLOAD.stacks} stacks: +${en1(OVERLOAD.crit * OVERLOAD.stacks * 100)}% and ${percent(OVERLOAD.power * OVERLOAD.stacks)}.`,
        `Lasts ${OVERLOAD.life} seconds. Gaining another stack restarts the timer.`,
      ],
    },
    empower: {
      name: 'Empower',
      short: `+${EMPOWER.levels} levels to every regular upgrade`,
      rules: [
        `+${EMPOWER.levels} levels to every regular upgrade of every skill, even ones you have never picked.`,
        `Goes beyond the limit of ${MAX_PICKS} picks: an upgrade at ${MAX_PICKS} works as level ${MAX_PICKS + EMPOWER.levels}.`,
      ],
    },
    inspire: {
      name: 'Inspiration',
      short: `${percent(INSPIRE.haste)} cast speed. Every ${INSPIRE.every} casts grant an Inspiration Charge`,
      rules: [
        `${percent(INSPIRE.haste)} cast speed.`,
        `Every ${INSPIRE.every} casts grant 1 Inspiration Charge, up to ${INSPIRE.stacks}. Lose 1 charge every ${INSPIRE.decay} seconds, whether you cast or not.`,
        `Each charge: ${percent(INSPIRE.crit)} critical strike chance, ${percent(INSPIRE.spell)} spell damage. At ${INSPIRE.stacks} charges: ${percent(INSPIRE.crit * INSPIRE.stacks)} and ${percent(INSPIRE.spell * INSPIRE.stacks)}.`,
        ...(SKILL.type === 'spell' ? [] : [`Ethereal Knives deals ${enType}, so the spell damage only applies to it with Spellblade.`]),
        'Frostblink deals spell damage, so it benefits, and each blink counts as a cast.',
      ],
    },
    spellblade: {
      name: 'Spellblade',
      short: `Each hit adds spell damage equal to ${share(SPELLBLADE.share)} of its physical damage`,
      rules: [
        `Each hit of Ethereal Knives deals extra spell damage equal to ${share(SPELLBLADE.share)} of its physical damage, after upgrades and critical strikes.`,
        'Spell damage from Inspiration increases it.',
        'Only works with skills that hit. Area and aura skills do not benefit.',
      ],
    },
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
