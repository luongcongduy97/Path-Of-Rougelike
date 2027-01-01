import { MAGE } from '../config.ts';
import { SLAM, type BossMind } from '../sim/boss.ts';
import type { Enemy } from '../sim/game.ts';
import type { BoneArt } from './art-bones.ts';
import type { FxArt } from './art-fx.ts';
import type { Sprite } from './atlas.ts';
import { joint, xf, type Batch, type Sink } from './batch.ts';
import { clamp01, inCubic, lerp, outBack, outCubic, smoothstep, turnWidth } from './ease.ts';

// Rig xương 2D. Mọi góc là hàm liên tục theo thời gian nên tư thế được tính mới
// ở từng khung hình; không có "frame" hoạt hình nào để bị giật.
// Quy ước: góc tay chân dương là vung ra trước, thân dương là chúi về trước.

const THIGH = 16;
const SHIN = 18.6;

interface Pose {
  lean: number;
  head: number;
  jaw: number;
  thighN: number;
  kneeN: number;
  thighF: number;
  kneeF: number;
  armN: number;
  elbowN: number;
  armF: number;
  elbowF: number;
  weapon: number;
  /** Nâng (âm) hoặc hạ cả người. */
  lift: number;
  cape: number;
}

const P: Pose = { lean: 0, head: 0, jaw: 0, thighN: 0, kneeN: 0, thighF: 0, kneeF: 0, armN: 0, elbowN: 0, armF: 0, elbowF: 0, weapon: 0, lift: 0, cape: 0 };

const root = xf();
const pelvis = xf();
const torso = xf();
const skull = xf();
const a1 = xf();
const a2 = xf();
const tmp = xf();

export type EnemyArt = Record<'walker' | 'runner' | 'guard' | 'mage' | 'boss', BoneArt> & { cape: Sprite; pauldron: Sprite };

const EYES: Record<string, [number, number, number]> = {
  walker: [0.5, 0.95, 1],
  runner: [1, 0.35, 0.3],
  guard: [1, 0.8, 0.3],
  mage: [1, 0.5, 0.2],
  boss: [1, 0.42, 0.14],
};

function walk(phase: number, stride: number, amount: number): void {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  P.thighN = s * stride * amount;
  P.thighF = -s * stride * amount;
  // Gối gập khi chân đang đưa về trước
  P.kneeN = 0.12 + smoothstep(-0.1, 1, c) * 1.05 * amount;
  P.kneeF = 0.12 + smoothstep(-0.1, 1, -c) * 1.05 * amount;
}

function poseMinion(e: Enemy, t: number): void {
  const phase = e.walked * (e.kind === 'runner' ? 0.09 : 0.102) + e.seed * 40;
  const moving = clamp01(Math.hypot(e.vx, e.vy) / (e.speed * 0.8));
  const near = smoothstep(90, 34, e.gap);
  walk(phase, e.kind === 'runner' ? 0.85 : 0.5, moving);
  P.lift = 0;
  P.cape = 0;
  P.head = Math.sin(phase + 0.8) * 0.1 + Math.sin(t * 1.7 + e.seed * 9) * 0.06;
  P.jaw = 0.08 + Math.max(0, Math.sin(t * 9 + e.seed * 30)) * 0.22;
  const sway = Math.sin(phase) * moving + Math.sin(t * 2.2 + e.seed * 20) * 0.5 * (1 - moving);

  switch (e.kind) {
    case 'runner':
      P.lean = 0.5 + Math.sin(phase * 2) * 0.05;
      P.armN = 0.5 - sway * 0.9;
      P.elbowN = 0.9;
      P.armF = 0.5 + sway * 0.9;
      P.elbowF = 0.9;
      P.weapon = 1.5;
      break;
    case 'guard': {
      const swing = Math.sin(t * 5 + e.seed * 9) * near;
      P.lean = 0.1 + sway * 0.05 + swing * 0.12;
      P.armN = 0.3 + near * 1.1 + swing * 1.2;
      P.elbowN = 0.9;
      P.armF = 0.75 + sway * 0.06;
      P.elbowF = 1.1;
      P.weapon = 1.1 + near * 0.5;
      break;
    }
    case 'mage': {
      const settle = Math.exp(-e.sinceShot * 6);
      const c = e.casting < 0 ? 0.4 * settle : outCubic(clamp01(e.casting / 0.3)) * (1 - inCubic(clamp01((e.casting - MAGE.windup + 0.1) / 0.1)) * 0.6);
      const after = e.casting < 0 ? settle * smoothstep(0, 0.07, e.sinceShot) : 0;
      P.lean = 0.16 + sway * 0.05 - c * 0.24 + after * 0.2;
      P.armN = 0.75 + sway * 0.1 + c * 1.35 + after * 0.4;
      P.elbowN = 0.5 - c * 0.2;
      P.armF = 0.35 - sway * 0.25 + c * 1.2;
      P.elbowF = 0.6;
      P.weapon = -P.armN - P.elbowN + Math.PI - 0.1 - c * 0.15;
      P.jaw += c * 0.4;
      break;
    }
    default: {
      const swing = Math.sin(t * 6.5 + e.seed * 9) * near;
      P.lean = 0.22 + sway * 0.07 + swing * 0.12;
      P.armN = 1.05 + sway * 0.14 + near * 0.7 + swing * 0.95;
      P.elbowN = 0.55 + near * 0.3;
      P.armF = 1.25 - sway * 0.16;
      P.elbowF = 0.35 + Math.sin(t * 3 + e.seed * 7) * 0.15;
      P.weapon = 0.95 + swing * 0.4;
    }
  }
}

