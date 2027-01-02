# Path of Rougelike: công cụ thử build Path of Exile

Đọc file này là nắm được toàn bộ dự án mà không cần đọc từng dòng code.

- Cập nhật lần cuối: 02/01/2027
- Phiên bản Path of Exile đang bám theo: **3.30** (Path of Exile 1)
- Giai đoạn: bước 1, mới có Ethereal Knives với đủ hai bản biến thể, một nhân vật, một loại quái, vài món đồ và các điểm nội tại cho phép

Ngày 02/01/2027 chủ dự án đổi hẳn ý tưởng và cho bỏ hết để làm lại. Game roguelike cũ nằm ở commit `02f9b8d`, chỉ còn giữ lại bộ máy vẽ cùng hình nhân vật và bộ xương.

## 1. Yêu cầu của chủ dự án

Chỉ sửa khi chủ dự án nói thay đổi.

| # | Yêu cầu | Trạng thái |
| --- | --- | --- |
| 1 | Dùng để thử xem một build hoạt động ra sao trước khi chơi game thật | Đang làm |
| 2 | Chiến đấu giống Path of Exile nhất có thể; chỉ số của đồ và nhân vật đúng nhất có thể | Đang làm |
| 3 | Chỉ tập trung vào chiến đấu: một bản đồ kiểu bullet hell, quái sinh ra để đánh | Xong phần cơ bản |
| 4 | Làm từng bước nhỏ nhất | |
| 5 | Chỉ chạy trên máy của chủ dự án, không cho người khác chơi, không bán | |
| 6 | Dữ liệu ngọc Ethereal Knives theo ảnh chủ dự án đưa, đối chiếu với trang poewiki chủ dự án gửi | Xong |
| 7 | Một nhân vật đã gắn ngọc này | Xong |
| 8 | Một loại quái để thử | Xong |
| 9 | Nhân vật tự đánh, người chơi không cần bấm nút đánh, vì chủ yếu để thử build | Xong |
| 10 | Làm xong thì đẩy thẳng lên `main`, không cần nhánh riêng | |
| 11 | Ring of Blades và các enchant mũ cho Ethereal Knives, theo bảng poewiki chủ dự án gửi | Xong |
| 12 | Đồ không còn kiếm được ở giải mới vẫn cho vào đầy đủ, theo phiên bản mới nhất mà chúng từng tồn tại, vì chỉ để thử | Áp dụng cho mọi món |
| 13 | Chỉ số có khoảng thì luôn lấy mức cao nhất, không cần thanh điều chỉnh. Ví dụ ngọc luôn cấp 20, chất lượng luôn 20% | Áp dụng cho mọi chỉ số của build |
| 14 | Các lựa chọn trùng chỉ số thì chỉ giữ bậc cao nhất, bỏ bậc thấp hơn | Áp dụng cho mọi món |
| 15 | Thêm các skin của ngọc Ethereal Knives: Ethereal Stars, Ebony, Sawblade, Illusionist | Xong |
| 16 | Ngọc Ethereal Knives of Lingering Blades, theo trang poewiki chủ dự án gửi | Xong |
| 17 | Ngọc Ethereal Knives of the Massacre, theo trang poewiki chủ dự án gửi | Xong |
| 18 | Luật của phép (Spell), theo trang poewiki chủ dự án gửi: không xét chính xác và né tránh, bị spell suppression giảm sát thương | Xong |
| 19 | Các điểm nội tại cho increased Spell Damage, theo bảng ở trang Spell của poewiki chủ dự án gửi | Xong |
| 20 | Các điểm nội tại cho Spell Critical Strike Chance và Multiplier, theo bảng ở cùng trang đó | Xong |

**Ethereal Knives trong ảnh:** Spell, Projectile, Physical. Level 1–20, 5–20 Mana, Cast Time 0,60 giây, Critical Strike Chance 10%, Effectiveness of Added Damage 210–250%. Yêu cầu Level 1–70, 0–98 Dex, 0–68 Int. Deals (7–1104) to (11–1656) Physical Damage, Fires (10–15) Projectiles. Chất lượng 1–20% cho 1–20% more Projectile Speed.

