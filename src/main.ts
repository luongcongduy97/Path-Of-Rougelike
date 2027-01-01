import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/latin-800.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import '@fontsource/grenze-gotisch/latin-600.css';
import '@fontsource/grenze-gotisch/vietnamese-600.css';
import './ui/style.css';

import { Sfx } from './audio.ts';
import { SUPPORT_IDS, UPGRADES, type SupportId } from './config.ts';
import { clamp01 } from './gfx/ease.ts';
import { View } from './gfx/view.ts';
import { Input } from './input.ts';
import { Pacer } from './pacer.ts';
import { Game, type Listener } from './sim/game.ts';
import { Draft } from './ui/draft.ts';
import { $, clockText, Hud } from './ui/hud.ts';
import { CHILL_ICON, FREEZE_ICON, SUPPORT_ICONS } from './ui/icons.ts';
import { savedLang, setLang, t, type Lang } from './ui/text.ts';
import { Tuner } from './ui/tuner.ts';

type Mode = 'title' | 'play' | 'choose' | 'pause' | 'over';
type PanelKind = 'pause' | 'dead' | 'win';

const TITLE_ZOOM = 3;

async function boot(): Promise<void> {
  setLang(savedLang());
  $('startBtn').textContent = t.loading;
  // Chữ số sát thương được vẽ vào texture nên phải có font trước
  await Promise.race([document.fonts.load('800 21px "Be Vietnam Pro"', '0123'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  const canvas = $<HTMLCanvasElement>('stage');
  const view = new View(canvas);
  const input = new Input(canvas, $('stick'));
  const sfx = new Sfx();
  const hud = new Hud();
  const draft = new Draft();
  const tuner = new Tuner();
  const pacer = new Pacer();
  let mode: Mode = 'title';
  let game: Game;
  /** 0..1: thời gian đang bị làm chậm bao nhiêu. */
  let slow = 0;
  let slowDecay = 1;
  /** 0..1: thời gian đang bị ghìm lại để chọn nâng cấp. */
  let hold = 0;
  let overTimer = 0;
  let onOver: (() => void) | null = null;
  /** Ngọc vừa nhận từ con boss mới hạ: bảng thắng mở sẵn phần công dụng của nó. */
  let freshGem: SupportId | null = null;

  const slowDown = (amount: number, seconds: number) => {
    slow = amount;
    slowDecay = amount / seconds;
  };

  const listener: Listener = {
    cast: (a, s) => (view.cast(a, s), sfx.cast(s.knives)),
    hit: (e, d, c, x, y, a) => (view.hit(e, d, c, x, y, a), sfx.hit(c)),
    blink: (from, to) => (view.blink(from, to), sfx.blink()),
    cold: (e, d, c) => view.cold(e, d, c),
    freeze(e) {
      view.freeze(e);
      if (e.hp > 0) sfx.freeze();
    },
    thaw: (e) => (view.thaw(e), sfx.shatter()),
    kill(e, a) {
      view.kill(e, a);
      if (e.frozen > 0) sfx.shatter();
      if (e.kind !== 'boss') return sfx.kill();
      sfx.bossDeath();
      slowDown(0.85, 1.9);
      hud.banner(t.bossDown);
      // Có ngọc rơi thì chờ lâu hơn cho nó kịp bay về nhân vật
      finish(game.gems.some((g) => g.support) ? 3.4 : 2.6, () => showPanel('win'));
    },
    knifeGone: (k) => view.knifeGone(k),
    gem: () => (view.gem(), sfx.gem()),
    level: () => (view.level(), sfx.level(), hud.levelUp()),
    upgrade(id) {
      view.upgrade(id);
      const rare = UPGRADES[id].max === 1;
      sfx.pick(rare);
      hud.perks(game, id);
      if (rare) hud.banner(t.upgrades[id].name, t.upgrades[id].effect);
    },
    support(id) {
      freshGem = id;
      view.support(id);
      sfx.pick(true);
      hud.perks(game, id);
      hud.banner(t.supports[id].name, t.supports[id].short);
      // Chờ đọc xong dòng thông báo rồi bảng thắng mới mở
      overTimer = Math.max(overTimer, 1.7);
    },
    intensity: (n, up) => (view.intensity(n, up), sfx.intensity(n, up), hud.perks(game)),
    inspire: (n, up) => (view.inspire(n, up), sfx.inspire(n, up), hud.perks(game, up ? 'inspire' : undefined)),
    overload: (n, up) => (view.overload(n, up), sfx.overload(n, up), hud.perks(game, up ? 'overload' : undefined)),
    hurt: () => (view.hurt(), sfx.hurt()),
    playerDead() {
      sfx.lose();
      slowDown(0.8, 1.6);
      view.zoomTarget = 1.7;
      finish(1.9, () => showPanel('dead'));
    },
    shoot: (x, y, b) => (view.shoot(x, y, b), sfx.shoot(b)),
    rise(e) {
      view.rise(e);
      if (e.kind !== 'boss') return;
      sfx.rumble();
      hud.banner(t.boss, t.bossRise);
    },
    bossRoar: (e) => (view.bossRoar(e), sfx.roar()),
    bossSlam: (x, y, r) => (view.bossSlam(x, y, r), sfx.slam()),
    bossPhase(e) {
      view.bossPhase(e);
      sfx.roar();
      hud.banner(t.bossRage);
    },
  };

  /** Chờ `seconds` (thời gian thật) cho hiệu ứng diễn ra rồi mới mở bảng kết quả. */
  function finish(seconds: number, then: () => void): void {
    overTimer = seconds;
    onOver = then;
  }

  function newGame(): void {
    const god = $<HTMLInputElement>('optGod').checked;
    game = new Game(listener);
    game.godMode = god;
    view.attach(game);
    slow = hold = overTimer = 0;
    onOver = freshGem = null;
    hud.perks(game);
    resize();
  }

  function setMode(m: Mode): void {
    mode = m;
    document.body.classList.toggle('title', m === 'title');
    input.enabled = m === 'play';
    if (m === 'choose') input.dropStick();
    else if (m !== 'play') input.release();
  }

  function play(): void {
    $('panel').hidden = true;
    view.zoomTarget = 1;
    view.shift.x = view.shift.y = 0;
    game.running = true;
    if (mode === 'over') freshGem = null;
    setMode('play');
  }

  /** Vào ván mới: chọn kỹ năng khởi đầu rồi mới chơi. */
  function begin(): void {
    $('panel').hidden = true;
    view.zoomTarget = 1;
    view.shift.x = view.shift.y = 0;
    setMode('choose');
    draft.start(game, (id) => {
      game.learn(id);
      view.upgrade(id);
      sfx.pick(true);
      hud.perks(game, id);
      play();
    });
  }

  function openDraft(): void {
    setMode('choose');
    // Lên nhiều cấp một lúc thì chọn lần lượt từng cấp
    draft.levelUp(game.player.level - game.pending + 1, game.draft(), game, (id) => {
      setMode('play');
      game.choose(id);
    });
  }

  let panelKind: PanelKind = 'pause';

  function showPanel(kind: PanelKind): void {
    panelKind = kind;
    setMode(kind === 'pause' ? 'pause' : 'over');
    fillPanel();
    $('panel').hidden = false;
    $(kind === 'dead' ? 'restartBtn' : 'resumeBtn').focus({ preventScroll: true });
  }

  function fillPanel(): void {
    const kind = panelKind;
    $('panelTitle').textContent = { pause: t.paused, dead: t.dead, win: t.win }[kind];
    $('resumeBtn').hidden = kind === 'dead';
    $('resumeBtn').textContent = kind === 'win' ? t.endless : t.resume;
    $('restartBtn').classList.toggle('main', kind === 'dead');
    $('settings').hidden = kind !== 'pause';
    const note = (cls: string, icon: string, { name, rules }: { name: string; rules: string[] }, open = false) =>
      `<details class="${cls}" ${open ? 'open' : ''}><summary>${icon}<b>${name}</b></summary><ul>${rules.map((s) => `<li>${s}</li>`).join('')}</ul></details>`;
    const notes = SUPPORT_IDS.filter((id) => game.supports[id]).map((id) => note(id, SUPPORT_ICONS[id], t.supports[id], kind === 'win' && id === freshGem));
    if (game.frost) notes.push(note('chill', CHILL_ICON, t.chill), note('freeze', FREEZE_ICON, t.freeze));
    $('gems').innerHTML = notes.join('');
    const rows: [string, string][] = [[t.time, clockText(game.time)], [t.kills, String(game.kills)], [t.levelWord, String(game.player.level)]];
    $('stats').replaceChildren(
      ...rows.map(([k, v]) => {
        const box = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        box.append(dt, dd);
        return box;
      }),
    );
  }

  const pause = () => {
    if (mode === 'play' && !onOver) showPanel('pause');
  };

  $('startBtn').onclick = () => (sfx.unlock(), begin());
  $('pauseBtn').onclick = pause;
  $('resumeBtn').onclick = () => (sfx.unlock(), play());
  $('restartBtn').onclick = () => (sfx.unlock(), newGame(), begin());
  $('optSound').onchange = (e) => (sfx.on = (e.target as HTMLInputElement).checked);
  $('optShake').onchange = (e) => (view.shakeOn = (e.target as HTMLInputElement).checked);
  $('optFps').onchange = (e) => ($('fps').hidden = !(e.target as HTMLInputElement).checked);
  $('optGod').onchange = (e) => (game.godMode = (e.target as HTMLInputElement).checked);
  $('testLevel').onclick = () => (play(), game.levelUp());
  $('testBoss').onclick = () => (play(), game.spawnBoss());
  $('tuneBtn').onclick = () =>
    tuner.show(game, () => {
      hud.perks(game);
      fillPanel();
    });
  for (const el of document.querySelectorAll<HTMLElement>('[data-lang]'))
    el.onclick = () => {
      setLang(el.dataset.lang as Lang);
      hud.perks(game);
      if (mode === 'title') $('startBtn').textContent = t.start;
      else fillPanel();
    };
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (tuner.open) tuner.close();
      else if (mode === 'play') pause();
      else if (mode === 'pause') play();
    }
    if (mode === 'title' && document.activeElement === document.body && (e.code === 'Enter' || e.code === 'Space') && !$<HTMLButtonElement>('startBtn').disabled) {
      e.preventDefault();
      $('startBtn').click();
    }
  });
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    view.shakeOn = false;
    $<HTMLInputElement>('optShake').checked = false;
  }

  function resize(): void {
    view.pixelRatio = pacer.ratio(devicePixelRatio);
    view.resize(innerWidth, innerHeight);
    if (mode !== 'title') return;
    // Cận cảnh nhân vật giữa khoảng trống của tiêu đề và nút bắt đầu
    const tall = innerHeight > innerWidth;
    view.snapZoom((TITLE_ZOOM * Math.min(innerHeight, innerWidth * 1.2)) / 720 / view.baseScale);
    view.shift.y = tall ? -2 : 1;
  }
  addEventListener('resize', resize);
  pacer.onQuality = resize;

  newGame();
  // Vài bộ xương rình sẵn quanh nhân vật; bấm bắt đầu là chúng lao vào thật
  const reach = innerWidth / (view.baseScale * view.zoomTarget) / 2;
  for (const [x, y] of [[-0.52, -22], [0.6, -26], [-0.88, 36], [0.92, 32]]) game!.spawn('walker', x * Math.max(reach, 85), y);
  $<HTMLButtonElement>('startBtn').disabled = false;
  $('startBtn').textContent = t.start;
  if (import.meta.env.DEV) Object.assign(window, { dev: { view, pacer, get game() { return game; } } });

  const fps = $('fps');
  let fpsShown = '';
  requestAnimationFrame(function frame(now: number) {
    requestAnimationFrame(frame);
    const real = pacer.tick(now);
    if (real === 0) return;

    const frozen = mode === 'pause' || (mode === 'over' && !game.player.dead);
    slow = Math.max(0, slow - slowDecay * real);
    // Lên cấp: thời gian chùng dần rồi dừng hẳn, bảng chọn mới hiện; chọn xong thì trôi lại dần
    const waiting = mode === 'choose' || (mode === 'play' && game.pending > 0 && !onOver && !game.player.dead);
    hold = clamp01(hold + (waiting ? real / 0.34 : -real / 0.5));
    if (mode === 'play' && waiting && hold === 1) openDraft();
    const dt = frozen ? 0 : real * (1 - clamp01(slow)) * (1 - hold) ** 2;
    if (dt > 0) {
      input.read();
      game.move.x = input.x;
      game.move.y = input.y;
      // Khung hình dài thì chia nhỏ để va chạm vẫn chính xác
      const steps = Math.ceil(dt / (1 / 45));
      for (let i = 0; i < steps; i++) game.update(dt / steps);
    }
    // Lúc chọn thẻ, tóc và hiệu ứng vẫn trôi rất chậm cho cảnh khỏi đứng hình
    view.render(mode === 'choose' ? real * 0.1 : dt, real);
    hud.update(game, real);

    if (onOver && (overTimer -= real) <= 0) {
      const then = onOver;
      onOver = null;
      then();
    }
    const label = t.fps(pacer.fps);
    if (label !== fpsShown) fps.textContent = fpsShown = label;
  });
}

void boot();
