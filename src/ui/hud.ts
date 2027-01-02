import { RESTLESS_SKELETON } from '../data/restless-skeleton.ts';
import type { Game, Monster } from '../sim/game.ts';
import type { Hit } from '../sim/stats.ts';
import { GEM_ICON } from './gem-icon.ts';
import { num } from './panel.ts';

const $ = (id: string) => document.getElementById(id)!;
const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const finer = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

/** Viết lại từng bước tính của một cú đánh. */
function explain(h: Hit): string {
  const crit = h.crit ? ` × ${finer.format(h.raw / h.roll)} chí mạng = ${decimal.format(h.raw)}` : '';
  const suppressed = h.suppressed ? `, suppress chặn ${decimal.format(h.suppressed * 100)}%` : '';
  return `Cú trúng gần nhất: ${num(h.roll)}${crit}, giáp chặn ${decimal.format(h.reduction * 100)}%${suppressed} → <b>${num(h.final)}</b>`;
}

/** Các số liệu nổi trên màn chơi. Chỉ chạm vào DOM khi chữ thật sự đổi. */
export class Hud {
  private readonly shown = new Map<HTMLElement, string>();
  private readonly life = $('life');
  private readonly mana = $('mana');
  private readonly slot = $('slot');
  private readonly plate = $('plate');
  private readonly toast = $('toast');
  private toastLeft = 0;
  private meterWait = 0;

  constructor() {
    $('slotIcon').innerHTML = GEM_ICON;
    $('plateName').textContent = RESTLESS_SKELETON.name;
  }

  say(text: string): void {
    this.toast.textContent = text;
    this.toast.classList.add('on');
    this.toastLeft = 1.2;
  }

  update(g: Game, target: Monster | null, dt: number): void {
    const { player: p, character: c, skill, monster } = g;
    this.globe(this.life, p.life, c.life);
    this.globe(this.mana, p.mana, c.mana);
    this.slot.classList.toggle('empty', !g.setup.freeMana && p.mana < skill.mana);
    this.slot.classList.toggle('busy', p.cast !== null);
    this.text($('slotKey'), g.setup.autoCast ? 'Tự đánh' : 'Chuột phải / Q');

    this.plate.hidden = !target;
    if (target) {
      const left = Math.max(0, target.life);
      $('plateBar').style.scale = `${left / monster.life} 1`;
      this.text($('plateLife'), `${num(left)} / ${num(monster.life)}`);
      this.text($('plateKind'), `${RESTLESS_SKELETON.category}, cấp ${monster.level}`);
    }

    if (this.toastLeft > 0 && (this.toastLeft -= dt) <= 0) this.toast.classList.remove('on');

    // Số đo nhảy quá nhanh thì không đọc được
    if ((this.meterWait -= dt) > 0) return;
    this.meterWait = 0.15;
    this.text($('mDps'), num(g.measuredDps));
    this.text($('mKills'), num(g.kills));
    const { lingering } = skill.gem;
    $('mBladeBox').hidden = !lingering;
    if (lingering) this.text($('mBlades'), `${g.blades.length} / ${lingering.max}`);
    const html = g.lastHit ? explain(g.lastHit) : 'Chưa đánh trúng con nào';
    if (this.shown.get($('mHit')) !== html) {
      this.shown.set($('mHit'), html);
      $('mHit').innerHTML = html;
    }
  }

  private globe(el: HTMLElement, value: number, max: number): void {
    (el.firstElementChild as HTMLElement).style.translate = `0 ${100 - (value / max) * 100}%`;
    this.text(el.lastElementChild as HTMLElement, `${num(Math.ceil(value))} / ${num(max)}`);
  }

  private text(el: HTMLElement, value: string): void {
    if (this.shown.get(el) === value) return;
    this.shown.set(el, value);
    el.textContent = value;
  }
}
