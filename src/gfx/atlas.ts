// Vẽ mọi hình bằng vector một lần lúc tải trang rồi gom vào một texture duy nhất.

export type Ctx = CanvasRenderingContext2D;

export interface Sprite {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  /** Kích thước và điểm neo, tính theo đơn vị thiết kế. */
  w: number;
  h: number;
  px: number;
  py: number;
  /** Bóng viền riêng, cho nhân vật cần viền liền khối quanh nhiều mảnh. */
  outline?: Sprite;
}

export interface SpriteOptions {
  /** Độ dày viền; mặc định không viền. */
  outline?: number;
  outlineColor?: string;
  /** Tách viền thành sprite riêng thay vì in luôn phía dưới. */
  split?: boolean;
}

const SIZE = 2048;
const GAP = 4;

export class Atlas {
  readonly canvas = document.createElement('canvas');
  private readonly pending: { img: HTMLCanvasElement; s: Sprite }[] = [];

  /** Xếp mọi hình đã thêm vào texture, cao trước thấp sau cho đỡ phí chỗ. Gọi một lần sau cùng. */
  pack(): void {
    this.canvas.width = this.canvas.height = SIZE;
    const ctx = this.canvas.getContext('2d')!;
    let x = GAP;
    let y = GAP;
    let row = 0;
    this.pending.sort((a, b) => b.img.height - a.img.height);
    for (const { img, s } of this.pending) {
      if (x + img.width + GAP > SIZE) {
        x = GAP;
        y += row + GAP;
        row = 0;
      }
      if (y + img.height + GAP > SIZE) throw new Error('Atlas đầy');
      ctx.drawImage(img, x, y);
      s.u0 = x / SIZE;
      s.v0 = y / SIZE;
      s.u1 = (x + img.width) / SIZE;
      s.v1 = (y + img.height) / SIZE;
      x += img.width + GAP;
      row = Math.max(row, img.height);
    }
    this.pending.length = 0;
  }

  /** `box` = [trái, trên, phải, dưới] quanh điểm neo (0,0); `scale` = số pixel mỗi đơn vị. */
  add(box: [number, number, number, number], scale: number, draw: (c: Ctx) => void, opt: SpriteOptions = {}): Sprite {
    const o = opt.outline ?? 0;
    const [x0, y0, x1, y1] = [box[0] - o, box[1] - o, box[2] + o, box[3] + o];
    const pw = Math.ceil((x1 - x0) * scale);
    const ph = Math.ceil((y1 - y0) * scale);
    const layer = document.createElement('canvas');
    layer.width = pw;
    layer.height = ph;
    const c = layer.getContext('2d')!;
    c.scale(scale, scale);
    c.translate(-x0, -y0);
    c.lineJoin = c.lineCap = 'round';
    draw(c);

    const place = (img: HTMLCanvasElement): Sprite => {
      const s: Sprite = { u0: 0, v0: 0, u1: 0, v1: 0, w: pw / scale, h: ph / scale, px: -x0, py: -y0 };
      this.pending.push({ img, s });
      return s;
    };

    if (!o) return place(layer);
    const edge = silhouette(layer, o * scale, opt.outlineColor ?? '#150f18');
    if (opt.split) {
      const s = place(layer);
      s.outline = place(edge);
      return s;
    }
    edge.getContext('2d')!.drawImage(layer, 0, 0);
    return place(edge);
  }
}

function silhouette(src: HTMLCanvasElement, radius: number, color: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const c = out.getContext('2d')!;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    c.drawImage(src, Math.cos(a) * radius, Math.sin(a) * radius);
  }
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, out.width, out.height);
  c.globalCompositeOperation = 'source-over';
  return out;
}

// --- Tiện ích vẽ -------------------------------------------------------------

export const fill = (c: Ctx, path: string, color: string | CanvasGradient) => {
  c.fillStyle = color;
  c.fill(new Path2D(path));
};

export const line = (c: Ctx, path: string, color: string, width: number) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(new Path2D(path));
};

/** Vẽ đè nhưng chỉ dính lên phần đã có màu: dùng cho mảng tối, mảng sáng. */
export const over = (c: Ctx, draw: () => void) => {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  draw();
  c.restore();
};

export const dot = (c: Ctx, x: number, y: number, rx: number, ry: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
};

export const ramp = (c: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};

export const halo = (c: Ctx, x: number, y: number, r: number, ...stops: [number, string][]) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [t, s] of stops) g.addColorStop(t, s);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
