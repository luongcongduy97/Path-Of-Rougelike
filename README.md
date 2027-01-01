# Path of Rougelike

Game roguelike bullet hell 2D chạy trên web bằng three.js. Nhân vật tự đánh, người chơi chỉ di chuyển.

## Chạy game trên máy tính

**Bước 1. Cài Node.js** (chỉ làm một lần). Vào https://nodejs.org, tải bản LTS và cài như phần mềm bình thường.

**Bước 2. Tải dự án về.** Trên trang GitHub của dự án, bấm nút xanh **Code**, chọn **Download ZIP**, rồi giải nén.

**Bước 3. Mở cửa sổ dòng lệnh ngay trong thư mục dự án** (thư mục có tệp `package.json`).

- Windows: mở thư mục đó, bấm vào thanh địa chỉ, gõ `cmd` rồi Enter.
- macOS: bấm chuột phải vào thư mục, chọn **New Terminal at Folder**.

**Bước 4. Cài thư viện** (chỉ làm lần đầu, hoặc sau khi tải bản mới):

```bash
npm install
```

**Bước 5. Chạy game:**

```bash
npm start
```

Trình duyệt tự mở game. Nếu không, mở địa chỉ hiện ra trong cửa sổ dòng lệnh, thường là http://localhost:5173. Muốn tắt thì bấm Ctrl + C.

Không mở trực tiếp tệp `index.html` ở thư mục gốc được, vì nó cần bước 5 để dịch code.

### Tạo một tệp để gửi cho người khác

```bash
npm run build
```

Lệnh này tạo `dist/index.html`. Bấm đúp vào tệp đó là chơi được, không cần cài gì.

## Cách chơi

- **Di chuyển:** WASD hoặc phím mũi tên. Trên điện thoại (hoặc bằng chuột): giữ và kéo.
- **Tạm dừng:** Esc hoặc P. Trong bảng tạm dừng có công cụ thử nghiệm: tăng cấp, gọi trùm, bất tử, và **Chỉnh nâng cấp** để đặt tay từng nâng cấp.
- **Kỹ năng:** vào game chọn một trong hai. Phi Đao Hư Ảo tự phóng dao vào kẻ địch gần nhất. Dịch Chuyển Băng Giá tự dịch chuyển theo hướng đang chạy khi có quái ở gần; đứng yên thì giữ chiêu lại. Kỹ năng còn lại học được khi lên cấp.
- **Lên cấp:** chọn một thẻ nâng cấp bằng chuột, ngón tay, phím 1, 2, 3 hoặc phím mũi tên rồi Enter.
- **Ngôn ngữ:** chọn Tiếng Việt hoặc English ở màn hình đầu hoặc trong bảng tạm dừng.
- Trùm Cốt Vương xuất hiện ở phút 2:30. Mỗi lần hạ trùm được một viên ngọc hỗ trợ ngẫu nhiên. Chọn **Chơi vô tận** để dùng tiếp:
  - **Ngọc Nhất Điểm (Pinpoint):** thêm 3 dao, đứng yên phóng dao thì dồn sức vào ít dao hơn nhưng mạnh hơn.
  - **Ngọc Cường Độ Quá Tải (Overloaded Intensity):** mất Cường độ khi di chuyển thì tăng chí mạng. Chỉ rơi khi đã có Pinpoint.
  - **Ngọc Cường Hoá (Empower):** mọi nâng cấp thường tăng thêm 3 cấp.
  - **Ngọc Cảm Hứng (Inspiration):** tung chiêu nhanh hơn, tung chiêu nhiều thì tăng chí mạng.
  - **Ngọc Kiếm Phép (Spellblade):** mỗi cú đánh thêm sát thương phép bằng 60% sát thương vật lý.

## Tài liệu thiết kế

Yêu cầu, luật chơi, con số cân bằng, phong cách hình ảnh và cấu trúc code đều nằm trong [DESIGN.md](DESIGN.md). Kiểm tra luật chơi bằng `npm test`.
