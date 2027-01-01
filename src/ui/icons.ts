import type { SupportId, UpgradeId } from '../config.ts';

const blade = (x: number, y: number, turn: number, size = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" stroke="#12445c" stroke-width="${1.3 / size}" stroke-linejoin="round">` +
  '<path d="M0-17 3.8 0 0 5-3.8 0z" fill="#c4f5ff"/><path d="M0-17V5L-3.8 0z" fill="#6fcbe6" stroke="none"/>' +
  '<path d="M-1.7 6h3.4v7.5h-3.4z" fill="#8a5a2c"/><path d="M-5.4 3.6h10.8l-1.2 3h-8.4z" fill="#e9b95a"/></g>';

const crystal = (x: number, y: number, turn: number, size = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" stroke="#12445c" stroke-width="${1.4 / size}" stroke-linejoin="round">` +
  '<path d="M0-16 6-6 5 11-5 11-6-6z" fill="#8fdcf3"/><path d="M0-16-6-6-5 11-1.4 11-1.6-5z" fill="#e2fbff" stroke="none"/>' +
  '<path d="M0-16 6-6 5 11 2.4 11 2-5z" fill="#4fb3d6" stroke="none"/><path d="M0-16 6-6 5 11-5 11-6-6z" fill="none"/></g>';

const ice = (x: number, y: number, rx: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.5}" fill="#3d93b3" stroke="#d6f6ff" stroke-width="1.8"/>`;

const svg = (body: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;

const bone = (x: number) =>
  `<circle cx="${x}" cy="24" r="8.5" fill="#efe4ca" stroke="#2a1a22" stroke-width="1.5"/><circle cx="${x - 2.6}" cy="22.5" r="2" fill="#2a1a22"/><circle cx="${x + 2.6}" cy="22.5" r="2" fill="#2a1a22"/>`;

const star = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 12 : 21;
  const a = (i / 16) * Math.PI * 2;
  return `${(24 + Math.cos(a) * r).toFixed(1)},${(24 + Math.sin(a) * r).toFixed(1)}`;
}).join(' ');

/** Ngọc hỗ trợ: Pinpoint là tinh thể giữa tâm ngắm, Overloaded Intensity là tinh thể vàng nứt vì tia sét,
 *  Empower là tinh thể tím có hai mũi tên đi lên, Inspiration là tinh thể ngọc lục giữa đôi cánh lông vũ,
 *  Spellblade là lưỡi kiếm trong lửa phép xanh lam. */
export const SUPPORT_ICONS: Record<SupportId, string> = {
  pinpoint: svg(
    '<circle cx="24" cy="24" r="17.5" fill="#12303c" stroke="#e9b95a" stroke-width="2.5"/>' +
      '<path d="M24 1v9M24 38v9M1 24h9M38 24h9" stroke="#e9b95a" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M24 9l9 9.5-1.8 11L24 39l-7.2-9.5-1.8-11z" fill="#4fb4dc" stroke="#12445c" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M24 9l3.6 11h-7.2zM20.4 20h7.2L24 39z" fill="#d6fbff"/><path d="M15 18.5l5.4 1.5L24 39l-7.2-9.5z" fill="#9cecff"/>',
  ),
  overload: svg(
    '<path d="M24 1l3.6 7.4 7.6-3.2-1 8.2 8.2 1-4.6 6.8L45 24l-7.2 2.8 4.6 6.8-8.2 1 1 8.2-7.6-3.2L24 47l-3.6-7.4-7.6 3.2 1-8.2-8.2-1 4.6-6.8L3 24l7.2-2.8-4.6-6.8 8.2-1-1-8.2 7.6 3.2z" fill="#3a2210" stroke="#e9b95a" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M24 9l9 9.5-1.8 11L24 39l-7.2-9.5-1.8-11z" fill="#e0992e" stroke="#4a2408" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M24 9l3.6 11h-7.2zM20.4 20h7.2L24 39z" fill="#fff3c4"/><path d="M15 18.5l5.4 1.5L24 39l-7.2-9.5z" fill="#ffcf4a"/>' +
      '<path d="M27 12.5l-7.6 12h4.2L21.4 35l8.4-13.4h-4.4z" fill="#5a2f10"/>',
  ),
  empower: svg(
    '<path d="M24 2l16 9.5v25L24 46 8 36.5v-25z" fill="#261442" stroke="#e9b95a" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M24 8l9.5 10-2 12L24 40l-7.5-10-2-12z" fill="#8a5be0" stroke="#2c1458" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M24 8l3.8 11.5h-7.6zM20.2 19.5h7.6L24 40z" fill="#efe4ff"/><path d="M14.5 18l5.7 1.5L24 40l-7.5-10z" fill="#b58cff"/>' +
      '<path d="M17.5 25l6.5-6.5 6.5 6.5M17.5 32.5l6.5-6.5 6.5 6.5" fill="none" stroke="#2c1458" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  inspire: svg(
    '<path d="M18 38C6 36 1 26 2 10c5 2 8 5 10 9-1-5 0-9 2-13 6 6 8 14 8 24zM30 38c12-2 17-12 16-28-5 2-8 5-10 9 1-5 0-9-2-13-6 6-8 14-8 24z" fill="#0f3a30" stroke="#e9b95a" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M24 8l9.5 10-2 12L24 42l-7.5-12-2-12z" fill="#2fb58a" stroke="#0b3a2c" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M24 8l3.8 11.5h-7.6zM20.2 19.5h7.6L24 42z" fill="#e2fff4"/><path d="M14.5 18l5.7 1.5L24 42l-7.5-12z" fill="#4fe8b6"/>' +
      '<path d="M24 15c.9 6 2.4 7.8 7 9-4.6 1.2-6.1 3-7 9-.9-6-2.4-7.8-7-9 4.6-1.2 6.1-3 7-9z" fill="#0b3a2c"/>',
  ),
  spellblade: svg(
    '<path d="M24 1c3 7 15 11 15 25 0 11-7 20-15 20S9 37 9 26c0-6 3-9 5-13 1 4 3 5 4 6 1-7 3-12 6-18z" fill="#1c2f78" stroke="#e9b95a" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M24 12c2 5 9 8 9 17 0 8-4 13-9 13s-9-5-9-12c0-4 2-6 3-8 1 2 2 3 3 3 0-5 1-9 3-13z" fill="#6c95ff"/>' +
      '<path d="M24 6l4 6v19h-8V12z" fill="#e0e9ff" stroke="#0f1c4a" stroke-width="1.5" stroke-linejoin="round"/><path d="M24 6v25h-4V12z" fill="#b9ccff"/>' +
      '<path d="M15.5 31h17l-1.5 4h-14z" fill="#e9b95a" stroke="#0f1c4a" stroke-width="1.3" stroke-linejoin="round"/><path d="M22 35h4v8h-4z" fill="#8a5a2c" stroke="#0f1c4a" stroke-width="1.3"/>',
  ),
};

/** Trạng thái lạnh: bông tuyết. */
export const CHILL_ICON = svg(
  `<g stroke-linecap="round" fill="none"><g stroke="#12445c" stroke-width="6.5">${'@'}</g><g stroke="#c4f5ff" stroke-width="3">${'@'}</g></g>`.replaceAll(
    '@',
    Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${i * 60} 24 24)" d="M24 24V5M24 12l-5-5M24 12l5-5"/>`).join(''),
  ),
);

