import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DRAFT, SKILL, UPGRADES, xpToNext, type UpgradeId } from '../src/config.ts';
import { Game, mulberry32, type Enemy, type Listener } from '../src/sim/game.ts';
import { draftCards, fanAngles, knifeStats, noUpgrades, ringAngles } from '../src/sim/skill.ts';

const quiet = (over: Partial<Listener> = {}): Listener =>
  ({
    cast() {}, hit() {}, kill() {}, knifeGone() {}, gem() {}, level() {}, upgrade() {}, hurt() {}, playerDead() {},
    shoot() {}, rise() {}, bossRoar() {}, bossSlam() {}, bossPhase() {}, ...over,
  });

/** Game đứng yên, không tự sinh quái, để đặt tình huống bằng tay. */
function arena(on: Partial<Listener> = {}, knives = 1): Game {
  const g = new Game(quiet(on), 7);
  g.running = true;
  g.godMode = true;
  g.upgrades.knives = knives - 1;
  g.player.cooldown = 0;
  (g as unknown as { updateSpawns(): void }).updateSpawns = () => {};
  return g;
}

const DT = 1 / 60;

test('bắt đầu 1 dao, mỗi lần chọn thêm đúng 1 dao, tối đa 20', () => {
  assert.equal(knifeStats(noUpgrades()).knives, 1);
  assert.equal(knifeStats({ ...noUpgrades(), knives: 1 }).knives, 2);
  assert.equal(knifeStats({ ...noUpgrades(), knives: UPGRADES.knives.max }).knives, 20);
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
  const g = arena({ hit: (e, d) => hits.set(e.id, [...(hits.get(e.id) ?? []), d]) });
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
  assert.ok(Math.abs(knifeStats({ ...noUpgrades(), speed: 2 }).speed - SKILL.speed * 1.4) < 1e-6);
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

test('bốc thẻ: không trùng, bỏ thẻ đã tối đa, Ring of Blades chỉ nhận một lần', () => {
  const rand = mulberry32(3);
  let ring = 0;
  for (let i = 0; i < 4000; i++) {
    const c = draftCards(noUpgrades(), rand);
    assert.equal(c.length, DRAFT.cards);
    assert.equal(new Set(c).size, c.length);
    if (c.includes('ring')) ring++;
  }
  assert.ok(Math.abs(ring / 4000 - DRAFT.ringChance) < 0.03);
  const late = { ...noUpgrades(), ring: 1, knives: UPGRADES.knives.max, speed: UPGRADES.speed.max };
  for (let i = 0; i < 500; i++) assert.deepEqual(draftCards(late, rand).sort(), ['damage', 'pierce']);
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
