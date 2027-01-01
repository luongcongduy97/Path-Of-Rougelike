import { dot, fill, halo, line, over, ramp, type Atlas, type Ctx, type Sprite } from './atlas.ts';

export interface FxArt {
  disc: Sprite;
  glow: Sprite;
  spark: Sprite;
  ring: Sprite;
  slash: Sprite;
  knife: Sprite;
  trail: Sprite;
  orb: Sprite;
  bossOrb: Sprite;
  dart: Sprite;
  gem: Sprite;
  pinpoint: Sprite;
  overload: Sprite;
  empower: Sprite;
  inspire: Sprite;
  spellblade: Sprite;
  /** Một tầng Quá tải. */
  bolt: Sprite;
  /** Một tầng Cảm hứng. */
  wisp: Sprite;
  puff: Sprite;
  chip: Sprite;
  clod: Sprite;
  flame: Sprite;
  beam: Sprite;
  shadow: Sprite;
  warn: Sprite;
  ice: Sprite;
  shard: Sprite;
  flake: Sprite;
  block: Sprite;
  digits: Sprite[];
}

export function drawFxArt(at: Atlas): FxArt {
  const orb = (rim: string, mid: string) => (c: Ctx) => {
    halo(c, 0, 0, 13, [0, rim], [0.5, rim], [1, 'rgba(0,0,0,0)']);
    dot(c, 0, 0, 8.4, 8.4, '#2a0b12');
    dot(c, 0, 0, 7.4, 7.4, mid);
    dot(c, 0, 0, 4.9, 4.9, '#ffe9c4');
    dot(c, -0.6, -0.8, 2.9, 2.9, '#ffffff');
  };
  /** Tinh thể của ngọc hỗ trợ. Màu theo thứ tự: nền, mặt sáng, đỉnh, mặt trái, mặt tối. */
  const crystal = ([base, light, top, left, dark]: string[]) => (c: Ctx) => {
    fill(c, 'M0,-12 L7.6,-4 L6,4.6 L0,12 L-6,4.6 L-7.6,-4Z', base);
    fill(c, 'M0,-12 L7.6,-4 L2.8,-2.6 L0,-12Z', light);
    fill(c, 'M0,-12 L2.8,-2.6 L-2.8,-2.6Z', top);
    fill(c, 'M0,-12 L-2.8,-2.6 L-7.6,-4Z', '#ffffff');
    fill(c, 'M-2.8,-2.6 L2.8,-2.6 L0,12Z', light);
    fill(c, 'M-7.6,-4 L-2.8,-2.6 L0,12 L-6,4.6Z', left);
    fill(c, 'M7.6,-4 L6,4.6 L0,12 L2.8,-2.6Z', dark);
  };
  return {
    disc: at.add([-9, -9, 9, 9], 4, (c) => dot(c, 0, 0, 8, 8, '#fff')),
    glow: at.add([-32, -32, 32, 32], 2, (c) =>
      halo(c, 0, 0, 32, [0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,.62)'], [0.45, 'rgba(255,255,255,.2)'], [0.75, 'rgba(255,255,255,.045)'], [1, 'rgba(255,255,255,0)'])),
    spark: at.add([-17, -3, 17, 3], 4, (c) => fill(c, 'M-16,0 C-4,-0.8 4,-2.6 10,-2 C14,-1.4 16,0 16,0 C16,0 14,1.4 10,2 C4,2.6 -4,0.8 -16,0Z', '#fff')),
    ring: at.add([-34, -34, 34, 34], 4, (c) => {
      const g = c.createRadialGradient(0, 0, 18, 0, 0, 33);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.72, 'rgba(255,255,255,.28)');
      g.addColorStop(0.9, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(-34, -34, 68, 68);
    }),
    slash: at.add([-6, -44, 42, 44], 3.5, (c) => {
      // Ba vệt vuốt cong, dày ở giữa và nhọn hai đầu
      for (const [r, w, a, spread] of [[38, 5.6, 1, 1.02], [27, 4.4, 0.85, 0.94], [17, 3.2, 0.65, 0.82]] as const) {
        c.beginPath();
        const N = 40;
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          const ang = (t * 2 - 1) * spread;
          const rr = r + Math.sin(t * Math.PI) * w * 0.35;
          c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        for (let i = N; i >= 0; i--) {
          const t = i / N;
          const ang = (t * 2 - 1) * spread;
          const rr = r - Math.sin(t * Math.PI) ** 1.4 * w;
          c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        c.closePath();
        c.fillStyle = `rgba(255,255,255,${a})`;
        c.fill();
      }
    }),
    knife: at.add([-16, -7, 24, 7], 5, (c) => {
      fill(c, 'M-3,-3.3 C6,-4.2 15,-3.4 23,0 C15,2.6 6,3.4 -3,3Z', ramp(c, 0, -4, 0, 4, '#ffffff', '#c9f7ff', '#5cc7e6'));
      line(c, 'M-2,0.2 L17,0', '#3a9fc4', 0.8);
      line(c, 'M-2,-2.4 C6,-3 13,-2.6 19,-0.9', '#ffffff', 0.9);
      fill(c, 'M-4.6,-5.6 C-2.4,-4 -2.4,4 -4.6,5.6 L-6.6,4 C-5.6,2 -5.6,-2 -6.6,-4Z', '#eaffff');
      fill(c, 'M-14,-1.7 L-5.6,-1.8 L-5.6,1.8 L-14,1.7Z', '#4aa9cc');
      line(c, 'M-13,-0.6 L-6.4,-0.6', '#d6fbff', 0.8);
      dot(c, -14, 0, 1.9, 1.9, '#eaffff');
    }, { outline: 0.9, outlineColor: '#12445c' }),
    trail: at.add([-100, -7, 2, 7], 2, (c) => {
      const g = c.createLinearGradient(-100, 0, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.6, 'rgba(255,255,255,.28)');
      g.addColorStop(1, 'rgba(255,255,255,.95)');
      fill(c, 'M-100,0 C-50,-1 -20,-5 0,-5.4 L0,5.4 C-20,5 -50,1 -100,0Z', g);
    }),
    orb: at.add([-13, -13, 13, 13], 4, orb('rgba(255,96,32,.55)', '#ff7a2c')),
    bossOrb: at.add([-13, -13, 13, 13], 4, orb('rgba(255,40,84,.55)', '#ff3560')),
    dart: at.add([-15, -7, 15, 7], 4, (c) => {
      halo(c, 2, 0, 7, [0, 'rgba(255,60,70,.8)'], [1, 'rgba(255,60,70,0)']);
      fill(c, 'M-13,-1.4 C-6,-3.4 4,-3.8 14,0 C4,3.8 -6,3.4 -13,1.4Z', '#ff4a56');
      fill(c, 'M-9,-0.8 C-3,-2.2 5,-2.4 12,0 C5,2.4 -3,2.2 -9,0.8Z', '#fff1d8');
    }, { outline: 0.8, outlineColor: '#2a0b12' }),
    gem: at.add([-7, -9, 7, 9], 5, (c) => {
      fill(c, 'M0,-8 L5.6,-1.6 L0,8 L-5.6,-1.6Z', '#8fd63f');
      fill(c, 'M0,-8 L5.6,-1.6 L0,0 L-5.6,-1.6Z', '#d9ff8a');
      fill(c, 'M0,0 L5.6,-1.6 L0,8Z', '#5fa62c');
      fill(c, 'M0,-8 L-5.6,-1.6 L0,0Z', '#f4ffd0');
    }, { outline: 1.1, outlineColor: '#1c3516' }),
    // Pinpoint dùng cho cả viên rơi ra lẫn các tầng Cường độ dưới chân
    pinpoint: at.add([-9, -13, 9, 13], 5, crystal(['#4fb4dc', '#9cecff', '#e6fcff', '#c9f7ff', '#2f86b4']), { outline: 1.2, outlineColor: '#12445c' }),
    overload: at.add([-9, -13, 9, 13], 5, (c) => {
      crystal(['#e0992e', '#ffcf4a', '#fff3c4', '#ffe28a', '#a8641c'])(c);
      fill(c, 'M2.4,-8.4 L-4.4,1.2 L-0.6,1.2 L-2.2,8.6 L4.8,-1.8 L0.9,-1.8Z', '#5a2f10');
    }, { outline: 1.2, outlineColor: '#4a2408' }),
    empower: at.add([-9, -13, 9, 13], 5, (c) => {
      crystal(['#8a5be0', '#b58cff', '#efe4ff', '#d3bbff', '#5a34a8'])(c);
      line(c, 'M-3.8,-0.4 L0,-4.2 L3.8,-0.4 M-3.8,4.4 L0,0.6 L3.8,4.4', '#2c1458', 1.9);
    }, { outline: 1.2, outlineColor: '#2c1458' }),
    inspire: at.add([-9, -13, 9, 13], 5, (c) => {
      crystal(['#2fb58a', '#4fe8b6', '#e2fff4', '#b4ffe4', '#1c7a5e'])(c);
      fill(c, 'M0,-7.4 C0.7,-2.4 1.8,-1 5,0 C1.8,1 0.7,2.4 0,7.4 C-0.7,2.4 -1.8,1 -5,0 C-1.8,-1 -0.7,-2.4 0,-7.4Z', '#0b3a2c');
    }, { outline: 1.2, outlineColor: '#0b3a2c' }),
    spellblade: at.add([-9, -13, 9, 13], 5, (c) => {
      crystal(['#3f68d8', '#6c95ff', '#e0e9ff', '#b9ccff', '#2a459c'])(c);
      fill(c, 'M0,-8.6 L1.9,2.4 L-1.9,2.4Z M-3.8,2.4 L3.8,2.4 L3.2,4.2 L-3.2,4.2Z M-0.9,4.2 L0.9,4.2 L0.9,7.6 L-0.9,7.6Z', '#0f1c4a');
    }, { outline: 1.2, outlineColor: '#0f1c4a' }),
    wisp: at.add([-7, -11, 7, 9], 5, (c) => {
      fill(c, 'M0.6,-10 C1.6,-5.6 5.6,-3 5.4,1.8 C5.2,5.6 2.6,7.6 0,7.6 C-2.6,7.6 -5.2,5.6 -5.4,1.8 C-5.6,-2 -1.4,-4.4 0.6,-10Z', '#4fe8b6');
      fill(c, 'M0.3,-4.4 C1,-1.8 3.2,-0.4 3,2.2 C2.8,4.6 1.4,5.6 0,5.6 C-1.4,5.6 -2.8,4.6 -3,2.2 C-3.2,0 -0.8,-1.2 0.3,-4.4Z', '#e2fff4');
    }, { outline: 1.2, outlineColor: '#0b3a2c' }),
    bolt: at.add([-7, -11, 7, 11], 5, (c) => {
      fill(c, 'M2.6,-10 L-5.4,1.6 L-0.8,1.6 L-2.8,10 L5.6,-2.2 L1,-2.2Z', '#ffcf4a');
      line(c, 'M1.2,-7 L-3.2,0.2 L0.8,0.2 L-0.6,5.4', '#fff6d2', 1.2);
    }, { outline: 1.2, outlineColor: '#4a2408' }),
    puff: at.add([-16, -16, 16, 16], 2.5, (c) => {
      for (const [x, y, r] of [[-4, 2, 10], [5, 3, 9], [0, -4, 10]])
        halo(c, x, y, r + 2, [0, 'rgba(255,255,255,.55)'], [0.6, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']);
    }),
    chip: at.add([-6, -3, 6, 3], 4, (c) => {
      fill(c, 'M-5,-1.4 L1,-2.4 L5,0 L1.4,2 L-4.4,1.6Z', '#efe4ca');
      over(c, () => fill(c, 'M-6,0.2 L6,0.4 L6,3 L-6,3Z', '#b39a78'));
    }, { outline: 0.8 }),
    clod: at.add([-5, -5, 5, 5], 4, (c) => {
      fill(c, 'M-4,-1 L-1,-4 L3.4,-2.6 L4,1.6 L0.6,4 L-3.4,2.6Z', '#4d5a4c');
      over(c, () => fill(c, 'M-5,0.6 L5,1 L5,5 L-5,5Z', '#2c3833'));
    }, { outline: 0.8 }),
    flame: at.add([-9, -18, 9, 7], 4, (c) => {
      fill(c, 'M0,-17 C2,-10 8,-6 7,0 C6.4,4.6 3,6 0,6 C-3,6 -6.4,4.6 -7,0 C-7.6,-5 -3,-7 0,-17Z', '#ff6a2a');
      fill(c, 'M0.4,-10 C1.6,-6 4.6,-3.4 4,0.6 C3.4,3.6 1.6,4.4 0,4.4 C-1.6,4.4 -3.6,3.4 -4,0.6 C-4.4,-2.6 -1.6,-4 0.4,-10Z', '#ffc45a');
      fill(c, 'M0.2,-4 C0.8,-2 2.2,-0.6 2,1.2 C1.6,2.8 0.8,3.2 0,3.2 C-0.8,3.2 -1.8,2.6 -2,1.2 C-2.2,-0.4 -0.8,-1.4 0.2,-4Z', '#fff6d8');
    }),
    beam: at.add([-10, -120, 10, 0], 1.5, (c) => {
      const g = c.createLinearGradient(0, -120, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,.9)');
      fill(c, 'M-1.5,-120 L1.5,-120 L8,0 L-8,0Z', g);
    }),
    shadow: at.add([-20, -20, 20, 20], 2, (c) => halo(c, 0, 0, 20, [0, 'rgba(6,10,14,.62)'], [0.55, 'rgba(6,10,14,.42)'], [1, 'rgba(6,10,14,0)'])),
    warn: at.add([-50, -50, 50, 50], 3, (c) => {
      dot(c, 0, 0, 48, 48, 'rgba(255,255,255,.2)');
      c.strokeStyle = '#fff';
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(0, 0, 47, 0, Math.PI * 2);
      c.stroke();
    }),
    // Mặt băng bán kính 100, vẽ tròn rồi mới ép bẹp khi đặt xuống đất
    ice: at.add([-102, -102, 102, 102], 1.7, (c) => {
      const N = 26;
      const rim = Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2;
        const r = 100 - (i % 2) * 5 - ((i * 7) % 5) * 1.6;
        return [Math.cos(a) * r, Math.sin(a) * r];
      });
      const shape = (k: number) => `M${rim.map(([x, y]) => `${x * k},${y * k}`).join(' L')}Z`;
      const g = c.createRadialGradient(0, 0, 10, 0, 0, 100);
      g.addColorStop(0, 'rgba(120,205,228,.34)');
      g.addColorStop(0.7, 'rgba(124,214,238,.42)');
      g.addColorStop(1, 'rgba(178,240,255,.62)');
      fill(c, shape(1), g);
      line(c, shape(0.985), 'rgba(226,251,255,.85)', 2.4);
      line(c, shape(0.9), 'rgba(226,251,255,.2)', 1.6);
      for (let i = 0; i < 7; i++) {
        // Vết nứt toả từ tâm, gãy khúc và rẽ nhánh
        const a = (i / 7) * Math.PI * 2 + 0.3;
        const at = (r: number, off: number) => `${Math.cos(a + off) * r},${Math.sin(a + off) * r}`;
        line(c, `M${at(9, 0.5)} L${at(34, -0.12)} L${at(58, 0.1)} L${at(84, -0.05)}`, 'rgba(234,253,255,.6)', 1.5);
        line(c, `M${at(34, -0.12)} L${at(54, -0.36)} M${at(58, 0.1)} L${at(78, 0.3)}`, 'rgba(234,253,255,.4)', 1.1);
      }
      for (const [x, y, w] of [[-46, -38, 26], [22, -62, 20], [40, 26, 24], [-30, 52, 18]])
        line(c, `M${x},${y} l${w},${-w * 0.42} M${x + 7},${y + 5} l${w * 0.5},${-w * 0.21}`, 'rgba(255,255,255,.5)', 2.6);
    }),
    shard: at.add([-9, -44, 9, 3], 4, (c) => {
      fill(c, 'M-6.4,2 L-7.6,-22 L-1,-42 L6.6,-25 L6,2Z', '#8fdcf3');
      over(c, () => {
        fill(c, 'M-9,3 L-9,-22 L-1,-44 L-1.6,-20 L-2.4,3Z', '#d8f8ff');
        fill(c, 'M2.6,3 L2,-22 L-1,-44 L9,-25 L9,3Z', '#4fb3d6');
      });
      line(c, 'M-1,-40 L-1.6,-20 L-2.2,1', '#ffffff', 0.9);
    }, { outline: 1, outlineColor: '#12445c' }),
    // Bông tuyết rơi từ quái đang bị lạnh
    flake: at.add([-8, -8, 8, 8], 4, (c) => {
      const arm = (i: number) => {
        const a = (i / 6) * Math.PI * 2;
        const at = (r: number, off: number) => `${Math.cos(a + off) * r},${Math.sin(a + off) * r}`;
        return `M0,0 L${at(7, 0)} M${at(3.6, 0)} L${at(6, 0.45)} M${at(3.6, 0)} L${at(6, -0.45)}`;
      };
      line(c, Array.from({ length: 6 }, (_, i) => arm(i)).join(' '), '#fff', 1.3);
    }),
    // Khối băng trong suốt bọc quanh quái bị đóng băng, chân ở (0, 0)
    block: at.add([-31, -86, 31, 8], 3, (c) => {
      const body = 'M-21,5 L-27,-16 L-24,-46 L-14,-70 L1,-82 L16,-72 L25,-46 L28,-14 L21,5 L2,7Z';
      fill(c, body, ramp(c, -20, -80, 20, 6, 'rgba(222,249,255,.62)', 'rgba(140,218,242,.42)', 'rgba(92,178,214,.6)'));
      over(c, () => {
        fill(c, 'M-30,8 L-27,-16 L-24,-46 L-14,-70 L-9,-44 L-12,-14 L-9,8Z', 'rgba(240,253,255,.34)');
        fill(c, 'M30,8 L28,-14 L25,-46 L16,-72 L12,-42 L15,-12 L11,8Z', 'rgba(38,112,150,.3)');
        line(c, 'M-14,-70 L-9,-44 L-12,-14 L-9,7 M16,-72 L12,-42 L15,-12 L11,7 M-9,-44 L12,-42 M-12,-14 L15,-12', 'rgba(232,252,255,.5)', 1.2);
        line(c, 'M-19,-50 L-20,-30 M-5,-68 L2,-73 M19,-34 L20,-22', '#ffffff', 2.6);
      });
      line(c, body, '#12445c', 3.4);
      line(c, body, '#dcf8ff', 1.7);
    }),
    digits: [...'0123456789'].map((d) =>
      at.add([-8, -12, 8, 12], 3.4, (c) => {
        c.font = '800 21px "Be Vietnam Pro", system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#fff';
        c.fillText(d, 0, 0.8);
      }, { outline: 1.8 })),
  };
}

export interface PropArt {
  tomb: Sprite;
  cross: Sprite;
  broken: Sprite;
  tree: Sprite;
  pillar: Sprite;
  grass: Sprite[];
  bones: Sprite;
  crack: Sprite;
}

export function drawPropArt(at: Atlas): PropArt {
  const S = 2.6;
  const add = (box: [number, number, number, number], d: (c: Ctx) => void) => at.add(box, S, d, { outline: 1.7, outlineColor: '#0d1a1d' });
  const STONE = '#7d9490';
  const STONE_DARK = '#48605f';
  const STONE_LIGHT = '#b8cbc2';
  const moss = (c: Ctx, path: string) => fill(c, path, '#5f8a4c');

  const tomb = add([-20, -48, 22, 5], (c) => {
    fill(c, 'M-16,2 L-15.6,-30 C-15,-42 -7,-46 0,-46 C8,-46 15,-42 15.6,-30 L16,2Z', STONE);
    over(c, () => {
      fill(c, 'M-20,-48 L-8,-48 C-12,-36 -10,-12 -10,5 L-20,5Z', STONE_DARK);
      line(c, 'M0,-43.4 C7,-43.4 12.4,-39 13,-30', STONE_LIGHT, 2);
      line(c, 'M2,-34 L2,-20 M-3,-29.6 L7,-29.6', STONE_DARK, 2.6);
      line(c, 'M-4,-13 L9,-13 M-2,-8.4 L7,-8.4', STONE_DARK, 1.6);
      line(c, 'M15,-20 L9,-16 L11,-11 L7,-7', '#2f4445', 1.1);
    });
    moss(c, 'M-18,4 C-17,-4 -12,-3 -10,-6 C-7,-2 -3,-1 0,0 C5,-3 9,-1 12,-4 C15,-3 18,0 18,4Z');
    fill(c, 'M-18,4 C-10,1 8,1 18,4Z', '#3f6438');
  });
  const cross = add([-19, -58, 19, 5], (c) => {
    fill(c, 'M-4.6,2 L-4.4,-31 L-15,-31.4 L-15,-40 L-4.4,-40 L-4.4,-55 L4.6,-55 L4.8,-40 L15.4,-40 L15.2,-31.4 L4.8,-31 L5,2Z', STONE);
    over(c, () => {
      fill(c, 'M-5,-56 L-1.4,-56 L-1.4,3 L-5,3Z M-15,-34.6 L15.4,-34.6 L15.4,-31 L-15,-31Z', STONE_DARK);
      line(c, 'M2.8,-54 L3,-40 M5,-38.6 L14,-38.6', STONE_LIGHT, 1.4);
    });
    c.strokeStyle = STONE_DARK;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, -35.6, 9.4, 0, Math.PI * 2);
    c.stroke();
    moss(c, 'M-14,4 C-13,-3 -8,-5 -4,-3 C0,-7 5,-6 7,-3 C11,-4 13,0 14,4Z');
    fill(c, 'M-14,4 C-7,1 7,1 14,4Z', '#3f6438');
  });
  const broken = add([-21, -30, 22, 5], (c) => {
    fill(c, 'M-16,2 L-16,-17 L-10,-21 L-6,-17 L-1,-26 L5,-22 L8,-26 L14,-15 L16,2Z', STONE);
    over(c, () => {
      fill(c, 'M-20,-30 L-9,-30 L-9,5 L-20,5Z', STONE_DARK);
      line(c, 'M-1,-24 L5,-20 L8,-24 L13,-14', STONE_LIGHT, 1.6);
      line(c, 'M-4,-10 L9,-10', STONE_DARK, 2);
    });
    fill(c, 'M9,3 L11,-5 L19,-6 L21,1 L17,4Z', STONE_DARK);
    moss(c, 'M-19,4 C-18,-2 -12,-4 -8,-2 C-4,-5 0,-2 4,-3 C6,-1 7,1 8,4Z');
    fill(c, 'M-19,4 C-12,1 0,1 8,4Z', '#3f6438');
  });
  const tree = add([-50, -112, 52, 6], (c) => {
    const bark = '#4a4147';
    const limb = (d: string, w: number) => line(c, d, bark, w);
    fill(c, 'M-13,4 C-7,-4 -6,-20 -7,-36 C-7,-46 -4,-54 -2,-62 L7,-62 C6,-50 6,-40 7,-30 C8,-16 9,-4 16,4 L6,1 L1,5 L-4,1Z', bark);
    limb('M-3,-44 C-14,-56 -24,-58 -34,-72 C-37,-78 -44,-80 -47,-88', 5);
    limb('M-24,-61 C-28,-72 -24,-82 -28,-94', 3);
    limb('M3,-56 C0,-74 -6,-84 -4,-106', 6);
    limb('M-3,-86 C2,-94 8,-98 10,-108', 2.6);
    limb('M5,-46 C16,-56 26,-60 32,-74 C36,-82 44,-84 47,-94', 5);
    limb('M30,-70 C28,-82 32,-88 30,-98', 2.8);
    limb('M20,-58 C30,-60 38,-60 45,-66', 2.4);
    over(c, () => {
      fill(c, 'M-16,6 L-4,6 C-1,-10 -4,-30 -2,-60 L-14,-60Z', '#2d2830');
      line(c, 'M4,-58 C2,-74 -4,-84 -2.4,-104', '#76676e', 1.3);
      line(c, 'M6,-46 C17,-55 27,-59 33,-73', '#76676e', 1.3);
      line(c, 'M4,-34 C5,-20 6,-8 9,0', '#76676e', 1.4);
    });
    dot(c, 1, -30, 2.8, 4.4, '#1d191f');
  });
  const pillar = add([-24, -78, 24, 7], (c) => {
    fill(c, 'M-13,-4 L-12,-66 L-6,-73 L-1,-67 L5,-76 L12,-68 L13,-4Z', STONE);
    over(c, () => {
      fill(c, 'M-24,-78 L-5,-78 L-5,7 L-24,7Z', STONE_DARK);
      line(c, 'M-1.4,-64 L-1.4,-6 M4,-68 L4,-6 M9.4,-64 L9.6,-6', STONE_DARK, 1.6);
      line(c, 'M6.6,-68 L6.8,-6', STONE_LIGHT, 1.4);
      line(c, 'M-12,-40 L-4,-37 L2,-42 L13,-38', '#2f4445', 1.2);
    });
    fill(c, 'M-20,5 L-18,-7 L18,-7 L20,5Z', STONE);
    over(c, () => {
      fill(c, 'M-24,-1 L24,-1 L24,7 L-24,7Z', STONE_DARK);
      line(c, 'M-15,-5 L16,-5', STONE_LIGHT, 1.4);
    });
    moss(c, 'M-22,6 C-20,-1 -14,1 -11,-3 C-7,1 -3,2 1,6Z');
    line(c, 'M11,-60 C14,-50 8,-44 12,-34 C14,-28 9,-24 11,-16', '#5f8a4c', 2.4);
  });
  const blades = (seed: number, tones: string[]) => (c: Ctx) => {
    for (let i = 0; i < 9; i++) {
      const k = Math.sin(seed + i * 12.9898) * 43758.5453;
      const f = k - Math.floor(k);
      const x = -9 + i * 2.2;
      const h = 9 + f * 12;
      const lean = (i - 4) * 1.3 + (f - 0.5) * 5;
      fill(c, `M${x - 1.5},1 Q${x + lean * 0.2 - 0.6},${-h * 0.55} ${x + lean},${-h} Q${x + lean * 0.3 + 1.2},${-h * 0.5} ${x + 1.5},1Z`, tones[i % tones.length]);
    }
  };
  return {
    tomb,
    cross,
    broken,
    tree,
    pillar,
    grass: [
      at.add([-18, -24, 18, 2], S, blades(1.3, ['#5b8a50', '#7aa95c', '#456f49'])),
      at.add([-18, -24, 18, 2], S, blades(4.1, ['#4f7f56', '#93b565', '#3d6647'])),
      at.add([-18, -24, 18, 2], S, blades(8.7, ['#6b8d58', '#51805a', '#a3ad68'])),
    ],
    bones: add([-14, -8, 14, 5], (c) => {
      line(c, 'M-11,2 L8,-3', '#cbbd9f', 2.8);
      line(c, 'M-7,-4 L10,3', '#e2d6ba', 2.8);
      for (const [x, y] of [[-11, 1], [-11.6, 3], [8.6, -4], [8.8, -2], [-7.6, -5], [-8, -3], [10.6, 2], [10.4, 4]]) dot(c, x, y, 1.9, 1.9, '#e2d6ba');
    }),
    crack: at.add([-22, -12, 22, 12], S, (c) => {
      line(c, 'M-20,-4 L-11,-1 L-7,4 L2,1 L8,6 L19,3', 'rgba(9,18,20,.75)', 1.7);
      line(c, 'M-11,-1 L-7,-8 M2,1 L6,-7 L13,-9 M-7,4 L-10,10', 'rgba(9,18,20,.65)', 1.2);
    }),
  };
}
