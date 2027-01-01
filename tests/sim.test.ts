import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSS, CHILL, DRAFT, EMPOWER, ENEMIES, FREEZE, FROSTBLINK, INSPIRE, LINGER, MAX_PICKS, OVERLOAD, PINPOINT, SKILL, SPAWN, SPELLBLADE, SKILL_IDS, SUPPORT_IDS, UPGRADES, xpToNext, type EnemyKind, type SupportId, type UpgradeId } from '../src/config.ts';
import { Game, mulberry32, type Damage, type Enemy, type Ice, type Listener } from '../src/sim/game.ts';
import { bladeShare, chillCost, chillEffect, draftCards, fanAngles, freezeTime, frostCooldown, frostStats, knifeStats, noUpgrades, picksLeft, ringAngles, typeBonus } from '../src/sim/skill.ts';
import { inZone } from '../src/sim/world.ts';

const quiet = (over: Partial<Listener> = {}): Listener =>
  ({
    cast() {}, hit() {}, kill() {}, knifeGone() {}, gem() {}, level() {}, upgrade() {}, support() {}, intensity() {}, overload() {}, inspire() {}, hurt() {}, playerDead() {},
    blink() {}, cold() {}, freeze() {}, thaw() {}, shoot() {}, rise() {}, bossRoar() {}, bossSlam() {}, bossPhase() {}, ...over,
  });

/** Mới vào ván với Ethereal Knives, chưa nâng gì. */
const basic = () => ({ ...noUpgrades(), ethereal: 1 });

/** Game đứng yên, không tự sinh quái, để đặt tình huống bằng tay. */
function arena(on: Partial<Listener> = {}, knives = 1, seed = 7): Game {
  const g = new Game(quiet(on), seed);
  g.running = true;
  g.godMode = true;
  g.learn('ethereal');
  g.upgrades.knives = knives - 1;
  g.player.cooldown = 0;
  (g as unknown as { updateSpawns(): void }).updateSpawns = () => {};
  return g;
}

const DT = 1 / 60;

test('bắt đầu 1 dao, mỗi lần chọn thêm đúng 1 dao', () => {
  assert.equal(knifeStats(basic()).knives, 1);
  assert.equal(knifeStats({ ...basic(), knives: 1 }).knives, 2);
  const g = arena({}, 20);
  g.spawn('boss', 200, 0);
  g.update(DT);
  assert.equal(g.knives.length, 20);
});

test('vòng cung cố định ở mọi cấp và luôn có một dao nhắm thẳng mục tiêu', () => {
  for (let n = 1; n <= 20; n++)
    for (const side of [1, -1]) {
      const a = fanAngles(n, side);
      assert.equal(a.length, n);
      assert.ok(Math.max(...a.map(Math.abs)) <= SKILL.arc / 2 + 1e-9);
      assert.ok(a.some((x) => Math.abs(x) < 1e-9), `n=${n}`);
      for (let i = 1; i < n; i++) assert.ok(Math.abs(a[i] - a[i - 1] - SKILL.arc / n) < 1e-9);
    }
});

test('một mục tiêu chỉ dính một dao trong mỗi lượt tung chiêu', () => {
  const hits = new Map<number, number>();
  const g = arena({ hit: (e: Enemy) => hits.set(e.id, (hits.get(e.id) ?? 0) + 1) }, 20);
  g.spawn('walker', 60, 0);
  const e = g.enemies[0];
  e.hp = e.maxHp = 1e9;
  e.radius = 80; // to đến mức cả chùm dao đều đi qua người
  e.speed = 0;
  g.update(DT);
  g.player.cooldown = 99;
  assert.ok(g.knives.length >= 19);
  for (let i = 0; i < 90; i++) g.update(DT);
  assert.equal(g.knives.length, 0);
  assert.equal(hits.get(e.id), 1);
});

test('nhắm kẻ địch gần nhất', () => {
  let aimed = NaN;
  const g = arena({ cast: (a) => (aimed = a) });
  g.spawn('walker', 300, 0);
  g.spawn('walker', 0, -120);
  g.update(DT);
  assert.ok(Math.abs(aimed + Math.PI / 2) < 0.02);
});

test('dao không xuyên hụt quái khi khung hình bị tụt', () => {
  let hit = 0;
  const g = arena({ hit: () => hit++ });
  g.spawn('walker', 250, 0);
  g.enemies[0].speed = 0;
  for (let i = 0; i < 10; i++) g.update(1 / 15);
  assert.ok(hit >= 1);
});

test('đủ kinh nghiệm thì nhân vật lên cấp, kỹ năng chỉ đổi khi chọn thẻ', () => {
  const g = arena();
  g.gainXp(xpToNext(1) - 1);
  assert.equal(g.player.level, 1);
  assert.equal(g.pending, 0);
  g.gainXp(1 + xpToNext(2) + 2);
  assert.equal(g.player.level, 3);
  assert.equal(g.player.xp, 2);
  assert.equal(g.pending, 2);
  assert.deepEqual(g.upgrades, basic());
  g.choose('damage');
  assert.equal(g.pending, 1);
  assert.equal(g.upgrades.damage, 1);
});

test('cấp nhân vật không có trần', () => {
  const g = arena();
  for (let i = 0; i < 60; i++) g.gainXp(xpToNext(g.player.level));
  assert.equal(g.player.level, 61);
});

/** Xếp `n` con quái thẳng hàng rồi ném đúng một lượt dao, trả về số con dính đòn. */
function volley(up: Partial<Record<UpgradeId, number>>, n: number, gap: number): Map<number, number[]> {
  const hits = new Map<number, number[]>();
  const g = arena({ hit: (e, d) => hits.set(e.id, [...(hits.get(e.id) ?? []), d.physical]) });
  Object.assign(g.upgrades, up);
  for (let i = 0; i < n; i++) g.spawn('walker', 80 + i * gap, 0);
  for (const e of g.enemies) {
    e.hp = e.maxHp = 1e9;
    e.speed = 0;
    e.mass = 1e9;
  }
  g.update(DT);
  g.player.cooldown = 99;
  for (let i = 0; i < 90; i++) g.update(DT);
  return hits;
}

test('mỗi nâng cấp xuyên cho dao qua thêm đúng 1 kẻ địch', () => {
  for (const pierce of [0, 1, 2, 3]) assert.equal(volley({ pierce }, 6, 60).size, pierce + 1, `xuyên ${pierce}`);
  // Đứng chồng sát nhau và dao rất nhanh vẫn đếm đúng
  assert.equal(volley({ pierce: 3, speed: UPGRADES.speed.max }, 6, 32).size, 4);
});

test('xuyên nhiều dao vẫn chỉ gây một lần sát thương mỗi mục tiêu mỗi lượt', () => {
  for (const [, dmg] of volley({ pierce: 9, knives: 19 }, 5, 40)) assert.equal(dmg.length, 1);
});

test('nâng sát thương và tốc độ dao', () => {
  const [d] = [...volley({ damage: 4 }, 1, 0).values()][0];
  assert.ok(d >= SKILL.damage[0] * 2 && d <= Math.ceil(SKILL.damage[1] * 2 * SKILL.critMultiplier), String(d));
  assert.ok(Math.abs(knifeStats({ ...basic(), speed: 2 }).speed - SKILL.speed * (1 + 2 * UPGRADES.speed.step)) < 1e-6);
});

test('Ring of Blades trải đều dao quanh người, vẫn có một dao nhắm mục tiêu', () => {
  const a = ringAngles(8);
  assert.equal(a[0], 0);
  for (let i = 1; i < 8; i++) assert.ok(Math.abs(a[i] - a[i - 1] - Math.PI / 4) < 1e-9);
  const g = arena({}, 8);
  g.upgrades.ring = 1;
  for (const [x, y] of [[150, 0], [-170, 0], [0, 170], [0, -170]]) g.spawn('walker', x, y);
  for (const e of g.enemies) e.speed = 0;
  g.update(DT);
  g.player.cooldown = 99;
  for (let i = 0; i < 40; i++) g.update(DT);
  assert.equal(g.kills, 4);
});