**Chủ dự án nói từ trước và vẫn đúng với game thật:** một mục tiêu không trúng quá một dao mỗi lượt; góc vòng cung cố định, không phụ thuộc con trỏ.

## 2. Nguồn dữ liệu

| Nguồn | Lấy gì |
| --- | --- |
| https://poedb.tw/us/Ethereal_Knives | Bảng ngọc, tốc độ và thời gian bay của dao (phần wiki) |
| Ảnh chụp trong game chủ dự án đưa ngày 02/01/2027 (10 dao đang bay) | Độ rộng cung dao, độ lệch hướng, độ nhanh chậm giữa các dao |
| https://repoe-fork.github.io (`gems`, `default_monster_stats`, `characters`) | File game 3.30.0.9.2: từng cấp ngọc, chỉ số quái theo cấp, chỉ số gốc của lớp nhân vật |
| https://repoe-fork.github.io/pob-data/poe1/Misc.json | Hằng số của nhân vật và quái, hệ số máu trong bản đồ |
| https://poedb.tw/us/Restless_Skeleton | Hệ số riêng của con quái |
| poedb, phần wiki của Armour, Evasion, Critical_strike, Projectile, Distance | Luật chiến đấu |

- poewiki.net chặn đọc tự động, đừng thử lại.
- **Ethereal Knives, đối chiếu với poewiki ngày 02/01/2027** (chủ dự án dán nội dung trang): 40 cấp khớp hết về sát thương, số dao, mana, hiệu quả sát thương cộng thêm.
  - Tốc độ dao xê dịch ±40%, theo poewiki. File game ghi 50; có lúc đã hiểu là ±25% theo cách game diễn giải chỉ số cùng họ, nhưng ảnh trong game bác bỏ: con xa nhất bay gấp ít nhất 1,76 lần con gần nhất, còn ±25% nhiều nhất là 1,67.
  - Một chỗ lệch, dự án giữ số của file game: Dex/Int cấp 5, 11, 14: 19/14, 53/37, 69/48 thay vì 19/0, 52/36, 68/48. poedb và file game giống nhau, và một công thức duy nhất ra đúng mọi ô.
- **Ethereal Knives of Lingering Blades** (chủ dự án dán trang poewiki ngày 02/01/2027): 40 cấp khớp hết file game, và chỉ khác bản thường ở số dao. Dex/Int cấp 5, 11, 14 lệch như trên.
- **Ethereal Knives of the Massacre** (chủ dự án dán trang poewiki ngày 02/01/2027): 40 cấp khớp hết file game, trừ ba ô Dex/Int như trên.
- **Ring of Blades, enchant mũ, mod Crucible** (chủ dự án dán bảng của poewiki ngày 02/01/2027): chữ, con số, cấp đồ và tỉ lệ ra đều khớp `mods` của file game 3.30.
- **Spell và spell suppression** (chủ dự án dán trang Spell của poewiki ngày 02/01/2027):
  - Chặn 40% sát thương: chữ giải thích trong file game 3.30 (`stat_translations`). Phần wiki của poedb ghi một nửa là số cũ. Cùng trang đó ghi mỗi cú trúng gieo riêng, và nhân vật không có sẵn tỉ lệ suppress.
  - Tính sau giáp: Mark_GGG trả lời trên reddit năm 2022, xem lại ở https://devtrackers.gg/pathofexile/p/8192ae85-when-does-spell-suppression-happen-in-the-damage-calculation
  - Mod bản đồ Oppressive: `MapUberModMonsterSuppress` trong `mods` của file game, khớp trang Spell_suppression của poedb.
- **Điểm nội tại Spell Damage và chí mạng của phép** (chủ dự án dán các bảng của poewiki ngày 02/01/2027): mọi dòng khớp cây nội tại trong file game 3.30 (`passive_skill_trees/Default.json` của repoe-fork). Số bản của mỗi điểm lấy từ file đó. Mystic Talents cũng cho Spell Damage nhưng trong file không nối với điểm nào, nên không lấy được và không đưa vào.
- **Giáp của quái:** file game 3.30 và trang quái của poedb cho giáp gấp khoảng 2,4 lần Path of Building 2.69.1 và bảng tổng hợp của poedb (28.790 so với 12.009 ở cấp 68). Bản Path of Building đó chưa có kỹ năng mới của 3.30 nên vẫn là số cũ. Dự án dùng số của 3.30.
- **Chính xác của quái:** trang quái của poedb ghi gấp đôi file game. Dự án dùng số của file game. Hiện chưa ảnh hưởng gì, vì nhân vật chưa có né tránh nên quái luôn đánh trúng.

