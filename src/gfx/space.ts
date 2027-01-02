// Luật chơi tính bằng đơn vị của Path of Exile trên mặt đất phẳng; màn hình nhìn xiên từ trên xuống.

/** Một đơn vị dài chừng này điểm vẽ. Nhân vật cao 65 điểm, tức khoảng 18 đơn vị như trong game. */
export const UNIT = 3.6;
/** Nhìn xiên nên chiều dọc mặt đất bị ép lại chừng này lần. */
export const SQUASH = 1.35;

export const toX = (x: number) => x * UNIT;
export const toY = (y: number) => (y * UNIT) / SQUASH;
export const fromX = (x: number) => x / UNIT;
export const fromY = (y: number) => (y * SQUASH) / UNIT;
/** Hướng trên mặt đất đổi sang hướng nhìn thấy trên màn hình. */
export const toAngle = (a: number) => Math.atan2(Math.sin(a) / SQUASH, Math.cos(a));
