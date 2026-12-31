import { PLAYER, SKILL, xpToNext } from '../config.ts';
import { approach } from '../gfx/ease.ts';
import type { Game } from '../sim/game.ts';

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
  private readonly knives = new Text('knives');
  private readonly clock = new Text('clock');
  private readonly kills = new Text('killCount');
  private bossOn = false;

  update(g: Game, dt: number): void {
    const p = g.player;
    this.hp.to(p.hp / PLAYER.hp, dt);
    this.hpLag.to(p.hp / PLAYER.hp, dt);
    this.hpText.set(String(Math.ceil(p.hp)));
    const max = p.level >= SKILL.maxLevel;
    this.xp.to(max ? 1 : p.xp / xpToNext(p.level), dt);
    this.xpText.set(max ? `Cấp ${p.level}, tối đa` : `Cấp ${p.level}/${SKILL.maxLevel}`);
    this.level.set(String(p.level));
    this.knives.set(`${SKILL.knives(p.level)} dao`);
    this.clock.set(clockText(g.time));
    this.kills.set(String(g.kills));

    const boss = g.boss;
    const on = boss !== null && boss.rise <= 0;
    if (on !== this.bossOn) {
      this.bossOn = on;
      $('boss').classList.toggle('on', on);
      if (on) this.bossHp.value = this.bossLag.value = 0;
    }
    if (boss || this.bossHp.value > 0.001) {
      const k = boss ? Math.max(0, boss.hp / boss.maxHp) : 0;
      this.bossHp.to(k, dt);
      this.bossLag.to(k, dt);
    }
  }

  levelUp(level: number): void {
    // Lên cấp tức là thanh kinh nghiệm quay về đầu, không chạy lùi
    this.xp.value = 0;
    restart($('skill'), 'pulse');
    this.banner(`Ethereal Knives cấp ${level}`, level >= SKILL.maxLevel ? `${level} dao, đã đạt cấp tối đa` : `${level} dao mỗi lượt`);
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
