import * as THREE from 'three';

const TILE = 1024;
const TILE_WORLD = 600;

/** Nhiễu mịn lặp liền mạch với chu kỳ `n` ô. */
function periodicNoise(n: number, seed: number) {
  const v = new Float32Array(n * n);
  let s = seed;
  for (let i = 0; i < v.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    v[i] = s / 4294967296;
  }
  return (u: number, w: number) => {
    const x = u * n;
    const y = w * n;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let fx = x - xi;
    let fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = v[(yi % n) * n + (xi % n)];
    const b = v[(yi % n) * n + ((xi + 1) % n)];
    const c = v[((yi + 1) % n) * n + (xi % n)];
    const d = v[((yi + 1) % n) * n + ((xi + 1) % n)];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

/** Sân đá cổ mọc rêu: các phiến đá Voronoi, chỗ mòn lộ ra đất và cỏ. */
function paintTile(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(TILE, TILE);
  const px = img.data;
  const n1 = periodicNoise(5, 11);
  const n2 = periodicNoise(16, 23);
  const n3 = periodicNoise(64, 37);
  const n4 = periodicNoise(256, 53);
  const C = 9;
  const jitter = periodicNoise(C, 71);
  const jitter2 = periodicNoise(C, 97);
  const tone = periodicNoise(C, 131);
  const cell = new Float32Array(C * C * 3);
  for (let y = 0; y < C; y++)
    for (let x = 0; x < C; x++) {
      const i = (y * C + x) * 3;
      cell[i] = 0.12 + jitter(x / C, y / C) * 0.76;
      cell[i + 1] = 0.12 + jitter2(x / C, y / C) * 0.76;
      cell[i + 2] = tone(x / C, y / C);
    }

  for (let j = 0; j < TILE; j++) {
    const v = j / TILE;
    for (let i = 0; i < TILE; i++) {
      const u = i / TILE;
      const wob = n3(u, v) - 0.5;
      const gx = u * C + wob * 0.12;
      const gy = v * C + (n2(u, v) - 0.5) * 0.16;
      const cx = Math.floor(gx);
      const cy = Math.floor(gy);
      let d1 = 9;
      let d2 = 9;
      let t = 0;
      let ox = 0;
      let oy = 0;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const k = (((cy + b + C) % C) * C + ((cx + a + C) % C)) * 3;
          const dx = cx + a + cell[k] - gx;
          const dy = cy + b + cell[k + 1] - gy;
          const d = Math.hypot(dx, dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            t = cell[k + 2];
            ox = dx;
            oy = dy;
          } else if (d < d2) d2 = d;
        }
      const edge = d2 - d1;
      const grain = n4(u, v) - 0.5;
      const wear = n1(u, v) * 0.62 + n2(u, v) * 0.38;
      // 1 = còn phiến đá, 0 = đất cỏ
      const stone = smooth(0.36, 0.45, wear + (t - 0.5) * 0.16) * smooth(0.05, 0.12, edge);
      const bevel = smooth(0.24, 0.07, edge) * (oy < 0 ? -0.1 : 0.13) + (ox < 0 ? -0.012 : 0.012);
      const st = 0.86 + (t - 0.5) * 0.26 + grain * 0.05 + wob * 0.1 + bevel;
      const mossy = smooth(0.46, 0.72, n2(v, u) * 0.6 + n3(u, v) * 0.4);
      const so = 0.88 + grain * 0.09 + wob * 0.24;
      const sr = 88 * st - mossy * 14;
      const sg = 112 * st - mossy * 4;
      const sb = 121 * st - mossy * 26;
      const dr = (48 + mossy * 8) * so;
      const dg = (68 + mossy * 8) * so;
      const db = (70 - mossy * 10) * so;
      const o = (j * TILE + i) * 4;
      px[o] = dr + (sr - dr) * stone;
      px[o + 1] = dg + (sg - dg) * stone;
      px[o + 2] = db + (sb - db) * stone;
      px[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Ground {
  readonly mesh: THREE.Mesh;
  readonly uniforms;

  constructor(view: THREE.Vector4, anisotropy: number) {
    const tex = new THREE.CanvasTexture(paintTile());
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    tex.colorSpace = THREE.NoColorSpace;
    this.uniforms = {
      uTile: { value: tex },
      uView: { value: view },
      uLight: { value: new THREE.Vector2() },
      uDread: { value: 0 },
    };
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: /* glsl */ `
          uniform vec4 uView;
          varying vec2 vW;
          void main() {
            vW = uView.xy + position.xy / uView.zw;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uTile; uniform vec2 uLight; uniform float uDread;
          varying vec2 vW;
          float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
          float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
          }
          void main() {
            vec3 g = texture2D(uTile, vW / ${TILE_WORLD.toFixed(1)}).rgb;
            // Vệt sáng tối cỡ lớn phá cảm giác lặp gạch
            float n = noise(vW * 0.0034) * 0.65 + noise(vW * 0.011) * 0.35;
            g *= mix(0.66, 1.2, n);
            g = mix(g, g * vec3(1.14, 1.0, 0.86), noise(vW * 0.0021 + 7.3) * 0.7);
            vec2 d = (vW - uLight) * vec2(1.0, 1.25);
            float light = exp(-dot(d, d) / 122500.0);
            g *= mix(0.62, 1.4, light);
            g = mix(g, vec3(dot(g, vec3(0.4))) * vec3(1.7, 0.72, 0.68), uDread * (0.75 - light * 0.4));
            gl_FragColor = vec4(g, 1.0);
          }`,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
  }
}

/** Lớp phủ cuối: tối dần ở mép màn hình, ửng đỏ khi bị thương. */
export class Vignette {
  readonly mesh: THREE.Mesh;
  readonly uniforms = { uHurt: { value: 0 } };

  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: /* glsl */ `varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uHurt; varying vec2 q;
          void main() {
            float d = smoothstep(0.55, 1.45, length(q));
            float a = d * (0.62 + uHurt * 0.3);
            gl_FragColor = vec4(vec3(0.62, 0.03, 0.09) * uHurt * a + vec3(0.02, 0.05, 0.07) * a * (1.0 - uHurt), a);
          }`,
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
  }
}