function poseBoss(e: Enemy, m: BossMind, t: number): void {
  const moving = clamp01(Math.hypot(e.vx, e.vy) / 40);
  walk(e.walked * 0.037, 0.5, moving);
  const breathe = Math.sin(t * 2.1);
  P.lift = 0;
  P.lean = 0.12 + breathe * 0.025;
  P.head = Math.sin(t * 1.3) * 0.05;
  P.jaw = 0.1 + Math.max(0, breathe) * 0.12;
  P.armN = 0.35 + breathe * 0.05 + Math.sin(t * 2.6) * 0.12 * moving;
  P.elbowN = 0.45;
  P.armF = 0.2 - breathe * 0.05;
  P.elbowF = 0.65;
  P.weapon = 0.55;
  P.cape = 0.12 + moving * 0.3;

  // Vào và ra khỏi thế đánh đều có chuyển tiếp mềm
  const k = m.t;
  const mix = (key: keyof Pose, to: number, w: number) => (P[key] = lerp(P[key], to, w));
  switch (m.attack) {
    case 'slam': {
      const up = outCubic(clamp01(k / 0.6));
      const down = clamp01((k - SLAM.windup + 0.22) / 0.22) ** 2;
      const out = 1 - smoothstep(SLAM.windup + 0.3, SLAM.windup + SLAM.recover, k);
      const w = up * out;
      mix('armN', lerp(3.3, 0.95, down), w);
      mix('armF', lerp(3.1, 1.15, down), w);
      mix('elbowN', lerp(0.7, 0.1, down), w);
      mix('elbowF', lerp(0.7, 0.2, down), w);
      mix('weapon', lerp(0.9, 0.35, down), w);
      mix('lean', lerp(-0.28, 0.62, down), w);
      mix('jaw', 0.55, w);
      mix('lift', lerp(-6, 5, down), w);
      mix('kneeN', lerp(0.2, 0.9, down), w);
      mix('kneeF', lerp(0.2, 0.5, down), w);
      break;
    }
    case 'ring':
    case 'summon': {
      const w = smoothstep(0, 0.45, k) * (1 - smoothstep(m.attack === 'ring' ? 2.2 : 1.1, m.attack === 'ring' ? 2.6 : 1.5, k));
      mix('armF', 2.7 + Math.sin(t * 15) * 0.06, w);
      mix('armN', 1.5 + Math.sin(t * 13) * 0.04, w);
      mix('elbowF', 0.25, w);
      mix('lean', -0.16, w);
      mix('jaw', 0.6 + Math.sin(t * 22) * 0.08, w);
      mix('head', -0.2, w);
      break;
    }
    case 'spiral': {
      // Cắm kiếm xuống đất và gồng mình
      const w = smoothstep(0, 0.45, k) * (1 - smoothstep(3.2, 3.6, k));
      mix('armN', 1.05, w);
      mix('armF', 1.25, w);
      mix('elbowN', 0.5, w);
      mix('elbowF', 0.35, w);
      mix('weapon', -1.55, w);
      mix('lean', 0.2 + Math.sin(t * 30) * 0.012, w);
      mix('jaw', 0.5, w);
      mix('cape', 0.55 + Math.sin(t * 9) * 0.1, w);
      break;
    }
    case 'fan': {
      // Mỗi loạt đạn là một nhát quét ngang
      const w = smoothstep(0, 0.35, k) * (1 - smoothstep(1.8, 2.2, k));
      const s = Math.sin((k - 0.5) * Math.PI * 2 + 1.2);
      mix('armN', 1.5 + s * 1.25, w);
      mix('elbowN', 0.25, w);
      mix('armF', 0.6 - s * 0.6, w);
      mix('lean', 0.16 - s * 0.22, w);
      mix('weapon', 0.5 + s * 0.3, w);
      mix('jaw', 0.4, w);
      break;
    }
    case 'walk':
      if (m.order === 0 && k < 1) {
        // Tiếng gầm ra mắt
        const w = Math.sin(clamp01(k) * Math.PI);
        mix('lean', -0.3, w);
        mix('armN', 1.4, w);
        mix('armF', 1.9, w);
        mix('jaw', 0.75, w);
        mix('head', -0.35, w);
      }
  }
}

