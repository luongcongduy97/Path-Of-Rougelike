# Path of Rougelike

Game roguelike bullet hell 2D chạy trên web bằng three.js. Nhân vật tự đánh, người chơi chỉ di chuyển.

## Chạy

```bash
npm install
npm run dev
```

`npm run build` tạo ra một tệp duy nhất `dist/index.html`, mở trực tiếp bằng trình duyệt là chơi được. `npm test` kiểm tra luật chơi.

## Cách chơi

- **Di chuyển:** WASD hoặc phím mũi tên. Trên điện thoại (hoặc bằng chuột): giữ và kéo.
- **Tạm dừng:** Esc hoặc P. Trong bảng tạm dừng có công cụ thử nghiệm: tăng cấp, gọi boss, bất tử.
- Boss Cốt Vương xuất hiện ở phút 2:30.

## Tài liệu thiết kế

Yêu cầu, luật chơi, con số cân bằng, phong cách hình ảnh và cấu trúc code đều nằm trong [DESIGN.md](DESIGN.md).
