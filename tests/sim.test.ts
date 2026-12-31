import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSS, DRAFT, EMPOWER, ENEMIES, INSPIRE, LINGER, MAX_PICKS, OVERLOAD, PINPOINT, SKILL, SPAWN, SPELLBLADE, SUPPORT_IDS, UPGRADES, xpToNext, type SupportId, type UpgradeId } from '../src/config.ts';
import { Game, mulberry32, type Damage, type Enemy, type Listener } from '../src/sim/game.ts';
import { bladeShare, draftCards, fanAngles, knifeStats, noUpgrades, picksLeft, ringAngles, typeBonus } from '../src/sim/skill.ts';

const quiet = (over: Partial<Listener> = {}): Listener =>
  ({
    cast() {}, hit() {}, kill() {}, knifeGone() {}, gem() {}, level() {}, upgrade() {}, support() {}, intensity() {}, overload() {}, inspire() {}, hurt() {}, playerDead() {},
    shoot() {}, rise() {}, bossRoar() {}, bossSlam() {}, bossPhase() {}, ...over,
  });

/** Game đứng yên, không tự sinh quái, để đặt tình huống bằng tay. */
function arena(on: Partial<Listener> = {}, knives = 1, seed = 7): Game {
  const g = new Game(quiet(on), seed);
  g.running = true;
  g.godMode = true;
  g.upgrades.knives = knives - 1;
  g.player.cooldown = 0;
  (g as unknown as { updateSpawns(): void }).updateSpawns = () => {};
  return g;
}

const DT = 1 / 60;

test('bắt đầu 1 dao, mỗi lần chọn thêm đúng 1 dao', () => {
  assert.equal(knifeStats(noUpgrades()).knives, 1);
  assert.equal(knifeStats({ ...noUpgrades(), knives: 1 }).knives, 2);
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
  assert.deepEqual(g.upgrades, noUpgrades());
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
  assert.ok(Math.abs(knifeStats({ ...noUpgrades(), speed: 2 }).speed - SKILL.speed * (1 + 2 * UPGRADES.speed.step)) < 1e-6);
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
  assert.ok(Math.abs(knifeStats({ ...noUpgrades(), crit: 1 }).critChance - SKILL.critChance - UPGRADES.crit.step) < 1e-9);
  assert.ok(knifeStats({ ...noUpgrades(), crit: UPGRADES.crit.max }).critChance <= 1);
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
    const c = draftCards(noUpgrades(), rand);
    assert.equal(c.length, DRAFT.cards);
    assert.equal(new Set(c).size, c.length);
    assert.ok(c.filter((id) => UPGRADES[id].unique).length <= 1);
    if (c.includes('ring')) seen.ring++;
    if (c.includes('linger')) seen.linger++;
  }
  assert.ok(Math.abs(seen.ring - seen.linger) < 200, JSON.stringify(seen));
  assert.ok(seen.ring > 600 && seen.linger > 600);
});

const NORMAL = (Object.keys(UPGRADES) as UpgradeId[]).filter((id) => !UPGRADES[id].unique);

test('nâng cấp thường tối đa 15 lần, đủ 15 thì thẻ đó không ra nữa', () => {
  const rand = mulberry32(5);
  for (const id of NORMAL) {
    assert.equal(UPGRADES[id].max, MAX_PICKS);
    const almost = { ...noUpgrades(), [id]: 14 };
    assert.ok(Array.from({ length: 200 }, () => draftCards(almost, rand)).some((c) => c.includes(id)), `${id} lần thứ 15 vẫn ra`);
    const full = { ...noUpgrades(), [id]: 15 };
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
  assert.deepEqual(g.levels, { damage: 18, crit: 3, haste: 7, speed: 3, pierce: 3, knives: 3, ring: 0, linger: 0 });
  assert.deepEqual(g.stats, knifeStats({ damage: 18, crit: 3, haste: 7, speed: 3, pierce: 3, knives: 3, ring: 0, linger: 0 }));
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
