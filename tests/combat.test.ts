import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ETHEREAL_KNIVES, GEMS } from '../src/data/ethereal-knives.ts';
import { ENCHANTS } from '../src/data/gear.ts';
import { PASSIVES } from '../src/data/passives.ts';
import { OPPRESSIVE, SPELL_SUPPRESSION } from '../src/data/spell.ts';
import { armourReduction, Entropy, hitChance } from '../src/sim/formulas.ts';
import { DEFAULT_SETUP, Game, type Setup } from '../src/sim/game.ts';
import { characterSheet, gearMods, monsterSheet, passiveMods, physicalHit, skillSheet, unmet } from '../src/sim/stats.ts';

const GEM_LEVELS = GEMS.knives.levels;

/** Số ngẫu nhiên lặp lại được, để test luôn ra cùng kết quả. */
function seeded(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ván chỉ có những con quái do test đặt vào, mọi thứ ở cấp 1 trừ khi test ghi khác. */
function arena(setup: Partial<Setup> = {}, on = {}, random = seeded()): Game {
  return new Game({ ...DEFAULT_SETUP, characterLevel: 1, gemLevel: 1, quality: 0, monsterLevel: 1, monsterCount: 0, autoCast: false, ...setup }, on, random);
}

function run(g: Game, seconds: number, fps = 60): void {
  for (let i = 0; i < Math.round(seconds * fps); i++) g.update(1 / fps);
}

// --- Dữ liệu ---------------------------------------------------------------------

test('Ethereal Knives khớp các khoảng ghi trong ảnh gốc', () => {
  const [a, z] = [GEM_LEVELS[0], GEM_LEVELS[19]];
  assert.equal(GEM_LEVELS.length, 40);
  assert.deepEqual([a.mana, z.mana], [5, 20]);
  assert.deepEqual([a.min, z.min], [7, 1104]);
  assert.deepEqual([a.max, z.max], [11, 1656]);
  assert.deepEqual([a.projectiles, z.projectiles], [10, 15]);
  assert.deepEqual([a.effectiveness, z.effectiveness], [210, 250]);
  assert.deepEqual([a.requiredLevel, z.requiredLevel], [1, 70]);
  assert.deepEqual([a.dex, z.dex, a.int, z.int], [0, 98, 0, 68]);
  const s = skillSheet(1, 20, characterSheet(1));
  assert.deepEqual([s.castTime, s.critChance], [0.6, 10]);
  assert.equal(Math.round(s.speed), 144, 'chất lượng 20% cho 20% more Projectile Speed');
});

test('ngọc trên cấp 20 khớp bảng của poewiki, yêu cầu dừng ở cấp 21', () => {
  const who = characterSheet(72);
  const pick = (level: number) => {
    const s = skillSheet(level, 0, who);
    return [s.mana, s.min, s.max, s.projectiles, s.effectiveness, s.requiredLevel, s.dex, s.int];
  };
  assert.deepEqual(pick(21), [20, 1235, 1853, 16, 250, 72, 100, 70]);
  assert.deepEqual(pick(30), [24, 3312, 4968, 18, 250, 72, 100, 70]);
  assert.deepEqual(pick(40), [26, 5642, 8464, 19, 250, 72, 100, 70]);
});

test('yêu cầu Dex và Int cấp 1 tới 21 theo đúng một công thức', () => {
  const need = (level: number, share: number) => {
    const v = Math.round((20 + (level - 3) * 3) * share ** 0.9 * 0.7);
    return v < 14 ? 0 : v;
  };
  for (const g of GEM_LEVELS.slice(0, 21)) assert.deepEqual([g.dex, g.int], [need(g.requiredLevel, 0.6), need(g.requiredLevel, 0.4)], `cấp yêu cầu ${g.requiredLevel}`);
});

test('chỉ số ngọc không giảm khi lên cấp', () => {
  for (let i = 1; i < 40; i++)
    for (const key of Object.keys(GEM_LEVELS[0]) as (keyof (typeof GEM_LEVELS)[0])[]) assert.ok(GEM_LEVELS[i][key] >= GEM_LEVELS[i - 1][key], `${key} ở cấp ${i + 1}`);
});

test('Shadow cấp 1 có 57 máu và 51 năng lượng như trong game', () => {
  const c = characterSheet(1);
  assert.deepEqual([c.life, c.mana, c.evasion], [57, 51, 16]);
  const c70 = characterSheet(70);
  assert.deepEqual([c70.life, c70.mana], [885, 465]);
});

test('Restless Skeleton cấp 68 khớp trang poedb', () => {
  const m = monsterSheet(68);
  assert.deepEqual([m.life, m.armour, m.min, m.max], [5790, 35988, 418, 777]);
});

test('báo đúng yêu cầu còn thiếu của ngọc', () => {
  assert.deepEqual(unmet(GEM_LEVELS[4], characterSheet(11)), { level: false, dex: false, int: false });
  assert.deepEqual(unmet(GEM_LEVELS[19], characterSheet(69)), { level: true, dex: true, int: true });
});

// --- Công thức -------------------------------------------------------------------

test('giáp: bằng 5 lần sát thương thì chặn một nửa, và không vượt trần', () => {
  assert.equal(armourReduction(500, 100, 0.9), 0.5);
  assert.ok(Math.abs(armourReduction(250, 100, 0.9) - 1 / 3) < 1e-9);
  assert.equal(armourReduction(1e9, 1, 0.75), 0.75);
  assert.equal(armourReduction(0, 100, 0.9), 0);
});

test('tỉ lệ đánh trúng nằm trong 5 tới 100', () => {
  assert.equal(hitChance(14, 16), 100);
  assert.equal(hitChance(10, 1e7), 5);
  assert.equal(hitChance(500, 5000), 62);
});

test('entropy: tỉ lệ trúng 25% thì đúng 4 đòn trúng 1', () => {
  const e = new Entropy(seeded());
  const hits = Array.from({ length: 400 }, (_, i) => e.hits(25, i * 0.5));
  assert.equal(hits.filter(Boolean).length, 100);
  const first = hits.indexOf(true);
  hits.forEach((h, i) => assert.equal(h, i % 4 === first % 4));
});

test('một cú đánh: chí mạng nhân trước, giáp trừ sau', () => {
  const h = physicalHit(100, 100, 0, 1.5, 750, 0.75);
  assert.deepEqual(h, { roll: 100, crit: true, raw: 150, reduction: 0.5, suppressed: 0, final: 75 });
  assert.equal(physicalHit(7, 11, 0, null, 0, 0.75).roll, 7);
  assert.equal(physicalHit(7, 11, 0.9999, null, 0, 0.75).roll, 11);
});

// --- Niệm phép -------------------------------------------------------------------

test('tốc độ niệm đúng 0,6 giây một lượt ở mọi tốc độ khung hình', () => {
  for (const fps of [30, 60, 144]) {
    const g = arena({ freeMana: true });
    g.casting = true;
    run(g, 60, fps);
    assert.ok(Math.abs(g.player.casts - 100) <= 1, `${fps} khung hình mỗi giây ra ${g.player.casts} lượt`);
  }
});

test('mỗi lượt tốn mana, hết mana thì không niệm được', () => {
  let empty = 0;
  const g = arena({}, { noMana: () => empty++ });
  g.casting = true;
  run(g, 0.1);
  assert.ok(Math.abs(g.player.mana - 46) < 0.1);
  run(g, 20);
  assert.ok(empty > 0);
  // 51 mana ban đầu cộng phần hồi trong 20 giây, chia 5 mỗi lượt
  assert.ok(Math.abs(g.player.casts - (51 + g.character.manaRegen * 20) / 5) <= 1.5);
});

test('đang niệm thì đứng yên, niệm xong mới đi tiếp', () => {
  const g = arena();
  g.steer.x = 1;
  run(g, 1);
  assert.ok(Math.abs(g.player.x - 37) < 0.01, '37 đơn vị mỗi giây');
  g.casting = true;
  run(g, 0.1);
  g.casting = false;
  const x = g.player.x;
  run(g, 0.45);
  assert.equal(g.player.x, x);
  run(g, 0.3);
  assert.ok(g.player.x > x);
});

test('bấm chuột thì đi tới đúng điểm đó rồi dừng', () => {
  const g = arena();
  g.goal = { x: 20, y: -15 };
  run(g, 1);
  assert.ok(Math.hypot(g.player.x - 20, g.player.y + 15) < 0.31);
  assert.equal(g.goal, null);
});

// --- Tự đánh ---------------------------------------------------------------------

test('tự phóng vào con gần nhất trong tầm, không cần bấm gì', () => {
  const g = arena({ autoCast: true, monsterLevel: 50, immortal: true, freeMana: true });
  g.addMonster(0, 25, 0);
  g.addMonster(-15, 0, 0);
  g.update(1 / 60);
  assert.ok(g.player.cast);
  assert.ok(Math.abs(Math.abs(g.player.aim) - Math.PI) < 0.1, 'nhắm con bên trái, gần hơn');
  run(g, 6);
  assert.ok(g.player.casts >= 9);
});

test('quái ngoài tầm dao hoặc đang trồi lên thì chưa đánh, không phí năng lượng', () => {
  const g = arena({ autoCast: true });
  g.addMonster(60, 0, 0);
  g.addMonster(5, 0, 5);
  run(g, 0.5);
  assert.equal(g.player.cast, null);
  assert.equal(g.player.mana, g.character.mana);
});

test('tự đánh chờ quái vào tầm của con dao chậm nhất', () => {
  for (const [x, fires] of [[20, true], [22, false]] as const) {
    const g = arena({ autoCast: true });
    g.addMonster(x, 0, 0);
    g.update(1 / 60);
    assert.equal(g.player.cast !== null, fires, `quái cách ${x}`);
  }
});

test('đang đi thì không tự đánh, dừng lại là đánh', () => {
  const g = arena({ autoCast: true, immortal: true });
  g.addMonster(7, 0, 0);
  g.steer.x = -1;
  run(g, 0.3);
  assert.equal(g.player.casts, 0);
  assert.ok(g.player.x < -11);
  g.steer.x = 0;
  run(g, 0.35);
  assert.equal(g.player.casts, 1);
});

test('hết năng lượng khi tự đánh thì lặng lẽ chờ hồi, không báo liên tục', () => {
  let empty = 0;
  const g = arena({ autoCast: true, monsterLevel: 50, immortal: true }, { noMana: () => empty++ });
  g.addMonster(8, 0, 0);
  run(g, 20);
  assert.equal(empty, 0);
  assert.ok(g.player.casts >= 11 && g.player.casts <= 15);
});

test('bấm tới chỗ bị quái chặn thì bỏ cuộc và quay lại đánh', () => {
  const g = arena({ autoCast: true, monsterLevel: 90, immortal: true, freeMana: true });
  for (let i = -6; i <= 6; i++) g.addMonster(7, i * 3, 0);
  g.goal = { x: 60, y: 0 };
  run(g, 4);
  assert.equal(g.goal, null);
  assert.ok(g.player.casts > 2);
});

// --- Dao -------------------------------------------------------------------------

test('phóng đủ số dao trong cung cố định, không phụ thuộc con trỏ xa hay gần', () => {
  const volley = (far: number, seed = 1) => {
    const g = arena({ gemLevel: 1 }, {}, seeded(seed));
    Object.assign(g.aimAt, { x: 0, y: far });
    g.casting = true;
    while (!g.player.cast?.launched) g.update(1 / 240);
    return g.knives.map((k) => ((k.angle - Math.PI / 2) * 180) / Math.PI);
  };
  assert.equal(volley(5).length, 10);
  assert.deepEqual(volley(5), volley(500));
  const widths: number[] = [];
  const all: number[] = [];
  for (let seed = 1; seed <= 400; seed++) {
    const a = volley(50, seed);
    widths.push(Math.max(...a) - Math.min(...a));
    all.push(...a);
  }
  const mean = (v: number[]) => v.reduce((t, x) => t + x, 0) / v.length;
  assert.ok(Math.abs(mean(widths) - 87) < 5, `độ rộng trung bình ${mean(widths)}, ảnh trong game là 87`);
  assert.ok(Math.abs(mean(all)) < 1, 'cung dao cân hai bên con trỏ');
});

test('dao bay khoảng 30 đơn vị, mỗi con nhanh chậm tới 40%', () => {
  const far: number[] = [];
  const g = arena({ gemLevel: 20, freeMana: true });
  g.casting = true;
  for (let i = 0; i < 240 * 30; i++) {
    for (const k of g.knives) if (k.left <= 1 / 240 + 1e-9) far.push(Math.hypot(k.x, k.y) + k.speed * k.left);
    g.update(1 / 240);
  }
  const mean = far.reduce((s, x) => s + x, 0) / far.length;
  assert.ok(Math.abs(mean - 30) < 0.8, `trung bình ${mean}`);
  assert.ok(Math.min(...far) >= 17.9 && Math.max(...far) <= 42.1);
  assert.ok(Math.min(...far) < 19 && Math.max(...far) > 41);
});

test('mỗi lượt, một mục tiêu chỉ trúng một dao', () => {
  let hits = 0;
  const g = arena({ monsterLevel: 50, immortal: true, freeMana: true }, { hit: () => hits++ });
  g.addMonster(5, 0, 0);
  g.casting = true;
  run(g, 6);
  assert.ok(hits >= 9 && hits <= 10, `${hits} lần trúng trong 10 lượt`);
});

test('dao không xuyên: kẻ đứng sau không trúng con dao đã trúng kẻ đứng trước', () => {
  const struck: number[] = [];
  const g = arena({ monsterLevel: 50, immortal: true }, { hit: (m: { seed: number }) => struck.push(m.seed) });
  const front = g.addMonster(14, 0, 0);
  const back = g.addMonster(20, 0, 0);
  g.casting = true;
  while (!g.player.cast?.launched) g.update(1 / 60);
  // Chỉ giữ lại một con dao, bay thẳng qua cả hai
  g.knives.length = 1;
  g.knives[0].angle = 0;
  g.casting = false;
  run(g, 0.25);
  assert.ok(struck.includes(front.seed));
  assert.ok(!struck.includes(back.seed));
});

test('chí mạng gieo một lần cho cả lượt dao', () => {
  const crits = new Map<number, Set<boolean>>();
  const g: Game = arena({ monsterLevel: 90, immortal: true, freeMana: true }, {
    hit: (_: unknown, h: { crit: boolean }) => crits.set(g.player.casts, (crits.get(g.player.casts) ?? new Set()).add(h.crit)),
  });
  for (let i = -3; i <= 3; i++) g.addMonster(Math.cos(i * 0.28) * 20, Math.sin(i * 0.28) * 20, 0);
  g.casting = true;
  run(g, 120);
  const all = [...crits.values()];
  assert.ok(all.length > 150);
  assert.ok(all.every((s) => s.size === 1));
  const rate = all.filter((s) => s.has(true)).length / all.length;
  assert.ok(rate > 0.04 && rate < 0.17, `tỉ lệ chí mạng ${rate}`);
});

test('DPS đo được lên một mục tiêu khớp DPS tính ra, sau khi trừ giáp', () => {
  const g = arena({ gemLevel: 20, monsterLevel: 100, immortal: true, freeMana: true });
  const m = g.addMonster(5, 0, 0);
  m.life = 1e9;
  g.casting = true;
  run(g, 300);
  const dealt = 1e9 - m.life;
  // Giáp cấp 100 đè hẳn lên đòn này nên luôn chạm trần 75%
  const want = g.skill.dps * 0.25;
  assert.ok(Math.abs(dealt / 300 / want - 1) < 0.05, `đo ${dealt / 300}, tính ${want}`);
});

// --- Phép và spell suppression -----------------------------------------------------

test('phép không xét né tránh: quái né cỡ nào dao chạm tới vẫn trúng', () => {
  const count = (evasion: number) => {
    let hits = 0;
    const g = arena({ monsterLevel: 50, immortal: true, freeMana: true }, { hit: () => hits++ });
    g.monster.evasion = evasion;
    g.addMonster(5, 0, 0).life = 1e9;
    g.casting = true;
    run(g, 60);
    return hits;
  };
  assert.ok(count(0) > 90);
  assert.equal(count(1e9), count(0));
});

test('suppress chặn 40% và tính sau giáp, không làm giáp mạnh lên', () => {
  const h = physicalHit(100, 100, 0, 1.5, 750, 0.75, SPELL_SUPPRESSION.prevented);
  // Giáp vẫn so với cả 150 nên chặn 50%. Nếu suppress trước thì đòn còn 90, giáp chặn 62,5%, chỉ còn 34
  assert.deepEqual(h, { roll: 100, crit: true, raw: 150, reduction: 0.5, suppressed: 0.4, final: 45 });
});

test('Restless Skeleton không tự suppress, chỉ có nhờ mod Oppressive, và không quá 100%', () => {
  assert.equal(monsterSheet(68).suppressChance, 0);
  assert.equal(monsterSheet(68, true).suppressChance, 100);
  assert.ok(OPPRESSIVE.text.includes(`+${OPPRESSIVE.chance}%`));
  assert.equal(DEFAULT_SETUP.oppressive, false);
});

test('suppress gieo riêng cho từng cú trúng, đúng tỉ lệ và đúng mức giảm', () => {
  const dealt = (chance: number) => {
    const seen: number[] = [];
    const g = arena({ gemLevel: 20, monsterLevel: 1, immortal: true, freeMana: true }, { hit: (_: unknown, h: { suppressed: number }) => seen.push(h.suppressed) });
    g.monster.suppressChance = chance;
    // Hai con cạnh nhau để cùng một lượt dao có hai lần gieo
    const pair = [g.addMonster(8, -5, 0), g.addMonster(8, 5, 0)];
    for (const m of pair) m.life = 1e9;
    g.casting = true;
    run(g, 300);
    return { total: pair.reduce((sum, m) => sum + 1e9 - m.life, 0) / seen.length, share: seen.filter(Boolean).length / seen.length, count: seen.length };
  };
  const [none, half, all] = [dealt(0), dealt(50), dealt(100)];
  assert.ok(none.count > 800, `${none.count} lần trúng`);
  assert.deepEqual([none.share, all.share], [0, 1]);
  assert.ok(Math.abs(half.share - 0.5) < 0.05, `tỉ lệ ${half.share}`);
  assert.ok(Math.abs(all.total / none.total - 0.6) < 0.02, `còn ${all.total / none.total}`);
  assert.ok(Math.abs(half.total / none.total - 0.8) < 0.03, `còn ${half.total / none.total}`);
});

test('mod Oppressive không giảm đòn đánh của quái và bật tắt được giữa ván', () => {
  const g = arena({ monsterLevel: 68, monsterCount: 1, oppressive: true });
  const m = g.addMonster(5, 0, 0);
  const { min, max } = g.monster;
  g.apply({ ...g.setup, oppressive: false });
  assert.deepEqual([g.monster.min, g.monster.max, g.monster.suppressChance], [min, max, 0]);
  assert.ok(g.monsters.includes(m), 'không phải gọi lại quái');
});

// --- Cây nội tại --------------------------------------------------------------------

const ALL_PASSIVES = PASSIVES.map((p) => p.id);

test('điểm nội tại: phần cộng khớp chữ ghi trên điểm, không trùng điểm nào', () => {
  const nodes = PASSIVES.flatMap((p) => p.nodes);
  assert.equal(nodes.length, 30);
  assert.equal(new Set(nodes).size, 30);
  for (const { name, text, mods } of PASSIVES) {
    const on = (pattern: RegExp) => text.reduce((sum, line) => sum + Number(pattern.exec(line)?.[1] ?? 0), 0);
    assert.deepEqual(
      [on(/(\d+)% increased Spell Damage/), on(/(\d+)% increased Cast Speed/), on(/(\d+)% increased Spell Critical/), on(/\+(\d+)% to Critical Strike Multiplier for Spell/), on(/(\d+)% increased maximum Mana/), on(/\+(\d+) to maximum Mana/), on(/\+(\d+) to (?:Strength and )?Intelligence/), on(/\+(\d+) to Strength/)],
      [mods.spellDamage ?? 0, mods.castSpeed ?? 0, mods.spellCrit ?? 0, mods.spellCritMultiplier ?? 0, mods.manaIncreased ?? 0, mods.mana ?? 0, mods.int ?? 0, mods.str ?? 0], name);
  }
});

test('lấy hết điểm nội tại: 178% Spell Damage, 42% chí mạng gấp 2,55, thêm thuộc tính, năng lượng và tốc độ niệm', () => {
  const mods = passiveMods(ALL_PASSIVES);
  const who = characterSheet(100, mods);
  assert.deepEqual([who.str, who.dex, who.int], [24, 23, 78]);
  assert.equal(who.life, 1250);
  // (34 + 600 + 39 nhờ Int + 36) × 1,05
  assert.equal(who.mana, 744);
  const s = skillSheet(20, 20, who, mods);
  assert.deepEqual([s.increased, s.hitMin, s.hitMax], [178, Math.round(1104 * 2.78), Math.round(1656 * 2.78)]);
  assert.ok(Math.abs(s.castTime - 0.6 / 1.19) < 1e-9);
  // 10% gốc × (1 + 320%), và 150% gốc + 105%
  assert.ok(Math.abs(s.critChance - 42) < 1e-9);
  assert.ok(Math.abs(s.critMultiplier - 2.55) < 1e-9);
  assert.ok(Math.abs(s.average - ((s.hitMin + s.hitMax) / 2) * (1 + 0.42 * 1.55)) < 1e-6);
  assert.equal(unmet(s, who).int, false, 'đủ 68 Int để dùng ngọc');
  assert.deepEqual(passiveMods(['không có thật']), passiveMods([]));
});

test('Spell Damage cộng dồn với increased của đồ rồi mới nhân', () => {
  const g = arena({ gemLevel: 20, ringOfBlades: true, enchant: 'damage2', passives: ALL_PASSIVES });
  assert.equal(g.skill.increased, 15 + 40 + 178);
  assert.equal(g.skill.hitMin, Math.round(1104 * 3.33));
});

test('Spell Damage, chí mạng của phép không cộng cho kỹ năng không phải phép', () => {
  const attack = { ...GEMS.knives, tags: ['Attack', 'Projectile', 'Physical'] };
  const s = skillSheet(20, 0, characterSheet(100), passiveMods(ALL_PASSIVES), attack);
  assert.deepEqual([s.increased, s.hitMin, s.critChance, s.critMultiplier], [0, 1104, 10, 1.5]);
  for (const gem of Object.values(GEMS)) assert.ok(gem.tags.includes('Spell'), gem.name);
});

test('trong ván: tỉ lệ và mức nhân chí mạng của phép đúng như bảng, quái thì không được cộng', () => {
  const crits = new Map<number, boolean>();
  const ratios = new Set<string>();
  const g: Game = arena({ gemLevel: 20, immortal: true, freeMana: true, passives: ['doom', 'potency'] }, {
    hit: (_: unknown, h: { crit: boolean; raw: number; roll: number }) => {
      crits.set(g.player.casts, h.crit);
      if (h.crit) ratios.add((h.raw / h.roll).toFixed(4));
    },
  });
  g.addMonster(5, 0, 0).life = 1e9;
  g.casting = true;
  run(g, 900);
  const rate = [...crits.values()].filter(Boolean).length / crits.size;
  assert.ok(Math.abs(rate - 0.19) < 0.035, `tỉ lệ chí mạng ${rate}`);
  assert.deepEqual([...ratios], ['1.9500']);
  assert.deepEqual([g.monster.critChance, g.monster.critMultiplier], [5, 1.3]);
});

test("Arcanist's Dominion niệm nhanh hơn đúng 5% trong ván", () => {
  for (const fps of [30, 144]) {
    const g = arena({ freeMana: true, passives: ['arcanist'] });
    g.casting = true;
    run(g, 60, fps);
    assert.ok(Math.abs(g.player.casts - 105) <= 1, `${fps} khung hình mỗi giây ra ${g.player.casts} lượt`);
  }
});

test('DPS đo được khớp DPS tính ra khi có đủ điểm nội tại', () => {
  const g = arena({ gemLevel: 20, monsterLevel: 100, immortal: true, freeMana: true, passives: ALL_PASSIVES });
  const m = g.addMonster(5, 0, 0);
  g.monster.armour = 0;
  m.life = 1e9;
  g.casting = true;
  run(g, 600);
  const measured = (1e9 - m.life) / 600;
  assert.ok(Math.abs(measured / g.skill.dps - 1) < 0.05, `đo ${measured}, tính ${g.skill.dps}`);
});

test('bỏ điểm nội tại giữa ván thì năng lượng không vượt mức tối đa mới', () => {
  const g = arena({ passives: ALL_PASSIVES });
  const more = g.player.mana;
  g.apply({ ...g.setup, passives: [] });
  assert.ok(more > g.character.mana);
  assert.deepEqual([g.player.mana, g.player.life], [g.character.mana, g.character.life]);
});

test('build mặc định ở mức cao nhất: nhân vật cấp 100, ngọc cấp 20 chất lượng 20%', () => {
  const g = new Game(DEFAULT_SETUP, {}, seeded());
  assert.deepEqual([g.character.level, g.character.life, g.character.mana], [100, 1245, 645]);
  assert.deepEqual([g.skill.level, g.skill.quality, g.skill.projectiles], [20, 20, 15]);
  assert.equal(g.skill.quality, ETHEREAL_KNIVES.maxQuality);
  assert.ok(Math.abs(g.skill.range.mean - 36) < 1e-9);
});

// --- Ethereal Knives of Lingering Blades -------------------------------------------

test('bản Lingering Blades khớp bảng của poewiki, chất lượng cho thêm dao chứ không cho tốc độ', () => {
  const who = characterSheet(100);
  const at = (level: number, quality = 0) => skillSheet(level, quality, who, undefined, GEMS.lingering);
  assert.deepEqual([1, 4, 5, 10, 11, 16, 17, 20, 21, 28, 29, 40].map((l) => at(l).projectiles), [7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12]);
  for (let l = 1; l <= 40; l++) {
    const { projectiles: _a, ...a } = GEMS.lingering.levels[l - 1];
    const { projectiles: _b, ...b } = GEMS.knives.levels[l - 1];
    assert.deepEqual(a, b, `cấp ${l} chỉ khác số dao`);
  }
  assert.deepEqual([at(20, 20).projectiles, at(20, 19).projectiles, at(20, 10).projectiles], [12, 11, 11]);
  assert.equal(at(20, 20).speed, 120);
  assert.equal(skillSheet(20, 20, who).projectiles, 15, 'bản thường không thêm dao nhờ chất lượng');
});

test('mỗi dao phóng ra để lại đúng một Lingering Blade trong 6 giây', () => {
  const g = arena({ gem: 'lingering', gemLevel: 20, monsterLevel: 100, immortal: true });
  g.addMonster(8, 0, 0);
  g.casting = true;
  while (!g.player.casts) g.update(1 / 60);
  g.casting = false;
  run(g, 0.3);
  assert.equal(g.knives.length, 0);
  assert.equal(g.blades.length, 10, 'dao trúng quái cũng nằm lại');
  for (const b of g.blades) assert.ok(Math.hypot(b.x, b.y) <= 42.1);
  run(g, 5.6);
  assert.equal(g.blades.length, 10);
  run(g, 0.5);
  assert.equal(g.blades.length, 0);
});

test('nhiều nhất 40 Lingering Blade, dư thì con cũ nhất biến mất', () => {
  const g = arena({ gem: 'lingering', gemLevel: 20, freeMana: true });
  g.casting = true;
  run(g, 5);
  assert.equal(g.blades.length, 40);
  for (let i = 1; i < 40; i++) assert.ok(g.blades[i].left >= g.blades[i - 1].left);
  assert.ok(g.blades[0].left > 3, '40 con mới nhất là của khoảng 4 lượt gần đây');
});

test('Lingering Blade không gây sát thương cho quái đứng lên', () => {
  let hits = 0;
  const g = arena({ gem: 'lingering', gemLevel: 20, monsterLevel: 100, immortal: true }, { hit: () => hits++ });
  g.casting = true;
  while (!g.player.casts) g.update(1 / 60);
  g.casting = false;
  run(g, 0.3);
  const b = g.blades[0];
  g.addMonster(b.x, b.y, 0);
  run(g, 2);
  assert.equal(hits, 0);
});

test('bản thường không để lại dao; đổi ngọc thì dao đã cắm vẫn còn', () => {
  const g = arena({ gem: 'lingering', gemLevel: 20, freeMana: true });
  g.casting = true;
  run(g, 1);
  const left = g.blades.length;
  assert.ok(left > 0);
  g.casting = false;
  run(g, 0.5);
  g.apply({ ...g.setup, gem: 'knives' });
  assert.ok(g.blades.length >= left);
  g.blades.length = 0;
  g.casting = true;
  run(g, 2);
  assert.equal(g.blades.length, 0);
});

// --- Ethereal Knives of the Massacre -------------------------------------------------

test('bản Massacre khớp bảng của poewiki', () => {
  const who = characterSheet(100);
  const at = (level: number, quality = 0) => skillSheet(level, quality, who, undefined, GEMS.massacre);
  const pick = (l: number) => [at(l).mana, at(l).effectiveness, at(l).min, at(l).max, at(l).projectiles];
  assert.equal(GEMS.massacre.levels.length, 40);
  assert.deepEqual(pick(1), [6, 190, 7, 10, 12]);
  assert.deepEqual(pick(13), [18, 200, 211, 316, 15]);
  assert.deepEqual(pick(14), [19, 210, 269, 403, 15]);
  assert.deepEqual(pick(20), [25, 220, 949, 1423, 16]);
  assert.deepEqual(pick(40), [33, 220, 4698, 7047, 19]);
  assert.deepEqual([at(20, 20).projectiles, at(20, 13).projectiles], [19, 17], 'mỗi 1% chất lượng cho 0,15 dao');
  assert.deepEqual([at(20, 20).castTime, at(20, 20).speed, at(20, 20).critChance], [0.75, 120, 10]);
  for (const g of GEMS.massacre.levels.slice(0, 21)) {
    const twin = GEMS.knives.levels.find((l) => l.requiredLevel === g.requiredLevel)!;
    assert.deepEqual([g.dex, g.int], [twin.dex, twin.int], 'yêu cầu giống bản thường');
  }
});

test('bản Massacre tự phóng đủ 360 độ, niệm 0,75 giây một lượt', () => {
  const a = volleyAngles({ gem: 'massacre', gemLevel: 20, quality: 20 });
  assert.equal(a.length, 19);
  const gaps = a.map((v, i) => (i ? v - a[i - 1] : v + 360 - a[a.length - 1]));
  assert.ok(Math.max(...gaps) <= 360 / 19 + 24 + 1e-6);
  const g = arena({ gem: 'massacre', gemLevel: 20, freeMana: true });
  g.casting = true;
  run(g, 60);
  assert.ok(Math.abs(g.player.casts - 80) <= 1, `${g.player.casts} lượt`);
});

test('Ring of Blades trên bản Massacre chỉ cộng sát thương, không đổi số dao', () => {
  const who = characterSheet(100);
  const plain = skillSheet(20, 20, who, gearMods(false, ''), GEMS.massacre);
  const ring = skillSheet(20, 20, who, gearMods(true, ''), GEMS.massacre);
  assert.deepEqual([ring.projectiles, ring.circle], [plain.projectiles, plain.circle]);
  assert.equal(ring.hitMin, Math.round(949 * 1.15));
});

// --- Đồ --------------------------------------------------------------------------

/** Góc của từng dao trong một lượt, tính từ hướng ngắm, 0 tới 360 độ. */
function volleyAngles(setup: Partial<Setup>): number[] {
  const g = arena({ gemLevel: 1, ...setup });
  g.casting = true;
  while (!g.player.cast?.launched) g.update(1 / 240);
  return g.knives.map((k) => (((k.angle * 180) / Math.PI) % 360 + 360) % 360).sort((a, b) => a - b);
}

test('increased của đồ cộng dồn rồi mới nhân, chất lượng nhân riêng', () => {
  const who = characterSheet(70);
  const s = skillSheet(20, 20, who, gearMods(true, 'damage2'));
  assert.deepEqual([s.hitMin, s.hitMax], [Math.round(1104 * 1.55), Math.round(1656 * 1.55)]);
  assert.deepEqual([s.min, s.max], [1104, 1656], 'số ghi trên ngọc giữ nguyên');
  const fast = skillSheet(20, 20, who, gearMods(false, 'speed2'));
  assert.ok(Math.abs(fast.speed - 120 * 1.3 * 1.2) < 1e-9);
  assert.ok(Math.abs(fast.range.mean - 46.8) < 1e-9);
});

test('mỗi enchant chỉ làm đúng việc ghi trên đó', () => {
  const none = gearMods(false, '');
  const want: Record<string, object> = {
    damage2: { damage: 40 }, speed2: { projectileSpeed: 30 }, circle: { circle: true }, pierce: { pierce: 1 },
  };
  assert.equal(ENCHANTS.length, 4, 'mỗi loại chỉ giữ bậc cao nhất');
  for (const e of ENCHANTS) assert.deepEqual(gearMods(false, e.id), { ...none, ...want[e.id] });
  assert.deepEqual(gearMods(false, 'không có thật'), none);
  assert.deepEqual(gearMods(true, ''), { ...none, damage: 15, circle: true });
});

test('Ring of Blades và enchant vòng tròn phóng dao ra đủ mọi phía, số dao không đổi', () => {
  for (const setup of [{ ringOfBlades: true }, { enchant: 'circle' }, { ringOfBlades: true, enchant: 'circle' }]) {
    const a = volleyAngles(setup);
    assert.equal(a.length, 10);
    const gaps = a.map((v, i) => (i ? v - a[i - 1] : v + 360 - a[a.length - 1]));
    assert.ok(Math.max(...gaps) <= 36 + 24 + 1e-6, `khe lớn nhất ${Math.max(...gaps)}`);
  }
  assert.ok(volleyAngles({}).every((v) => v < 55 || v > 305));
});

/** Một con dao bay dọc trục x qua ba bộ xương đứng thẳng hàng; trả về những con đã trúng. */
function throwThrough(enchant: string, step: number): unknown[] {
  const struck: unknown[] = [];
  const g = arena({ enchant, monsterLevel: 50, immortal: true }, { hit: (m: unknown) => struck.push(m) });
  g.casting = true;
  while (!g.player.cast?.launched) g.update(1 / 60);
  g.casting = false;
  for (const x of [9, 16, 23]) g.addMonster(x, 0, 0);
  g.knives.length = 1;
  Object.assign(g.knives[0], { x: 0, y: 0, angle: 0, speed: 120, left: 0.25 });
  for (let t = 0; t < 0.25; t += step) g.update(step);
  return struck;
}

test('xuyên thêm 1 mục tiêu: một dao trúng đúng hai con, mỗi con một lần, khung hình ngắn hay dài cũng vậy', () => {
  for (const step of [1 / 144, 1 / 60, 0.25]) {
    assert.equal(throwThrough('', step).length, 1);
    const struck = throwThrough('pierce', step);
    assert.equal(struck.length, 2);
    assert.equal(new Set(struck).size, 2);
  }
});

// --- Quái ------------------------------------------------------------------------

test('quái đi tới, vung kiếm đúng nhịp và gây sát thương trong khoảng ghi trên bảng', () => {
  const blows: { at: number; roll: number; crit: boolean }[] = [];
  const g: Game = arena({ immortal: true }, { hurt: (h: { roll: number; crit: boolean }) => blows.push({ at: g.time, ...h }) });
  g.addMonster(40, 0, 0);
  run(g, 60);
  assert.ok(blows.length > 40);
  for (const b of blows) assert.ok(b.roll >= g.monster.min && b.roll <= g.monster.max);
  for (let i = 1; i < blows.length; i++) assert.ok(Math.abs(blows[i].at - blows[i - 1].at - 0.975) < 0.02);
});

test('bước ra khỏi tầm trước khi kiếm chạm tới thì không trúng', () => {
  let blows = 0;
  const g = arena({}, { hurt: () => blows++ });
  const m = g.addMonster(7, 0, 0);
  run(g, 0.05);
  assert.ok(m.attack >= 0);
  g.steer.x = -1;
  run(g, 0.9);
  assert.equal(blows, 0);
});

test('hết máu thì gục, hồi sinh thì đầy máu và sân trống', () => {
  let died = 0;
  const g = arena({ monsterLevel: 30 }, { died: () => died++ });
  for (let i = 0; i < 4; i++) g.addMonster(8, i * 5 - 8, 0);
  run(g, 10);
  assert.equal(died, 1);
  assert.ok(g.player.dead);
  g.revive();
  assert.equal(g.player.life, g.character.life);
  assert.equal(g.monsters.length, 0);
});

test('luôn giữ đủ số quái đã đặt trên sân', () => {
  const g = new Game({ ...DEFAULT_SETUP, monsterCount: 20, immortal: true }, {}, seeded());
  run(g, 5);
  assert.equal(g.monsters.length, 20);
  g.apply({ ...g.setup, monsterCount: 6 });
  assert.equal(g.monsters.length, 6);
});

test('chạy lâu với mọi cấp không sinh ra số hỏng', () => {
  for (const level of [1, 20, 68, 100]) {
    const g = new Game({ ...DEFAULT_SETUP, characterLevel: level, gemLevel: Math.min(20, level), monsterLevel: level, monsterCount: 40 }, {}, seeded(level));
    for (let i = 0; i < 60 * 40; i++) {
      g.casting = i % 200 < 140;
      g.steer.x = Math.sin(i / 50);
      g.steer.y = Math.cos(i / 70);
      const target = g.monsters[0];
      if (target) Object.assign(g.aimAt, { x: target.x, y: target.y });
      g.update(1 / 60);
      if (g.player.dead) g.revive();
      for (const v of [g.player.x, g.player.y, g.player.life, g.player.mana, g.measuredDps]) assert.ok(Number.isFinite(v));
    }
  }
});
