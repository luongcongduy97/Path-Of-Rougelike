import { dot, fill, line, over, ramp, type Atlas, type Ctx, type Sprite } from './atlas.ts';

const SKIN = '#f6cfb4';
const SKIN_DARK = '#d08f7c';
const HAIR = '#cf2440';
const HAIR_DARK = '#7f1131';
const HAIR_LIGHT = '#ff6b72';
const SUIT = '#3b3146';
const SUIT_DARK = '#231b2c';
const SUIT_LIGHT = '#6b5a7a';
const GOLD = '#e9b95a';
const GOLD_DARK = '#99652c';
const STEEL = '#dcecf2';

export interface HeroArt {
  head: Sprite;
  eyes: Sprite;
  bangs: Sprite;
  torso: Sprite;
  skirt: Sprite;
  thigh: Sprite;
  shin: Sprite;
  arm: Sprite;
  claw: Sprite;
}

/** Các mảnh quay mặt sang phải. Tay chân neo ở khớp trên, duỗi thẳng xuống dưới. */
export function drawHeroArt(at: Atlas): HeroArt {
  const S = 6;
  const add = (box: [number, number, number, number], d: (c: Ctx) => void) => at.add(box, S, d, { outline: 1.5, split: true });

  const head = add([-17, -39, 18, 4], (c) => {
    // Cổ
    fill(c, 'M-3.5,-7 L3.5,-6 L3.5,3 L-3.5,3Z', SKIN_DARK);
    // Khối tóc sau đầu
    fill(c, 'M-15,-15 C-18,-31 -7,-38.5 3,-37.5 C14,-36.5 17.5,-28 15.5,-19 L8,-12 L-4,-6 C-10,-6 -14,-9 -15,-15Z', HAIR);
    over(c, () => {
      fill(c, 'M-18,-20 C-12,-9 -6,-8 2,-9 L2,0 L-20,0Z', HAIR_DARK);
    });
    // Mặt
    fill(c, 'M-7,-20 C-8,-9 -3,-3.6 4,-2.6 C6.5,-2.4 9,-4 11,-7 C13.2,-10.5 14.2,-14 13.8,-19 C13,-27 6,-29 0,-28 C-5,-27 -7,-24 -7,-20Z', SKIN);
    c.save();
    c.clip(new Path2D('M-7,-20 C-8,-9 -3,-3.6 4,-2.6 C6.5,-2.4 9,-4 11,-7 C13.2,-10.5 14.2,-14 13.8,-19 C13,-27 6,-29 0,-28 C-5,-27 -7,-24 -7,-20Z'));
    fill(c, 'M-9,-29 L15,-29 L15,-18.5 C10,-20.5 5,-19.5 1,-16.5 C-2,-13 -4,-9 -4,-3 L-9,-3Z', '#e3a68e');
    dot(c, 1.2, -8.6, 2.6, 1.4, '#f2a08f');
    c.restore();
    // Miệng, mũi
    line(c, 'M6.2,-6.3 Q7.8,-5.5 9.2,-6.5', '#a2464a', 0.8);
    line(c, 'M9.6,-10.3 L10.3,-9.7', '#c98270', 0.7);
  });

  const eyes = at.add([-7, -5, 8, 4], S, (c) => {
    for (const [x, w] of [[-3.2, 1], [4.1, 0.78]] as const) {
      c.save();
      c.translate(x, 0);
      c.scale(w, 1);
      dot(c, 0, 0, 2.5, 3.1, '#fff6ee');
      dot(c, 0.5, 0.2, 1.85, 2.7, '#1c7d7a');
      dot(c, 0.5, 1, 1.4, 1.6, '#5fe0c4');
      dot(c, 0.5, -0.1, 0.9, 1.4, '#0e1f26');
      dot(c, 1.1, -1.1, 0.7, 0.8, '#fff');
      line(c, 'M-3,-1.4 Q-0.6,-4.2 2.8,-2.6', '#2a1220', 1.15);
      line(c, 'M-3,-1.4 L-4,-2.4', '#2a1220', 0.8);
      c.restore();
    }
  });

  const bangs = add([-17, -40, 19, 5], (c) => {
    const shape =
      'M-14.5,-17 C-17.5,-32 -7,-39 3.5,-38 C14,-37 19,-28 16.6,-17.5 C15.6,-20.5 14,-23 12,-25 C12,-22 11,-19.5 9.4,-17.6 C9,-20.5 8,-23 6.4,-25 C5.6,-20.6 2.4,-17.6 -1.2,-16.6 C-0.4,-18.6 -0.2,-20 -0.6,-21.4 C-3.6,-18.4 -5,-14 -4.6,-8.6 C-4.4,-4.6 -3.4,-0.6 -4.4,3.6 C-7.8,2 -9.6,-2 -9.2,-7 C-11.6,-9 -13.8,-12 -14.5,-17Z';
    fill(c, shape, HAIR);
    over(c, () => {
      fill(c, 'M-16,-20 C-13,-10 -9,-10 -8,-6 L-9,5 L-3,5 C-4,-4 -7,-10 -8,-20Z', HAIR_DARK);
      line(c, 'M-10.5,-27 C-6,-35 5,-36 11,-31', HAIR_LIGHT, 2.3);
      line(c, 'M-5,-26 C-2,-29.5 3,-30.5 6,-29.5', '#e8445a', 1.6);
      line(c, 'M6.4,-25 C6.6,-29 4,-33 0,-35', HAIR_DARK, 0.7);
      line(c, 'M12,-25 C11.6,-30 8,-34 3,-36', HAIR_DARK, 0.7);
      line(c, 'M-0.6,-21.4 C0,-27 -2,-32 -6,-34', HAIR_DARK, 0.7);
    });
    // Trâm vàng giữ tóc đuôi ngựa
    fill(c, 'M-15.6,-30.5 L-9.4,-35 L-7.6,-32 L-13.6,-27.4Z', GOLD);
    line(c, 'M-14,-29 L-9,-32.7', '#fff0c0', 0.8);
  });

  const torso = add([-12, -28, 14, 4], (c) => {
    const body = 'M-6.4,3 C-6.8,-3 -5.4,-7 -7.6,-12 C-9.6,-18 -8.6,-23.6 -4.4,-25.4 L5,-26 C9.6,-24.6 11.2,-20.4 11,-16.6 C11,-12.4 7.4,-9.8 6.6,-6 C6.2,-3 6.8,0 7.2,3Z';
    fill(c, body, SUIT);
    over(c, () => {
      fill(c, 'M-12,-28 L-3,-28 C-6,-20 -3,-14 -3,-8 C-3,-4 -4,0 -2,4 L-12,4Z', SUIT_DARK);
      fill(c, 'M4,-27 C8,-25 10,-20 9.6,-17 C8,-14 4,-14.6 2,-17 C2,-21 2.6,-25 4,-27Z', SUIT_LIGHT);
      // Cổ yếm hở vai
      fill(c, 'M-3,-27 L6,-27 L3.4,-20.5 Z', SKIN);
      line(c, 'M-3.4,-27 L3.4,-20 L6.6,-27', GOLD, 1.3);
      line(c, 'M-7,-12.6 C-2,-10.6 5,-11 9.4,-13.2', GOLD, 1.2);
      for (const y of [-8.4, -5.2, -2]) line(c, `M1.4,${y} L5.2,${y - 1.4} M5,${y} L1.6,${y - 1.4}`, '#c5475c', 0.8);
    });
    // Thắt lưng
    fill(c, 'M-7.2,-0.4 L7.4,-1 L7.6,2.8 L-7,3.2Z', GOLD_DARK);
    fill(c, 'M-7.2,-0.4 L7.4,-1 L7.5,0.8 L-7.1,1.2Z', GOLD);
    dot(c, 4.6, 1, 2, 2, '#ff5a5a');
    dot(c, 4.1, 0.4, 0.7, 0.7, '#ffe1d0');
  });

  const skirt = add([-13, -3, 13, 16], (c) => {
    fill(c, 'M-7.4,-2 L7.6,-2 C9.6,3 11.6,7 11.6,11.4 L6.6,9 L4,13.6 L0,9.6 L-5,14 L-7,9.6 L-12,12.4 C-11.8,6 -9,3 -7.4,-2Z', SUIT);
    over(c, () => {
      fill(c, 'M-13,-3 L-4,-3 C-6,3 -6,9 -6,16 L-13,16Z', SUIT_DARK);
      fill(c, 'M3,-3 L8,-3 C9,2 11,6 12,11 L7.4,9 C7,4 5,1 3,-3Z', SUIT_LIGHT);
      line(c, 'M-12,12.4 L-7,9.6 L-5,14 L0,9.6 L4,13.6 L6.6,9 L11.6,11.4', GOLD, 1.8);
    });
  });

  const thigh = add([-7, -4, 7, 20], (c) => {
    fill(c, 'M-5.2,-2.5 C-6.4,5 -4.6,12 -3.7,18.4 L3.8,18.4 C4.8,12 5.6,5 5.2,-2.5Z', SKIN);
    over(c, () => {
      fill(c, 'M-7,-4 L-2,-4 C-3.4,5 -2,12 -1,20 L-7,20Z', SKIN_DARK);
      fill(c, 'M-7,7.5 L7,6 L7,20 L-7,20Z', SUIT);
      fill(c, 'M-7,7.5 L-1.8,7 L-1,20 L-7,20Z', SUIT_DARK);
      line(c, 'M-6,7.6 L6,6.4', GOLD, 1.5);
    });
  });

  const shin = add([-7, -4, 12, 21], (c) => {
    fill(c, 'M-3.9,-2.4 C-5.4,4 -3.6,9 -3,13.4 L-4,19.4 L10.4,19.4 C10.4,16.4 6.6,15.4 3.2,13.4 C4.2,9 4.6,4 3.9,-2.4Z', SUIT);
    over(c, () => {
      fill(c, 'M-7,-4 L-1,-4 C-2.6,5 -1.4,10 -1,14 L-1.4,21 L-7,21Z', SUIT_DARK);
      line(c, 'M2.6,2 C3,7 2.4,10 1.8,13', SUIT_LIGHT, 1.3);
      fill(c, 'M-6,17.8 L12,17.8 L12,21 L-6,21Z', GOLD_DARK);
      line(c, 'M-5,12.6 L4,12', GOLD, 1.3);
    });
    fill(c, 'M-3.2,-3 L4.6,-3 L5,1.6 L1.4,4.4 L-2.6,1.6Z', GOLD);
    line(c, 'M0.4,-2.4 L3.8,-2.4 L4,0.8', '#fff0c0', 0.8);
  });

  const arm = add([-6, -5, 6, 14], (c) => {
    fill(c, 'M-3.2,-2 C-3.8,4 -2.8,8 -2.4,12.6 L2.4,12.6 C3,8 3.5,4 3.2,-2Z', SKIN);
    over(c, () => fill(c, 'M-6,-4 L-1,-4 C-1.6,4 -1,8 -0.6,14 L-6,14Z', SKIN_DARK));
    fill(c, 'M-4.8,-0.6 C-5,-5.4 5,-5.4 4.9,-0.4 L4,3.4 L0,2 L-4,3.6Z', GOLD);
    over(c, () => fill(c, 'M-6,-5 L-1.4,-5 C-2.4,-1 -2,1 -2,4 L-6,4Z', GOLD_DARK));
    line(c, 'M0.6,-3.2 Q3,-3 3.5,-0.6', '#fff0c0', 0.9);
  });

  // Cẳng tay liền găng và ba lưỡi vuốt
  const claw = add([-8, -4, 11, 38], (c) => {
    for (const [x, tip, len] of [[-2.6, -4.2, 31], [0.4, 1, 36], [3.2, 6.4, 32]] as const) {
      const g = ramp(c, x - 1.6, 0, x + 1.8, 0, '#6e98ab', STEEL, '#ffffff');
      fill(c, `M${x - 1.5},12.5 C${x - 1.4},20 ${tip + 0.6},27 ${tip},${len} C${tip + 2.6},27 ${x + 2.4},19 ${x + 1.5},12.5Z`, g);
      line(c, `M${x + 0.2},15 C${x + 0.8},21 ${tip + 1},26 ${tip + 0.4},${len - 3}`, '#8fb4c4', 0.6);
    }
    fill(c, 'M-2.9,-2 C-4,3 -4.2,7 -4,11 L-4.6,14.4 L4.8,14.4 L4.2,11 C4.2,7 3.6,3 2.9,-2Z', SUIT);
    over(c, () => {
      fill(c, 'M-7,-4 L-0.8,-4 C-1.8,4 -1.6,8 -1.4,12.2 L-7,12.2Z', SUIT_DARK);
      line(c, 'M2,0 C2.8,4 2.8,7 2.6,10', SUIT_LIGHT, 1.1);
    });
    fill(c, 'M-4.8,10.6 L4.9,10.6 L5.2,14.6 L-5,14.6Z', GOLD);
    line(c, 'M-3.6,11.8 L4,11.8', '#fff0c0', 0.8);
    line(c, 'M-3.4,2.6 L3.4,2.2', GOLD, 1.2);
  });

  return { head, eyes, bangs, torso, skirt, thigh, shin, arm, claw };
}
