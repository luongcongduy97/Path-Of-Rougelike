import { EMPOWER, SKILL_IDS, UPGRADES, type SkillId, type UpgradeId } from '../config.ts';
import type { Game } from '../sim/game.ts';
import { $ } from './hud.ts';
import { ICONS } from './icons.ts';
import { t } from './text.ts';

/** Thẻ vừa hiện thì chưa nhận bấm ngay, tránh chọn nhầm khi đang di chuyển. */
const GUARD = 260;
const PICK_TIME = 210;

/** Bảng chọn kỹ năng khởi đầu, và chọn nâng cấp khi lên cấp. */
export class Draft {
  open = false;
  private cards: UpgradeId[] = [];
  private shownAt = 0;
  private picked = false;
  private done: (id: UpgradeId) => void = () => {};

  constructor() {
    addEventListener('keydown', (e) => {
      if (!this.open || e.repeat) return;
      const n = Number(e.key) - 1;
      if (this.cards[n]) return this.pick(n);
      const step = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1 }[e.code];
      if (!step) return;
      e.preventDefault();
      const all = [...$('cards').children] as HTMLElement[];
      const at = all.indexOf(document.activeElement as HTMLElement);
      all[(at + step + all.length) % all.length].focus();
    });
  }

  /** Chọn một kỹ năng để vào ván. */
  start(game: Game, done: (id: SkillId) => void): void {
    this.show(t.startTitle, t.startHint, SKILL_IDS, game, (id) => done(id as SkillId));
  }

  levelUp(level: number, cards: UpgradeId[], game: Game, done: (id: UpgradeId) => void): void {
    this.show(t.draftTitle(level), t.draftHint, cards, game, done);
  }

  private show(title: string, hint: string, cards: UpgradeId[], game: Game, done: (id: UpgradeId) => void): void {
    this.open = true;
    this.picked = false;
    this.cards = cards;
    this.done = done;
    this.shownAt = performance.now();
    $('draftTitle').textContent = title;
    $('draftHint').textContent = hint;
    $('cards').replaceChildren(...cards.map((id, i) => this.card(id, i, game)));
    $('draft').hidden = false;
    ($('cards').firstElementChild as HTMLElement).focus({ preventScroll: true });
  }

  close(): void {
    this.open = false;
    $('draft').hidden = true;
  }

  private card(id: UpgradeId, i: number, { upgrades, levels, supports }: Game): HTMLElement {
    const text = t.upgrades[id];
    const el = document.createElement('button');
    const { unique, skill, max, of } = UPGRADES[id];
    const starting = SKILL_IDS.every((s) => !upgrades[s]);
    const once = max === 1;
    el.className = `pick${unique ? ' unique' : ''}${skill ? ' skill' : ''}`;
    el.style.setProperty('--i', String(i));
    el.innerHTML = `${ICONS[id]}${of ? `<i class="of ${of}">${ICONS[of]}${t.upgrades[of].name}</i>` : ''}<b></b><span></span><em></em><kbd>${i + 1}</kbd>${once ? '' : `<small>${upgrades[id]}/${max}${supports.empower ? `<i>+${EMPOWER.levels}</i>` : ''}</small>`}`;
    el.querySelector('b')!.textContent = text.name;
    el.querySelector('span')!.textContent = text.effect;
    el.querySelector('em')!.textContent = unique ? t.unique : skill && !starting ? t.newSkill : skill ? text.value(levels) : `${text.value(levels)} → ${text.value({ ...levels, [id]: levels[id] + 1 })}`;
    el.onclick = () => this.pick(i);
    return el;
  }

  private pick(i: number): void {
    if (this.picked || performance.now() - this.shownAt < GUARD) return;
    this.picked = true;
    [...$('cards').children].forEach((el, k) => el.classList.add(k === i ? 'chosen' : 'gone'));
    setTimeout(() => {
      this.close();
      this.done(this.cards[i]);
    }, PICK_TIME);
  }
}
