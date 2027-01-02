/** Điều khiển như Path of Exile: chuột trái để đi, giữ chuột phải hoặc Q để dùng kỹ năng, WASD cũng đi được. */
export class Input {
  /** Vị trí con trỏ trong màn chơi, tính bằng điểm ảnh CSS. */
  px = 0;
  py = 0;
  /** Đang giữ chuột trái, hoặc vừa bấm mà khung hình trước chưa kịp xử lý. */
  walking = false;

  private left = false;
  private right = false;
  private readonly keys = new Set<string>();

  constructor(surface: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'range' && e.code.startsWith('Arrow')) return;
      if (e.ctrlKey || e.metaKey || e.altKey || !(MOVES[e.code] || e.code === 'KeyQ')) return;
      this.keys.add(e.code);
      e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());

    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    surface.addEventListener('pointerdown', (e) => {
      // Bấm vào màn chơi thì bỏ chọn thanh kéo, để phím mũi tên lại điều khiển nhân vật
      (document.activeElement as HTMLElement | null)?.blur();
      surface.setPointerCapture(e.pointerId);
      this.track(e, surface);
      if (e.button === 0) this.left = this.walking = true;
      if (e.button === 2) this.right = true;
    });
    // Khi đã giữ một nút, trình duyệt báo nút thứ hai qua pointermove nên phải đọc `buttons`
    surface.addEventListener('pointermove', (e) => {
      this.track(e, surface);
      if (!this.left && e.buttons & 1) this.walking = true;
      this.left = (e.buttons & 1) > 0;
      this.right = (e.buttons & 2) > 0;
    });
    for (const type of ['pointerup', 'pointercancel'] as const) surface.addEventListener(type, () => (this.left = this.right = false));
  }

  private track(e: PointerEvent, surface: HTMLElement): void {
    const box = surface.getBoundingClientRect();
    this.px = e.clientX - box.left;
    this.py = e.clientY - box.top;
  }

  release(): void {
    this.keys.clear();
    this.left = this.right = this.walking = false;
  }

  get casting(): boolean {
    return this.right || this.keys.has('KeyQ');
  }

  get steer(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    for (const k of this.keys) {
      x += MOVES[k]?.[0] ?? 0;
      y += MOVES[k]?.[1] ?? 0;
    }
    return { x, y };
  }

  /** Gọi sau khi đã đọc xong ý muốn của khung hình này. */
  done(): void {
    this.walking = this.left;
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
