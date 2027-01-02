import type { Mods } from './mods.ts';

// Các điểm nội tại cho increased Spell Damage, theo bảng của trang poewiki "Spell" chủ dự án gửi.
// Nguồn: cây nội tại trong file game 3.30.0.9.2 (repoe-fork.github.io/passive_skill_trees/Default.json), khớp từng dòng.
// Không có Mystic Talents: file game vẫn còn điểm này nhưng nó không nối với điểm nào trên cây.

export interface Passive {
  id: string;
  name: string;
  notable: boolean;
  /** PassiveSkillsHash của từng bản trên cây. Bật là lấy hết mọi bản. */
  nodes: number[];
  /** Chữ trên một điểm, như trong game. */
  text: string[];
  /** Những dòng chưa có tác dụng vì ở đây chưa có choáng, đỡ đòn hay tầm sáng. */
  idle?: string[];
  /** Phần cộng của một điểm. */
  mods: Partial<Mods>;
}

export const PASSIVES: Passive[] = [
  { id: 'mana', name: 'Mana and Spell Damage', notable: false, nodes: [43000], text: ['5% increased maximum Mana', '10% increased Spell Damage'], mods: { manaIncreased: 5, spellDamage: 10 } },
  { id: 'spell8', name: 'Spell Damage', notable: false, nodes: [11688, 45456, 56153], text: ['8% increased Spell Damage'], mods: { spellDamage: 8 } },
  { id: 'spell10', name: 'Spell Damage', notable: false, nodes: [17579, 21934, 36774], text: ['10% increased Spell Damage'], mods: { spellDamage: 10 } },
  { id: 'spell12', name: 'Spell Damage', notable: false, nodes: [33296], text: ['12% increased Spell Damage'], mods: { spellDamage: 12 } },
  { id: 'int', name: 'Spell Damage and Intelligence', notable: false, nodes: [47062], text: ['10% increased Spell Damage', '+5 to Intelligence'], mods: { spellDamage: 10, int: 5 } },
  { id: 'spell16', name: 'Spell Damage and Mana', notable: false, nodes: [57264], text: ['16% increased Spell Damage', '+16 to maximum Mana'], mods: { spellDamage: 16, mana: 16 } },
  { id: 'stun', name: 'Spell Damage and Stun Recovery', notable: false, nodes: [63558, 18239], text: ['10% increased Spell Damage'], idle: ['10% increased Stun and Block Recovery'], mods: { spellDamage: 10 } },
  { id: 'arcanist', name: "Arcanist's Dominion", notable: true, nodes: [11420], text: ['+20 to Intelligence', '5% increased Cast Speed', '20% increased Spell Damage'], mods: { int: 20, castSpeed: 5, spellDamage: 20 } },
  { id: 'divinity', name: 'Light of Divinity', notable: true, nodes: [54694], text: ['20% increased Spell Damage', '+10 to Strength and Intelligence', '30% increased Spell Critical Strike Chance'], idle: ['10% increased Light Radius'], mods: { spellDamage: 20, str: 10, int: 10, spellCrit: 30 } },
  { id: 'savant', name: 'Path of the Savant', notable: true, nodes: [37078], text: ['+20 to Intelligence', '+20 to maximum Mana', '16% increased Spell Damage'], mods: { int: 20, mana: 20, spellDamage: 16 } },
];
