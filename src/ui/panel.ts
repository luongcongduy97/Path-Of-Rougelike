import { CHARACTER, SHADOW } from '../data/character.ts';
import { ETHEREAL_KNIVES } from '../data/ethereal-knives.ts';
import { ENCHANTS, RING_OF_BLADES } from '../data/gear.ts';
import { MONSTER, RESTLESS_SKELETON } from '../data/restless-skeleton.ts';
import { armourReduction, hitChance } from '../sim/formulas.ts';
import type { Game, Setup } from '../sim/game.ts';
import { unmet } from '../sim/stats.ts';
import { GEM_ICON } from './gem-icon.ts';

const whole = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const fine = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const finer = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
export const num = (v: number) => whole.format(v);
const percent = (v: number) => `${fine.format(v * 100)}%`;

type Level = 'gemLevel' | 'quality' | 'ringRoll' | 'characterLevel' | 'monsterLevel' | 'monsterCount';
type Toggle = 'ringOfBlades' | 'autoCast' | 'immortal' | 'freeMana';

/** Bảng bên phải: xem ngọc, nhân vật, quái và chỉnh cấp của từng thứ. */
export class Panel {
  private readonly root: HTMLElement;
  private readonly game: Game;
  private readonly onChange: () => void;

  constructor(root: HTMLElement, game: Game, onChange: () => void) {
    this.root = root;
    this.game = game;
    this.onChange = onChange;
    const slider = (key: Level, label: string, min: number, max: number) =>
      `<label class="slide"><span>${label}</span><output data-out="${key}"></output><input type="range" data-key="${key}" min="${min}" max="${max}"></label>`;
    const toggle = (key: Toggle, label: string) => `<label class="check"><input type="checkbox" data-key="${key}">${label}</label>`;
    root.innerHTML = `
      <section>
        <article class="gem" data-box="gem"></article>
        ${slider('gemLevel', 'Cấp ngọc', 1, ETHEREAL_KNIVES.topLevel)}
        ${slider('quality', 'Chất lượng', 0, ETHEREAL_KNIVES.maxQuality)}
        <dl data-box="skill"></dl>
      </section>
      <section>
        <h2>Đồ cho Ethereal Knives</h2>
        ${toggle('ringOfBlades', `<b class="unique">${RING_OF_BLADES.name}</b>`)}
        <div data-box="ring">
          <div class="item" data-box="ringCard"></div>
          ${slider('ringRoll', 'increased Global Physical Damage', RING_OF_BLADES.roll[0], RING_OF_BLADES.roll[1])}
          <p class="hint">Chưa có cây nội tại nên coi như đã đủ 40 Dexterity quanh ngọc.</p>
        </div>
        <label class="pick"><span>Enchant trên mũ</span>
          <select data-key="enchant"><option value="">Không có</option>${ENCHANTS.map((e) => `<option value="${e.id}">${e.text}</option>`).join('')}</select>
        </label>
        <p class="hint" data-box="enchant"></p>
      </section>
      <section>
        <h2>${SHADOW.name}</h2>
        ${slider('characterLevel', 'Cấp nhân vật', 1, CHARACTER.maxLevel)}
        <dl data-box="character"></dl>
        ${toggle('autoCast', 'Tự đánh khi đứng yên')}
        ${toggle('immortal', 'Bất tử')}
        ${toggle('freeMana', 'Không tốn năng lượng')}
      </section>
      <section>
        <h2>${RESTLESS_SKELETON.name}</h2>
        ${slider('monsterLevel', 'Cấp quái', 1, MONSTER.maxLevel)}
        ${slider('monsterCount', 'Số quái trên sân', 0, 60)}
        <dl data-box="monster"></dl>
      </section>`;
    for (const el of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')) {
      const key = el.dataset.key as keyof Setup;
      const box = el instanceof HTMLInputElement && el.type === 'checkbox' ? el : null;
      if (box) box.checked = game.setup[key] as boolean;
      else el.value = String(game.setup[key]);
      el.addEventListener('input', () => {
        game.apply({ ...game.setup, [key]: box ? box.checked : el instanceof HTMLSelectElement ? el.value : Number(el.value) });
        this.fill();
        this.onChange();
      });
    }
    this.fill();
  }