/** Dựng và vẽ một bộ xương. `sink` là màn hình hoặc bộ gom mảnh vỡ. */
export function drawBones(sink: Sink, art: EnemyArt, e: Enemy, mind: BossMind, t: number): void {
  const set = art[e.kind];
  const boss = e.kind === 'boss';
  if (boss) poseBoss(e, mind, t);
  else poseMinion(e, t);

  // Giật người khi trúng đòn (càng lạnh càng ít giật, đông cứng thì không), vươn tay khi trồi lên
  const hit = Math.exp(-e.sinceHit * (boss ? 12 : 8)) * (boss ? 0.16 : 1) * e.pace;
  const dir = Math.cos(e.hitAngle) * e.face >= 0 ? 1 : -1;
  P.lean += dir * hit * 0.55;
  P.head += dir * hit * 0.5;
  P.jaw += hit * 0.4;
  P.armN -= hit * 0.6;
  P.armF += hit * 0.7;
  let sink0 = 0;
  if (e.rise > 0) {
    const k = 1 - e.rise / e.riseTotal;
    sink0 = (1 - (boss ? smoothstep(0, 1, k) : outBack(k))) * (boss ? 92 : 80);
    const reach = 1 - smoothstep(0.45, 1, k);
    P.armN = lerp(P.armN, 2.75 + Math.sin(t * 14) * 0.14, reach);
    P.armF = lerp(P.armF, 2.5 - Math.sin(t * 12) * 0.14, reach);
  }

  const S = e.scale;
  const flip = turnWidth(e.turn);
  root.a = S * flip * (1 + hit * 0.1);
  root.b = root.c = 0;
  root.d = S * (1 - hit * 0.08);
  root.x = e.x;
  root.y = e.y;

  // Chân chạm đất: hông cao bằng chân dài hơn
  const footN = Math.cos(P.thighN) * THIGH + Math.cos(P.thighN - P.kneeN) * SHIN;
  const footF = Math.cos(P.thighF) * THIGH + Math.cos(P.thighF - P.kneeF) * SHIN;
  joint(pelvis, root, root, 0, -Math.max(footN, footF) + P.lift + sink0, P.lean * 0.3);
  joint(torso, root, pelvis, 0, -1.5, P.lean);
  joint(skull, root, torso, 1.5, -24, P.head + P.lean * 0.35);

  if (boss) {
    for (let i = 0; i < 5; i++) {
      const w = Math.sin(t * 2.4 - i * 0.7) * 0.07 + P.cape;
      sink.draw(art.cape, joint(tmp, root, torso, -8.5 + i * 4, -22, w * (1.25 - i * 0.18), 1.05, 1.14));
    }
  }
  // Tay xa, chân xa, hông, chân gần, thân, sọ, tay gần
  limbArm(sink, set, 7, P.armF, P.elbowF);
  if (set.offhand) sink.draw(set.offhand, joint(tmp, root, a2, 0, 15, 0.05));
  leg(sink, set, 2.6, P.thighF, P.kneeF);
  sink.draw(set.pelvis, pelvis);
  leg(sink, set, -2.6, P.thighN, P.kneeN);
  sink.draw(set.cloth, joint(tmp, root, pelvis, 0, 1, P.lean * 0.2 + Math.sin(t * 4 + e.seed * 9) * 0.07));
  sink.draw(set.ribs, torso);
  if (boss) sink.draw(art.pauldron, joint(tmp, root, torso, 8, -22, 0.35 + P.lean, 0.92));
  sink.draw(set.jaw, joint(tmp, root, skull, -1.5, -4.6, P.head + P.lean * 0.35 + P.jaw));
  sink.draw(set.skull, skull);
  if (set.hat) sink.draw(set.hat, skull);
  limbArm(sink, set, -6.5, P.armN, P.elbowN, true);
  if (boss) sink.draw(art.pauldron, joint(tmp, root, torso, -7, -21.6, P.lean - 0.2, 1.12));
}

