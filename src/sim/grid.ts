/** Lưới băm không gian: tìm quái ở gần mà không phải quét toàn bộ. */
export class Grid {
  private readonly cell: number;
  private readonly heads = new Int32Array(1024).fill(-1);
  private next = new Int32Array(512);

  constructor(cell: number) {
    this.cell = cell;
  }

  private slot(cx: number, cy: number): number {
    return (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) & 1023;
  }

  build(items: readonly { x: number; y: number }[]): void {
    this.heads.fill(-1);
    if (this.next.length < items.length) this.next = new Int32Array(items.length * 2);
    for (let i = 0; i < items.length; i++) {
      const s = this.slot(Math.floor(items[i].x / this.cell), Math.floor(items[i].y / this.cell));
      this.next[i] = this.heads[s];
      this.heads[s] = i;
    }
  }

  /** Ghi chỉ số của các vật trong 9 ô quanh (x, y) vào `out`, trả về số lượng. */
  near(x: number, y: number, out: number[]): number {
    const cx = Math.floor(x / this.cell);
    const cy = Math.floor(y / this.cell);
    let n = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++)
        for (let k = this.heads[this.slot(cx + i, cy + j)]; k >= 0; k = this.next[k]) out[n++] = k;
    return n;
  }
}
