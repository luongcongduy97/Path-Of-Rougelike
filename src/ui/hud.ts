import { EMPOWER, FREEZE, FROSTBLINK, INSPIRE, OVERLOAD, PINPOINT, PLAYER, SKILL, UPGRADES, xpToNext, type SupportId, type UpgradeId } from '../config.ts';
import { approach } from '../gfx/ease.ts';
import type { Game } from '../sim/game.ts';
import { ICONS, SUPPORT_ICONS } from './icons.ts';
import { t } from './text.ts';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const clockText = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Chỉ đụng tới DOM khi giá trị hiển thị thật sự đổi, để không làm rớt khung hình. */
class Gauge {
  private readonly el: HTMLElement;
  private readonly rate: number;
  private shown = -1;
  value = 0;

  constructor(id: string, rate: number) {
    this.el = $(id);
    this.rate = rate;
  }

  to(target: number, dt: number): void {
    this.value += (target - this.value) * approach(this.rate, dt);
    if (Math.abs(this.value - this.shown) < 0.0008) return;
    this.shown = this.value;
    this.el.style.transform = `scaleX(${this.value.toFixed(4)})`;
  }
}

class Text {
  private readonly el: HTMLElement;
  private shown = '';

  constructor(id: string) {
    this.el = $(id);
  }

  set(s: string): void {
    if (s !== this.shown) this.el.textContent = this.shown = s;
  }
}

export class Hud {
  private readonly hp = new Gauge('hp', 18);
  private readonly hpLag = new Gauge('hpLag', 3.5);
  private readonly xp = new Gauge('xpFill', 12);
  private readonly bossHp = new Gauge('bossHp', 18);
  private readonly bossLag = new Gauge('bossLag', 3);
  private readonly hpText = new Text('hpText');
  private readonly xpText = new Text('xpText');
  private readonly level = new Text('level');
  private readonly clock = new Text('clock');
  private readonly kills = new Text('killCount');
  private readonly bossChill = new Text('bossChill');
  private bossOn = false;
  private bossCold = false;
  /** Vạch đếm số lần tung chiêu dưới ô ngọc Inspiration; dãy chỉ số vẽ lại thì đổi theo. */
  private chantBar: HTMLElement | null = null;
  private chants = -1;
  /** Lớp phủ quét quanh biểu tượng Frostblink trong lúc hồi chiêu. */
  private dial: HTMLElement | null = null;
  private dialShown = -1;

  constructor() {
    const perks = $('perks');
    new ResizeObserver(() => $('boss').style.setProperty('--under', `${perks.getBoundingClientRect().bottom}px`)).observe(perks);
  }

  update(g: Game, dt: number): void {
    const p = g.player;
    this.hp.to(p.hp / PLAYER.hp, dt);
    this.hpLag.to(p.hp / PLAYER.hp, dt);
    this.hpText.set(String(Math.ceil(p.hp)));
    const need = xpToNext(p.level);
    this.xp.to(p.xp / need, dt);
    this.xpText.set(t.xp(p.xp, need));
    this.level.set(String(p.level));
    this.clock.set(clockText(g.time));
    this.kills.set(String(g.kills));
    const wait = Math.ceil((p.blinkCooldown / p.blinkWait) * 48) / 48;
    if (this.dial && wait !== this.dialShown) {
      this.dialShown = wait;
      this.dial.style.setProperty('--wait', String(wait));
    }

    if (this.chantBar && p.chants !== this.chants) {
      this.chants = p.chants;
      this.chantBar.style.width = `${(p.chants / INSPIRE.every) * 100}%`;
    }

    const boss = g.boss;
    const on = boss !== null && boss.rise <= 0;
    if (on !== this.bossOn) {
      this.bossOn = on;
      $('boss').classList.toggle('on', on);
      if (on) this.bossHp.value = this.bossLag.value = 0;
    }
    const cold = boss !== null && (boss.chill > 0 || boss.frozen > 0);
    // Hết lạnh thì giữ nguyên chữ để nó mờ dần đi
    if (cold) this.bossChill.set(boss.frozen > 0 ? t.frozen(FREEZE.unique) : t.chilled(boss.chill));
    if (cold !== this.bossCold) {
      this.bossCold = cold;
      $('bossChill').classList.toggle('on', cold);
    }
    if (boss || this.bossHp.value > 0.001) {
      const k = boss ? Math.max(0, boss.hp / boss.maxHp) : 0;
      this.bossHp.to(k, dt);
      this.bossLag.to(k, dt);
    }
  }

