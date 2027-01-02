// Công thức chiến đấu của Path of Exile. Không phụ thuộc vào trạng thái ván chơi.

/** Phần sát thương vật lý bị giáp chặn, 0..`cap`. Đòn càng nhỏ so với giáp thì bị chặn càng nhiều. */
export function armourReduction(armour: number, damage: number, cap: number): number {
  return damage > 0 ? Math.min(cap, armour / (armour + 5 * damage)) : 0;
}

/** Tỉ lệ đánh trúng của đòn đánh thường, phần trăm nguyên từ 5 tới 100. Phép thì luôn trúng. */
export function hitChance(accuracy: number, evasion: number): number {
  return Math.min(100, Math.max(5, Math.round((125 * accuracy) / (accuracy + (evasion / 5) ** 0.9))));
}

/** Né tránh kiểu "entropy": cộng dồn tỉ lệ trúng, đủ 100 thì trúng. Nhờ vậy không có chuỗi hên xui.
 *  Mọi quái đánh vào một người dùng chung bộ đếm này. */
export class Entropy {
  private value = 0;
  private last = -Infinity;
  private readonly random: () => number;

  constructor(random: () => number) {
    this.random = random;
  }

  hits(chance: number, now: number): boolean {
    // Quá 100 nhịp máy chủ (3,33 giây) không bị đánh thì gieo lại từ đầu
    if (now - this.last > 100 / 30) this.value = Math.floor(this.random() * 100);
    this.last = now;
    this.value += chance;
    if (this.value < 100) return false;
    this.value -= 100;
    return true;
  }
}