## 3. Đang có gì

**Điều khiển:** WASD hoặc chuột trái để đi (giữ hoặc bấm một điểm). Esc tạm dừng, Tab ẩn hiện bảng bên phải.

**Tự đánh:** đứng yên thì tự phóng vào con gần nhất nằm trong tầm của con dao chậm nhất (21,6 đơn vị với chất lượng 20%), như cách game chọn khoảng cách dùng kỹ năng này theo lời Mark_GGG (diễn đàn, chủ đề 30765). Niệm phép phải đứng yên như trong game, nên đang đi thì không đánh; nếu để đánh trước thì hễ có quái gần là không chạy được nữa. Muốn đi giữa lúc niệm thì niệm xong lượt đó mới đi. Tắt được trong bảng. Giữ chuột phải hoặc Q thì vẫn tự tay phóng về phía con trỏ.

**Mức cao nhất:** nhân vật luôn cấp 100, ngọc luôn cấp 20 chất lượng 20%, chỉ số gieo trên đồ luôn tối đa. Chỉ còn hai thanh kéo là cấp quái và số quái, vì đó là thứ để thử build lên chứ không phải chỉ số của build. Quái mặc định cấp 68, nơi bắt đầu đánh bản đồ.

**Nhân vật:** Shadow, vì là lớp được tặng Ethereal Knives ở nhiệm vụ đầu. Str 14, Dex 23, Int 23.

- Máu = 38 + 12 × cấp + Str / 2. Năng lượng = (34 + 6 × cấp + Int / 2 + phần cộng thẳng) × (1 + increased). Hồi 1,75% năng lượng tối đa mỗi giây, không tự hồi máu.
- Né tránh 15, mỗi 5 Dex tăng 1%. Tốc độ chạy 37 đơn vị mỗi giây (10 đơn vị là 1 mét).
- Niệm phép thì đứng yên cho tới hết thời gian niệm. Thiếu năng lượng thì không niệm được.
- Chưa đủ Dex, Int thì số yêu cầu hiện đỏ nhưng **vẫn cho dùng**, vì chưa có đủ đồ và cây nội tại để bù. Trong game thật sẽ không dùng được.

**Ethereal Knives:** cấp 20, chất lượng 20%. Dữ liệu có sẵn tới cấp 40 để dùng khi có đồ cộng cấp; khi đó yêu cầu vẫn tính theo cấp 21. Mỗi lượt phóng đủ số dao theo cấp, chia đều trong cung cố định 85° rồi mỗi con lệch hướng ngẫu nhiên tới 12°. Vì vậy một mục tiêu đứng xa có thể lọt giữa hai dao. Dao bay 120 đơn vị mỗi giây trong 0,25 giây (khoảng 30 đơn vị, thành 36 nhờ chất lượng 20%), mỗi dao nhanh chậm ngẫu nhiên tới 40%. Trúng ai thì mất dao. Chí mạng 10%, gieo một lần cho cả lượt, gấp 1,5; điểm nội tại tăng được cả hai.

**Ethereal Knives of Lingering Blades:** chọn ở ô "Ngọc" trên cùng của bảng. Giống bản thường về sát thương, mana, thời gian niệm, cung dao, tốc độ dao. Khác ở chỗ:

- 10 dao ở cấp 20, chất lượng 20% cho thêm 2 dao (không cho tốc độ), tổng 12.
- Mỗi dao phóng ra đều cắm lại trên đất thành Lingering Blade, ở nơi trúng đích hoặc cuối đường bay. Kéo dài 6 giây, nhiều nhất 40 con; dư thì con cũ nhất biến mất.
- **Lingering Blade tự nó không gây sát thương.** Nó chỉ để kỹ năng khác dùng tới, như Blade Blast hay Animate Weapon (nguồn: poedb, "can be used by specific skills"). Đổi sang ngọc khác thì dao đã cắm vẫn còn tới khi hết giờ.
- Đồ, enchant và skin dùng chung với bản thường.

