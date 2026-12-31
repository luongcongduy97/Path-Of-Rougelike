import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/latin-800.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import '@fontsource/grenze-gotisch/latin-600.css';
import '@fontsource/grenze-gotisch/vietnamese-600.css';
import './ui/style.css';

import { Sfx } from './audio.ts';
import { BOSS } from './config.ts';
import { clamp01 } from './gfx/ease.ts';
import { View } from './gfx/view.ts';
import { Input } from './input.ts';
import { Pacer } from './pacer.ts';
import { Game, type Listener } from './sim/game.ts';
import { $, clockText, Hud } from './ui/hud.ts';

type Mode = 'title' | 'play' | 'pause' | 'over';

const TITLE_ZOOM = 3;

async function boot(): Promise<void> {
  // Chữ số sát thương được vẽ vào texture nên phải có font trước
  await Promise.race([document.fonts.load('800 21px "Be Vietnam Pro"', '0123'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  const canvas = $<HTMLCanvasElement>('stage');
  const view = new View(canvas);
  const input = new Input(canvas, $('stick'));
  const sfx = new Sfx();
  const hud = new Hud();
  const pacer = new Pacer();
  let mode: Mode = 'title';
  let game: Game;
  /** 0..1: thời gian đang bị làm chậm bao nhiêu. */
  let slow = 0;
  let slowDecay = 1;
  let overTimer = 0;
  let onOver: (() => void) | null = null;

  const slowDown = (amount: number, seconds: number) => {
    slow = amount;
    slowDecay = amount / seconds;
  };

  const listener: Listener = {
    cast: (a, n) => (view.cast(a, n), sfx.cast(n)),
    hit: (e, d, c, x, y, a) => (view.hit(e, d, c, x, y, a), sfx.hit(c)),
    kill(e, a) {
      view.kill(e, a);
      if (e.kind !== 'boss') return sfx.kill();
      sfx.bossDeath();
      slowDown(0.85, 1.9);
      hud.banner(`${BOSS.name} đã gục ngã`);
      finish(2.6, () => showPanel('win'));
    },
    knifeGone: (k) => view.knifeGone(k),
    gem: () => (view.gem(), sfx.gem()),
    level: (lv) => (view.level(), sfx.level(), hud.levelUp(lv)),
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
      hud.banner(BOSS.name, 'Mặt đất rung chuyển');
    },
    bossRoar: (e) => (view.bossRoar(e), sfx.roar()),
    bossSlam: (x, y, r) => (view.bossSlam(x, y, r), sfx.slam()),
    bossPhase(e) {
      view.bossPhase(e);
      sfx.roar();
      hud.banner(`${BOSS.name} nổi giận`);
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
    slow = overTimer = 0;
    onOver = null;
    resize();
  }

  function setMode(m: Mode): void {
    mode = m;
    document.body.classList.toggle('title', m === 'title');
    input.enabled = m === 'play';
    if (m !== 'play') input.release();
  }

  function play(): void {
    $('panel').hidden = true;
    view.zoomTarget = 1;
    view.shift.x = view.shift.y = 0;
    game.running = true;
    setMode('play');
  }

  function showPanel(kind: 'pause' | 'dead' | 'win'): void {
    setMode(kind === 'pause' ? 'pause' : 'over');
    $('panelTitle').textContent = { pause: 'Tạm dừng', dead: 'Bạn đã gục ngã', win: `Đã hạ ${BOSS.name}` }[kind];
    $('resumeBtn').hidden = kind === 'dead';
    $('resumeBtn').textContent = kind === 'win' ? 'Chơi vô tận' : 'Chơi tiếp';
    $('restartBtn').classList.toggle('main', kind === 'dead');
    $('settings').hidden = kind !== 'pause';
    const rows: [string, string][] = [['Thời gian', clockText(game.time)], ['Hạ gục', String(game.kills)], ['Số dao', String(game.player.level)]];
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
    $('panel').hidden = false;
    $(kind === 'dead' ? 'restartBtn' : 'resumeBtn').focus({ preventScroll: true });
  }

  const pause = () => {
    if (mode === 'play' && !onOver) showPanel('pause');
  };

  $('startBtn').onclick = () => (sfx.unlock(), play());
  $('pauseBtn').onclick = pause;
  $('resumeBtn').onclick = () => (sfx.unlock(), play());
  $('restartBtn').onclick = () => (sfx.unlock(), newGame(), play());
  $('optSound').onchange = (e) => (sfx.on = (e.target as HTMLInputElement).checked);
  $('optShake').onchange = (e) => (view.shakeOn = (e.target as HTMLInputElement).checked);
  $('optFps').onchange = (e) => ($('fps').hidden = !(e.target as HTMLInputElement).checked);
  $('optGod').onchange = (e) => (game.godMode = (e.target as HTMLInputElement).checked);
  $('testLevel').onclick = () => (play(), game.levelUp());
  $('testBoss').onclick = () => (play(), game.spawnBoss());
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (mode === 'play') pause();
      else if (mode === 'pause') play();
    }
    if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space') && !$<HTMLButtonElement>('startBtn').disabled) {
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
  $('startBtn').textContent = 'Bắt đầu';
  if (import.meta.env.DEV) Object.assign(window, { dev: { view, pacer, get game() { return game; } } });

  const fps = $('fps');
  let fpsShown = '';
  requestAnimationFrame(function frame(now: number) {
    requestAnimationFrame(frame);
    const real = pacer.tick(now);
    if (real === 0) return;

    const frozen = mode === 'pause' || (mode === 'over' && !game.player.dead);
    slow = Math.max(0, slow - slowDecay * real);
    const dt = frozen ? 0 : real * (1 - clamp01(slow));
    if (dt > 0) {
      input.read();
      game.move.x = input.x;
      game.move.y = input.y;
      // Khung hình dài thì chia nhỏ để va chạm vẫn chính xác
      const steps = Math.ceil(dt / (1 / 45));
      for (let i = 0; i < steps; i++) game.update(dt / steps);
    }
    view.render(dt, real);
    hud.update(game, real);

    if (onOver && (overTimer -= real) <= 0) {
      const then = onOver;
      onOver = null;
      then();
    }
    if (pacer.fpsText !== fpsShown) fps.textContent = fpsShown = pacer.fpsText;
  });
}

void boot();
