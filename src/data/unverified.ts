/** Những con số KHÔNG tìm được nguồn, đang đặt tạm. Chơi game thật thấy khác thì sửa ở đây.
 *  Mọi con số khác trong thư mục data đều có nguồn. */
export const UNVERIFIED = {
  /** Cung dao rộng bao nhiêu độ. Wiki chỉ nói góc này cố định, không phụ thuộc con trỏ chuột. */
  arcDegrees: 100,
  /** Bán kính va chạm của một con dao. */
  knifeRadius: 1,
  /** Dao rời tay lúc đã qua chừng này phần của thời gian niệm. */
  castPoint: 0.5,
  /** Tốc độ đi của Restless Skeleton, đơn vị mỗi giây. File game chỉ ghi nhãn "very_slow_movement". */
  skeletonSpeed: 18,
  skeletonRadius: 2,
  /** Hai bộ xương đứng gần nhau nhất chừng này, tính từ tâm tới tâm. */
  skeletonSpacing: 6.5,
  /** Lưỡi kiếm chạm tới lúc đã qua chừng này phần của thời gian đánh. */
  attackPoint: 0.5,
  /** Số đơn vị nhìn thấy theo chiều dọc màn hình. */
  viewHeight: 140,
};
