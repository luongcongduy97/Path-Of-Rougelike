import '@fontsource/alegreya-sans/vietnamese-400.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/vietnamese-700.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-800.css';
import '@fontsource/alegreya-sans-sc/vietnamese-400.css';
import '@fontsource/alegreya-sans-sc/latin-400.css';
import '@fontsource/alegreya-sans-sc/latin-400-italic.css';
import '@fontsource/alegreya-sans-sc/vietnamese-700.css';
import '@fontsource/alegreya-sans-sc/latin-700.css';
import './ui/style.css';
import { Sfx } from './audio.ts';
import { GEMS } from './data/ethereal-knives.ts';
import { ENCHANTS } from './data/gear.ts';
import { PASSIVES } from './data/passives.ts';
import { SKINS, type SkinId } from './data/skins.ts';
import { View } from './gfx/view.ts';
import { Input } from './input.ts';
import { Pacer } from './pacer.ts';
import { ADJUSTABLE, DEFAULT_SETUP, Game, type Setup } from './sim/game.ts';
import { Hud } from './ui/hud.ts';
import { Panel } from './ui/panel.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SAVED = 'build-setup';
const SAVED_SKIN = 'knife-skin';

/** Lần chỉnh gần nhất được nhớ lại, để tải lại trang khỏi phải chỉnh lại. */
function savedSetup(): Setup {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED) ?? '{}');
    const setup = { ...DEFAULT_SETUP, ...Object.fromEntries(ADJUSTABLE.filter((k) => k in saved).map((k) => [k, saved[k]])) };
    // Thứ đã nhớ có thể không còn trong danh sách
    if (!(setup.gem in GEMS)) setup.gem = DEFAULT_SETUP.gem;
    if (!ENCHANTS.some((e) => e.id === setup.enchant)) setup.enchant = '';
    setup.passives = PASSIVES.map((p) => p.id).filter((id) => [...setup.passives].includes(id));
    return setup;
  } catch {
    return DEFAULT_SETUP;
  }
}

function savedSkin(): SkinId {
  try {
    return SKINS.find((s) => s.id === localStorage.getItem(SAVED_SKIN))?.id ?? 'standard';
  } catch {
    return 'standard';
  }
}

/** Trình duyệt chặn lưu thì thôi, chỉ mất phần nhớ lại. */
function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Bỏ qua
  }
}

async function boot(): Promise<void> {
  // Số sát thương được vẽ sẵn vào texture nên phông phải có mặt trước
  await document.fonts.load('800 21px "Alegreya Sans"', '0123456789').catch(() => {});

  const sfx = new Sfx();
  const pacer = new Pacer();
  const field = $('field');
  const canvas = $<HTMLCanvasElement>('stage');
  const input = new Input(canvas);
  const hud = new Hud();
  let view: View;

  const game: Game = new Game(savedSetup(), {
    launch: (a) => (view.launch(a), sfx.cast(game.skill.projectiles)),
    hit: (m, h, a) => (view.hit(m, h, a), sfx.hit(h.crit)),
    kill: (m, a) => (view.kill(m, a), sfx.kill()),
    hurt: () => (view.hurt(), sfx.hurt()),
    rise: (m) => view.rise(m),
    noMana: () => hud.say('Không đủ năng lượng'),
    died: () => {
      sfx.lose();
      veil('Bạn đã gục', 'Hồi sinh');
    },
  });
  view = new View(canvas, game);
  view.skin = savedSkin();
  new Panel($('panel'), game, view.skin,
    (id) => (view.skin = id, remember(SAVED_SKIN, id)),
    () => remember(SAVED, JSON.stringify(game.setup, [...ADJUSTABLE])));

  let paused = true;
  function veil(title: string, button: string): void {
    $('veilTitle').textContent = title;
    $('veilBtn').textContent = button;
    $('veil').hidden = false;
    input.release();
  }
  function pause(): void {
    if (paused || game.player.dead) return;
    paused = true;
    veil('Tạm dừng', 'Chơi tiếp');
  }
  function resume(): void {
    paused = false;
    if (game.player.dead) game.revive();
    $('veil').hidden = true;
  }
  $('veilBtn').onclick = resume;
  veil('Thử build', 'Bắt đầu');

  function togglePanel(): void {
    const off = document.body.classList.toggle('solo');
    $('toggle').textContent = off ? 'Hiện bảng (Tab)' : 'Ẩn bảng (Tab)';
  }
  $('toggle').onclick = togglePanel;
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') paused ? resume() : pause();
    else if (e.code === 'Tab' && !e.shiftKey && !$('panel').contains(document.activeElement)) {
      e.preventDefault();
      togglePanel();
    } else if ((e.code === 'Enter' || e.code === 'Space') && !$('veil').hidden && document.activeElement !== $('veilBtn')) resume();
  });
  addEventListener('blur', pause);
  // Trình duyệt chỉ cho phát tiếng sau một thao tác
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => sfx.unlock());

  const resize = () => {
    view.pixelRatio = pacer.ratio(devicePixelRatio);
    view.resize(field.clientWidth, field.clientHeight);
  };
  new ResizeObserver(resize).observe(field);
  pacer.onQuality = resize;
  resize();
  if (import.meta.env.DEV) Object.assign(window, { dev: { game, view, pacer } });

  requestAnimationFrame(function frame(now: number) {
    requestAnimationFrame(frame);
    const real = pacer.tick(now);
    if (real === 0) return;

    const { ground, monster } = view.pick(input.px, input.py);
    view.hovered = monster;
    const aim = monster ?? ground;
    Object.assign(game.aimAt, { x: aim.x, y: aim.y });
    Object.assign(game.steer, input.steer);
    if (input.walking) game.goal = { x: aim.x, y: aim.y };
    game.casting = input.casting;
    input.done();

    const dt = paused ? 0 : real;
    if (dt > 0) {
      // Khung hình dài thì chia nhỏ để va chạm vẫn chính xác
      const steps = Math.ceil(dt / (1 / 60) - 0.01);
      for (let i = 0; i < steps; i++) game.update(dt / steps);
    }
    view.render(dt, real);
    hud.update(game, monster && game.monsters.includes(monster) ? monster : null, real);
  });
}

void boot();
