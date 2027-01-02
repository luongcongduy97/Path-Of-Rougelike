@DESIGN.md

# Khi làm việc trong dự án này

- Nắm dự án qua `DESIGN.md` ở trên. Chỉ mở những tệp code mà việc đang làm cần tới.
- Làm từng bước nhỏ nhất. Chỉ làm thứ chủ dự án yêu cầu ở bước này, đừng làm trước bước sau.
- Con số và luật của Path of Exile phải lấy từ nguồn (mục 2 của `DESIGN.md`), ghi nguồn cạnh số trong `src/data/`. Không tìm được nguồn thì đặt vào `src/data/unverified.ts` và báo cho chủ dự án biết.
- Chỉ số có khoảng (cấp ngọc, chất lượng, chỉ số gieo trên đồ...) thì luôn lấy mức cao nhất, không làm thanh kéo.
- Một chỉ số có nhiều bậc trên đồ (ví dụ 25% và 40% increased Damage) thì chỉ giữ bậc cao nhất.
- Đồ và ngọc không còn kiếm được vẫn làm đầy đủ, theo phiên bản mới nhất mà món đó từng tồn tại. Đừng bỏ món nào vì nó không còn rơi.
- Chủ dự án đưa yêu cầu mới hoặc đổi yêu cầu cũ: ghi vào mục 1 của `DESIGN.md` trong cùng commit với code, và thêm một dòng vào nhật ký.
- Chữ trong bảng ngọc, đồ, tên quái: giữ nguyên tiếng Anh như trong game. Phần còn lại của giao diện viết tiếng Việt.
- Trước khi commit: `npm test` và `npm run build` phải đạt.
- Làm xong thì commit và đẩy thẳng lên `main` để chủ dự án tải về thử ngay, không tạo nhánh riêng.
- Dự án chỉ chạy trên máy của chủ dự án. Không đăng lên trang chơi thử hay nơi nào khác.
- Trả lời chủ dự án bằng tiếng Việt.
