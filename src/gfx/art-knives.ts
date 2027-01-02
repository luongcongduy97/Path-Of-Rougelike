import type { SkinId } from '../data/skins.ts';
import { dot, fill, line, over, ramp, type Atlas, type Ctx, type Sprite } from './atlas.ts';

export type Rgb = [number, number, number];

/** Hình và màu của một skin Ethereal Knives. Vẽ phỏng theo ảnh trong game và ảnh cửa hàng chủ dự án đưa. */
export interface KnifeLook {
  sprite: Sprite;
  size: number;
  /** Vòng quay, radian mỗi giây. 0 là mũi dao luôn chĩa theo hướng bay; khác 0 là đĩa xoay nằm ngang. */
  spin: number;
  /** Vệt kéo sau dao. `dark` là vệt tối màu đặc, không phát sáng. `reach` là phần quãng đường đã bay mà vệt phủ tới. */
  trail: { color: Rgb; alpha: number; width: number; reach: number; dark?: boolean };
  /** Quầng sáng quanh dao và hắt xuống đất. */
  halo: { color: Rgb; alpha: number; size: number };
  /** Tia văng khi trúng đích. */
  spark: Rgb;
  /** Loé sáng và vệt vuốt lúc phóng. */
  cast: Rgb;
  /** Cỡ của chớp sáng lúc phóng. */
  flash: number;
}

