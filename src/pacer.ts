/** Nhịp khung hình: khử rung thời gian giữa các frame và tự hạ độ phân giải nếu máy đuối. */
export class Pacer {
  fpsText = '';
  onQuality: () => void = () => {};

  private last = 0;
  /** Chu kỳ quét màn hình ước lượng, ví dụ 1/60 hoặc 1/144 giây. */
  private period = 1 / 60;
  private quality = 1;
  private frames = 0;
  private since = 0;
  /** Số lần đo liên tiếp dưới 54 FPS (mỗi lần đo nửa giây). */
  private slowTicks = 0;
  /** Đang thử mức nét thấp hơn: còn bao nhiêu lần đo nữa thì kết luận. */
  private trial = 0;
  private before = 0;
  private previous = 1;
  private settled = false;

  ratio(device: number): number {
    return Math.max(0.6, Math.min(2, device) * this.quality);
  }

  /** Trả về số giây cần mô phỏng cho khung hình này. */
  tick(now: number): number {
    const raw = (now - this.last) / 1000;
    this.last = now;
    if (raw <= 0) return 0;
    if (raw > 0.25) {
      // Vừa quay lại từ tab khác
      this.frames = 0;
      this.since = 0;
      return this.period;
    }
    this.measure(raw);
    // Mốc thời gian của trình duyệt lệch vài phần nghìn giây; bám theo chu kỳ màn hình
    // để nhân vật trượt đều từng pixel thay vì hơi khựng.
    const beats = Math.max(1, Math.round(raw / this.period));
    if (Math.abs(raw - beats * this.period) < this.period * 0.22) {
      if (beats === 1) this.period += (raw - this.period) * 0.04;
      return Math.min(beats * this.period, 1 / 12);
    }
    this.period += (raw / beats - this.period) * 0.08;
    return Math.min(raw, 1 / 12);
  }

  private measure(raw: number): void {
    this.frames++;
    this.since += raw;
    if (this.since < 0.5) return;
    const fps = this.frames / this.since;
    this.fpsText = `${Math.round(fps)} FPS`;
    this.frames = 0;
    this.since = 0;
    this.adjust(fps);
  }

  private adjust(fps: number): void {
    if (this.trial > 0) {
      // Hạ độ phân giải mà không nhanh hơn thì nghẽn không nằm ở GPU: trả lại độ nét
      if (--this.trial > 0) return;
      if (fps < this.before * 1.06) {
        this.quality = this.previous;
        this.settled = true;
        this.onQuality();
      }
      return;
    }
    this.slowTicks = fps < 54 ? this.slowTicks + 1 : 0;
    if (this.settled || this.slowTicks < 4 || this.quality <= 0.5) return;
    this.slowTicks = 0;
    this.before = fps;
    this.previous = this.quality;
    this.quality = Math.max(0.5, this.quality * 0.8);
    this.trial = 3;
    this.onQuality();
  }
}
