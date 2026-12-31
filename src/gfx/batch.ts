import * as THREE from 'three';
import type { Sprite } from './atlas.ts';

/** Phép biến đổi affine 2D: (x, y) → (a·x + c·y + x0, b·x + d·y + y0). */
export interface Xf {
  a: number;
  b: number;
  c: number;
  d: number;
  x: number;
  y: number;
}

export const xf = (): Xf => ({ a: 1, b: 0, c: 0, d: 1, x: 0, y: 0 });

/** Nơi nhận các mảnh của một rig: màn hình, hoặc bộ gom mảnh vỡ khi quái chết. */
export interface Sink {
  draw(s: Sprite, m: Xf): void;
}

const STRIDE = 18;
const MAX = 14000;
const NO_CLIP = 1e6;

/** Toàn bộ sprite trong game đi qua đây và ra màn hình bằng một lệnh vẽ duy nhất,
 *  theo đúng thứ tự được thêm vào. Hoà màu thường và phát sáng dùng chung một chế độ blend. */
export class Batch implements Sink {
  readonly mesh: THREE.Mesh;
  readonly view = new THREE.Vector4();
  count = 0;

  r = 1;
  g = 1;
  b = 1;
  alpha = 1;
  /** 0..1: trắng hoá khi trúng đòn. */
  flash = 0;
  /** 0 = màu thường, 1 = cộng sáng. */
  glow = 0;
  /** Cắt bỏ phần nằm dưới toạ độ y này (quái trồi lên từ mặt đất). */
  clip = NO_CLIP;

  private readonly data = new Float32Array(MAX * STRIDE);
  private readonly buffer: THREE.InstancedInterleavedBuffer;
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly m = xf();

  constructor(texture: THREE.Texture) {
    const g = this.geometry;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.buffer = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    const attr = (name: string, size: number, offset: number) =>
      g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, size, offset));
    attr('iMat', 4, 0);
    attr('iPos', 2, 4);
    attr('iUv', 4, 6);
    attr('iCol', 4, 10);
    attr('iFx', 3, 14);

    const material = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: texture }, uView: { value: this.view } },
      vertexShader: /* glsl */ `
        attribute vec4 iMat; attribute vec2 iPos; attribute vec4 iUv; attribute vec4 iCol; attribute vec3 iFx;
        uniform vec4 uView;
        varying vec2 vUv; varying vec4 vCol; varying vec3 vFx;
        void main() {
          vec2 q = position.xy;
          vec2 w = iPos + iMat.xy * q.x + iMat.zw * q.y;
          vUv = mix(iUv.xy, iUv.zw, q);
          vCol = iCol;
          vFx = vec3(iFx.xy, iFx.z - w.y);
          gl_Position = vec4((w - uView.xy) * uView.zw, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv; varying vec4 vCol; varying vec3 vFx;
        void main() {
          if (vFx.z < 0.0) discard;
          vec4 t = texture2D(uMap, vUv);
          vec3 c = mix(t.rgb * vCol.rgb, vec3(t.a), vFx.x);
          gl_FragColor = vec4(c, t.a * (1.0 - vFx.y)) * vCol.a;
        }`,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }

  begin(): void {
    this.count = 0;
    this.reset();
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, this.count * STRIDE);
    this.buffer.needsUpdate = true;
  }

  reset(): void {
    this.r = this.g = this.b = this.alpha = 1;
    this.flash = this.glow = 0;
    this.clip = NO_CLIP;
  }

  tint(r: number, g: number, b: number, alpha = 1): void {
    this.r = r;
    this.g = g;
    this.b = b;
    this.alpha = alpha;
  }

  draw(s: Sprite, m: Xf): void {
    if (this.count >= MAX) return;
    const f = this.data;
    const o = this.count++ * STRIDE;
    f[o] = m.a * s.w;
    f[o + 1] = m.b * s.w;
    f[o + 2] = m.c * s.h;
    f[o + 3] = m.d * s.h;
    f[o + 4] = m.x - m.a * s.px - m.c * s.py;
    f[o + 5] = m.y - m.b * s.px - m.d * s.py;
    f[o + 6] = s.u0;
    f[o + 7] = s.v0;
    f[o + 8] = s.u1;
    f[o + 9] = s.v1;
    f[o + 10] = this.r;
    f[o + 11] = this.g;
    f[o + 12] = this.b;
    f[o + 13] = this.alpha;
    f[o + 14] = this.flash;
    f[o + 15] = this.glow;
    f[o + 16] = this.clip;
  }

  /** Vẽ một sprite lẻ với góc xoay và tỉ lệ riêng. */
  put(s: Sprite, x: number, y: number, rot: number, sx: number, sy = sx): void {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const m = this.m;
    m.a = cos * sx;
    m.b = sin * sx;
    m.c = -sin * sy;
    m.d = cos * sy;
    m.x = x;
    m.y = y;
    this.draw(s, m);
  }
}

/** Đặt một khớp: vị trí lấy từ điểm (px, py) trên `from`, góc xoay tính tuyệt đối theo `root`. */
export function joint(out: Xf, root: Xf, from: Xf, px: number, py: number, rot: number, sx = 1, sy = 1): Xf {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const x = from.a * px + from.c * py + from.x;
  const y = from.b * px + from.d * py + from.y;
  const a = root.a * cos + root.c * sin;
  const b = root.b * cos + root.d * sin;
  const c = -root.a * sin + root.c * cos;
  const d = -root.b * sin + root.d * cos;
  out.a = a * sx;
  out.b = b * sx;
  out.c = c * sy;
  out.d = d * sy;
  out.x = x;
  out.y = y;
  return out;
}