/** Mọi hình đều chĩa sang phải, tâm ở (0, 0). */
export function drawKnifeArt(at: Atlas): Record<SkinId, KnifeLook> {
  const standard = at.add([-23, -5, 25, 5], 6, (c) => {
    // Chuôi vuông đen, cán bạc mảnh, lưỡi lá đen: một cạnh trắng, một cạnh vàng lục
    line(c, 'M-17,0 L3,0', '#0e1517', 2.6);
    line(c, 'M-17,-0.2 L3,-0.2', '#cfe3da', 1.3);
    fill(c, 'M-22,-2 L-15.6,-2 L-15.6,2 L-22,2Z', '#0e1517');
    line(c, 'M-20.6,-0.8 L-17,-0.8', '#8fa6a0', 0.7);
    fill(c, 'M0,0 C5,-3.8 13,-4 24,0 C14,3.6 6,3.6 0,0Z', '#141d21');
    line(c, 'M1,-0.6 C6,-3.5 13,-3.6 22,-0.5', '#e4eef2', 0.8);
    line(c, 'M1,0.7 C6,3.1 14,3 23,0.3', '#cdf23e', 1.2);
  }, { outline: 0.5, outlineColor: '#0a1012' });

  const ebony = at.add([-23, -7, 25, 7], 6, (c) => {
    // Phi đao kiểu kunai: vòng ở chuôi, cán quấn dây, lưỡi thoi đen mép bạc
    c.strokeStyle = '#5b636e';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(-18.6, 0, 2.9, 0, Math.PI * 2);
    c.stroke();
    fill(c, 'M-15.6,-1.5 L0,-1.3 L0,1.3 L-15.6,1.5Z', '#14161a');
    for (let x = -14.6; x < -0.6; x += 2) line(c, `M${x},-1.2 L${x + 1.1},1.2`, '#8b94a1', 0.7);
    fill(c, 'M-1,0 L5.4,-5.4 L24,0 L5.4,5.4Z', '#0b0d10');
    fill(c, 'M-1,0 L5.4,-5.4 L24,0Z', '#1d2127');
    line(c, 'M5.4,-5.2 L23.4,-0.1 L5.4,5.2', '#eef3fa', 0.9);
    line(c, 'M3,0 L17,0', '#a7b1bf', 0.8);
  }, { outline: 0.6, outlineColor: '#4a525d' });

  const illusionist = at.add([-23, -7, 26, 7], 6, (c) => {
    // Lưỡi pha lê ngả xanh tím, cán là dây vàng xoắn số tám, đuôi có mảnh pha lê nhỏ
    fill(c, 'M-22,0 L-17.4,-3.2 L-12,0 L-17.4,3.2Z', ramp(c, -22, -3, -12, 3, '#63d8e6', '#8f6df0', '#b9a4ff'));
    for (const color of ['#7a5524', '#e3b968'])
      line(c, 'M-13,0 C-9,-5.4 -4.6,-5 -3.4,0 C-2.6,2.8 -0.6,3 1.6,1.2 M-13,0 C-9,5.4 -4.6,5 -3.4,0 C-2.6,-2.8 -0.6,-3 1.6,-1.2', color, color === '#e3b968' ? 1.3 : 2.3);
    fill(c, 'M0,0 L4,-5.6 L11,-4 L25,0 L10.6,4.6 L3.4,5Z', '#6f86ea');
    over(c, () => {
      fill(c, 'M0,0 L4,-5.6 L8,-0.6Z', '#b69cff');
      fill(c, 'M4,-5.6 L11,-4 L8,-0.6Z', '#86e9ee');
      fill(c, 'M11,-4 L25,0 L8,-0.6Z', '#cfe9ff');
      fill(c, 'M8,-0.6 L25,0 L10.6,4.6Z', '#57b7e0');
      fill(c, 'M3.4,5 L8,-0.6 L10.6,4.6Z', '#8a63e4');
      line(c, 'M4,-5.6 L8,-0.6 L3.4,5 M8,-0.6 L25,0', 'rgba(255,255,255,.75)', 0.5);
    });
  }, { outline: 0.7, outlineColor: '#1c2460' });

  const sawblade = at.add([-16, -16, 16, 16], 6, (c) => {
    const TEETH = 20;
    const ring = (r: number, color: string, width: number) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    };
    for (let i = 0; i < TEETH; i++) {
      c.save();
      c.rotate((i / TEETH) * Math.PI * 2);
      fill(c, 'M10.8,-1.7 L14.8,-1.2 L14.8,1.2 L10.8,1.7Z', ramp(c, 10.8, 0, 14.8, 0, '#d8330c', '#ff8a1e', '#ffd257'));
      c.restore();
    }
    dot(c, 0, 0, 7.4, 7.4, 'rgba(14,9,8,.82)');
    ring(11, '#ff5a14', 1.6);
    ring(8.9, '#1a1210', 3.6);
    ring(9.6, '#5a4038', 0.7);
    ring(7.3, '#8d5f4a', 0.7);
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i / 6) * Math.PI * 2);
      line(c, 'M7.6,0 L10,0', '#a06a50', 0.8);
      c.restore();
    }
  });

  const stars = at.add([-17, -17, 17, 17], 6, (c) => {
    // Bốn lưỡi cong như chong chóng, đen, mép vàng nhạt
    const blade = (draw: (c: Ctx) => void) => {
      for (let i = 0; i < 4; i++) {
        c.save();
        c.rotate((i / 4) * Math.PI * 2);
        draw(c);
        c.restore();
      }
    };
    blade(() => fill(c, 'M-1.6,-1 C-4.8,-5.4 -4.4,-11 2.6,-16 C1.6,-10.6 3.8,-6 1.6,-1Z', '#131a12'));
    blade(() => line(c, 'M-1.8,-2 C-4.6,-6 -3.8,-11 2.2,-15.4', '#f0e2a0', 0.9));
    dot(c, 0, 0, 2.6, 2.6, '#131a12');
    dot(c, 0, 0, 1.2, 1.2, '#7dff6a');
  }, { outline: 0.5, outlineColor: '#0a120a' });

  return {
    standard: {
      sprite: standard, size: 0.62, spin: 0,
      trail: { color: [0.16, 0.95, 0.52], alpha: 1, width: 0.36, reach: 0.85 },
      halo: { color: [0.16, 0.7, 0.42], alpha: 0.35, size: 0.6 },
      spark: [0.5, 1, 0.66], cast: [0.3, 0.85, 0.72], flash: 1.3,
    },
    ebony: {
      sprite: ebony, size: 0.62, spin: 0,
      trail: { color: [0.02, 0.02, 0.03], alpha: 0.85, width: 0.5, reach: 0.85, dark: true },
      halo: { color: [0.5, 0.55, 0.62], alpha: 0.22, size: 0.5 },
      spark: [0.86, 0.9, 1], cast: [0.6, 0.65, 0.74], flash: 0.9,
    },
    illusionist: {
      sprite: illusionist, size: 0.64, spin: 0,
      trail: { color: [0.14, 0.85, 0.8], alpha: 0.5, width: 0.66, reach: 0.85 },
      halo: { color: [0.36, 0.5, 1], alpha: 0.5, size: 0.75 },
      spark: [0.66, 0.78, 1], cast: [0.5, 0.75, 1], flash: 2.6,
    },
    sawblade: {
      sprite: sawblade, size: 0.72, spin: 24,
      trail: { color: [1, 0.33, 0.07], alpha: 0.75, width: 1, reach: 0.6 },
      halo: { color: [1, 0.36, 0.08], alpha: 0.5, size: 0.85 },
      spark: [1, 0.72, 0.3], cast: [1, 0.5, 0.16], flash: 1.3,
    },
    stars: {
      sprite: stars, size: 0.66, spin: 22,
      trail: { color: [0.14, 0.9, 0.55], alpha: 0.85, width: 0.24, reach: 0.9 },
      halo: { color: [0.2, 1, 0.2], alpha: 0.6, size: 0.85 },
      spark: [0.6, 1, 0.45], cast: [0.3, 0.95, 0.45], flash: 1.3,
    },
  };
}
