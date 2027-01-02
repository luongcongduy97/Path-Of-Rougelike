import type { BoneArt } from './art-bones.ts';
import type { FxArt } from './art-fx.ts';
import { joint, xf, type Batch, type Sink } from './batch.ts';
import { clamp01, lerp, outBack, outCubic, smoothstep, turnWidth } from './ease.ts';

// Rig xương 2D. Mọi góc là hàm liên tục theo thời gian nên tư thế được tính mới
// ở từng khung hình; không có "frame" hoạt hình nào để bị giật.
// Quy ước: góc tay chân dương là vung ra trước, thân dương là chúi về trước.

const THIGH = 16;
const SHIN = 18.6;
export const BONES_SCALE = 0.82;

/** Những gì rig cần biết về con quái, tính theo điểm vẽ trên màn hình. */
export interface BonePose {
  x: number;
  y: number;
  /** 0 là đứng yên, 1 là đang đi. */
  moving: number;
  /** Quãng đường đã đi: bước chân bám theo nó nên không bị trượt. */
  walked: number;
  /** -1..1, mặt quay trái hay phải, đã làm mượt. */
  turn: number;
  /** 0..1, đã vung kiếm tới đâu; -1 là không đánh. */
  attack: number;
  /** Phần của cú vung lúc lưỡi kiếm chạm đích. */
  strikeAt: number;
  /** 0..1, đã trồi lên khỏi mặt đất bao nhiêu. */
  risen: number;
  sinceHit: number;
  hitAngle: number;
  seed: number;
}

const P = { lean: 0, head: 0, jaw: 0, thighN: 0, kneeN: 0, thighF: 0, kneeF: 0, armN: 0, elbowN: 0, armF: 0, elbowF: 0, weapon: 0 };

const root = xf();
const pelvis = xf();
const torso = xf();
const skull = xf();
const a1 = xf();
const a2 = xf();
const tmp = xf();

function pose(e: BonePose, t: number): void {
  const phase = e.walked * 0.102 + e.seed * 40;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  P.thighN = s * 0.5 * e.moving;
  P.thighF = -s * 0.5 * e.moving;
  // Gối gập khi chân đang đưa về trước
  P.kneeN = 0.12 + smoothstep(-0.1, 1, c) * 1.05 * e.moving;
  P.kneeF = 0.12 + smoothstep(-0.1, 1, -c) * 1.05 * e.moving;

  const sway = s * e.moving + Math.sin(t * 2.2 + e.seed * 20) * 0.5 * (1 - e.moving);
  P.lean = 0.22 + sway * 0.07;
  P.head = Math.sin(phase + 0.8) * 0.1 + Math.sin(t * 1.7 + e.seed * 9) * 0.06;
  P.jaw = 0.08 + Math.max(0, Math.sin(t * 9 + e.seed * 30)) * 0.22;
  P.armN = 1.05 + sway * 0.14;
  P.elbowN = 0.55;
  P.armF = 1.25 - sway * 0.16;
  P.elbowF = 0.35 + Math.sin(t * 3 + e.seed * 7) * 0.15;
  P.weapon = 0.95;

  if (e.attack >= 0) {
    // Giơ kiếm qua đầu, bổ xuống đúng lúc gây sát thương, rồi thu về tư thế đi
    const hit = e.strikeAt;
    const up = outCubic(clamp01(e.attack / (hit * 0.72)));
    const down = clamp01((e.attack - hit * 0.76) / (hit * 0.3)) ** 2;
    const w = up * (1 - smoothstep(hit + 0.14, 1, e.attack));
    P.armN = lerp(P.armN, lerp(3, 0.75, down), w);
    P.elbowN = lerp(P.elbowN, lerp(0.85, 0.12, down), w);
    P.armF = lerp(P.armF, lerp(0.5, 1.5, down), w);
    P.weapon = lerp(P.weapon, lerp(0.9, 0.45, down), w);
    P.lean = lerp(P.lean, lerp(-0.14, 0.5, down), w);
    P.jaw = lerp(P.jaw, 0.5, w);
    P.kneeN = lerp(P.kneeN, lerp(0.2, 0.55, down), w);
  }

  // Giật người khi trúng đòn
  const jolt = Math.exp(-e.sinceHit * 8);
  const dir = Math.cos(e.hitAngle) * e.turn >= 0 ? 1 : -1;
  P.lean += dir * jolt * 0.4;
  P.head += dir * jolt * 0.5;
  P.jaw += jolt * 0.4;
  P.armF += jolt * 0.5;
}

