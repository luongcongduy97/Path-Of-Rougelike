import { dot, fill, halo, line, over, ramp, type Atlas, type Sprite } from './atlas.ts';

export interface FxArt {
  disc: Sprite;
  glow: Sprite;
  spark: Sprite;
  slash: Sprite;
  knife: Sprite;
  trail: Sprite;
  puff: Sprite;
  chip: Sprite;
  clod: Sprite;
  shadow: Sprite;
  bar: Sprite;
  digits: Sprite[];
}

export function drawFxArt(at: Atlas): FxArt {
  return {
    disc: at.add([-9, -9, 9, 9], 4, (c) => dot(c, 0, 0, 8, 8, '#fff')),
    glow: at.add([-32, -32, 32, 32], 2, (c) =>
      halo(c, 0, 0, 32, [0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,.62)'], [0.45, 'rgba(255,255,255,.2)'], [0.75, 'rgba(255,255,255,.045)'], [1, 'rgba(255,255,255,0)'])),
    spark: at.add([-17, -3, 17, 3], 4, (c) => fill(c, 'M-16,0 C-4,-0.8 4,-2.6 10,-2 C14,-1.4 16,0 16,0 C16,0 14,1.4 10,2 C4,2.6 -4,0.8 -16,0Z', '#fff')),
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
    shadow: at.add([-20, -20, 20, 20], 2, (c) => halo(c, 0, 0, 20, [0, 'rgba(6,10,14,.62)'], [0.55, 'rgba(6,10,14,.42)'], [1, 'rgba(6,10,14,0)'])),
    digits: [...'0123456789'].map((d) =>
      at.add([-8, -12, 8, 12], 3.4, (c) => {
        c.font = '800 21px "Alegreya Sans", system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#fff';
        c.fillText(d, 0, 0.8);
      }, { outline: 1.8 })),
    // Ô trắng 4 x 4 neo ở góc trên bên trái, để vẽ thanh máu nhỏ trên đầu quái
    bar: at.add([0, 0, 4, 4], 4, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 4, 4);
    }),
  };
}
