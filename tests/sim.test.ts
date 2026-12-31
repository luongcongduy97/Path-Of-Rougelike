import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SKILL, xpToNext } from '../src/config.ts';
import { fanAngles, Game, type Enemy, type Listener } from '../src/sim/game.ts';

const quiet = (over: Partial<Listener> = {}): Listener =>
  ({
    cast() {}, hit() {}, kill() {}, knifeGone() {}, gem() {}, level() {}, hurt() {}, playerDead() {},
    shoot() {}, rise() {}, bossRoar() {}, bossSlam() {}, bossPhase() {}, ...over,
  });

/** Game đứng yên, không tự sinh quái, để đặt tình huống bằng tay. */
function arena(on: Partial<Listener> = {}, level = 1): Game {
  const g = new Game(quiet(on), 7);
  g.running = true;
  g.godMode = true;
  g.player.level = level;
  g.player.cooldown = 0;
  (g as unknown as { updateSpawns(): void }).updateSpawns = () => {};
  return g;
}

const DT = 1 / 60;

test('cấp 1 có 1 dao, mỗi cấp thêm đúng 1 dao, tối đa cấp 20', () => {
  for (let lv = 1; lv <= 20; lv++) assert.equal(SKILL.knives(lv), lv);
  const g = arena();
  for (let i = 0; i < 50; i++) g.levelUp();
  assert.equal(g.player.level, 20);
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

test('đủ kinh nghiệm thì kỹ năng lên cấp', () => {
  const g = arena();
  g.gainXp(xpToNext(1) - 1);
  assert.equal(g.player.level, 1);
  g.gainXp(1 + xpToNext(2) + 2);
  assert.equal(g.player.level, 3);
  assert.equal(g.player.xp, 2);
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
