import { UPGRADES, type UpgradeId } from '../config.ts';
import type { Upgrades } from '../sim/skill.ts';
import { $ } from './hud.ts';
import { ICONS } from './icons.ts';
import { t } from './text.ts';

const IDS = Object.keys(UPGRADES) as UpgradeId[];

/** Bảng chỉnh tay mọi nâng cấp, mở từ bảng tạm dừng để thử nghiệm. */
export class Tuner {
  open = false;
  private have!: Upgrades;
  private set: (id: UpgradeId, times: number) => void = () => {};
  private readonly refresh: (() => void)[] = [];

  constructor() {
    $('tuneDone').onclick = () => this.close();
    $('tuneMax').onclick = () => this.all((id) => UPGRADES[id].max);
    $('tuneZero').onclick = () => this.all(() => 0);
  }

  /** `have` được đọc lại sau mỗi lần `set`, nên bảng luôn khớp với luật chơi. */
  show(have: Upgrades, set: (id: UpgradeId, times: number) => void): void {
    this.open = true;
    this.have = have;
    this.set = set;
    this.refresh.length = 0;
    $('tunerRows').replaceChildren(...IDS.map((id) => (UPGRADES[id].unique ? this.toggle(id) : this.slider(id))));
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

  private all(times: (id: UpgradeId) => number): void {
    for (const id of IDS) this.set(id, times(id));
    this.sync();
  }

  private row(tag: 'div' | 'label', id: UpgradeId): HTMLElement {
    const el = document.createElement(tag);
    el.className = 'tune';
    el.innerHTML = `${ICONS[id]}<b></b>`;
    el.querySelector('b')!.textContent = t.upgrades[id].name;
    return el;
  }

  private slider(id: UpgradeId): HTMLElement {
    const el = this.row('div', id);
    const value = document.createElement('em');
    const bar = document.createElement('input');
    bar.type = 'range';
    bar.id = `tune-${id}`;
    bar.min = '0';
    bar.max = String(UPGRADES[id].max);
    bar.setAttribute('aria-label', t.upgrades[id].name);
    const change = (times: number) => {
      this.set(id, times);
      this.sync();
    };
    bar.oninput = () => change(Number(bar.value));
    const step = (sign: 1 | -1) => {
      const b = document.createElement('button');
      b.textContent = sign > 0 ? '+' : '−';
      b.setAttribute('aria-label', `${sign > 0 ? t.more : t.less}: ${t.upgrades[id].name}`);
      b.onclick = () => change(this.have[id] + sign);
      return b;
    };
    const count = document.createElement('small');
    el.append(value, step(-1), bar, step(1), count);
    this.refresh.push(() => {
      const n = this.have[id];
      bar.value = String(n);
      bar.style.setProperty('--fill', `${(n / UPGRADES[id].max) * 100}%`);
      value.textContent = t.upgrades[id].value(this.have);
      count.textContent = `${n}/${UPGRADES[id].max}`;
    });
    return el;
  }

  private toggle(id: UpgradeId): HTMLElement {
    const el = this.row('label', id);
    el.classList.add('unique');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.id = `tune-${id}`;
    box.onchange = () => {
      this.set(id, box.checked ? 1 : 0);
      this.sync();
    };
    el.append(box);
    this.refresh.push(() => (box.checked = this.have[id] > 0));
    return el;
  }
}