test('Ring of Blades không gây sát thương quanh người: chỉ dao trúng đích mới tính', () => {
  const hurt = new Set<number>();
  const g = arena({ hit: (e) => hurt.add(e.id) }, 2);
  g.upgrades.ring = 1;
  // Hai dao bay sang phải và trái; hai con đứng sát người ở trên và dưới nằm ngoài đường dao
  for (const [x, y] of [[40, 0], [-90, 0], [0, 45], [0, -45]]) g.spawn('walker', x, y);
  const ids = g.enemies.map((e) => e.id);
  for (const e of g.enemies) {
    e.speed = 0;
    e.hp = e.maxHp = 1e9;
    e.mass = 1e9;
  }
  g.update(DT);
  g.player.cooldown = 99;
  for (let i = 0; i < 60; i++) g.update(DT);
  assert.deepEqual([...hurt].sort(), ids.slice(0, 2));
});

test('nâng chí mạng: cộng cả tỉ lệ lẫn mức nhân sát thương', () => {
  assert.ok(Math.abs(knifeStats({ ...basic(), crit: 1 }).critChance - SKILL.critChance - UPGRADES.crit.step) < 1e-9);
  assert.ok(knifeStats({ ...basic(), crit: UPGRADES.crit.max }).critChance <= 1);
  let crits = 0;
  let hits = 0;
  const g = arena({ hit: (_e, _d, crit) => (hits++, crits += crit ? 1 : 0) });
  g.upgrades.crit = 50; // quá mức tối đa để chắc chắn chạm 100%
  g.spawn('walker', 80, 0);
  Object.assign(g.enemies[0], { hp: 1e9, speed: 0, mass: 1e9 });
  for (let i = 0; i < 300; i++) g.update(DT);
  assert.ok(hits > 5);
  assert.equal(crits, hits);
});

test('nâng tốc độ tung chiêu: ra đòn dày hơn đúng tỉ lệ', () => {
  const count = (haste: number) => {
    let casts = 0;
    const g = arena({ cast: () => casts++ });
    g.upgrades.haste = haste;
    g.spawn('walker', 200, 0);
    Object.assign(g.enemies[0], { hp: 1e9, speed: 0, mass: 1e9 });
    for (let i = 0; i < 60 * 30; i++) g.update(DT);
    return casts;
  };
  const ratio = count(4) / count(0);
  assert.ok(Math.abs(ratio - (1 + 4 * UPGRADES.haste.step)) < 0.08, String(ratio));
});

test('bốc thẻ: không trùng, nhiều nhất một thẻ độc nhất', () => {
  const rand = mulberry32(3);
  const seen = { ring: 0, linger: 0 };
  for (let i = 0; i < 6000; i++) {
    const c = draftCards(basic(), rand);
    assert.equal(c.length, DRAFT.cards);
    assert.equal(new Set(c).size, c.length);
    assert.ok(c.filter((id) => UPGRADES[id].unique).length <= 1);
    if (c.includes('ring')) seen.ring++;
    if (c.includes('linger')) seen.linger++;
  }
  assert.ok(Math.abs(seen.ring - seen.linger) < 200, JSON.stringify(seen));
  assert.ok(seen.ring > 600 && seen.linger > 600);
});

const ALL = Object.keys(UPGRADES) as UpgradeId[];
const NORMAL = ALL.filter((id) => !UPGRADES[id].unique && !UPGRADES[id].skill);
const FROST = ALL.filter((id) => UPGRADES[id].of === 'frostblink');

test('nâng cấp thường tối đa 15 lần, đủ 15 thì thẻ đó không ra nữa', () => {
  const rand = mulberry32(5);
  for (const id of NORMAL) {
    assert.equal(UPGRADES[id].max, MAX_PICKS);
    const almost = { ...basic(), frostblink: 1, [id]: 14 };
    assert.ok(Array.from({ length: 200 }, () => draftCards(almost, rand)).some((c) => c.includes(id)), `${id} lần thứ 15 vẫn ra`);
    const full = { ...basic(), frostblink: 1, [id]: 15 };
    for (let i = 0; i < 400; i++) assert.ok(!draftCards(full, rand).includes(id), `${id} đã đủ 15`);
  }
  assert.equal(MAX_PICKS, 15);
});

test('chơi tới khi nâng hết: không thẻ nào vượt mức, hết thẻ thì lên cấp không treo', () => {
  const g = arena();
  for (let i = 0; i < 400; i++) {
    g.levelUp();
    while (g.pending > 0) {
      const cards = g.draft();
      assert.ok(cards.length > 0);
      g.choose(cards[0]);
    }
  }
  for (const id of NORMAL) assert.equal(g.upgrades[id], 15);
  assert.equal(g.upgrades.ring, 1);
  assert.equal(g.upgrades.linger, 1);
  assert.equal(g.upgrades.frostblink, 1);
  assert.equal(picksLeft(g.upgrades), 0);
  assert.equal(g.pending, 0);
  assert.equal(g.player.level, 401);
});

/** Phóng một lượt với Lingering Blades vào mục tiêu ở x = `at`, rồi tua `seconds` giây. */
function lingering(at: number, seconds: number, on: Partial<Listener> = {}): Game {
  const g = arena(on);
  g.upgrades.linger = 1;
  g.spawn('walker', at, 0);
  Object.assign(g.enemies[0], { hp: 1e9, speed: 0, mass: 1e9 });
  g.update(DT);
  g.player.cooldown = 99;
  for (let i = 0; i < seconds * 60; i++) g.update(DT);
  return g;
}

test('Lingering Blades: dao nằm lại ở chỗ trúng địch', () => {
  const g = lingering(200, 0.6);
  assert.equal(g.knives.length, 0);
  assert.equal(g.blades.length, 1);
  assert.ok(Math.abs(g.blades[0].x - 200) < 20 && Math.abs(g.blades[0].y) < 5, `${g.blades[0].x}`);
});

test('Lingering Blades: trượt thì dao nằm lại ở điểm xa nhất, hết giờ thì biến mất', () => {
  const g = lingering(200, 0);
  g.enemies.length = 0;
  for (let i = 0; i < 45; i++) g.update(DT);
  assert.equal(g.blades.length, 1);
  assert.ok(Math.abs(g.blades[0].x - SKILL.reach) < 1, `${g.blades[0].x}`);
  for (let i = 0; i < LINGER.life * 60 + 5; i++) g.update(DT);
  assert.equal(g.blades.length, 0);
});

test('dao luôn dừng trong màn hình: mọi cỡ màn hình, mọi hướng, kể cả khi nâng tốc độ tối đa', () => {
  for (const view of [{ w: 560, h: 320, dx: 0, dy: 0 }, { w: 263, h: 570, dx: -30, dy: 16 }, { w: 390, h: 180, dx: 38, dy: -60 }])
    for (const speed of [0, UPGRADES.speed.max]) {
      const g = arena({}, 20);
      Object.assign(g.view, view);
      Object.assign(g.upgrades, { ring: 1, linger: 1, speed });
      g.spawn('walker', 60, 50);
      g.update(DT);
      g.player.cooldown = 99;
      for (let i = 0; i < 60; i++) g.update(DT);
      assert.equal(g.knives.length, 0);
      assert.equal(g.blades.length, 20);
      for (const b of g.blades) assert.ok(Math.abs(b.x - view.dx) < view.w && Math.abs(b.y - view.dy) < view.h, `${b.x.toFixed()},${b.y.toFixed()}`);
    }
});

test('không ngắm kẻ địch ngoài tầm dao', () => {
  let casts = 0;
  const g = arena({ cast: () => casts++ });
  g.spawn('walker', SKILL.reach + 60, 0);
  g.enemies[0].speed = 0;
  g.update(DT);
  assert.equal(casts, 0);
  g.enemies[0].x = SKILL.reach - 20;
  g.update(DT);
  assert.equal(casts, 1);
});

test('chỉnh nâng cấp bằng tay: giữ trong giới hạn 0 tới tối đa', () => {
  const g = arena();
  g.setUpgrade('damage', 99);
  g.setUpgrade('ring', 5);
  g.setUpgrade('knives', -3);
  assert.deepEqual([g.upgrades.damage, g.upgrades.ring, g.upgrades.knives], [15, 1, 0]);
});

test('Lingering Blades: quái giẫm lên dao nằm thì mất máu đúng một lần mỗi lượt phóng', () => {
  const hits: number[] = [];
  const g = lingering(200, 0.6, { hit: (e) => hits.push(e.id) });
  const first = g.enemies[0].id;
  g.spawn('walker', 200, 4);
  const second = g.enemies[1];
  Object.assign(second, { hp: 1e9, speed: 0, mass: 1e9 });
  for (let i = 0; i < 60; i++) g.update(DT);
  // Con đầu đã trúng dao bay nên dao nằm không đánh lại; con sau dính một lần
  assert.deepEqual(hits, [first, second.id]);
});