/** Trạng thái đóng băng: đầu lâu nằm trong khối băng. */
export const FREEZE_ICON = svg(
  `<g transform="translate(0 3)">${bone(24)}</g>` +
    '<path d="M11 43 6 26 10 11 24 4 38 11 42 26 37 43z" fill="#8fdcf3" fill-opacity=".5" stroke="#12445c" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M11 43 6 26 10 11 24 4 38 11 42 26 37 43z" fill="none" stroke="#dcf8ff" stroke-width="2" stroke-linejoin="round"/><path d="M12 15v9M19 9l6-2" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
);

export const ICONS: Record<UpgradeId, string> = {
  ethereal: svg(
    '<path d="M7 30A19 19 0 0 1 41 30" fill="none" stroke="#e9b95a" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 5"/>' +
      [-56, 56, -28, 28, 0].map((a) => blade(24 + Math.sin((a * Math.PI) / 180) * 19, 40 - Math.cos((a * Math.PI) / 180) * 19, a, a ? 0.78 : 0.98)).join(''),
  ),
  damage: svg(`<polygon points="${star}" fill="#d2293f" stroke="#4d0d1b" stroke-width="1.5" stroke-linejoin="round"/>${blade(23, 26, 32, 1.05)}`),
  crit: svg(`<path d="M24 1l5 18 18 5-18 5-5 18-5-18-18-5 18-5z" fill="#ffcf4a" stroke="#6b4312" stroke-width="1.5" stroke-linejoin="round"/>${blade(17, 27, 42, 0.95)}${blade(31, 27, -42, 0.95)}`),
  haste: svg(`<path d="M41 24a17 17 0 1 1-6-13" fill="none" stroke="#e9b95a" stroke-width="3.5" stroke-linecap="round"/><path d="M28.5 11.5 40 14.5 38 3z" fill="#e9b95a" stroke="#6b4312" stroke-width="1" stroke-linejoin="round"/>${blade(24, 26, 0, 1)}`),
  speed: svg(`<path d="M5 17h15M3 25h13M8 33h12" stroke="#9cecff" stroke-width="3" stroke-linecap="round"/>${blade(29, 25, 90, 1)}`),
  pierce: svg(`${bone(17)}${bone(34)}<g>${blade(25, 26, 90, 1.2)}</g>`),
  knives: svg(blade(13, 27, -30, 0.95) + blade(35, 27, 30, 0.95) + blade(24, 24, 0, 1.15)),
  linger: svg(
    '<ellipse cx="24" cy="38" rx="21" ry="6.5" fill="#2c4a46" stroke="#e9b95a" stroke-width="2"/>' +
      '<g fill="#0d181a"><ellipse cx="11" cy="37" rx="4" ry="1.6"/><ellipse cx="24" cy="40" rx="4.5" ry="1.8"/><ellipse cx="37" cy="37" rx="4" ry="1.6"/></g>' +
      `<g clip-path="polygon(0 0,48px 0,48px 37px,0 37px)">${blade(12.5, 27, 192, 0.82)}${blade(35.5, 27, 168, 0.82)}</g>` +
      `<g clip-path="polygon(0 0,48px 0,48px 40px,0 40px)">${blade(24, 26, 180, 1.05)}</g>`,
  ),
  frostblink: svg(
    ice(12, 38, 10.5) + ice(35, 38, 12) +
      `<g opacity=".55">${crystal(12, 29, 0, 0.62)}</g>${crystal(29, 27, -14, 0.8)}${crystal(41, 28, 16, 0.72)}${crystal(35, 25, 0, 1.08)}` +
      '<path d="M8 15C13 5 20 3 27 6" fill="none" stroke="#e9b95a" stroke-width="3.2" stroke-linecap="round"/><path d="M24.5 11.5 34 9.5 27.5 1.5z" fill="#e9b95a" stroke="#6b4312" stroke-width="1" stroke-linejoin="round"/>',
  ),
  frostDamage: svg(`<polygon points="${star}" fill="#d2293f" stroke="#4d0d1b" stroke-width="1.5" stroke-linejoin="round"/>${crystal(24, 25.5, 24, 1.12)}`),
  frostCrit: svg(`<path d="M24 1l5 18 18 5-18 5-5 18-5-18-18-5 18-5z" fill="#ffcf4a" stroke="#6b4312" stroke-width="1.5" stroke-linejoin="round"/>${crystal(17, 27, -34, 0.72)}${crystal(31, 27, 34, 0.72)}${crystal(24, 25, 0, 1)}`),
  frostArea: svg(
    `${ice(24, 27, 15)}${crystal(24, 20, 0, 0.9)}` +
      '<g fill="#e9b95a" stroke="#6b4312" stroke-width="1" stroke-linejoin="round"><path d="M1 27l7-6v12z"/><path d="M47 27l-7-6v12z"/><path d="M24 46l-6-7h12z"/></g>',
  ),
  frostRecovery: svg(
    '<path d="M41 24a17 17 0 1 1-6-13" fill="none" stroke="#9cecff" stroke-width="3.5" stroke-linecap="round"/><path d="M28.5 11.5 40 14.5 38 3z" fill="#9cecff" stroke="#12445c" stroke-width="1" stroke-linejoin="round"/>' + bone(24),
  ),
  frostDistance: svg(
    `${ice(9, 36, 7)}${ice(37, 36, 9.5)}${crystal(37, 25, 0, 0.95)}` +
      '<path d="M4 20h15" stroke="#e9b95a" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="5 5.5"/><path d="M19 13l9.5 7-9.5 7z" fill="#e9b95a" stroke="#6b4312" stroke-width="1" stroke-linejoin="round"/>',
  ),
  ring: svg(
    '<circle cx="24" cy="24" r="8" fill="none" stroke="#e9b95a" stroke-width="2.5"/>' +
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return blade(24 + Math.sin(a) * 14.5, 24 - Math.cos(a) * 14.5, i * 45, 0.52);
      }).join(''),
  ),
};