/** Dựng và vẽ một bộ xương. `sink` là màn hình hoặc bộ gom mảnh vỡ. */
export function drawBones(sink: Sink, art: BoneArt, e: BonePose, t: number): void {
  pose(e, t);
  let sunk = 0;
  if (e.risen < 1) {
    sunk = (1 - outBack(e.risen)) * 80;
    const reach = 1 - smoothstep(0.45, 1, e.risen);
    P.armN = lerp(P.armN, 2.75 + Math.sin(t * 14) * 0.14, reach);
    P.armF = lerp(P.armF, 2.5 - Math.sin(t * 12) * 0.14, reach);
  }

  root.a = BONES_SCALE * turnWidth(e.turn);
  root.b = root.c = 0;
  root.d = BONES_SCALE;
  root.x = e.x;
  root.y = e.y;

  // Chân chạm đất: hông cao bằng chân dài hơn
  const footN = Math.cos(P.thighN) * THIGH + Math.cos(P.thighN - P.kneeN) * SHIN;
  const footF = Math.cos(P.thighF) * THIGH + Math.cos(P.thighF - P.kneeF) * SHIN;
  joint(pelvis, root, root, 0, -Math.max(footN, footF) + sunk, P.lean * 0.3);
  joint(torso, root, pelvis, 0, -1.5, P.lean);
  joint(skull, root, torso, 1.5, -24, P.head + P.lean * 0.35);

  // Tay xa, chân xa, hông, chân gần, thân, sọ, tay gần
  arm(sink, art, 7, P.armF, P.elbowF, false);
  leg(sink, art, 2.6, P.thighF, P.kneeF);
  sink.draw(art.pelvis, pelvis);
  leg(sink, art, -2.6, P.thighN, P.kneeN);
  sink.draw(art.cloth, joint(tmp, root, pelvis, 0, 1, P.lean * 0.2 + Math.sin(t * 4 + e.seed * 9) * 0.07));
  sink.draw(art.ribs, torso);
  sink.draw(art.jaw, joint(tmp, root, skull, -1.5, -4.6, P.head + P.lean * 0.35 + P.jaw));
  sink.draw(art.skull, skull);
  arm(sink, art, -6.5, P.armN, P.elbowN, true);
}

function leg(sink: Sink, art: BoneArt, x: number, thigh: number, knee: number): void {
  joint(a1, root, pelvis, x, 2, -thigh);
  joint(a2, root, a1, 0, THIGH, -(thigh - knee));
  sink.draw(art.shin, a2);
  sink.draw(art.thigh, a1);
}

function arm(sink: Sink, art: BoneArt, x: number, shoulder: number, elbow: number, armed: boolean): void {
  joint(a1, root, torso, x, -21.5, -shoulder);
  joint(a2, root, a1, 0, 13, -(shoulder + elbow));
  if (armed) sink.draw(art.weapon, joint(tmp, root, a2, 0.4, 17, -(shoulder + elbow + P.weapon)));
  sink.draw(art.upperArm, a1);
  sink.draw(art.foreArm, a2);
}

/** Đốm lửa trong hốc mắt, vẽ cộng sáng ngay sau thân của chính con đó. */
export function drawEyes(b: Batch, fx: FxArt, seed: number, t: number): void {
  const pulse = 0.85 + Math.sin(t * 6 + seed * 20) * 0.15;
  b.glow = 1;
  b.tint(0.5, 0.95, 1, 1);
  for (const [x, k] of [[3.4, 1], [10.6, 0.8]]) {
    const wx = skull.a * x + skull.c * -12.8 + skull.x;
    const wy = skull.b * x + skull.d * -12.8 + skull.y;
    b.put(fx.glow, wx, wy, 0, BONES_SCALE * 0.26 * k * pulse);
    b.put(fx.disc, wx, wy, 0, BONES_SCALE * 0.15 * k);
  }
  b.reset();
}