function leg(sink: Sink, set: BoneArt, x: number, thigh: number, knee: number): void {
  joint(a1, root, pelvis, x, 2, -thigh);
  joint(a2, root, a1, 0, THIGH, -(thigh - knee));
  sink.draw(set.shin, a2);
  sink.draw(set.thigh, a1);
}

function limbArm(sink: Sink, set: BoneArt, x: number, arm: number, elbow: number, armed = false): void {
  joint(a1, root, torso, x, -21.5, -arm);
  joint(a2, root, a1, 0, 13, -(arm + elbow));
  if (armed) sink.draw(set.weapon, joint(tmp, root, a2, 0.4, 17, -(arm + elbow + P.weapon)));
  sink.draw(set.upperArm, a1);
  sink.draw(set.foreArm, a2);
}

/** Đốm lửa trong hốc mắt và trên đầu trượng, vẽ cộng sáng ngay sau thân. */
export function drawBoneGlow(b: Batch, fx: FxArt, e: Enemy, mind: BossMind, t: number): void {
  const [r, g, bl] = e.kind === 'boss' && mind.enraged ? [1, 0.12, 0.3] : EYES[e.kind];
  const S = e.scale;
  const pulse = 0.85 + Math.sin(t * 6 + e.seed * 20) * 0.15;
  b.glow = 1;
  b.tint(r, g, bl, 1);
  const eye = (x: number, y: number, k: number) => {
    const wx = skull.a * x + skull.c * y + skull.x;
    const wy = skull.b * x + skull.d * y + skull.y;
    b.put(fx.glow, wx, wy, 0, S * 0.26 * k * pulse);
    b.put(fx.disc, wx, wy, 0, S * 0.15 * k);
  };
  eye(3.4, -12.8, 1);
  eye(10.6, -12.8, 0.8);
  if (e.kind === 'mage') {
    // Cẳng tay gần là khớp dựng sau cùng nên a2 vẫn đang giữ nó
    joint(tmp, root, a2, 0.4, 17, -(P.armN + P.elbowN + P.weapon));
    const x = tmp.c * -21 + tmp.x;
    const y = tmp.d * -21 + tmp.y;
    const c = e.casting < 0 ? 0 : clamp01(e.casting / MAGE.windup);
    b.tint(1, 0.5, 0.2, 0.9);
    b.put(fx.glow, x, y, 0, S * (0.42 + c * 0.75) * pulse);
    b.glow = 0;
    b.tint(1, 1, 1);
    b.put(fx.flame, x, y + 2 * S, Math.sin(t * 9 + e.seed * 9) * 0.12, S * (0.62 + c * 0.45), S * (0.62 + c * 0.55 + Math.sin(t * 17 + e.seed * 5) * 0.07));
  }
  b.reset();
}
