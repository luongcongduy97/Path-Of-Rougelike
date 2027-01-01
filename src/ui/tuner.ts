import { EMPOWER, SKILL_IDS, SUPPORT_IDS, UPGRADES, type UpgradeId } from '../config.ts';
import type { Game } from '../sim/game.ts';
import { $ } from './hud.ts';
import { ICONS, SUPPORT_ICONS } from './icons.ts';
import { t } from './text.ts';

const IDS = Object.keys(UPGRADES) as UpgradeId[];

/** Bảng chỉnh tay mọi nâng cấp và ngọc hỗ trợ, mở từ bảng tạm dừng để thử nghiệm. */
export class Tuner {
  open = false;
  private game!: Game;
  private changed: () => void = () => {};
  private readonly refresh: (() => void)[] = [];

  constructor() {
    $('tuneDone').onclick = () => this.close();
    $('tuneMax').onclick = () => this.all(true);
    $('tuneZero').onclick = () => this.all(false);
  }

  /** `changed` được gọi sau mỗi lần chỉnh. */
  show(game: Game, changed: () => void): void {
    this.open = true;
    this.game = game;
    this.changed = changed;
    this.refresh.length = 0;
    const name = (id: UpgradeId) => t.upgrades[id].name;
    $('tunerRows').replaceChildren(
      ...IDS.map((id) =>
        UPGRADES[id].max === 1
          ? this.toggle(id, UPGRADES[id].skill ? 'skill' : 'unique', ICONS[id], name(id), () => game.upgrades[id] > 0, (on) => game.setUpgrade(id, on ? 1 : 0))
          : this.slider(id),
      ),
      ...SUPPORT_IDS.map((id) => this.toggle(id, id, SUPPORT_ICONS[id], t.supports[id].name, () => game.supports[id], (on) => game.setSupport(id, on))),
    );
    this.sync();
    $('menu').hidden = true;
    $('tuner').hidden = false;
    $('tuneDone').focus({ preventScroll: true });
  }

  close(): void {
    this.open = false;
    $('tuner').hidden = true;
    $('menu').hidden = false;
    $('tuneBtn').focus({ preventScroll: true });
  }

  private sync(): void {
    for (const f of this.refresh) f();
  }

  /** Áp một thay đổi rồi đọc lại từ luật chơi, nên bảng luôn khớp với giá trị thật. */
  private apply(change: () => void): void {
    change();
    this.changed();
    this.sync();
  }

  private all(max: boolean): void {
    this.apply(() => {
      // Về 0 thì vẫn giữ kỹ năng đang có, để nhân vật không mất hết đòn đánh
      for (const id of IDS) if (max || !UPGRADES[id].skill) this.game.setUpgrade(id, max ? UPGRADES[id].max : 0);
      for (const id of SUPPORT_IDS) this.game.setSupport(id, max);
    });
  }

  private row(tag: 'div' | 'label', icon: string, name: string): HTMLElement {
    const el = document.createElement(tag);
    el.className = 'tune';
    el.innerHTML = `${icon}<b></b>`;
    el.querySelector('b')!.textContent = name;
    return el;
  }

  private slider(id: UpgradeId): HTMLElement {
    const el = this.row('div', ICONS[id], t.upgrades[id].name);
    const value = document.createElement('em');
    const bar = document.createElement('input');
    bar.type = 'range';
    bar.id = `tune-${id}`;
    bar.min = '0';
    bar.max = String(UPGRADES[id].max);
    bar.setAttribute('aria-label', t.upgrades[id].name);
    const change = (times: number) => this.apply(() => this.game.setUpgrade(id, times));
    bar.oninput = () => change(Number(bar.value));
    const step = (sign: 1 | -1) => {
      const b = document.createElement('button');
      b.textContent = sign > 0 ? '+' : '−';
      b.setAttribute('aria-label', `${sign > 0 ? t.more : t.less}: ${t.upgrades[id].name}`);
      b.onclick = () => change(this.game.upgrades[id] + sign);
      return b;
    };
    const count = document.createElement('small');
    const less = step(-1);
    const more = step(1);
    el.append(value, less, bar, more, count);
    const { of } = UPGRADES[id];
    this.refresh.push(() => {
      const n = this.game.upgrades[id];
      // Chưa bật kỹ năng thì nâng cấp của nó chưa có tác dụng
      const off = of !== undefined && this.game.upgrades[of] === 0;
      less.disabled = more.disabled = bar.disabled = off;
      el.classList.toggle('off', off);
      bar.value = String(n);
      bar.style.setProperty('--fill', `${(n / UPGRADES[id].max) * 100}%`);
      value.textContent = t.upgrades[id].value(this.game.levels);
      count.innerHTML = `${n}/${UPGRADES[id].max}${this.game.supports.empower ? `<i>+${EMPOWER.levels}</i>` : ''}`;
    });
    return el;
  }

  private toggle(id: string, kind: string, icon: string, name: string, get: () => boolean, set: (on: boolean) => void): HTMLElement {
    const el = this.row('label', icon, name);
    el.classList.add('switch', kind);
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.id = `tune-${id}`;
    box.onchange = () => this.apply(() => set(box.checked));
    el.append(box);
    this.refresh.push(() => {
      box.checked = get();
      // Kỹ năng duy nhất thì không tắt được, và nâng cấp của kỹ năng chưa có thì không bật được
      const { skill, of } = UPGRADES[id as UpgradeId] ?? {};
      const off = of !== undefined && this.game.upgrades[of] === 0;
      box.disabled = off || (skill === true && box.checked && SKILL_IDS.filter((s) => this.game.upgrades[s]).length === 1);
      el.classList.toggle('off', off);
    });
    return el;
  }
}
