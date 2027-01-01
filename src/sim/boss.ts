import type { Enemy, Game } from './game.ts';
import { inZone, type Zone } from './world.ts';

export type BossAttack = 'walk' | 'slam' | 'ring' | 'spiral' | 'fan' | 'summon';

export interface BossMind {
  attack: BossAttack;
  /** Thời gian đã trôi qua trong đòn hiện tại. */
  t: number;
  /** Số loạt đạn đã bắn trong đòn hiện tại. */
  shots: number;
  spin: number;
  order: number;
  roared: boolean;
  enraged: boolean;
  slam: Zone;
}

/** Đạn thường bay ra từ ngực boss, cao hơn điểm chân chừng này. */
const MUZZLE = 60;

export const SLAM = { windup: 0.95, recover: 0.65, radius: 118 };

/** Thời lượng từng đòn. `walk` là lúc nghỉ để người chơi áp sát. */
export const ATTACK_TIME: Record<BossAttack, number> = {
  walk: 1.25,
  slam: SLAM.windup + SLAM.recover,
  ring: 2.6,
  spiral: 3.6,
  fan: 2.2,
  summon: 1.5,
};

const ORDER: BossAttack[] = ['slam', 'ring', 'fan', 'summon', 'spiral'];

export const newBossMind = (): BossMind => ({
  attack: 'walk',
  t: 0,
  shots: 0,
  spin: 0,
  order: 0,
  roared: false,
  enraged: false,
  slam: { x: 0, y: 0, r: SLAM.radius },
});

/** Số loạt đạn đáng lẽ đã bắn tới thời điểm t, bắt đầu từ `from`, cách nhau `every`. */
const due = (t: number, from: number, every: number, max: number) =>
  t < from ? 0 : Math.min(max, 1 + Math.floor((t - from) / every));

export function updateBoss(g: Game, b: Enemy, m: BossMind, dt: number): void {
  const p = g.player;
  b.sinceHit += dt;
  b.rest -= dt * b.pace;
  if (b.rise > 0) {
    b.rise = Math.max(0, b.rise - dt);
    return;
  }
  if (!m.roared) {
    m.roared = true;
    g.on.bossRoar(b);
  }
  if (!m.enraged && b.hp < b.maxHp * 0.5) {
    m.enraged = true;
    g.on.bossPhase(b);
  }

  const dx = p.x - b.x;
  const dy = p.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  const aim = Math.atan2(dy + MUZZLE, dx);
  const rage = m.enraged ? 1 : 0;
  const oy = b.y - MUZZLE;
  if (Math.abs(dx) > 20 && m.attack !== 'slam') b.face = dx > 0 ? 1 : -1;

  b.turn += (b.face - b.turn) * (1 - Math.exp(-dt * 8));

  // Bị lạnh thì cả đòn đánh chậm lại: báo trước lâu hơn, các loạt đạn thưa ra
  m.t += dt * b.pace;
  let want = 0;
  switch (m.attack) {
    case 'walk':
      // Đuổi nhanh hơn khi người chơi chạy xa.
      want = b.speed * b.pace * (d > 340 ? 3.2 : 1) * (1 + rage * 0.35);
      break;
    case 'slam':
      slam(g, b, m, dx, dy, d);
      break;
    case 'ring': {
      const waves = 4 + rage;
      while (m.shots < due(m.t, 0.55, 0.42, waves)) {
        const n = 20 + rage * 6;
        for (let i = 0; i < n; i++) g.shoot(b.x, oy, ((i + (m.shots % 2) * 0.5) / n) * Math.PI * 2, 118 + rage * 14, 'orb', true);
        g.on.shoot(b.x, oy, true);
        m.shots++;
      }
      break;
    }
    case 'spiral': {
      const arms = 3 + rage;
      while (m.shots < due(m.t, 0.5, 0.085, 34)) {
        m.spin += 0.17;
        for (let i = 0; i < arms; i++) g.shoot(b.x, oy, m.spin + (i / arms) * Math.PI * 2, 132, 'orb', true);
        if (m.shots % 3 === 0) g.on.shoot(b.x, oy, true);
        m.shots++;
      }
      break;
    }
    case 'fan': {
      while (m.shots < due(m.t, 0.5, 0.5, 3)) {
        const n = 9 + rage * 4 + (m.shots % 2);
        for (let i = 0; i < n; i++) g.shoot(b.x, oy, aim + ((i - (n - 1) / 2) / n) * 1.5, 205, 'dart', true);
        g.on.shoot(b.x, oy, true);
        m.shots++;
      }
      break;
    }
    case 'summon':
      if (m.shots === 0 && m.t > 0.6) {
        m.shots = 1;
        const n = 8 + rage * 4;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + g.range(-0.2, 0.2);
          g.spawn(i % 4 === 0 ? 'runner' : 'walker', p.x + Math.cos(a) * 215, p.y + Math.sin(a) * 190, 1.1);
        }
      }
      break;
  }

  const steer = 1 - Math.exp(-dt * 5);
  b.vx += ((dx / d) * want - b.vx) * steer;
  b.vy += ((dy / d) * want - b.vy) * steer;
  const decay = Math.exp(-dt * 8);
  b.kx *= decay;
  b.ky *= decay;
  b.x += (b.vx + b.kx) * dt;
  b.y += (b.vy + b.ky) * dt;
  b.walked += Math.hypot(b.vx, b.vy) * dt;
  if (d < b.radius + 10) g.bite(b);

  const length = ATTACK_TIME[m.attack] * (m.attack === 'walk' && rage ? 0.6 : 1);
  if (m.t < length) return;
  if (m.attack === 'walk') begin(m, ORDER[m.order++ % ORDER.length]);
  else begin(m, 'walk');
}

function begin(m: BossMind, attack: BossAttack): void {
  m.attack = attack;
  m.t = 0;
  m.shots = 0;
}

function slam(g: Game, b: Enemy, m: BossMind, dx: number, dy: number, d: number): void {
  if (m.shots === 0) {
    // Khoá điểm giáng kiếm ngay từ đầu để người chơi kịp né.
    const reach = Math.min(d, 175);
    m.slam.x = b.x + (dx / d) * reach;
    m.slam.y = b.y + (dy / d) * reach;
    if (Math.abs(dx) > 8) b.face = dx > 0 ? 1 : -1;
    m.shots = 1;
  }
  if (m.shots !== 1 || m.t < SLAM.windup) return;
  m.shots = 2;
  const s = m.slam;
  const p = g.player;
  if (inZone(s, p)) g.damagePlayer(b.damage + 6);
  const n = m.enraged ? 26 : 18;
  for (let i = 0; i < n; i++) g.shoot(s.x, s.y + 20, (i / n) * Math.PI * 2, 150, 'dart', true);
  g.on.bossSlam(s.x, s.y, s.r);
}
