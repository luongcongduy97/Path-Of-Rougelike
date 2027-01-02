import { SHADOW } from '../data/character.ts';
import { ETHEREAL_KNIVES, GEMS } from '../data/ethereal-knives.ts';
import { ENCHANTS, RING_OF_BLADES } from '../data/gear.ts';
import { PASSIVES, type Passive } from '../data/passives.ts';
import { MONSTER, RESTLESS_SKELETON } from '../data/restless-skeleton.ts';
import { SKINS, type SkinId } from '../data/skins.ts';
import { OPPRESSIVE, SPELL_SUPPRESSION } from '../data/spell.ts';
import { armourReduction, hitChance } from '../sim/formulas.ts';
import type { Game, Setup } from '../sim/game.ts';
import { unmet } from '../sim/stats.ts';
import { GEM_ICON } from './gem-icon.ts';

const whole = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const fine = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const finer = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
export const num = (v: number) => whole.format(v);
const percent = (v: number) => `${fine.format(v * 100)}%`;

/** Một dòng chọn điểm nội tại, chữ ghi giá trị của từng điểm. */
const passive = (p: Passive) => `<label class="check passive"><input type="checkbox" data-passive="${p.id}"><span>${p.notable ? `<b class="notable">${p.name}</b>` : p.name}${p.nodes.length > 1 ? ` × ${p.nodes.length}` : ''}
  <small class="mod">${p.text.join('<br>')}</small>${p.idle ? `<small>${p.idle.join('<br>')} (chưa có tác dụng)</small>` : ''}</span></label>`;

type Range = 'monsterLevel' | 'monsterCount';
type Toggle = 'ringOfBlades' | 'oppressive' | 'autoCast' | 'immortal' | 'freeMana';

/** Bảng bên phải: xem ngọc, đồ, nhân vật, quái. Chỉ số của build luôn ở mức cao nhất nên không có thanh kéo;
 *  chỉ quái mới chỉnh được, vì đó là thứ để thử build lên. */
export class Panel {
  private readonly root: HTMLElement;
  private readonly game: Game;
  private readonly onChange: () => void;

  constructor(root: HTMLElement, game: Game, skin: SkinId, onSkin: (id: SkinId) => void, onChange: () => void) {
    this.root = root;
    this.game = game;
    this.onChange = onChange;
    const slider = (key: Range, label: string, min: number, max: number) =>
      `<label class="slide"><span>${label}</span><output data-out="${key}"></output><input type="range" data-key="${key}" min="${min}" max="${max}"></label>`;
    const toggle = (key: Toggle, label: string) => `<label class="check"><input type="checkbox" data-key="${key}">${label}</label>`;
    root.innerHTML = `
      <section>
        <label class="pick"><span>Ngọc</span>
          <select data-key="gem">${Object.entries(GEMS).map(([id, g]) => `<option value="${id}">${g.name}</option>`).join('')}</select>
        </label>
        <article class="gem" data-box="gem"></article>
        <label class="pick"><span>Skin</span>
          <select id="skin">${SKINS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select>
        </label>
        <p class="hint" data-box="skin"></p>
        <dl data-box="skill"></dl>
      </section>
      <section>
        <h2>Đồ cho Ethereal Knives</h2>
        ${toggle('ringOfBlades', `<b class="unique">${RING_OF_BLADES.name}</b>`)}
        <div data-box="ring">
          <div class="item" data-box="ringCard"></div>
          <p class="hint">Chưa có các điểm Dexterity trên cây nội tại nên coi như đã đủ 40 Dexterity quanh ngọc.</p>
        </div>
        <label class="pick"><span>Enchant trên mũ</span>
          <select data-key="enchant"><option value="">Không có</option>${ENCHANTS.map((e) => `<option value="${e.id}">${e.text}</option>`).join('')}</select>
        </label>
        <p class="hint" data-box="enchant"></p>
      </section>
      <section>
        <h2>Cây nội tại</h2>
        ${(['Spell Damage', 'Spell Critical Strike'] as const).map((g) => `<h3>${g}</h3>${PASSIVES.filter((p) => p.group === g).map(passive).join('')}`).join('')}
        <p class="hint" data-box="passives"></p>
      </section>
      <section>
        <h2>${SHADOW.name}</h2>
        <dl data-box="character"></dl>
        ${toggle('autoCast', 'Tự đánh khi đứng yên')}
        ${toggle('immortal', 'Bất tử')}
        ${toggle('freeMana', 'Không tốn năng lượng')}
      </section>
      <section>
        <h2>${RESTLESS_SKELETON.name}</h2>
        ${slider('monsterLevel', 'Cấp quái', 1, MONSTER.maxLevel)}
        ${slider('monsterCount', 'Số quái trên sân', 0, 60)}
        ${toggle('oppressive', `<span>Mod bản đồ ${OPPRESSIVE.name}: <b class="mod">${OPPRESSIVE.text}</b></span>`)}
        <dl data-box="monster"></dl>
      </section>`;
    for (const el of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-key]')) {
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
    const nodes = [...root.querySelectorAll<HTMLInputElement>('[data-passive]')];
    for (const el of nodes) {
      el.checked = game.setup.passives.includes(el.dataset.passive!);
      el.addEventListener('input', () => {
        game.apply({ ...game.setup, passives: nodes.filter((n) => n.checked).map((n) => n.dataset.passive!) });
        this.fill();
        this.onChange();
      });
    }
    const pick = root.querySelector<HTMLSelectElement>('#skin')!;
    const about = () => (this.box('skin').textContent = SKINS.find((s) => s.id === pick.value)?.about ?? '');
    pick.value = skin;
    about();
    pick.addEventListener('input', () => {
      about();
      onSkin(pick.value as SkinId);
    });
    this.fill();
  }

