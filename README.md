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

## Ethereal Knives

- Phóng dao theo hình vòng cung về phía kẻ địch gần nhất. Góc vòng cung cố định 100°.
- Cấp 1 có 1 dao, mỗi cấp thêm 1 dao, tối đa cấp 20.
- Trong một lượt tung chiêu, mỗi mục tiêu chỉ trúng tối đa một dao. Dao sau bay xuyên qua mục tiêu đã trúng.
- Dao biến mất khi trúng đích.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `src/config.ts` | Mọi con số cân bằng: sát thương, kinh nghiệm, nhịp sinh quái, boss |
| `src/sim/` | Luật chơi thuần, không phụ thuộc đồ hoạ, test được bằng Node |
| `src/gfx/` | Hình ảnh: nét vẽ vector (`art-*`), rig xương (`rig-*`), hiệu ứng, batch three.js |
| `src/ui/` | Giao diện HTML/CSS |

Không có sprite sheet nhiều khung. Mỗi nhân vật là một rig gồm nhiều mảnh, tư thế được tính lại ở từng khung hình nên animation mượt theo đúng tần số quét của màn hình.