**Ethereal Knives of the Massacre:** tự phóng dao thành vòng tròn quanh người, không cần đồ. Ở cấp 20: 949–1423 sát thương, 25 Mana, niệm 0,75 giây, 16 dao cộng 3 dao nhờ chất lượng 20% là 19. Chất lượng không cho tốc độ. Cách chia vòng tròn giống Ring of Blades (poewiki: "Its effect is identical to Ring of Blades"). Mang thêm Ring of Blades thì chỉ được phần 15% sát thương; enchant vòng tròn thì không thêm gì.

Cả ba bản khai báo trong `GEMS` ở `src/data/ethereal-knives.ts`.

**Đồ cho Ethereal Knives** (`src/data/gear.ts`), bật tắt trong bảng bên phải:

- Ring of Blades: 15% increased Global Physical Damage (trong game gieo từ 10 tới 15), phóng dao thành vòng tròn. Trong game cần 40 Dexterity trong vùng ảnh hưởng; chưa có các điểm Dexterity trên cây nội tại nên coi như đã đủ.
- Enchant mũ, chọn một trong bốn: 40% increased Damage, 30% increased Projectile Speed, phóng thành vòng tròn, xuyên thêm 1 mục tiêu. Hai bậc thấp hơn (25% Damage, 20% Projectile Speed) đã bỏ theo yêu cầu 14. Bản cuối còn kiếm được: 3.19 với enchant xuyên, 3.22 với các enchant còn lại.
- increased của các món cộng dồn rồi mới nhân. "more" của chất lượng nhân riêng.
- Vòng tròn: số dao giữ nguyên, chia đều 360°, con đầu bay về phía đang ngắm.
- Xuyên: trúng xong bay tiếp, mỗi mục tiêu vẫn chỉ trúng một dao mỗi lượt.
- Hai mod Crucible "requires 1/2 fewer Projectiles Fired to leave each Lingering Blade" không đưa vào bảng vì không còn tác dụng: bản thường không để lại Lingering Blade, còn bản Lingering Blades hiện đã để lại một con cho mỗi dao (trước 3.23 là ba dao một con), không bớt được nữa. Kiểm tra lại ngày 02/01/2027 theo câu hỏi của chủ dự án: trong file game 3.30, bản thường không có chỉ số `ethereal_knives_blade_left_in_ground_for_every_X_projectiles` mà hai mod này trừ vào, nên không dùng được.

**Điểm nội tại cho phép** (`src/data/passives.ts`), bật tắt từng dòng trong bảng, mặc định tắt hết. Có 30 điểm trong 18 dòng, chia hai nhóm:

- **Spell Damage**, 15 điểm: tổng 178% increased Spell Damage, 5% Cast Speed, 30% Spell Critical Strike Chance, +55 Int, +10 Str, +36 và 5% năng lượng.
- **Spell Critical Strike**, 15 điểm: tổng 290% increased Spell Critical Strike Chance, +105% Critical Strike Multiplier cho phép, 14% Cast Speed. Light of Divinity thuộc cả hai bảng của poewiki nhưng chỉ liệt kê một lần, ở nhóm trên.

DPS trong bảng của Ethereal Knives thường, không đồ:

| Lấy | Tỉ lệ chí mạng | Nhân chí mạng | Lượt mỗi giây | DPS |
| --- | --- | --- | --- | --- |
| Không | 10% | 1,5 | 1,67 | 2.415 |
| Nhóm Spell Damage | 13% | 1,5 | 1,75 | 7.150 |
| Cả hai nhóm | 42% | 2,55 | 1,98 | 12.563 |

