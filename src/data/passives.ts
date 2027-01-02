import type { Mods } from './mods.ts';

// Các điểm nội tại cho Spell Damage và chí mạng của phép, theo các bảng ở trang poewiki "Spell" chủ dự án gửi.
// Nguồn: cây nội tại trong file game 3.30.0.9.2 (repoe-fork.github.io/passive_skill_trees/Default.json), khớp từng dòng.
// Không có Mystic Talents: file game vẫn còn điểm này nhưng nó không nối với điểm nào trên cây.

export interface Passive {
  id: string;
  name: string;
  /** Nhóm trong bảng. Light of Divinity thuộc cả hai nhóm nhưng chỉ liệt kê một lần. */
  group: 'Spell Damage' | 'Spell Critical Strike';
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
  { id: 'mana', name: 'Mana and Spell Damage', group: 'Spell Damage', notable: false, nodes: [43000], text: ['5% increased maximum Mana', '10% increased Spell Damage'], mods: { manaIncreased: 5, spellDamage: 10 } },
  { id: 'spell8', name: 'Spell Damage', group: 'Spell Damage', notable: false, nodes: [11688, 45456, 56153], text: ['8% increased Spell Damage'], mods: { spellDamage: 8 } },
  { id: 'spell10', name: 'Spell Damage', group: 'Spell Damage', notable: false, nodes: [17579, 21934, 36774], text: ['10% increased Spell Damage'], mods: { spellDamage: 10 } },
  { id: 'spell12', name: 'Spell Damage', group: 'Spell Damage', notable: false, nodes: [33296], text: ['12% increased Spell Damage'], mods: { spellDamage: 12 } },
  { id: 'int', name: 'Spell Damage and Intelligence', group: 'Spell Damage', notable: false, nodes: [47062], text: ['10% increased Spell Damage', '+5 to Intelligence'], mods: { spellDamage: 10, int: 5 } },
  { id: 'spell16', name: 'Spell Damage and Mana', group: 'Spell Damage', notable: false, nodes: [57264], text: ['16% increased Spell Damage', '+16 to maximum Mana'], mods: { spellDamage: 16, mana: 16 } },
  { id: 'stun', name: 'Spell Damage and Stun Recovery', group: 'Spell Damage', notable: false, nodes: [63558, 18239], text: ['10% increased Spell Damage'], idle: ['10% increased Stun and Block Recovery'], mods: { spellDamage: 10 } },
  { id: 'arcanist', name: "Arcanist's Dominion", group: 'Spell Damage', notable: true, nodes: [11420], text: ['+20 to Intelligence', '5% increased Cast Speed', '20% increased Spell Damage'], mods: { int: 20, castSpeed: 5, spellDamage: 20 } },
  { id: 'divinity', name: 'Light of Divinity', group: 'Spell Damage', notable: true, nodes: [54694], text: ['20% increased Spell Damage', '+10 to Strength and Intelligence', '30% increased Spell Critical Strike Chance'], idle: ['10% increased Light Radius'], mods: { spellDamage: 20, str: 10, int: 10, spellCrit: 30 } },
  { id: 'savant', name: 'Path of the Savant', group: 'Spell Damage', notable: true, nodes: [37078], text: ['+20 to Intelligence', '+20 to maximum Mana', '16% increased Spell Damage'], mods: { int: 20, mana: 20, spellDamage: 16 } },
  { id: 'castcrit', name: 'Cast Speed and Spell Critical Strike Chance', group: 'Spell Critical Strike', notable: false, nodes: [12189, 5875], text: ['3% increased Cast Speed', '10% increased Spell Critical Strike Chance'], mods: { castSpeed: 3, spellCrit: 10 } },
  { id: 'crit20', name: 'Spell Critical Strike Chance', group: 'Spell Critical Strike', notable: false, nodes: [1346, 44723, 60405, 63398], text: ['20% increased Spell Critical Strike Chance'], mods: { spellCrit: 20 } },
  { id: 'crit25', name: 'Spell Critical Strike Chance', group: 'Spell Critical Strike', notable: false, nodes: [16790, 25757], text: ['25% increased Spell Critical Strike Chance'], mods: { spellCrit: 25 } },
  { id: 'multiplier', name: 'Spell Critical Strike Multiplier', group: 'Spell Critical Strike', notable: false, nodes: [36452, 47507, 49929], text: ['+10% to Critical Strike Multiplier for Spell Damage'], mods: { spellCritMultiplier: 10 } },
  { id: 'annihilation', name: 'Annihilation', group: 'Spell Critical Strike', notable: true, nodes: [53493], text: ['+15% to Critical Strike Multiplier for Spell Damage', '50% increased Spell Critical Strike Chance'], mods: { spellCritMultiplier: 15, spellCrit: 50 } },
  { id: 'potency', name: 'Arcane Potency', group: 'Spell Critical Strike', notable: true, nodes: [46842], text: ['+30% to Critical Strike Multiplier for Spell Damage', '30% increased Spell Critical Strike Chance'], mods: { spellCritMultiplier: 30, spellCrit: 30 } },
  { id: 'doom', name: 'Doom Cast', group: 'Spell Critical Strike', notable: true, nodes: [61981], text: ['60% increased Spell Critical Strike Chance', '+15% to Critical Strike Multiplier for Spell Damage'], mods: { spellCrit: 60, spellCritMultiplier: 15 } },
  { id: 'nimbleness', name: 'Nimbleness', group: 'Spell Critical Strike', notable: true, nodes: [9788], text: ['8% increased Cast Speed', '+15% to Critical Strike Multiplier for Spell Damage'], mods: { castSpeed: 8, spellCritMultiplier: 15 } },
];
