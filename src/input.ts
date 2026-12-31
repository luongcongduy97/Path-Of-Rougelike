/** Chỉ có di chuyển: bàn phím, hoặc giữ và kéo chuột/ngón tay như cần joystick. */
export class Input {
  x = 0;
  y = 0;
  enabled = false;

  private readonly keys = new Set<string>();
  private readonly stick: HTMLElement;
  private readonly knob: HTMLElement;
  private pointer = -1;
  private ox = 0;
  private oy = 0;
  private sx = 0;
  private sy = 0;

  constructor(surface: HTMLElement, stick: HTMLElement) {
    this.stick = stick;
    this.knob = stick.firstElementChild as HTMLElement;
    addEventListener('keydown', (e) => {
      if (!MOVES[e.code]) return;
      this.keys.add(e.code);
      if (this.enabled) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());

    surface.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.pointer >= 0) return;
      this.pointer = e.pointerId;
      surface.setPointerCapture(e.pointerId);
      this.ox = e.clientX;
      this.oy = e.clientY;
      this.sx = this.sy = 0;
      stick.style.translate = `${e.clientX}px ${e.clientY}px`;
      this.knob.style.translate = '0 0';
      stick.classList.add('on');
    });
    surface.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointer) return;
      const R = 52;
      let dx = e.clientX - this.ox;
      let dy = e.clientY - this.oy;
      const d = Math.hypot(dx, dy);
      if (d > R) {
        // Gốc joystick trôi theo ngón tay nên đổi hướng luôn nhạy
        this.ox += dx * (1 - R / d);
        this.oy += dy * (1 - R / d);
        dx *= R / d;
        dy *= R / d;
        stick.style.translate = `${this.ox}px ${this.oy}px`;
      }
      const k = Math.min(1, d / 26);
      this.sx = d < 5 ? 0 : (dx / Math.hypot(dx, dy)) * k;
      this.sy = d < 5 ? 0 : (dy / Math.hypot(dx, dy)) * k;
      this.knob.style.translate = `${dx}px ${dy}px`;
    });
    for (const type of ['pointerup', 'pointercancel'] as const)
      surface.addEventListener(type, (e) => {
        if (e.pointerId === this.pointer) this.dropStick();
      });
  }

  /** Thả cần điều khiển nhưng vẫn nhớ phím đang giữ, để chọn thẻ xong là chạy tiếp. */
  dropStick(): void {
    this.pointer = -1;
    this.sx = this.sy = 0;
    this.stick.classList.remove('on');
  }

  release(): void {
    this.keys.clear();
    this.dropStick();
  }

  read(): void {
    let x = this.sx;
    let y = this.sy;
    for (const k of this.keys) {
      x += MOVES[k][0];
      y += MOVES[k][1];
    }
    const d = Math.hypot(x, y);
    this.x = d > 1 ? x / d : x;
    this.y = d > 1 ? y / d : y;
  }
}

const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
