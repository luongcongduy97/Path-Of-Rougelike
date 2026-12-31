import { dot, fill, line, over, ramp, type Atlas, type Ctx, type Sprite } from './atlas.ts';

const BONE = '#efe4ca';
const BONE_DARK = '#b39a78';
const BONE_LIGHT = '#fffaea';
const DEEP = '#2a1a22';

export interface BoneArt {
  skull: Sprite;
  jaw: Sprite;
  ribs: Sprite;
  pelvis: Sprite;
  upperArm: Sprite;
  foreArm: Sprite;
  thigh: Sprite;
  shin: Sprite;
  weapon: Sprite;
  /** Phần phủ thêm lên hộp sọ và tay trái, tuỳ loại quái. */
  hat?: Sprite;
  offhand?: Sprite;
  cloth: Sprite;
}

/** Xương dài hai đầu khớp, duỗi từ (0,0) xuống (0,len). */
function bone(c: Ctx, len: number, w: number): void {
  const k = w * 0.62;
  fill(c, `M${-w * 0.42},0 C${-w * 0.2},${len * 0.3} ${-w * 0.2},${len * 0.7} ${-w * 0.4},${len} L${w * 0.4},${len} C${w * 0.24},${len * 0.7} ${w * 0.24},${len * 0.3} ${w * 0.42},0Z`, BONE);
  for (const y of [0, len]) for (const s of [-1, 1]) dot(c, s * w * 0.42, y, k, k * 0.95, BONE);
  over(c, () => {
    fill(c, `M${-w * 2},${-w} L${-w * 0.12},${-w} L${-w * 0.02},${len + w} L${-w * 2},${len + w}Z`, BONE_DARK);
    line(c, `M${w * 0.3},0 L${w * 0.2},${len}`, BONE_LIGHT, w * 0.18);
  });
}

function skullShape(c: Ctx, king: boolean): void {
  const cranium = 'M-9.4,-12 C-11,-23 -3.4,-27.4 3,-27 C10.6,-26.6 14,-20 13.4,-13.4 C13.4,-10.6 12.4,-9 12.2,-6.6 L9.4,-3 L2,-3.4 C0,-5 -2,-5.6 -4,-6 C-8,-7 -9.2,-9 -9.4,-12Z';
  fill(c, cranium, BONE);
  over(c, () => {
    fill(c, 'M-12,-28 L-5,-28 C-9,-20 -7,-12 1,-8 L1,0 L-12,0Z', BONE_DARK);
    line(c, 'M0,-24.6 C5,-25.6 9.6,-23 11,-18.6', BONE_LIGHT, 2);
    // Gò má
    line(c, 'M-1,-8 C3,-7 6,-7.4 8,-8.4', BONE_DARK, 1.1);
  });
  // Hốc mắt, mũi, răng
  fill(c, 'M0.2,-13 C0,-16.6 6.2,-17 6.4,-13.4 C6.4,-10 4.4,-9 2.8,-9.2 C1,-9.4 0.3,-11 0.2,-13Z', DEEP);
  fill(c, 'M8.6,-13.4 C8.8,-16.4 12.6,-16.4 12.6,-13.4 C12.6,-10.6 11.4,-9.6 10.2,-9.8 C9,-10 8.5,-11.4 8.6,-13.4Z', DEEP);
  fill(c, 'M7,-10 L8.7,-7.4 L6.2,-7.2Z', DEEP);
  line(c, 'M3,-5.6 L11.6,-5.8', DEEP, 0.7);
  for (let x = 3.8; x < 11.6; x += 1.7) line(c, `M${x},-5.8 L${x - 0.1},-3.2`, DEEP, 0.55);
  line(c, 'M-4,-25 L-2,-21.4 L-4.2,-19 L-2.2,-16.6', DEEP, king ? 0.9 : 0.7);
  if (king) line(c, 'M9,-26 L7.6,-22.6 L9.6,-20 L8.8,-18', DEEP, 0.8);
}