- Điểm có nhiều bản trên cây thì bật là lấy hết. Khác với đồ, các bậc như 8%, 10%, 12% không trùng nhau vì trong game lấy được cùng lúc, nên giữ đủ.
- Spell Damage cộng dồn với increased của đồ rồi mới nhân. Tỉ lệ chí mạng = 10% của ngọc × (1 + increased). Critical Strike Multiplier cộng thẳng vào 150% gốc.
- Chưa có cả cây, nên **không tính điểm phải đi qua**. Từ chỗ xuất phát của Shadow, lấy hết 30 điểm tốn khoảng 65 điểm.
- Stun and Block Recovery và Light Radius chỉ hiển thị, chưa có tác dụng.

**Spell Damage và nguồn sát thương khác:** Spell Damage, tỉ lệ và mức nhân chí mạng của phép chỉ cộng cho kỹ năng có nhãn Spell. Trong game có vài chỉ số cho phép Spell Damage cộng cả vào đòn đánh hay sát thương theo thời gian, nhưng sát thương đó vẫn không thành sát thương phép, tức không bị suppress. Dự án chưa có đòn đánh của nhân vật hay sát thương theo thời gian nên chưa cần làm; khi thêm thì theo luật này.

**Skin** (`src/data/skins.ts`, hình ở `src/gfx/art-knives.ts`): chọn ngay dưới bảng ngọc, chỉ đổi hình và màu, không đổi chỉ số hay luật. Đủ 4 skin game từng bán. Hình mặc định vẽ theo ảnh chụp trong game: lưỡi đen, một cạnh trắng, một cạnh vàng lục, vệt xanh lục. Ethereal Stars và Sawblade là đĩa xoay nằm ngang. Mọi hình đều tự vẽ phỏng theo ảnh, không dùng tệp của game.

**Restless Skeleton:** máu 90%, giáp +25%, sát thương 160% ±30% so với quái gốc cùng cấp. Chí mạng 5%, gấp 1,3. Mỗi đòn 0,975 giây, tầm 4–11 đơn vị. Từ cấp 66 máu nhân thêm hệ số bản đồ. Trồi lên quanh người chơi cho đủ số đã đặt.

**Phép và spell suppression** (`src/data/spell.ts`):

- Cả ba ngọc đều là phép: dao chạm là trúng, không xét chính xác hay né tránh. Nhát kiếm của Restless Skeleton là đòn đánh nên có xét.
- Spell suppression chỉ giảm sát thương phép. Mỗi dao trúng gieo riêng; bị suppress thì mất 40%, tính sau giáp.
- Restless Skeleton không tự suppress. Bật "Mod bản đồ Oppressive" trong bảng thì quái có +100%, tức mọi dao đều mất 40%. Mặc định tắt.
- +100% là bậc cao nhất, chỉ ra trên nhóm bản đồ khó nhất (Abomination, Citadel, Fortress, Ziggurat, Nightmare). Các bậc 30%, 45% và 60% (bản đồ cấp 11–16) đã bỏ theo yêu cầu 14.
- Nhân vật chưa suppress được gì: Shadow không có sẵn, và quái hiện có chỉ dùng đòn đánh.

**Công thức** (`src/sim/formulas.ts`, `stats.ts`):

- Giáp chặn = giáp / (giáp + 5 × sát thương vật lý của đòn). Trần 75% cho quái, 90% cho người. Tính sau chí mạng.
- Tỉ lệ đánh trúng = 1,25 × chính xác / (chính xác + (né tránh / 5)^0,9), từ 5% tới 100%. Phép luôn trúng. Công thức này theo hiểu biết chung về Path of Building, lần này không mở được nguồn gốc; nó ra đúng 62% như ví dụ của wiki.
- Né tránh dùng bộ đếm entropy chung cho mọi quái, gieo lại sau 3,33 giây không bị đánh. Đòn chí mạng phải qua thêm một lần kiểm tra chính xác.
- DPS trong bảng = sát thương trung bình một dao (tính cả chí mạng) × số lượt niệm mỗi giây, chưa trừ giáp và suppress của quái.

**Bảng bên phải:** ngọc trình bày như trong game; chọn đồ và điểm nội tại; kéo cấp quái và số quái; bật tắt mod bản đồ Oppressive, tự đánh, bất tử và không tốn năng lượng. Lần chỉnh gần nhất được trình duyệt nhớ lại.