  levelUp(): void {
    // Lên cấp tức là thanh kinh nghiệm quay về đầu, không chạy lùi
    this.xp.value = 0;
    restart($('rank'), 'pulse');
  }

  /** Dãy chỉ số dưới thanh máu: Ethereal Knives, ngọc hỗ trợ nó, rồi tới Frostblink. `fresh` là thứ vừa nhận. */
  perks({ levels: u, stats: s, frost, supports, player: p }: Game, fresh?: UpgradeId | SupportId): void {
    const plus = (x: number) => `${x < 0 ? '−' : '+'}${Math.round(Math.abs(x) * 100)}%`;
    const chips: [UpgradeId, string][] = [];
    const knives = u.ethereal > 0;
    if (knives) chips.push(['knives', String(s.knives)]);
    if (knives && (u.damage || supports.pinpoint)) chips.push(['damage', plus(s.damage - 1)]);
    if (knives && (u.crit || supports.overload || supports.inspire)) chips.push(['crit', `${t.num(s.critChance * 100)}%<small>×${t.num(s.critMultiplier)}</small>`]);
    if (knives && (u.haste || supports.inspire)) chips.push(['haste', plus(SKILL.interval / s.interval - 1)]);
    if (knives && u.speed) chips.push(['speed', plus(s.speed / SKILL.speed - 1)]);
    if (knives && u.pierce) chips.push(['pierce', String(s.pierce)]);
    if (knives && u.ring) chips.push(['ring', '']);
    if (knives && u.linger) chips.push(['linger', '']);
    const pulse = (id: string) => (id === fresh ? 'pulse' : '');
    const chip = ([id, v]: [UpgradeId, string]) => `<span class="${UPGRADES[id].unique ? 'unique' : UPGRADES[id].skill ? 'skill' : ''} ${pulse(id)}">${ICONS[id]}${v}</span>`;
    const html = chips.map(chip);
    const support = (id: SupportId, have: number, max: number, extra = '') => {
      const stacks = Array.from({ length: max }, (_, i) => `<i class="${i < have ? 'on' : ''}"></i>`);
      html.push(`<span class="support ${id} ${pulse(id)}">${SUPPORT_ICONS[id]}${stacks.join('')}${extra}</span>`);
    };
    if (supports.pinpoint) support('pinpoint', p.intensity, PINPOINT.stacks);
    // Vạch dưới đáy: đã mất bao nhiêu tầng Cường độ trên đường tới tầng Quá tải kế tiếp
    if (supports.overload) support('overload', p.overload, OVERLOAD.stacks, `<u style="width:${(p.spilled / OVERLOAD.every) * 100}%"></u>`);
    if (supports.empower) support('empower', 0, 0, `+${EMPOWER.levels}`);
    if (supports.inspire) support('inspire', p.charges, INSPIRE.stacks, '<u></u>');
    if (supports.spellblade) support('spellblade', 0, 0, plus(s.blade));
    if (frost) {
      html.push(chip(['frostblink', '<i id="blinkDial"></i>']));
      if (frost.damage > 1) html.push(chip(['frostDamage', plus(frost.damage - 1)]));
      if (frost.critChance > FROSTBLINK.critChance) html.push(chip(['frostCrit', `${t.num(frost.critChance * 100)}%<small>×${t.num(frost.critMultiplier)}</small>`]));
      if (u.frostArea) html.push(chip(['frostArea', plus(frost.radius / FROSTBLINK.radius - 1)]));
      if (u.frostRecovery) html.push(chip(['frostRecovery', String(u.frostRecovery)]));
      if (u.frostDistance) html.push(chip(['frostDistance', plus(frost.distance / FROSTBLINK.distance - 1)]));
    }
    $('perks').innerHTML = html.join('');
    this.chantBar = document.querySelector('#perks .inspire u');
    this.chants = -1;
    this.dial = document.getElementById('blinkDial');
    this.dialShown = -1;
  }

  banner(title: string, note = ''): void {
    const el = $('banner');
    el.textContent = title;
    if (note) {
      const small = document.createElement('small');
      small.textContent = note;
      el.append(small);
    }
    restart(el, 'show');
  }
}

function restart(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
