export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const outCubic = (t: number) => 1 - (1 - t) ** 3;
export const inCubic = (t: number) => t * t * t;
export const outBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
/** Đổi giá trị quay người (-1..1) thành bề ngang: lướt nhanh qua lúc nghiêng để không bị mỏng như giấy. */
export const turnWidth = (turn: number) => (turn >= 0 ? 1 : -1) * Math.max(0.35, Math.sqrt(Math.abs(turn)));
/** Hệ số tiến dần tới đích, cho kết quả như nhau ở mọi tốc độ khung hình. */
export const approach = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
