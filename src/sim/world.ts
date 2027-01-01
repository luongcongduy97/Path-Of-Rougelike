// Vật trang trí vô hạn, sinh cố định theo ô lưới: cùng toạ độ luôn ra cùng vật.

export const PROP_CELL = 230;

/** Vòng tròn nằm trên mặt đất trông bẹp đi chừng này lần theo chiều dọc. */
export const SQUASH = 1.35;

/** Vùng tròn trên mặt đất: boss giáng kiếm, mặt đất đóng băng. */
export interface Zone {
  x: number;
  y: number;
  r: number;
}

/** Điểm chân của `o` có nằm trong vùng không, tính theo đúng hình bẹp đang vẽ. */
export const inZone = (z: Zone, o: { x: number; y: number }, margin = 0) =>
  Math.hypot(o.x - z.x, (o.y - z.y) * SQUASH) < z.r + margin;

export type PropKind = 'tomb' | 'cross' | 'broken' | 'tree' | 'pillar' | 'grass' | 'bones' | 'crack';

export interface Prop {
  kind: PropKind;
  x: number;
  y: number;
  /** Bán kính vật cản; 0 là đi xuyên qua được. */
  r: number;
  flip: number;
  scale: number;
  seed: number;
}

function hash(x: number, y: number, n: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(n, 2147483647 - 1640531527);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const SOLID: [PropKind, number, number][] = [
  ['tomb', 0.3, 13],
  ['cross', 0.5, 10],
  ['broken', 0.68, 13],
  ['tree', 0.84, 12],
  ['pillar', 1, 17],
];

const cache = new Map<number, Prop[]>();

export function propsInCell(cx: number, cy: number): Prop[] {
  const key = (cx + 50000) * 100003 + (cy + 50000);
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 900) cache.clear();

  const out: Prop[] = [];
  const at = (n: number, margin: number) => margin + hash(cx, cy, n) * (PROP_CELL - margin * 2);
  if (hash(cx, cy, 1) < 0.62) {
    const pick = hash(cx, cy, 2);
    const [kind, , r] = SOLID.find((s) => pick <= s[1])!;
    const x = cx * PROP_CELL + at(3, 50);
    const y = cy * PROP_CELL + at(4, 50);
    if (x * x + y * y > 120 * 120)
      out.push({ kind, x, y, r, flip: hash(cx, cy, 5) < 0.5 ? -1 : 1, scale: 0.88 + hash(cx, cy, 6) * 0.3, seed: hash(cx, cy, 7) });
  }
  const extras = 2 + Math.floor(hash(cx, cy, 8) * 5);
  for (let i = 0; i < extras; i++) {
    const n = 20 + i * 6;
    const p = hash(cx, cy, n);
    out.push({
      kind: p < 0.74 ? 'grass' : p < 0.88 ? 'crack' : 'bones',
      x: cx * PROP_CELL + at(n + 1, 4),
      y: cy * PROP_CELL + at(n + 2, 4),
      r: 0,
      flip: hash(cx, cy, n + 3) < 0.5 ? -1 : 1,
      scale: 0.75 + hash(cx, cy, n + 4) * 0.55,
      seed: hash(cx, cy, n + 5),
    });
  }
  cache.set(key, out);
  return out;
}

/** Đẩy một vật tròn ra khỏi bia mộ, cây, cột... */
export function pushOutOfProps(o: { x: number; y: number }, radius: number): void {
  const props = propsInCell(Math.floor(o.x / PROP_CELL), Math.floor(o.y / PROP_CELL));
  for (const p of props) {
    if (p.r === 0) continue;
    const dx = o.x - p.x;
    const dy = o.y - p.y;
    const min = p.r + radius;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min || d2 === 0) continue;
    const d = Math.sqrt(d2);
    o.x = p.x + (dx / d) * min;
    o.y = p.y + (dy / d) * min;
  }
}