**Góc trên bên trái:** DPS đo được trong 5 giây gần nhất (tổng lên mọi mục tiêu), số quái đã hạ, và từng bước tính của cú trúng gần nhất.

## 4. Chưa có nguồn, đang đặt tạm

Tất cả nằm trong `src/data/unverified.ts`. Chủ dự án chơi game thật thấy khác thì sửa ở đó.

| Thứ | Đang đặt |
| --- | --- |
| Bán kính va chạm của dao | 1 đơn vị |
| Lúc dao rời tay | giữa thời gian niệm |
| Tốc độ đi của Restless Skeleton | 18 đơn vị mỗi giây (file game chỉ ghi nhãn "very_slow_movement") |
| Bán kính thân quái, khoảng cách giữa hai con | 2 và 6,5 đơn vị |
| Lúc lưỡi kiếm của quái chạm tới | giữa đòn đánh |
| Khoảng nhìn thấy theo chiều dọc | 140 đơn vị |

Cung dao 85° và độ lệch 12° nằm trong `ethereal-knives.ts` vì có nguồn, nhưng mới đo từ một ảnh, sai số chừng 5°. Có thêm ảnh thì đo lại được chính xác hơn.

Cách hiểu, chưa có nguồn khẳng định: Lingering Blade quá 40 thì bỏ con cũ nhất; khi phóng vòng tròn, từng dao vẫn lệch hướng ngẫu nhiên tới 12° như khi phóng hình cung; dao gặp kẻ đã trúng dao cùng lượt thì bay xuyên qua; "tầm đánh 4 ~ 11" được hiểu là quái vung kiếm khi cách 4 tới 11 đơn vị, và trúng nếu người chơi còn trong 11 đơn vị lúc kiếm chạm tới. Ngọc trên cấp 21 giữ yêu cầu của cấp 21 (Level 72, 100 Dex, 70 Int), trong khi bảng poewiki ghi Level tăng dần tới 100.

## 5. Chưa làm

Đồ và chỉ số trên đồ (mới có Ring of Blades và enchant mũ), cây nội tại đầy đủ (mới có các điểm Spell Damage và chí mạng của phép), lớp chuyên (ascendancy), ngọc hỗ trợ, bình máu và năng lượng, các mod bản đồ khác ngoài Oppressive, choáng (stun), các loại sát thương và kháng khác, trạng thái bất lợi, khiên năng lượng, kinh nghiệm và lên cấp, quái hiếm và boss. Blade Blast để dùng tới Lingering Blade: chủ dự án bảo để sau, chờ khi được yêu cầu. Khi làm tới Returning Projectiles Support: theo poewiki, dao quay về khi hết thời gian bay, với đúng tốc độ lúc phóng ra. Vì chưa có nguồn cộng sát thương nên Effectiveness of Added Damage mới chỉ hiển thị.

## 6. Code

TypeScript, three.js, Vite. `npm start` để chạy, `npm test` kiểm tra luật, `npm run build` ra một tệp `dist/index.html`.

| Tệp | Việc |
| --- | --- |
| `src/data/` | Dữ liệu Path of Exile, mỗi số kèm nguồn. `unverified.ts` là những số đặt tạm |
| `src/data/gear.ts`, `skins.ts` | Đồ tác động tới Ethereal Knives, tên các skin |
| `src/data/mods.ts` | Mọi chỉ số mà đồ và cây nội tại cộng được, và cách gộp |
| `src/data/passives.ts` | Các điểm nội tại Spell Damage và chí mạng của phép |
| `src/data/spell.ts` | Spell suppression và mod bản đồ Oppressive |
| `src/sim/formulas.ts` | Công thức giáp, đánh trúng, entropy |
| `src/sim/stats.ts` | Ra chỉ số cuối của nhân vật, kỹ năng, quái; tính một cú đánh |
| `src/sim/game.ts` | Ván chơi: đi, niệm, dao, quái, đo DPS |
| `src/gfx/space.ts` | Đổi đơn vị trong game sang điểm vẽ |
| `src/gfx/view.ts` | Camera, thứ tự vẽ, hiệu ứng theo sự kiện, trỏ chuột trúng con nào |
| `src/gfx/rig-*.ts`, `art-*.ts` | Tư thế và nét vẽ |
| `src/gfx/fx.ts` | Hạt, mảnh xương, số sát thương |
| `src/gfx/atlas.ts`, `batch.ts`, `ground.ts` | Gom texture, vẽ hàng loạt, nền đất |
| `src/ui/panel.ts`, `hud.ts`, `style.css` | Bảng thử build, số liệu trên màn chơi |
| `src/main.ts`, `input.ts`, `audio.ts`, `pacer.ts` | Vòng lặp, điều khiển, âm thanh, nhịp khung hình |
| `tests/combat.test.ts` | Test dữ liệu, công thức và luật chơi |