function ribShape(c: Ctx): void {
  // Khoang ngực tối phía trong
  fill(c, 'M-7,-22 C-9.6,-15 -8,-9 -3,-7 L6,-7.6 C10,-10 10.4,-17 7.6,-22Z', DEEP);
  // Cột sống
  for (let i = 0; i < 8; i++) {
    const y = -1.4 - i * 3.3;
    fill(c, `M${-3.4 + i * 0.16},${y} h5 v-2.5 h-5Z`, i % 2 ? BONE : BONE_DARK);
  }
  // Xương sườn
  for (let i = 0; i < 4; i++) {
    const y = -21.2 + i * 3.9;
    const w = [9, 10.4, 10, 7.8][i];
    line(c, `M-2,${y} C${-w * 1.15},${y - 0.4} ${-w},${y + 4.4} -3,${y + 4}`, BONE_DARK, 2);
    line(c, `M-1,${y} C${w * 1.25},${y - 1} ${w * 1.05},${y + 4.6} 2,${y + 4}`, BONE, 2.3);
    line(c, `M2,${y - 0.6} C${w * 0.9},${y - 1} ${w},${y + 1} ${w * 0.86},${y + 1.8}`, BONE_LIGHT, 0.8);
  }
  // Xương đòn
  line(c, 'M-7.6,-22.6 Q0,-25 8.6,-22.4', BONE, 2.6);
  line(c, 'M0,-24 Q5,-24.4 8.4,-22.8', BONE_LIGHT, 0.8);
}

function rags(c: Ctx, color: string, dark: string): void {
  fill(c, 'M-8,-2 L8,-2.4 C9,3 10,7 9,13 L6,9.6 L3.6,15.4 L0.6,10.4 L-3.6,14.6 L-5.4,9.6 L-9.4,12 C-10,7 -9,2 -8,-2Z', color);
  over(c, () => {
    fill(c, 'M-11,-3 L-2,-3 C-4,4 -3,10 -4,16 L-11,16Z', dark);
    line(c, 'M4,0 C5,5 5,8 4.6,12', 'rgba(255,255,255,.18)', 1.2);
  });
}

function common(at: Atlas, S: number, king: boolean, color: string, dark: string) {
  const add = (box: [number, number, number, number], d: (c: Ctx) => void) => at.add(box, S, d, { outline: king ? 1.1 : 1.6 });
  return {
    skull: add([-12, -29, 15, -2], (c) => skullShape(c, king)),
    jaw: add([-3, -3, 13, 7], (c) => {
      fill(c, 'M-1.8,-2 L1,-0.4 L11.4,-0.8 C12,2.4 11,4.8 8.8,5.4 L2.6,5 C0,3.4 -1.6,1 -1.8,-2Z', BONE);
      over(c, () => fill(c, 'M-3,-3 L1,-3 C2,1 4,3.6 12,3.4 L12,7 L-3,7Z', BONE_DARK));
      for (let x = 3; x < 11; x += 1.8) line(c, `M${x},-0.6 L${x},1.6`, DEEP, 0.55);
    }),
    ribs: add([-12, -26, 13, 1], ribShape),
    pelvis: add([-9, -4, 9, 8], (c) => {
      fill(c, 'M-7.6,-2.6 C-3,-1 3,-1 7.6,-3 C8.6,1 6.4,4.6 3.4,5.4 L0,3 L-3.6,5.4 C-6.6,4.6 -8.6,1 -7.6,-2.6Z', BONE);
      over(c, () => fill(c, 'M-9,-4 L-2,-4 L-3,8 L-9,8Z', BONE_DARK));
      dot(c, -3, 1.4, 1.2, 1.4, DEEP);
      dot(c, 3.4, 1.4, 1.2, 1.4, DEEP);
    }),
    cloth: add([-11, -3, 11, 16], (c) => rags(c, color, dark)),
    upperArm: add([-4, -3, 4, 16], (c) => bone(c, 13, 3.3)),
    foreArm: add([-5, -3, 6, 21], (c) => {
      bone(c, 12.6, 2.9);
      fill(c, 'M-2.4,13 L2.6,13 L3.6,16.6 L1.8,19.6 L-1.6,19.4 L-3,16.4Z', BONE);
      for (const x of [-1.4, 0.4, 2]) line(c, `M${x},15.4 L${x + 0.3},19.6`, DEEP, 0.6);
    }),
    thigh: add([-4, -3, 4, 19], (c) => bone(c, 16, 3.7)),
    shin: add([-5, -3, 9, 20], (c) => {
      bone(c, 14.6, 3.2);
      fill(c, 'M-3,15 L2.4,14.6 C5,15.4 7.6,16.8 8,18.6 L-3.4,18.6Z', BONE);
      over(c, () => fill(c, 'M-5,17.4 L9,17.4 L9,20 L-5,20Z', BONE_DARK));
      line(c, 'M3.4,16.4 L4,18.6 M5.4,17 L6,18.6', DEEP, 0.5);
    }),
  };
}