test('không có Lingering Blades thì không dao nào nằm lại', () => {
  const g = arena({}, 5);
  g.spawn('walker', 200, 0);
  for (let i = 0; i < 90; i++) g.update(DT);
  assert.equal(g.blades.length, 0);
});

test('giết quái rơi kinh nghiệm và nhặt được', () => {
  let picked = 0;
  const g = arena({ gem: (v) => (picked += v) });
  g.spawn('walker', 70, 0);
  for (let i = 0; i < 240; i++) g.update(DT);
  assert.equal(g.kills, 1);
  assert.equal(picked, 1);
});

test('boss cao lớn: dao trúng thân trên vẫn tính, và vẫn chỉ một dao mỗi lượt', () => {
  let hits = 0;
  const g = arena({ hit: () => hits++ }, 20);
  g.spawnBoss();
  const b = g.boss!;
  b.rise = 0;
  b.x = 0;
  b.y = 260; // chân ở xa phía dưới, đầu gần người chơi hơn
  g.update(DT);
  g.player.cooldown = 99;
  for (let i = 0; i < 60; i++) g.update(DT);
  assert.equal(hits, 1);
});

/** Gắn Pinpoint, đặt một mục tiêu bất tử, và ghi lại số dao cùng hệ số sát thương của từng lượt phóng. */
function pinpointed(up: Partial<Record<UpgradeId, number>> = {}) {
  const casts: [number, number][] = [];
  const g = arena({ cast: (_a, s) => casts.push([s.knives, s.damage]) });
  Object.assign(g.upgrades, up);
  g.setSupport('pinpoint', true);
  g.spawn('walker', 150, 0);
  Object.assign(g.enemies[0], { hp: 1e9, speed: 0, mass: 1e9 });
  const run = (seconds: number, x = 0) => {
    g.move.x = x;
    for (let i = 0; i < Math.round(seconds * 60); i++) g.update(DT);
  };
  return { g, casts, run };
}

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} khác ${b}`);

test('Pinpoint: thêm 3 dao và giảm 10% sát thương, đứng yên thì mỗi lượt tích 1 tầng, tối đa 3', () => {
  const { g, casts, run } = pinpointed();
  assert.equal(g.player.intensity, 0);
  run(SKILL.interval * 5.5);
  assert.deepEqual(casts.map(([n]) => n), [4, 3, 2, 1, 1, 1]);
  [0.9, 0.9 * 1.2, 0.9 * 1.4, 0.9 * 1.6, 0.9 * 1.6].forEach((x, i) => near(casts[i][1], x));
  assert.equal(g.player.intensity, 3);
});

test('Pinpoint nhân thêm vào thẻ nâng cấp, không thay thẻ', () => {
  const { casts, run } = pinpointed({ knives: 5, damage: 4 });
  run(SKILL.interval * 3.5);
  assert.deepEqual(casts.map(([n]) => n), [9, 8, 7, 6]);
  near(casts[0][1], 2 * 0.9);
  near(casts[3][1], 2 * 0.9 * 1.6);
});

test('Pinpoint: vừa chạy vừa phóng thì không tích Cường độ', () => {
  const { g, casts, run } = pinpointed();
  run(1.5, 0.2);
  assert.ok(casts.length >= 2);
  assert.ok(casts.every(([n]) => n === 4));
  assert.equal(g.player.intensity, 0);
});

test('Pinpoint: cứ 0,5 giây di chuyển mất 1 tầng, đứng yên thì không mất', () => {
  const { g, run } = pinpointed();
  run(SKILL.interval * 3.5);
  g.enemies.length = 0; // hết mục tiêu nên không phóng thêm
  run(5);
  assert.equal(g.player.intensity, 3);
  for (const left of [2, 1, 0]) {
    run(PINPOINT.decay - 0.05, 1);
    assert.equal(g.player.intensity, left + 1);
    run(0.1, 1);
    assert.equal(g.player.intensity, left);
    g.player.drain = 0;
  }
  // Đi từng quãng ngắn vẫn cộng dồn đủ 0,5 giây
  g.player.intensity = 2;
  for (let i = 0; i < 6; i++) (run(0.1, 1), run(0.3));
  assert.equal(g.player.intensity, 1);
});

/** Hạ lần lượt `n` boss, trả về ngọc rơi ra từ mỗi con. */
function slay(n: number, seed: number): { g: Game; drops: (SupportId | null)[] } {
  const got: SupportId[] = [];
  const g = arena({ support: (id) => got.push(id) }, 1, seed);
  const drops: (SupportId | null)[] = [];
  for (let k = 0; k < n; k++) {
    g.spawnBoss();
    Object.assign(g.boss!, { rise: 0, hp: 1, x: g.player.x + 200, y: g.player.y });
    for (let i = 0; i < 60 && g.boss; i++) g.update(DT);
    assert.equal(g.boss, null);
    const down = g.gems.filter((x) => x.support);
    assert.ok(down.length <= 1);
    drops.push(down[0]?.support ?? null);
    for (let i = 0; i < 180; i++) g.update(DT);
  }
  assert.deepEqual(got, drops.filter((x) => x));
  return { g, drops };
}

test('boss rơi ngọc ngẫu nhiên, không trùng, Overloaded Intensity luôn sau Pinpoint', () => {
  const first: Record<string, number> = {};
  const orders = new Set<string>();
  for (let seed = 1; seed <= 150; seed++) {
    const { g, drops } = slay(SUPPORT_IDS.length + 1, seed);
    assert.equal(drops.pop(), null, 'đủ ngọc rồi thì không rơi nữa');
    assert.deepEqual([...drops].sort(), [...SUPPORT_IDS].sort());
    assert.ok(drops.indexOf('overload') > drops.indexOf('pinpoint'), drops.join());
    assert.ok(SUPPORT_IDS.every((id) => g.supports[id]));
    first[drops[0]!] = (first[drops[0]!] ?? 0) + 1;
    orders.add(drops.join());
  }
  assert.deepEqual(Object.keys(first).sort(), ['empower', 'inspire', 'pinpoint', 'spellblade']);
  for (const n of Object.values(first)) assert.ok(n > 22, JSON.stringify(first));
  assert.ok(orders.size > 45, String(orders.size)); // nhiều nhất 60: 5! thứ tự, một nửa có Pinpoint trước Overloaded Intensity
});

/** Gắn cả hai ngọc rồi làm mất `lost` tầng Cường độ bằng cách di chuyển thật, không phóng dao xen giữa. */
function overloaded(lost: number) {
  const { g, run } = pinpointed();
  g.setSupport('overload', true);
  g.enemies.length = 0;
  const lose = (n: number) => {
    for (let i = 0; i < n; i++) {
      if (g.player.intensity === 0) g.player.intensity = PINPOINT.stacks;
      const before = g.player.intensity;
      g.player.drain = PINPOINT.decay - DT / 2;
      run(DT, 1);
      assert.equal(g.player.intensity, before - 1);
    }
    g.move.x = 0;
  };
  lose(lost);
  return { g, run, lose };
}

test('Overloaded Intensity: mất đủ 6 tầng Cường độ mới nhận 1 tầng, tối đa 3', () => {
  for (const [lost, stacks] of [[5, 0], [6, 1], [11, 1], [12, 2], [18, 3], [30, 3]]) assert.equal(overloaded(lost).g.player.overload, stacks, `mất ${lost} tầng`);
});

test('Overloaded Intensity: mỗi tầng +1,5% tỉ lệ và +50% sát thương chí mạng, đủ 3 tầng là +4,5% và +150%', () => {
  const g = arena();
  const chance = [0, 0.015, 0.03, 0.045];
  for (const crit of [0, 5])
    for (let n = 0; n <= OVERLOAD.stacks; n++) {
      g.upgrades.crit = crit;
      const bare = knifeStats(g.upgrades);
      g.player.overload = n;
      near(g.stats.critChance - bare.critChance, chance[n]);
      near(g.stats.critMultiplier - bare.critMultiplier, 0.5 * n);
    }
});

test('Overloaded Intensity: tồn tại 10 giây, nhận thêm tầng thì tính lại từ đầu', () => {
  const { g, run, lose } = overloaded(6);
  run(9);
  assert.equal(g.player.overload, 1);
  lose(6);
  assert.equal(g.player.overload, 2);
  run(9.8);
  assert.equal(g.player.overload, 2);
  run(0.4);
  assert.equal(g.player.overload, 0);
});

test('Overloaded Intensity: chỉ có Pinpoint thì mất Cường độ không được gì; tháo Pinpoint thì mất cả hai', () => {
  const { g, run } = pinpointed();
  for (let i = 0; i < 5; i++) {
    run(2);
    run(1.6, i % 2 ? -1 : 1);
  }
  assert.equal(g.player.overload, 0);
  g.setSupport('overload', true);
  g.player.overload = 2;
  g.setSupport('pinpoint', false);
  assert.deepEqual(g.supports, { pinpoint: false, overload: false, empower: false, inspire: false, spellblade: false });
  assert.equal(g.player.overload, 0);
});

test('Overloaded Intensity: chơi thật với tốc độ ban đầu vẫn lên được đủ 3 tầng', () => {
  const { g, run } = pinpointed();
  g.setSupport('overload', true);
  let best = 0;
  for (let i = 0; i < 8; i++) {
    run(SKILL.interval * 3.2);
    run(PINPOINT.decay * 3.1, i % 2 ? -1 : 1); // chạy qua chạy lại, luôn trong tầm dao
    best = Math.max(best, g.player.overload);
  }
  assert.equal(best, 3);
});

test('Empower: mọi nâng cấp thường +3 cấp, đủ 15 thì thành 18, thẻ độc nhất không đổi', () => {
  const g = arena();
  g.upgrades.damage = 15;
  g.upgrades.haste = 4;
  g.setSupport('empower', true);
  assert.equal(EMPOWER.levels, 3);
  const want = {
    damage: 18, crit: 3, haste: 7, speed: 3, pierce: 3, knives: 3, ring: 0, linger: 0,
    ethereal: 1, frostblink: 0, frostDamage: 3, frostCrit: 3, frostArea: 3, frostRecovery: 3, frostDistance: 3,
  };
  assert.deepEqual(g.levels, want);
  assert.deepEqual(g.stats, knifeStats(want));
  g.setSupport('empower', false);
  assert.equal(g.levels.damage, 15);
});

test('Empower có tác dụng thật khi phóng dao', () => {
  const g = arena();
  g.setSupport('empower', true);
  g.spawn('walker', 200, 0);
  g.update(DT);
  assert.equal(g.knives.length, 4);
  assert.equal(g.knives[0].pierce, 3);
});

test('Empower không ăn vào số lần chọn: vẫn nâng được đủ 15 lần, rồi thẻ mới hết', () => {
  const g = arena();
  g.setSupport('empower', true);
  g.upgrades.damage = 14;
  const has = () => Array.from({ length: 200 }, () => g.draft()).some((c) => c.includes('damage'));
  assert.ok(has());
  g.pending = 1;
  g.choose('damage');
  assert.equal(g.levels.damage, 18);
  assert.ok(!has());
});

test('quái trâu dần theo thời gian, boss trâu dần theo số lần quay lại', () => {
  const g = arena();
  const hp = (t: number) => {
    g.time = t;
    return g.makeEnemy('walker', 0, 0, 0).hp;
  };
  assert.equal(hp(0), ENEMIES.walker.hp);
  assert.ok(hp(150) > hp(60) && hp(60) > hp(0));
  assert.equal(hp(300), Math.round(ENEMIES.walker.hp * SPAWN.toughness(300)));
  assert.equal(g.makeEnemy('boss', 0, 0, 0).maxHp, ENEMIES.boss.hp);
  g.bossesKilled = 2;
  g.spawnBoss();
  assert.equal(g.boss!.hp, Math.round(ENEMIES.boss.hp * (1 + 2 * BOSS.hpGrowth)));
});

/** Gắn Inspiration, đặt một mục tiêu bất tử trong tầm. */
function inspired(haste: number, on: Partial<Listener> = {}) {
  const g = arena(on);
  g.upgrades.haste = haste;
  g.setSupport('inspire', true);
  g.spawn('walker', 150, 0);
  Object.assign(g.enemies[0], { hp: 1e9, speed: 0, mass: 1e9 });
  return g;
}

test('Inspiration: mỗi 20 lần tung chiêu được 1 tầng, lên được tối đa 5', () => {
  let casts = 0;
  const gained: number[] = [];
  let most = 0;
  const g = inspired(15, { cast: () => casts++, inspire: (n, up) => (up && gained.push(casts), (most = Math.max(most, n))) });
  while (casts < 300) g.update(DT);
  assert.deepEqual(gained, Array.from({ length: 15 }, (_, i) => (i + 1) * 20));
  assert.equal(most, 5);
});

test('Inspiration: cứ 10 giây mất đúng 1 tầng khi không tung chiêu', () => {
  const g = inspired(0);
  g.enemies.length = 0;
  g.player.charges = 3;
  g.player.chargesLeft = INSPIRE.decay;
  for (const left of [2, 1, 0]) {
    for (let i = 0; i < 9.9 * 60; i++) g.update(DT);
    assert.equal(g.player.charges, left + 1);
    for (let i = 0; i < 0.1 * 60 + 1; i++) g.update(DT);
    assert.equal(g.player.charges, left);
    g.player.chargesLeft = left && INSPIRE.decay;
  }
});

test('Inspiration: vẫn tung chiêu và nhận thêm tầng thì cứ 10 giây vẫn mất 1 tầng', () => {
  const lost: number[] = [];
  let first = -1;
  const g = inspired(15, { inspire: (_n, up) => (up ? first < 0 && (first = g.time) : lost.push(g.time)) });
  for (let i = 0; i < 60 * 60; i++) g.update(DT);
  assert.ok(lost.length >= 5);
  lost.forEach((at, i) => assert.ok(Math.abs(at - first - (i + 1) * INSPIRE.decay) < 0.05, `lần ${i + 1}: ${at - first}`));
});

test('Inspiration: mỗi tầng +8% tỉ lệ chí mạng, đủ 5 là +40%; tung chiêu nhanh hơn 10%', () => {
  const g = arena();
  const bare = g.stats;
  g.setSupport('inspire', true);
  near(bare.interval / g.stats.interval, 1 + INSPIRE.haste);
  for (let n = 0; n <= INSPIRE.stacks; n++) {
    g.player.charges = n;
    near(g.stats.critChance - bare.critChance, 0.08 * n);
  }
});

test('sát thương phép chỉ tăng cho chiêu phép; Ethereal Knives là vật lý nên không đổi', () => {
  assert.equal(SKILL.type, 'physical');
  for (let n = 0; n <= 5; n++) {
    near(typeBonus('spell', n), 1 + 0.05 * n);
    assert.equal(typeBonus('physical', n), 1);
  }
  const g = arena();
  const before = g.stats.damage;
  g.setSupport('inspire', true);
  g.player.charges = 5;
  assert.equal(g.stats.damage, before);
});

test('nhịp tung chiêu không bị làm tròn theo khung hình: 30 và 144 khung hình mỗi giây ra như nhau', () => {
  const count = (fps: number) => {
    let casts = 0;
    const g = inspired(9, { cast: () => casts++ });
    for (let i = 0; i < fps * 20; i++) g.update(1 / fps);
    return casts;
  };
  const want = 20 / arena().stats.interval * 1.9 * 1.1;
  for (const fps of [30, 60, 144]) assert.ok(Math.abs(count(fps) - want) <= 2, `${fps}: ${count(fps)} so với ${want}`);
});

test('Spellblade: mỗi cú đánh thêm sát thương phép bằng 60% sát thương vật lý, kể cả khi chí mạng và có nâng cấp', () => {
  for (const up of [{}, { damage: 6, crit: 15 }]) {
    const hits: Damage[] = [];
    const g = arena({ hit: (_e, d) => hits.push(d) });
    Object.assign(g.upgrades, up);
    g.setSupport('spellblade', true);
    g.spawn('walker', 80, 0);
    Object.assign(g.enemies[0], { hp: 1e9, maxHp: 1e9, speed: 0, mass: 1e9 });
    for (let i = 0; i < 600; i++) g.update(DT);
    assert.ok(hits.length > 10);
    for (const d of hits) assert.equal(d.spell, Math.round(d.physical * SPELLBLADE.share));
    assert.equal(1e9 - g.enemies[0].hp, hits.reduce((n, d) => n + d.physical + d.spell, 0));
  }
});

test('Spellblade hưởng phần sát thương phép của Inspiration; không có ngọc thì không có sát thương phép', () => {
  const g = arena();
  assert.equal(g.stats.blade, 0);
  g.setSupport('spellblade', true);
  near(g.stats.blade, 0.6);
  g.setSupport('inspire', true);
  g.player.charges = 5;
  near(g.stats.blade, 0.6 * 1.25);
});

test('Spellblade chỉ dành cho chiêu đánh trúng, không cho diện rộng hay hào quang', () => {
  assert.equal(SKILL.kind, 'hit');
  near(bladeShare('hit', 0), 0.6);
  assert.equal(bladeShare('area', 5), 0);
  assert.equal(bladeShare('aura', 5), 0);
});

// --- Frostblink -----------------------------------------------------------------

test('Frostblink: lần chọn đầu tiên luôn có thẻ này, chỉ nhận một lần', () => {
  for (let seed = 0; seed < 300; seed++) {
    const first = draftCards(basic(), mulberry32(seed), true);
    assert.equal(first[0], 'frostblink');
    assert.equal(first.length, DRAFT.cards);
    assert.equal(new Set(first).size, DRAFT.cards);
    assert.ok(!draftCards({ ...basic(), frostblink: 1 }, mulberry32(seed)).includes('frostblink'));
  }
  const g = new Game(quiet(), 3);
  g.learn('ethereal');
  g.levelUp();
  g.levelUp();
  assert.ok(g.draft().includes('frostblink'));
  g.choose('damage');
  // Bỏ qua lần đầu thì vẫn còn gặp lại, nhưng không phải lần nào cũng có
  const later = Array.from({ length: 200 }, () => g.draft().includes('frostblink')).filter(Boolean).length;
  assert.ok(later > 20 && later < 180, String(later));
});

test('Frostblink: nâng cấp băng chỉ ra sau khi đã học kỹ năng', () => {
  const rand = mulberry32(9);
  const seen = new Set<UpgradeId>();
  for (let i = 0; i < 500; i++) {
    for (const id of draftCards(basic(), rand)) assert.ok(!FROST.includes(id), id);
    for (const id of draftCards({ ...basic(), frostblink: 1 }, rand)) seen.add(id);
  }
  assert.equal(FROST.length, 5);
  for (const id of FROST) assert.ok(seen.has(id), id);
  assert.equal(frostStats({ ...basic(), frostDamage: 5 }), null);
});

interface BlinkRun {
  g: Game;
  blinks: { from: Ice; to: Ice; wait: number }[];
  frozen: Map<number, number[]>;
}

/** Nhân vật chạy sang phải, không phóng dao, với quái đứng yên đặt sẵn. */
function blinker(up: Partial<Record<UpgradeId, number>>, at: [EnemyKind, number, number][], hp = 1e9): BlinkRun {
  const blinks: BlinkRun['blinks'] = [];
  const frozen: BlinkRun['frozen'] = new Map();
  const g: Game = arena({
    blink: (from, to) => blinks.push({ from: { ...from }, to: { ...to }, wait: g.player.blinkCooldown }),
    cold: (e, d) => frozen.set(e.id, [...(frozen.get(e.id) ?? []), d]),
  });
  Object.assign(g.upgrades, { frostblink: 1, ...up });
  g.player.cooldown = 1e9;
  for (const [kind, x, y] of at) g.spawn(kind, x, y);
  for (const e of g.enemies) Object.assign(e, { hp, maxHp: hp, speed: 0, mass: 1e9 });
  g.move.x = 1;
  return { g, blinks, frozen };
}

test('Frostblink: dịch chuyển theo hướng chạy, đánh quái và để lại băng ở cả hai đầu', () => {
  const r = blinker({}, [['walker', -60, 0], ['walker', FROSTBLINK.distance, 75], ['walker', -300, 0]]);
  r.g.update(DT);
  assert.equal(r.blinks.length, 1);
  const { from, to } = r.blinks[0];
  assert.ok(Math.abs(to.x - from.x - FROSTBLINK.distance) < 1e-6 && Math.abs(to.y - from.y) < 1e-6);
  assert.ok(Math.abs(r.g.player.x - to.x) < 1);
  // Con gần điểm đi và con gần điểm đến dính đòn, con ở xa thì không
  assert.deepEqual([...r.frozen.keys()].sort(), r.g.enemies.slice(0, 2).map((e) => e.id));
  for (const [d] of r.frozen.values()) assert.ok(d >= FROSTBLINK.damage[0] && d <= FROSTBLINK.damage[1]);
  assert.equal(r.g.ice.length, 2);
  for (let i = 0; i < FROSTBLINK.life * 60 + 2; i++) r.g.update(DT);
  assert.equal(r.g.ice.filter((z) => z.x === from.x).length, 0);
});

test('Frostblink: hồi chiêu 3 giây, quái đứng trong cả hai vùng chỉ dính một lần', () => {
  const r = blinker({ frostArea: 20 }, [['walker', 75, 70]]);
  assert.equal(FROSTBLINK.cooldown, 3);
  r.g.update(DT);
  const { from, to } = r.blinks[0];
  assert.ok(inZone(from, r.g.enemies[0]) && inZone(to, r.g.enemies[0]));
  assert.equal(r.frozen.get(r.g.enemies[0].id)!.length, 1);
  assert.equal(r.blinks[0].wait, 3);
  // Chạy vòng quanh con quái cho tới lần kế tiếp
  let t = 0;
  while (r.blinks.length < 2 && t < 10) {
    const e = r.g.enemies[0];
    e.x = r.g.player.x - 70;
    e.y = r.g.player.y;
    r.g.update(DT);
    t += DT;
  }
  assert.ok(Math.abs(t - 3) < 0.05, String(t));
});

test('Frostblink: đứng yên, không có quái hoặc chưa học thì không dịch chuyển', () => {
  const still = blinker({}, [['walker', 60, 0]]);
  still.g.move.x = 0;
  const empty = blinker({}, []);
  const none = blinker({ frostblink: 0 }, [['walker', -60, 0]]);
  for (const r of [still, empty, none]) {
    for (let i = 0; i < 30; i++) r.g.update(DT);
    assert.equal(r.blinks.length, 0);
  }
});

test('Frostblink: hồi nhanh hơn theo quái thường, hiếm và boss trong vùng băng', () => {
  const s = frostStats({ ...basic(), frostblink: 1, frostRecovery: 5 })!;
  const { normal, rare, unique } = FROSTBLINK.recovery;
  assert.ok(normal < rare && rare < unique);
  assert.equal(frostCooldown(s, []), 3);
  assert.ok(Math.abs(frostCooldown(s, ['normal', 'normal']) - 3 / (1 + 10 * normal)) < 1e-9);
  assert.ok(Math.abs(frostCooldown(s, ['normal', 'rare', 'unique']) - 3 / (1 + 5 * (normal + rare + unique))) < 1e-9);
  assert.equal(frostCooldown(s, Array(99).fill('unique')), FROSTBLINK.minCooldown);
  // Chưa nâng thì quái đông cỡ nào cũng vẫn 3 giây
  assert.equal(frostCooldown(frostStats({ ...basic(), frostblink: 1 })!, Array(99).fill('rare')), 3);

  assert.deepEqual([ENEMIES.walker.rank, ENEMIES.guard.rank, ENEMIES.boss.rank], ['normal', 'rare', 'unique']);
  const r = blinker({ frostRecovery: 5 }, [['walker', -60, 0], ['guard', -60, 40], ['walker', -400, 0]]);
  r.g.update(DT);
  assert.ok(Math.abs(r.blinks[0].wait - 3 / (1 + 5 * (normal + rare))) < 1e-9, String(r.blinks[0].wait));
});

test('Frostblink: nâng sát thương, độ rộng vùng băng và quãng dịch chuyển', () => {
  const r = blinker({ frostDamage: 4, frostArea: 5, frostDistance: 5 }, [['walker', -60, 0]]);
  r.g.update(DT);
  const { from, to } = r.blinks[0];
  assert.ok(Math.abs(to.x - from.x - FROSTBLINK.distance * 1.3) < 1e-6);
  assert.ok(Math.abs(to.r - FROSTBLINK.radius * 1.3) < 1e-6);
  const [d] = [...r.frozen.values()][0];
  assert.ok(d >= FROSTBLINK.damage[0] * 2 && d <= FROSTBLINK.damage[1] * 2, String(d));
});

test('Frostblink: không đáp trúng quái, đạn hay chỗ boss sắp giáng kiếm', () => {
  const D = FROSTBLINK.distance;
  const landed = (set: (g: Game) => void) => {
    const r = blinker({}, [['walker', -60, 0]]);
    set(r.g);
    r.g.update(DT);
    return r;
  };
  const guardAt = (y: number) =>
    landed((g) => {
      g.spawn('guard', D, y);
      Object.assign(g.enemies[1], { hp: 1e9, speed: 0, mass: 1e9 });
    });
  const aside = guardAt(-40);
  const e = aside.g.enemies[1];
  assert.equal(aside.blinks.length, 1);
  assert.ok(Math.hypot(aside.blinks[0].to.x - e.x, aside.blinks[0].to.y - e.y) > e.radius + 30);
  // Chắn ngay giữa đường, lệch bên nào cũng vướng: giữ chiêu lại
  assert.equal(guardAt(0).blinks.length, 0);

  const shot = landed((x) => x.shoot(D + 60, 0, Math.PI, 150, 'orb', false));
  assert.ok(Math.hypot(shot.blinks[0].to.x - D, shot.blinks[0].to.y) > 15);

  const slam = landed((x) => {
    x.spawnBoss();
    Object.assign(x.boss!, { rise: 0, x: D + 180, y: 0 });
    Object.assign(x.bossMind, { attack: 'slam', t: 0.1, shots: 1, roared: true, slam: { x: D, y: 0, r: 118 } });
  });
  for (const b of slam.blinks) assert.ok(!inZone({ x: D, y: 0, r: 118 }, b.to));
});

test('Frostblink: quái vừa chết vì cú dịch chuyển không kịp đánh người chơi', () => {
  let hurt = 0;
  const r = blinker({}, [['walker', FROSTBLINK.distance, 0], ['runner', FROSTBLINK.distance + 5, 6]], 10);
  r.g.on.hurt = () => hurt++;
  for (let i = 0; i < 20; i++) r.g.update(DT);
  assert.equal(r.g.kills, 2);
  assert.equal(r.blinks[0].to.x, FROSTBLINK.distance + r.blinks[0].from.x);
  assert.equal(hurt, 0);
});

test('Frostblink: luôn đáp trong màn hình dù nâng quãng dịch chuyển tối đa', () => {
  for (const [x, y] of [[1, 0], [0, 1], [-0.7, 0.7], [0, -1]]) {
    const r = blinker({ frostDistance: 20 }, [['walker', 40, 40]]);
    Object.assign(r.g.view, { w: 263, h: 300 });
    Object.assign(r.g.move, { x, y });
    r.g.update(DT);
    const { to } = r.blinks[0];
    assert.ok(Math.abs(to.x) < 263 && Math.abs(to.y) < 300, `${to.x},${to.y}`);
  }
});

test('Bề mặt băng giá làm quái đi chậm lại, ra khỏi băng thì đi lại bình thường', () => {
  const g = arena();
  g.player.cooldown = 1e9;
  g.spawn('walker', 400, 0);
  const e = g.enemies[0];
  e.speed = 60;
  g.ice.push({ x: 400, y: 0, r: 100, age: 0 });
  for (let i = 0; i < 60; i++) g.update(DT);
  assert.ok(Math.abs(Math.hypot(e.vx, e.vy) - 60 * (1 - CHILL.ground)) < 1, String(e.vx));
  for (let i = 0; i < 180; i++) g.update(DT);
  assert.equal(g.ice.length, 0);
  assert.ok(Math.abs(Math.hypot(e.vx, e.vy) - 60) < 1, String(e.vx));
});

test('Frostblink làm mất sạch Cường độ, và số đã mất được tính cho Overloaded Intensity', () => {
  const r = blinker({}, [['walker', -60, 0]]);
  r.g.setSupport('overload', true);
  Object.assign(r.g.player, { intensity: 3, drain: 0.3, spilled: 4 });
  r.g.update(DT);
  assert.equal(r.blinks.length, 1);
  assert.equal(r.g.player.intensity, 0);
  assert.equal(r.g.player.drain, 0);
  assert.equal(r.g.player.overload, 1);
  assert.equal(r.g.player.spilled, 1);
});

test('Frostblink là sát thương phép diện rộng: hưởng Inspiration và Empower, không hưởng Spellblade', () => {
  const u = { ...basic(), frostblink: 1, frostDamage: 4 };
  near(frostStats(u, 0)!.damage, 2);
  near(frostStats(u, INSPIRE.stacks)!.damage, 2 * 1.25);
  assert.equal(bladeShare(FROSTBLINK.kind, INSPIRE.stacks), 0);

  const r = blinker({ frostArea: 5 }, [['walker', -60, 0]]);
  r.g.setSupport('spellblade', true);
  r.g.setSupport('empower', true);
  r.g.setSupport('inspire', true);
  near(r.g.frost!.damage, 1 + EMPOWER.levels * UPGRADES.frostDamage.step);
  near(r.g.frost!.radius, FROSTBLINK.radius * (1 + (5 + EMPOWER.levels) * UPGRADES.frostArea.step));
  // Thẻ học kỹ năng không được cộng: chưa học thì Empower cũng không cho không
  r.g.setUpgrade('frostblink', 0);
  assert.equal(r.g.frost, null);
  r.g.setUpgrade('frostblink', 1);
  // Mỗi lần dịch chuyển cũng là một lần tung chiêu
  const before = r.g.player.chants;
  r.g.update(DT);
  assert.equal(r.g.player.chants, before + 1);
});

// --- Trạng thái lạnh --------------------------------------------------------------

test('Lạnh: mức chậm theo sát thương băng so với máu tối đa, sàn 5% và trần 30%', () => {
  near(chillEffect(100, 1000), 0.5 * 0.1 ** 0.4);
  near(chillEffect(100, 1000, 0.5), 0.5 * 0.1 ** 0.4 * 1.5);
  assert.equal(chillEffect(1000, 1000), 0.3);
  assert.equal(chillEffect(1, 1000), 0);
  // Ngay trên và ngay dưới sàn
  const floor = 1000 * (CHILL.min / CHILL.scale) ** (1 / CHILL.power);
  assert.ok(chillEffect(floor * 1.01, 1000) >= 0.05);
  assert.equal(chillEffect(floor * 0.99, 1000), 0);
  // Boss đầu bị lạnh thấy rõ ngay cả khi chưa nâng gì, và nâng sát thương băng thì lạnh hơn
  const boss = chillEffect(FROSTBLINK.damage[0], ENEMIES.boss.hp);
  assert.ok(boss > 0.1 && boss < 0.2, String(boss));
  assert.ok(chillEffect(FROSTBLINK.damage[0] * 4, ENEMIES.boss.hp) > boss * 1.5);
});

test('Lạnh: khớp bảng giá trị mẫu chủ dự án đưa', () => {
  const table = [[5, 0.32], [10, 1.79], [15, 4.93], [20, 10.12], [25, 17.68], [30, 27.89], [35, 41], [40, 57.24]];
  for (const [effect, life] of table) {
    assert.ok(Math.abs(chillCost(effect / 100) * 100 - life) < 0.006, `${effect}%`);
    // Mốc 35% và 40% nằm trên trần của game nên chỉ chậm 30%
    assert.ok(Math.abs(chillEffect(life, 100) - Math.min(0.3, effect / 100)) < 0.001, `${effect}%`);
  }
});

test('Lạnh: phần tăng hiệu quả được nhân trước khi áp sàn và trần', () => {
  // Tăng 100%: chỉ cần 0,06% máu để bắt đầu lạnh và 4,93% để chạm trần
  assert.equal(chillEffect(0.055, 100, 1), 0);
  assert.ok(chillEffect(0.06, 100, 1) >= 0.05);
  assert.ok(chillEffect(4.9, 100, 1) < 0.3);
  assert.equal(chillEffect(4.93, 100, 1), 0.3);
});

test('Lạnh: Frostblink làm lạnh 2 giây rồi hết, dao vật lý và sát thương phép của Spellblade thì không', () => {
  const r = blinker({}, [['walker', -60, 0]], 300);
  const e = r.g.enemies[0];
  r.g.update(DT);
  r.g.ice.length = 0; // bỏ bề mặt băng giá để chỉ còn phần do sát thương
  r.g.move.x = 0;
  const want = chillEffect(r.frozen.get(e.id)![0], 300);
  assert.ok(want > 0.2);
  for (let i = 0; i < 60; i++) r.g.update(DT);
  near(e.chill, want);
  assert.ok(Math.abs(e.pace - (1 - want)) < 0.01);
  for (let i = 0; i < 58; i++) r.g.update(DT);
  assert.ok(e.chill > 0);
  for (let i = 0; i < 4; i++) r.g.update(DT);
  assert.equal(e.chill, 0);
  for (let i = 0; i < 60; i++) r.g.update(DT);
  assert.ok(e.pace > 0.999);

  const g = arena();
  g.setSupport('spellblade', true);
  g.spawn('walker', 100, 0);
  Object.assign(g.enemies[0], { hp: 1e4, maxHp: 100, speed: 0, mass: 1e9 });
  for (let i = 0; i < 90; i++) g.update(DT);
  assert.ok(g.enemies[0].hp < 1e4);
  assert.deepEqual(g.enemies[0].chills, []);
  assert.equal(g.enemies[0].pace, 1);
});

test('Lạnh: không cộng dồn, lần mạnh hết trước thì lần yếu hơn tiếp tục', () => {
  const g = arena();
  g.player.cooldown = 1e9;
  g.spawn('walker', 400, 0);
  const e = g.enemies[0];
  e.chills.push({ effect: 0.25, left: 0.5 }, { effect: 0.1, left: 1 });
  g.update(DT);
  assert.equal(e.chill, 0.25);
  for (let i = 0; i < 45; i++) g.update(DT);
  assert.equal(e.chill, 0.1);
  g.ice.push({ x: e.x, y: e.y, r: 100, age: 0 });
  g.update(DT);
  assert.equal(e.chill, CHILL.ground);
  g.ice.length = 0;
  for (let i = 0; i < 30; i++) g.update(DT);
  assert.equal(e.chill, 0);
});

/** Giữ con quái lạnh ở mức `effect` mãi mãi. */
const keepCold = (e: Enemy, effect: number) => {
  e.pace = 1 - effect;
  if (effect) e.chills.push({ effect, left: 1e9 });
};

test('Lạnh làm pháp sư bắn thưa hơn đúng tỉ lệ', () => {
  const shots = (effect: number) => {
    let n = 0;
    const g = arena({ shoot: () => n++ });
    g.player.cooldown = 1e9;
    g.spawn('mage', 250, 0);
    keepCold(g.enemies[0], effect);
    for (let i = 0; i < 60 * 400; i++) g.update(DT);
    return n;
  };
  const ratio = shots(0.3) / shots(0);
  assert.ok(Math.abs(ratio - 0.7) < 0.03, String(ratio));
});

test('Lạnh làm đòn của boss chậm lại: báo trước lâu hơn và vòng đòn dài hơn', () => {
  const slamAt = (effect: number) => {
    let at = 0;
    const g = arena({ bossSlam: () => (at ||= g.time) });
    g.player.cooldown = 1e9;
    g.spawnBoss();
    Object.assign(g.boss!, { rise: 0 });
    keepCold(g.boss!, effect);
    for (let i = 0; i < 60 * 8 && !at; i++) g.update(DT);
    return at;
  };
  const ratio = slamAt(0) / slamAt(0.3);
  assert.ok(Math.abs(ratio - 0.7) < 0.02, String(ratio));
});

test('Lạnh làm quái cận chiến đánh thưa hơn, quái không lạnh thì giữ nhịp cũ', () => {
  const bites = (effect: number) => {
    let n = 0;
    const g = arena({ hurt: () => n++ });
    g.player.cooldown = 1e9;
    g.spawn('walker', 5, 0);
    Object.assign(g.enemies[0], { speed: 0 });
    keepCold(g.enemies[0], effect);
    for (let i = 0; i < 60 * 60; i++) g.update(DT);
    return n;
  };
  const normal = bites(0);
  assert.ok(Math.abs(normal - 60 / 0.55) <= 4, String(normal));
  const ratio = bites(0.3) / normal;
  assert.ok(Math.abs(ratio - 0.7) < 0.03, String(ratio));
});

// --- Chọn kỹ năng khởi đầu --------------------------------------------------------

/** Vào ván với Frostblink, chưa có dao. */
function frostStart(on: Partial<Listener> = {}): Game {
  const g = arena(on);
  g.upgrades = noUpgrades();
  g.learn('frostblink');
  return g;
}

test('mỗi nâng cấp đều thuộc về đúng một kỹ năng', () => {
  for (const id of ALL) {
    const { skill, of } = UPGRADES[id];
    if (skill) assert.ok((SKILL_IDS as string[]).includes(id) && !of, id);
    else assert.ok(of && SKILL_IDS.includes(of), id);
  }
});

test('khởi đầu bằng Frostblink: không có dao, dịch chuyển dùng được ngay', () => {
  let casts = 0;
  let blinks = 0;
  const g = frostStart({ cast: () => casts++, blink: () => blinks++ });
  g.spawn('walker', -60, 0);
  Object.assign(g.enemies[0], { hp: 1e9, maxHp: 1e9, speed: 0 });
  for (let i = 0; i < 60; i++) g.update(DT);
  assert.equal(casts, 0);
  assert.equal(g.player.hasTarget, false);
  g.move.x = 1;
  g.update(DT);
  assert.equal(blinks, 1);
  g.learn('ethereal');
  g.move.x = 0;
  for (let i = 0; i < 60; i++) g.update(DT);
  assert.ok(casts > 0);
});

test('lần lên cấp đầu luôn có thẻ học kỹ năng chưa chọn, nâng cấp của kỹ năng chưa học thì không ra', () => {
  const start = { ...noUpgrades(), frostblink: 1 };
  for (let seed = 0; seed < 300; seed++) {
    const first = draftCards(start, mulberry32(seed), true);
    assert.equal(first[0], 'ethereal');
    assert.equal(first.length, DRAFT.cards);
    for (const id of first.slice(1)) assert.equal(UPGRADES[id].of, 'frostblink');
    for (const id of draftCards(start, mulberry32(seed))) assert.ok(id === 'ethereal' || UPGRADES[id].of === 'frostblink', id);
  }
});

test('chưa có Ethereal Knives thì boss không rơi ngọc chỉ dành cho nó', () => {
  const pick = (g: Game) => (g as unknown as { pickSupport(): SupportId | undefined }).pickSupport();
  const g = frostStart();
  for (let i = 0; i < 50; i++) assert.equal(pick(g), 'empower');
  g.setSupport('empower', true);
  assert.equal(pick(g), undefined);
  g.learn('ethereal');
  const seen = new Set(Array.from({ length: 200 }, () => pick(g)));
  assert.deepEqual([...seen].sort(), ['inspire', 'pinpoint', 'spellblade']);
});

test('bề mặt băng giá: hiện mức chậm ngay khi bước lên, rời khỏi là hết, không tính là chill do đòn đánh', () => {
  const g = arena();
  g.player.cooldown = 1e9;
  g.spawnBoss();
  Object.assign(g.boss!, { rise: 0, speed: 0 });
  const b = g.boss!;
  g.ice.push({ x: b.x, y: b.y, r: 200, age: -1e9 });
  g.update(DT);
  assert.equal(b.chill, CHILL.ground);
  assert.deepEqual(b.chills, []);
  for (let i = 0; i < 600; i++) g.update(DT);
  // Động tác cũng chậm theo đúng mức đó
  assert.ok(Math.abs(b.lag - 10 * CHILL.ground) < 0.1, String(b.lag));
  g.ice.length = 0;
  g.update(DT);
  assert.equal(b.chill, 0);
});

test('bề mặt băng giá làm chậm cả tốc độ đánh, và không tuỳ sát thương băng', () => {
  const shots = (ice: boolean, frostDamage: number) => {
    let n = 0;
    const g = arena({ shoot: () => n++ });
    Object.assign(g.upgrades, { frostblink: 1, frostDamage });
    g.player.cooldown = 1e9;
    g.spawn('mage', 250, 0);
    if (ice) g.ice.push({ x: 0, y: 0, r: 4000, age: -1e9 });
    for (let i = 0; i < 60 * 400; i++) g.update(DT);
    return n;
  };
  const normal = shots(false, 0);
  for (const frostDamage of [0, 15]) {
    const ratio = shots(true, frostDamage) / normal;
    assert.ok(Math.abs(ratio - (1 - CHILL.ground)) < 0.03, String(ratio));
  }
});

// --- Đóng băng --------------------------------------------------------------------

/** Ép mọi lần gieo ra cùng một số: 0 thì luôn chí mạng, 0.99 thì không bao giờ. */
const rig = (g: Game, roll: number) => Object.assign(g, { rand: () => roll });

/** Một cú Frostblink vào con quái có `hp` máu đứng ngay cạnh, rồi đứng yên. */
function frostHit(hp: number, roll: number, kind: EnemyKind = 'walker', on: Partial<Listener> = {}) {
  const r = blinker({}, [[kind, -60, 0]], hp);
  Object.assign(r.g.on, on);
  rig(r.g, roll);
  r.g.update(DT);
  r.g.move.x = 0;
  r.g.ice.length = 0;
  return { g: r.g, e: r.g.enemies[0], damage: r.frozen.get(r.g.enemies[0].id)![0] };
}

test('Đóng băng: thời gian theo phần máu mất đi, tối thiểu 0,3 giây và tối đa 3 giây', () => {
  near(freezeTime(100, 1000), 0.6);
  near(freezeTime(50, 1000), 0.3);
  assert.equal(freezeTime(49, 1000), 0);
  assert.equal(freezeTime(500, 1000), 3);
  assert.equal(freezeTime(5000, 1000), 3);
});

test('Đóng băng: chỉ đòn băng chí mạng mới gây ra, còn lạnh thì đòn nào cũng có', () => {
  const crit = frostHit(1000, 0);
  near(crit.damage, Math.round(FROSTBLINK.damage[0] * FROSTBLINK.critMultiplier));
  assert.ok(crit.e.frozen > 0.9);
  assert.ok(crit.e.chills.length === 1);
  const plain = frostHit(1000, 0.99);
  assert.equal(plain.e.frozen, 0);
  assert.ok(plain.e.chills.length === 1);

  // Dao chí mạng, kể cả khi có sát thương phép của Spellblade, không đóng băng ai
  const g = arena();
  g.setSupport('spellblade', true);
  rig(g, 0);
  g.spawn('walker', 100, 0);
  Object.assign(g.enemies[0], { hp: 1e5, maxHp: 30, speed: 0, mass: 1e9 });
  for (let i = 0; i < 60; i++) g.update(DT);
  assert.ok(g.enemies[0].hp < 1e5);
  assert.equal(g.enemies[0].frozen, 0);
});

test('Đóng băng: quái đứng cứng, không đi, không đánh, động tác dừng hẳn; hết giờ thì hoạt động lại', () => {
  let thawed = 0;
  let hurt = 0;
  const { g, e } = frostHit(300, 0, 'walker', { thaw: () => thawed++, hurt: () => hurt++ });
  assert.equal(e.frozen, e.frozenTotal - DT);
  near(e.frozenTotal, FREEZE.max);
  Object.assign(e, { speed: 60, x: g.player.x + 10, y: g.player.y });
  const at = { x: e.x, y: e.y, walked: e.walked, vx: e.vx };
  const pose = g.time - e.lag;
  for (let i = 0; i < 170; i++) g.update(DT);
  assert.ok(e.frozen > 0);
  assert.deepEqual({ x: e.x, y: e.y, walked: e.walked, vx: e.vx }, at);
  assert.ok(Math.abs(g.time - e.lag - pose) < 1e-6);
  assert.equal(hurt, 0);
  for (let i = 0; i < 40; i++) g.update(DT);
  assert.equal(thawed, 1);
  assert.equal(e.frozen, 0);
  assert.ok(hurt > 0);
  assert.ok(e.pace > 0.5);
});

test('Đóng băng: pháp sư đang niệm thì dừng giữa chừng, tan băng mới bắn tiếp', () => {
  let shots = 0;
  const { g, e } = frostHit(400, 0, 'mage', { shoot: () => shots++ });
  e.casting = 0.3;
  e.speed = 0;
  while (e.frozen > 0) {
    g.update(DT);
    assert.equal(e.casting, 0.3);
  }
  assert.equal(shots, 0);
  for (let i = 0; i < 60; i++) g.update(DT);
  assert.equal(shots, 1);
});

test('Đóng băng: boss không đứng cứng mà chậm đi một nửa', () => {
  const g = arena();
  Object.assign(g.upgrades, { ethereal: 0, frostblink: 1, frostDamage: 10 });
  g.spawnBoss();
  const b = g.boss!;
  Object.assign(b, { rise: 0, x: -60, y: 0 });
  rig(g, 0);
  g.move.x = 1;
  g.update(DT);
  assert.ok(b.frozen > 1, String(b.frozen));
  near(b.pace, 1 - FREEZE.unique);
  const t = g.bossMind.t;
  for (let i = 0; i < 30; i++) g.update(DT);
  assert.ok(Math.abs(g.bossMind.t - t - 0.5 * (1 - FREEZE.unique)) < 1e-6);
});

test('Đóng băng: dính lần nữa thì lấy lần còn dài hơn, không cộng dồn', () => {
  const { g, e } = frostHit(1000, 0);
  const hit = (d: number, crit: boolean) => (g as unknown as { hitCold(e: Enemy, d: number, c: boolean, a: number): void }).hitCold(e, d, crit, 0);
  const before = e.frozen;
  hit(60, true);
  assert.equal(e.frozen, before);
  hit(300, true);
  near(e.frozen, 1.8);
  hit(900, false);
  near(e.frozen, 1.8);
});

test('Đóng băng: tỉ lệ chí mạng của Frostblink tính riêng từng kẻ địch, được Cảm hứng và Quá tải tăng thêm', () => {
  const s = frostStats({ ...noUpgrades(), frostblink: 1 }, INSPIRE.stacks, OVERLOAD.stacks)!;
  near(s.critChance, FROSTBLINK.critChance + 0.4 + 0.045);
  near(s.critMultiplier, FROSTBLINK.critMultiplier + 1.5);
  let frozen = 0;
  let hits = 0;
  const r = blinker({}, Array.from({ length: 12 }, (_, i) => ['walker', -50 - (i % 4) * 9, (i % 3) * 20 - 20] as [EnemyKind, number, number]), 400);
  Object.assign(r.g.on, { cold: () => hits++, freeze: () => frozen++ });
  for (let i = 0; i < 300; i++) {
    for (const e of r.g.enemies) Object.assign(e, { hp: 1e9, frozen: 0, x: r.g.player.x - 60, y: r.g.player.y });
    r.g.player.blinkCooldown = 0;
    r.g.update(DT);
  }
  assert.ok(hits > 2000, String(hits));
  assert.ok(Math.abs(frozen / hits - FROSTBLINK.critChance) < 0.025, String(frozen / hits));
});

test('Chí mạng băng: mỗi lần nâng cộng cả tỉ lệ lẫn mức nhân, tỉ lệ không quá 100%', () => {
  const at = (frostCrit: number, charges = 0) => frostStats({ ...noUpgrades(), frostblink: 1, frostCrit }, charges)!;
  near(at(1).critChance, FROSTBLINK.critChance + 0.04);
  near(at(1).critMultiplier, FROSTBLINK.critMultiplier + 0.1);
  near(at(15).critChance, 0.72);
  assert.equal(at(18, INSPIRE.stacks).critChance, 1);
  // Nâng của Frostblink không đụng tới dao, và ngược lại
  near(knifeStats({ ...basic(), frostCrit: 15 }).critChance, SKILL.critChance);
  near(frostStats({ ...noUpgrades(), frostblink: 1, crit: 15 })!.critChance, FROSTBLINK.critChance);
});

test('Đóng băng: khớp các mốc trong tài liệu chủ dự án đưa', () => {
  // 2.000.000 máu cần đúng 100.000 sát thương băng để đạt 0,3 giây; 50% ngưỡng là mức trần 3 giây
  near(freezeTime(100_000, 2_000_000), 0.3);
  assert.equal(freezeTime(99_999, 2_000_000), 0);
  near(freezeTime(1_000_000, 2_000_000), 3);
  near(freezeTime(20_000 * 20, 2_000_000), 1.2);
});

test('Đóng băng và lạnh là hai trạng thái riêng: còn cái này không cần có cái kia', () => {
  const { g, e } = frostHit(300, 0);
  e.chills.length = 0; // hết lạnh trước
  g.update(DT);
  assert.equal(e.chill, 0);
  assert.ok(e.frozen > 0);
  assert.equal(e.pace, 0);
  const cold = frostHit(1e5, 0); // chí mạng nhưng quá yếu: không đóng băng, không lạnh
  assert.equal(cold.e.frozen, 0);
  const mid = frostHit(5000, 0); // đủ lạnh nhưng chưa đủ 5% máu để đóng băng
  assert.equal(mid.e.frozen, 0);
  assert.ok(mid.e.chill > 0 || mid.e.chills.length > 0);
});