  private fill(): void {
    const { setup, character: c, skill: s, monster: m } = this.game;
    for (const el of this.root.querySelectorAll<HTMLOutputElement>('output')) {
      el.textContent = String(setup[el.dataset.out as Range]);
    }
    this.box('gem').innerHTML = this.gem();

    const lacking = unmet(s, c);
    const row = (k: string, v: string, note = '') => `<div><dt>${k}</dt><dd>${v}${note && `<small>${note}</small>`}</dd></div>`;
    this.box('skill').innerHTML =
      row('Sát thương một dao', `${num(s.hitMin)} – ${num(s.hitMax)}`, s.increased ? `cộng tổng ${s.increased}% increased` : '') +
      (s.mods.pierce ? row('Xuyên thêm', `${s.mods.pierce} mục tiêu`) : '') +
      row('Trung bình một dao', fine.format(s.average), 'tính cả chí mạng') +
      row('Tỉ lệ chí mạng', `${fine.format(s.critChance)}%`, `gấp ${finer.format(s.critMultiplier)}`) +
      row('Số dao mỗi lượt', String(s.projectiles), s.gem.quality.projectiles ? `${s.projectiles - s.quality * s.gem.quality.projectiles} của ngọc, ${s.quality * s.gem.quality.projectiles} nhờ chất lượng` : '') +
      row('Số lượt niệm mỗi giây', finer.format(1 / s.castTime)) +
      row('Tầm dao', `${fine.format(s.range.mean)} đơn vị`, `từng con từ ${fine.format(s.range.least)} tới ${fine.format(s.range.most)}`) +
      row('DPS lên một mục tiêu', fine.format(s.dps), 'chưa trừ phòng thủ của quái') +
      (s.gem.lingering ? '<p class="hint">Lingering Blade tự nó không gây sát thương. Nó nằm chờ kỹ năng khác dùng tới, như Blade Blast.</p>' : '') +
      (lacking.level || lacking.dex || lacking.int ? '<p class="warn">Nhân vật chưa đủ yêu cầu (chữ đỏ). Trong game sẽ không dùng được ngọc; ở đây vẫn cho dùng vì chưa có đủ đồ và cây nội tại để bù.</p>' : '');
    this.fillGear();
    const taken = PASSIVES.filter((p) => setup.passives.includes(p.id)).reduce((sum, p) => sum + p.nodes.length, 0);
    this.box('passives').textContent = `Dòng có dấu × là nhiều điểm giống nhau, bật là lấy hết; con số ghi cho từng điểm. Đang lấy ${taken} điểm, chưa tính những điểm phải đi qua để tới nơi.`;
    this.box('character').innerHTML =
      row('Cấp', String(c.level)) +
      row('Máu', num(c.life)) +
      row('Năng lượng', num(c.mana), `hồi ${finer.format(c.manaRegen)} mỗi giây`) +
      row('Str / Dex / Int', `${c.str} / ${c.dex} / ${c.int}`) +
      row('Né tránh', num(c.evasion)) +
      row('Giáp', num(c.armour)) +
      row('Tốc độ chạy', `${c.moveSpeed} đơn vị/giây`);
    const plain = (s.hitMin + s.hitMax) / 2;
    const reduced = armourReduction(m.armour, plain, MONSTER.maxPhysicalReduction);
    // Trung bình mỗi dao mất chừng này vì suppress
    const suppressed = (m.suppressChance / 100) * SPELL_SUPPRESSION.prevented;
    this.box('monster').innerHTML =
      row('Máu', num(m.life)) +
      row('Giáp', num(m.armour), `chặn ${percent(reduced)} một dao thường của bạn`) +
      row('Né tránh', num(m.evasion), 'không né được phép của bạn') +
      row('Suppress phép', `${m.suppressChance}%`, m.suppressChance ? `mỗi lần chặn ${percent(SPELL_SUPPRESSION.prevented)}, tính sau giáp` : '') +
      row('Số dao trúng để hạ', fine.format(m.life / (plain * (1 - reduced) * (1 - suppressed))), 'không tính chí mạng') +
      row('Sát thương mỗi đòn', `${num(m.min)} – ${num(m.max)}`, `chí mạng ${m.critChance}%, gấp ${fine.format(m.critMultiplier)}`) +
      row('Nhịp đánh', `${String(RESTLESS_SKELETON.attackTime).replace('.', ',')} giây một đòn`) +
      row('Đánh trúng bạn', `${hitChance(m.accuracy, c.evasion)}%`);
  }