  private fill(): void {
    const { setup, character: c, skill: s, monster: m } = this.game;
    for (const el of this.root.querySelectorAll<HTMLOutputElement>('output')) {
      const key = el.dataset.out as Level;
      el.textContent = `${setup[key]}${key === 'quality' || key === 'ringRoll' ? '%' : ''}`;
    }
    this.box('gem').innerHTML = this.gem();

    const lacking = unmet(s, c);
    const row = (k: string, v: string, note = '') => `<div><dt>${k}</dt><dd>${v}${note && `<small>${note}</small>`}</dd></div>`;
    this.box('skill').innerHTML =
      row('Sát thương một dao', `${num(s.hitMin)} – ${num(s.hitMax)}`, s.mods.damage ? `đồ cộng ${s.mods.damage}% increased` : '') +
      (s.mods.pierce ? row('Xuyên thêm', `${s.mods.pierce} mục tiêu`) : '') +
      row('Sát thương trung bình một dao', fine.format(s.average), 'đã tính chí mạng, chưa trừ giáp') +
      row('Số lượt niệm mỗi giây', finer.format(1 / s.castTime)) +
      row('Tầm dao', `${fine.format(s.range.mean)} đơn vị`, `từng con từ ${fine.format(s.range.least)} tới ${fine.format(s.range.most)}`) +
      row('DPS lên một mục tiêu', fine.format(s.dps), 'chưa trừ giáp') +
      (s.level > ETHEREAL_KNIVES.maxLevel ? `<p class="hint">${s.level === ETHEREAL_KNIVES.corruptedLevel ? 'Cấp 21 chỉ có khi dùng Vaal Orb.' : 'Trên cấp 21 là nhờ đồ hoặc ngọc hỗ trợ cộng cấp. Yêu cầu vẫn tính theo cấp 21.'}</p>` : '') +
      (lacking.level || lacking.dex || lacking.int ? '<p class="warn">Nhân vật chưa đủ yêu cầu (chữ đỏ). Trong game sẽ không dùng được ngọc; ở đây vẫn cho dùng vì chưa có đồ và cây nội tại để bù.</p>' : '');
    this.fillGear();
    this.box('character').innerHTML =
      row('Máu', num(c.life)) +
      row('Năng lượng', num(c.mana), `hồi ${finer.format(c.manaRegen)} mỗi giây`) +
      row('Str / Dex / Int', `${c.str} / ${c.dex} / ${c.int}`) +
      row('Né tránh', num(c.evasion)) +
      row('Giáp', num(c.armour)) +
      row('Tốc độ chạy', `${c.moveSpeed} đơn vị/giây`);
    const plain = (s.hitMin + s.hitMax) / 2;
    const reduced = armourReduction(m.armour, plain, MONSTER.maxPhysicalReduction);
    this.box('monster').innerHTML =
      row('Máu', num(m.life)) +
      row('Giáp', num(m.armour), `chặn ${percent(reduced)} một dao thường của bạn`) +
      row('Số dao trúng để hạ', fine.format(m.life / (plain * (1 - reduced))), 'không tính chí mạng') +
      row('Sát thương mỗi đòn', `${num(m.min)} – ${num(m.max)}`, `chí mạng ${m.critChance}%, gấp ${fine.format(m.critMultiplier)}`) +
      row('Nhịp đánh', `${String(RESTLESS_SKELETON.attackTime).replace('.', ',')} giây một đòn`) +
      row('Đánh trúng bạn', `${hitChance(m.accuracy, c.evasion)}%`);
  }

  private fillGear(): void {
    const { setup } = this.game;
    const r = RING_OF_BLADES;
    this.box('ring').hidden = !setup.ringOfBlades;
    this.box('ringCard').innerHTML = `
      <h3>${r.name}<br>${r.base}</h3>
      <p>Limited to: <b>${r.limit}</b></p>
      <p>Radius: <b>${r.radius}</b></p>
      <hr>
      <p class="mod">${setup.ringRoll}% increased Global Physical Damage</p>
      <p class="mod">${r.threshold}</p>`;
    const e = ENCHANTS.find((x) => x.id === setup.enchant);
    this.box('enchant').hidden = !e;
    if (e) this.box('enchant').textContent = `${e.labyrinth}, mũ cấp ${e.level} trở lên. Đã bỏ từ bản ${e.removed}, giờ chỉ còn trên mũ cũ ở giải vĩnh viễn.`;
  }

  private box(name: string): HTMLElement {
    return this.root.querySelector(`[data-box="${name}"]`)!;
  }

  /** Bảng ngọc trình bày y như trong game, ghi giá trị của đúng cấp đang chọn. */
  private gem(): string {
    const { skill: s, character: c } = this.game;
    const g = ETHEREAL_KNIVES;
    const line = (k: string, v: string) => `<p>${k}: <b>${v}</b></p>`;
    const no = unmet(s, c);
    const need = [`Level <b class="${no.level ? 'no' : ''}">${s.requiredLevel}</b>`];
    if (s.dex) need.push(`<b class="${no.dex ? 'no' : ''}">${s.dex}</b> Dex`);
    if (s.int) need.push(`<b class="${no.int ? 'no' : ''}">${s.int}</b> Int`);
    return `
      <h1>${g.name}</h1>
      <p>${g.tags.join(', ')}</p>
      ${line('Level', s.level > g.corruptedLevel ? `<em>${s.level}</em>` : `${s.level}${s.level >= g.maxLevel ? ' (Max)' : ''}`)}
      ${line('Cost', `${s.mana} Mana`)}
      ${line('Cast Time', `${g.castTime.toFixed(2)} sec`)}
      ${line('Critical Strike Chance', `${g.critChance.toFixed(2)}%`)}
      ${line('Effectiveness of Added Damage', `${s.effectiveness}%`)}
      ${s.quality ? line('Quality', `<em>+${s.quality}%</em>`) : ''}
      <hr>
      <p>Requires ${need.join(', ')}</p>
      <hr>
      <p class="about">${g.description}</p>
      <hr>
      <p class="mod">Deals ${s.min} to ${s.max} Physical Damage</p>
      <p class="mod">Fires ${s.projectiles} Projectiles</p>
      ${s.quality ? `<p class="mod">${s.quality * g.speedPerQuality}% more Projectile Speed</p>` : ''}
      <div class="icon">${GEM_ICON}</div>`;
  }
}