export function drawBoneArt(at: Atlas): { walker: BoneArt; runner: BoneArt; guard: BoneArt; mage: BoneArt; boss: BoneArt; cape: Sprite; pauldron: Sprite } {
  const S = 4;
  const add = (box: [number, number, number, number], d: (c: Ctx) => void, s = S, o = 1.6) => at.add(box, s, d, { outline: o });
  const base = common(at, S, false, '#5f7f86', '#38545c');
  const redRag = add([-11, -3, 11, 16], (c) => rags(c, '#b8483c', '#74252a'));
  const ochreRag = add([-11, -3, 11, 16], (c) => rags(c, '#c08a3e', '#7c5226'));

  // Vũ khí neo ở chuôi, lưỡi hướng xuống (cùng chiều với tay)
  const sword = add([-6, -7, 6, 34], (c) => {
    fill(c, 'M-2.6,4 L2.8,4 L2.4,10 L3.4,12 L2.2,16 L2.6,27 L0.4,33 L-2,28 L-2.8,20 L-1.8,17 L-2.8,14Z', ramp(c, -3, 0, 3, 0, '#7b6a62', '#b9aa98', '#e4d9c4'));
    over(c, () => {
      dot(c, -1, 13, 1.6, 2, 'rgba(140,72,40,.7)');
      dot(c, 1.4, 22, 1.2, 2.4, 'rgba(140,72,40,.6)');
    });
    fill(c, 'M-5.4,2 L5.4,2 L5,4.8 L-5,4.8Z', '#6b4a34');
    fill(c, 'M-1.3,-5 L1.3,-5 L1.3,2.4 L-1.3,2.4Z', '#4a3026');
    dot(c, 0, -5, 1.9, 1.9, '#8a6844');
  });
  const mace = add([-7, -7, 7, 32], (c) => {
    fill(c, 'M-1.5,-5 L1.5,-5 L1.8,22 L-1.8,22Z', '#5a3d2c');
    line(c, 'M0.6,-3 L0.8,20', '#8d6748', 0.8);
    fill(c, 'M-4.6,20 L-6.4,23 L-4.8,25 L-6,28 L-2.4,28.6 L0,31.6 L2.4,28.6 L6,28 L4.8,25 L6.4,23 L4.6,20Z', '#8b929a');
    over(c, () => {
      fill(c, 'M-7,19 L-1,19 L-1.6,32 L-7,32Z', '#565c66');
      line(c, 'M2,21.4 L3.6,27', '#d3dbe0', 1.2);
    });
  });
  const staff = add([-7, -30, 7, 24], (c) => {
    fill(c, 'M-1.4,-14 L1.4,-14 L1.2,22 L-1.2,22Z', '#5c4034');
    line(c, 'M0.5,-12 L0.4,20', '#92705a', 0.8);
    line(c, 'M0,-14 C-7,-17 -6.4,-25 -2.4,-27', BONE, 2.4);
    line(c, 'M0,-14 C7,-17 6.4,-25 2.4,-27', BONE_DARK, 2.4);
  });
  const helmet = add([-13, -32, 16, -7], (c) => {
    fill(c, 'M-11,-9 C-13,-25 -4,-30 3,-29.6 C12,-29 15.6,-22 14.6,-14.6 L8,-16.4 L6.4,-9 L4,-16 L-2,-14.4 L-4,-8Z', '#8b929a');
    over(c, () => {
      fill(c, 'M-14,-32 L-5,-32 C-9,-22 -6,-14 -4,-7 L-14,-7Z', '#565c66');
      line(c, 'M1,-26.8 C7,-27.4 11,-24 12.4,-20', '#d9e1e6', 1.8);
      line(c, 'M-4,-8 L-2,-14.4 L4,-16 L6.4,-9 L8,-16.4 L14.6,-14.6', '#c08a3e', 1.5);
    });
    fill(c, 'M1.6,-29 L5,-29 L4.6,-31.6 L2.4,-31.6Z', '#c08a3e');
  });
  const shield = add([-11, -13, 11, 15], (c) => {
    fill(c, 'M-9.4,-11 Q0,-14.4 9.4,-11 C10,0 7,9 0,14 C-7,9 -10,0 -9.4,-11Z', '#7b3a34');
    over(c, () => {
      fill(c, 'M-11,-14 L0,-14 L0,15 L-11,15Z', '#54252a');
      line(c, 'M-9.4,-11 Q0,-14.4 9.4,-11 C10,0 7,9 0,14 C-7,9 -10,0 -9.4,-11Z', '#a0a7ad', 3.2);
      line(c, 'M0,-12 L0,13 M-8.6,-2 L8.6,-2', '#a0a7ad', 1.8);
    });
    dot(c, 0, -2, 3, 3, '#d0d7dc');
    dot(c, 0.6, -2.6, 1.3, 1.3, '#fff');
  });
  const hood = add([-17, -34, 17, 6], (c) => {
    fill(c, 'M-5,5 C-15,2 -17,-12 -14,-21 C-11,-31 0,-33.6 6,-31.6 C13,-29 16.4,-22 15.6,-17 C12,-22 6,-23.6 1,-21.4 C-3.6,-19 -4.6,-12 -3,-5 L1,3Z', '#b8483c');
    over(c, () => {
      fill(c, 'M-18,-20 C-13,-10 -8,-4 -4,6 L-18,6Z', '#74252a');
      line(c, 'M-6,-27 C0,-31.4 8,-30.4 12.6,-24', '#ea7a5c', 1.8);
      line(c, 'M15.6,-17 C12,-22 6,-23.6 1,-21.4 C-3.6,-19 -4.6,-12 -3,-5 L1,3', '#e2a24e', 1.4);
    });
  });

  const walker: BoneArt = { ...base, weapon: sword };
  const runner: BoneArt = { ...base, cloth: redRag, weapon: sword };
  const guard: BoneArt = { ...base, cloth: ochreRag, weapon: mace, hat: helmet, offhand: shield };
  const mage: BoneArt = { ...base, cloth: redRag, weapon: staff, hat: hood };

  // Boss: cùng bộ khung nhưng vẽ lại ở độ phân giải cao và thêm giáp trụ
  const B = 8;
  const boss: BoneArt = {
    ...common(at, B, true, '#8d2f3a', '#551a2a'),
    hat: add([-14, -41, 17, -18], (c) => {
      fill(c, 'M-11,-20 L-13,-33 L-7.4,-28 L-4.6,-38 L0.4,-29.4 L5.4,-40 L8.4,-29.4 L14,-36.4 L14.4,-20.6 C6,-24 -4,-24 -11,-20Z', '#e0a83e');
      over(c, () => {
        fill(c, 'M-14,-41 L-4,-41 L-5,-18 L-14,-18Z', '#99652c');
        line(c, 'M-11,-22 C-4,-26 6,-26 14.4,-22.6', '#8a5424', 1.4);
        line(c, 'M5.4,-38 L6.6,-29', '#fff0b8', 1.1);
        line(c, 'M12.8,-33.6 L12.8,-26', '#fff0b8', 0.9);
      });
      for (const [x, y] of [[-4.4, -26.4], [2.4, -27.4], [9.4, -26]]) {
        dot(c, x, y, 1.7, 2, '#d6283e');
        dot(c, x + 0.5, y - 0.7, 0.55, 0.7, '#ffd9d0');
      }
    }, B, 1.1),
    weapon: add([-11, -13, 11, 62], (c) => {
      fill(c, 'M-4.6,7 L4.8,7 L4.4,18 L6,21 L4.4,25 L4.8,48 L0.4,61 L-4,49 L-4.8,33 L-3.2,30 L-4.8,26Z', ramp(c, -5, 0, 5, 0, '#4c4552', '#8f8a94', '#dcd6d2'));
      over(c, () => {
        line(c, 'M0,8 L0.2,54', '#3b3340', 1.5);
        line(c, 'M0,12 L0.2,50', '#ff6a3c', 0.7);
        for (const y of [16, 27, 40]) dot(c, 2.4, y, 1.4, 2.4, 'rgba(120,40,30,.55)');
      });
      fill(c, 'M-10,2 C-6,5 6,5 10,2 L9.4,7.4 C5,9 -5,9 -9.4,7.4Z', '#c18a36');
      line(c, 'M-8,4 C-4,6 4,6 8,4', '#ffe0a0', 0.8);
      fill(c, 'M-1.7,-9 L1.7,-9 L1.7,3 L-1.7,3Z', '#3a2028');
      for (const y of [-7, -4, -1]) line(c, `M-1.7,${y} L1.7,${y + 1.4}`, '#7b4a3a', 0.7);
      dot(c, 0, -10, 2.6, 2.6, '#c18a36');
      dot(c, 0.4, -10.4, 1.1, 1.1, '#ff5a4a');
    }, B, 1.1),
  };
  const pauldron = add([-10, -9, 10, 9], (c) => {
    fill(c, 'M-8.6,3 C-9.6,-6 -3,-8.4 1,-8 C7,-7.4 9.4,-2 8.6,4 L5,2.4 L3.4,7 L0,3.4 L-3.6,7.4 L-5,3Z', '#6b6470');
    over(c, () => {
      fill(c, 'M-10,-9 L-2,-9 C-5,-3 -4,2 -4,9 L-10,9Z', '#3e3844');
      line(c, 'M-1,-6 C4,-6.4 7,-3 7,0', '#c9c4cc', 1.2);
      line(c, 'M-8.6,3 L-5,3 L-3.6,7.4 L0,3.4 L3.4,7 L5,2.4 L8.6,4', '#c18a36', 1.3);
    });
  }, B, 1.1);
  const cape = add([-7, -2, 7, 52], (c) => {
    fill(c, 'M-5,-1 L5,-1 C6.4,14 6.6,32 5.6,46 L3.4,42 L1.4,51 L-1,43 L-3.6,49 L-5.8,42 C-6.6,28 -6.4,12 -5,-1Z', '#8d2f3a');
    over(c, () => {
      fill(c, 'M-7,-2 L-1,-2 C-2.4,14 -2,34 -2.4,52 L-7,52Z', '#551a2a');
      line(c, 'M3,2 C4,16 4,30 3.4,40', '#b9474a', 1.2);
    });
  }, B, 1.1);

  return { walker, runner, guard, mage, boss, cape, pauldron };
}