**Nguyên tắc phải giữ:**

1. `src/sim/` và `src/data/` không đụng tới three.js hay DOM, và tính bằng đơn vị của Path of Exile. Hình và tiếng phản ứng qua `Listener`.
2. Mọi thứ tiến theo `dt`. Thời gian lẻ của khung hình phải chuyển sang lượt niệm hoặc đòn đánh sau, để tốc độ đúng ở mọi tốc độ khung hình.
3. Mỗi nhân vật là rig nhiều mảnh, góc khớp liên tục theo thời gian; không dùng sprite nhiều khung.
4. Mọi sprite đi qua một `Batch`.

## 7. Tình trạng

58 test đều đạt, trong đó có đối chiếu DPS đo trong ván với DPS tính ra (lệch dưới 5% sau 300 giây). Đã chạy trong trình duyệt ở cỡ 1600 × 900: đi, tự đánh, tự tay niệm, giữ cả hai nút chuột, tạm dừng, chết và hồi sinh, ẩn bảng, đổi mọi thanh kéo, bật tắt mod Oppressive, bật tắt mọi điểm nội tại.

Chưa kiểm tra: so trực tiếp với game thật, FPS trên máy có GPU, âm thanh.

## 8. Nhật ký

- **02/01/2027:** Thêm 15 điểm nội tại chí mạng của phép, gồm Critical Strike Multiplier cho Spell Damage.
- **02/01/2027:** Thêm 15 điểm nội tại Spell Damage, hiện tỉ lệ chí mạng của kỹ năng. Spell Damage chỉ cộng cho phép.
- **02/01/2027:** Thêm spell suppression và mod bản đồ Oppressive, hiện né tránh của quái. Kiểm tra lại: phép không xét chính xác và né tránh.
- **02/01/2027:** Thêm ngọc Ethereal Knives of the Massacre.
- **02/01/2027:** Thêm ngọc Ethereal Knives of Lingering Blades và ô chọn ngọc.
- **02/01/2027:** Thêm 4 skin cho Ethereal Knives và vẽ lại hình mặc định theo ảnh trong game. Bỏ hai enchant bậc thấp.
- **02/01/2027:** Mọi chỉ số của build luôn ở mức cao nhất, bỏ thanh kéo cấp ngọc, chất lượng, cấp nhân vật và chỉ số Ring of Blades. Chốt quy ước giữ đủ đồ không còn kiếm được.
- **02/01/2027:** Thêm Ring of Blades và sáu enchant mũ, dao biết xuyên và phóng vòng tròn.
- **02/01/2027:** Đo cung dao từ ảnh chụp trong game: 85°, mỗi dao lệch hướng ngẫu nhiên tới 12°, thay cho 100° chia đều. Tốc độ dao xê dịch ±40% thay cho ±25%.
- **02/01/2027:** Đối chiếu Ethereal Knives với poewiki. Thêm cấp 21–40, hiện tầm dao, tự đánh chờ quái vào tầm của con dao chậm nhất.
- **02/01/2027:** Nhân vật tự đánh khi đứng yên, theo yêu cầu chủ dự án.
- **02/01/2027:** Làm lại từ đầu thành công cụ thử build Path of Exile. Bước 1: Ethereal Knives cấp 1–20, nhân vật Shadow, quái Restless Skeleton cấp 1–100.