  private fillGear(): void {
    const { setup, skill } = this.game;
    const r = RING_OF_BLADES;
    this.box('ring').hidden = !setup.ringOfBlades;
    this.box('ringCard').innerHTML = `
      <h3>${r.name}<br>${r.base}</h3>
      <p>Limited to: <b>${r.limit}</b></p>
      <p>Radius: <b>${r.radius}</b></p>
      <hr>
      <p class="mod">${r.roll[1]}% increased Global Physical Damage</p>
      <p class="mod">${r.threshold}</p>`;
    const e = ENCHANTS.find((x) => x.id === setup.enchant);
    this.box('enchant').hidden = !e;
    if (e) this.box('enchant').textContent = `${e.labyrinth}, mũ cấp ${e.level} trở lên. Bản cuối còn kiếm được: ${e.lastVersion}.${skill.gem.circle && e.mods.circle ? ' Ngọc này tự phóng vòng tròn rồi nên enchant không thêm gì.' : ''}`;
  }

  private box(name: string): HTMLElement {
    return this.root.querySelector(`[data-box="${name}"]`)!;
  }

  /** Bảng ngọc trình bày y như trong game, ghi giá trị của đúng cấp đang dùng. */
  private gem(): string {
    const { skill: s, character: c } = this.game;
    const g = ETHEREAL_KNIVES;
    const { name, tags, description, quality, lingering } = s.gem;
    const line = (k: string, v: string) => `<p>${k}: <b>${v}</b></p>`;
    const no = unmet(s, c);
    const need = [`Level <b class="${no.level ? 'no' : ''}">${s.requiredLevel}</b>`];
    if (s.dex) need.push(`<b class="${no.dex ? 'no' : ''}">${s.dex}</b> Dex`);
    if (s.int) need.push(`<b class="${no.int ? 'no' : ''}">${s.int}</b> Int`);
    return `
      <h1>${name}</h1>
      <p>${tags.join(', ')}</p>
      ${line('Level', `${s.level}${s.level === g.maxLevel ? ' (Max)' : ''}`)}
      ${line('Cost', `${s.mana} Mana`)}
      ${line('Cast Time', `${s.gem.castTime.toFixed(2)} sec`)}
      ${line('Critical Strike Chance', `${g.critChance.toFixed(2)}%`)}
      ${line('Effectiveness of Added Damage', `${s.effectiveness}%`)}
      ${s.quality ? line('Quality', `<em>+${s.quality}%</em>`) : ''}
      <hr>
      <p>Requires ${need.join(', ')}</p>
      <hr>
      ${description.map((d) => `<p class="about">${d}</p>`).join('')}
      <hr>
      <p class="mod">Deals ${s.min} to ${s.max} Physical Damage</p>
      ${lingering ? `<p class="mod">Base duration is ${lingering.duration.toFixed(2)} seconds</p>` : ''}
      <p class="mod">Fires ${s.projectiles} Projectiles</p>
      ${s.gem.circle ? '<p class="mod">Fires Projectiles in a circle</p>' : ''}
      ${lingering ? `<p class="mod">Each Projectile fired remains in the ground as a Lingering Blade</p><p class="mod">Maximum ${lingering.max} Lingering Blades can be left in the ground at a time</p>` : ''}
      ${s.quality * quality.speed ? `<p class="mod">${s.quality * quality.speed}% more Projectile Speed</p>` : ''}
      <div class="icon">${GEM_ICON}</div>`;
  }
}
