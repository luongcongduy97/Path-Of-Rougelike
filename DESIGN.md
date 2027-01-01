# Path of Rougelike: tài liệu thiết kế

Đọc file này là nắm được toàn bộ dự án mà không cần đọc từng dòng code. File ghi ba thứ: chủ dự án **yêu cầu** gì, game **hiện đang** thế nào, và code **nằm ở đâu**.

- Cập nhật lần cuối: 01/01/2027
- Giai đoạn: đang chơi thử và thêm nâng cấp
- Trang chơi thử (riêng tư, chỉ chủ dự án mở được): https://claude.ai/artifact/UtFkvYEJ4YqFchTUrZXoTp

Khi các nguồn mâu thuẫn: yêu cầu ở mục 1 đúng hơn code. Còn với con số cân bằng thì `src/config.ts` đúng hơn các bảng trong file này.

## 1. Yêu cầu của chủ dự án

Đây là phần gốc. Chỉ sửa khi chủ dự án nói thay đổi.

| # | Yêu cầu | Trạng thái |
| --- | --- | --- |
| 1 | Game web dùng three.js, đồ hoạ 2D hoặc pixel đều được | Xong (2D) |
| 2 | Thể loại roguelike bullet hell | Xong |
| 3 | Nhân vật tự động đánh, người chơi chỉ bấm di chuyển | Xong |
| 4 | Mọi animation mượt ở 60 khung hình mỗi giây, không dùng animation ít khung | Xong, chưa đo trên máy có GPU |
| 5 | Đánh quái phải có cảm giác thoả mãn | Có, chờ chủ dự án chơi thử nhận xét |
| 6 | Nhân vật chính là nữ, cầm 2 móng vuốt | Xong |
| 7 | Kỹ năng Ethereal Knives (chi tiết bên dưới) | Xong |
| 8 | Quái ban đầu là những bộ xương người | Xong |
| 9 | Có 1 con boss là bộ xương lớn | Xong |
| 10 | Đánh quái rớt kinh nghiệm. Kinh nghiệm là của **nhân vật**, không phải của kỹ năng | Xong |
| 11 | Mỗi lần nhân vật lên cấp được chọn một nâng cấp cho kỹ năng | Xong |
| 12 | Có tiếng Việt và tiếng Anh. Bản tiếng Việt dịch hết mọi từ tiếng Anh. Bản tiếng Anh giữ đúng tên tiếng Anh chủ dự án đưa | Xong |
| 13 | Trong menu có nút chỉnh tất cả nâng cấp để thử nghiệm | Xong |
| 14 | Giai đoạn này làm đơn giản để thử trước | Đang ở giai đoạn này |
| 15 | Đánh boss rớt ra ngọc hỗ trợ Pinpoint (chi tiết bên dưới) | Xong |
| 16 | Sau này sẽ thêm kỹ năng dịch chuyển | Xong, xem yêu cầu 24 |
| 17 | Ngọc hỗ trợ Overloaded Intensity, chỉ rớt khi đã có ngọc liên quan đến Intensity (chi tiết bên dưới) | Xong |
| 18 | Ngọc Empower (chi tiết bên dưới) | Xong |
| 19 | Quái trâu hơn (yêu cầu sau khi có Empower) | Xong, chờ chủ dự án chơi thử nhận xét |
| 20 | Boss rơi ngọc ngẫu nhiên, nhưng Overloaded Intensity phải rơi sau Pinpoint | Xong |
| 21 | Ngọc Inspiration (chi tiết bên dưới) | Xong |
| 22 | Chia sát thương thành 2 loại: vật lý và phép. Ethereal Knives là sát thương vật lý | Xong |
| 23 | Ngọc Spellblade (chi tiết bên dưới) | Xong |
| 24 | Kỹ năng Frostblink (chi tiết bên dưới). Ban đầu là một lựa chọn trong lần nâng cấp đầu tiên, yêu cầu 26 đã thay | Xong |
| 25 | Hiệu ứng Chill khi gây sát thương băng: kẻ địch chậm cả tốc độ đánh lẫn tốc độ di chuyển (chi tiết bên dưới) | Xong, chủ dự án đã thử và thấy ổn |
| 26 | Khi vào game được chọn 1 trong 2 kỹ năng: Ethereal Knives hoặc Frostblink | Xong |
| 27 | Khi lên cấp, mỗi nâng cấp ghi rõ nó thuộc kỹ năng nào | Xong |
| 28 | Đòn băng chí mạng có thể gây Đóng băng (Freeze) (chi tiết bên dưới) | Xong, chờ chủ dự án chơi thử nhận xét |
| 29 | Nâng cấp chí mạng cho Frostblink | Xong |

**Ethereal Knives, theo lời chủ dự án:**

- Phóng ra nhiều con dao theo hình vòng cung về phía trước người thi triển, gây sát thương vật lý.
- Một mục tiêu không thể trúng nhiều hơn một con dao.
- Góc vòng cung cố định, không phụ thuộc vị trí con trỏ chuột. Nhắm vào kẻ địch gần nhất.
- Được tính là Projectile.
- Ban đầu có 1 dao.
- Các nâng cấp để chọn khi lên cấp: sát thương, chí mạng, tốc độ tung chiêu, tốc độ dao, xuyên thêm 1 kẻ địch, và thêm số dao như cũ (mỗi lần 1 dao).
- Mỗi nâng cấp thường chỉ được nâng tối đa 15 lần qua việc lên cấp. Đủ 15 thì thẻ đó không xuất hiện nữa. (Trước đây là 20.)
- **Ring of Blades:** nâng cấp độc nhất, thỉnh thoảng mới ra và chỉ nhận được 1 lần. Thay vì phóng dao theo hình nón thì phóng theo hình tròn. **Chỉ vậy thôi:** không thêm hiệu ứng vòng tròn quanh người khi bắn, không gây sát thương quanh nhân vật. Sát thương vẫn chỉ đến từ những con dao trúng đích.
- **Lingering Blades:** nâng cấp độc nhất. Dao phóng ra sẽ nằm lại ở vị trí trúng địch, hoặc ở vị trí xa nhất mà nó bay tới. Tầm bay của dao phải đủ ngắn để dao nằm lại luôn nằm trong màn hình.

**Pinpoint, theo lời chủ dự án:** viên ngọc hỗ trợ, tăng số đạn bắn ra cho phép thuật được hỗ trợ nhưng giảm sát thương của đạn. Dùng phép khi đứng yên sẽ tích Cường độ (Intensity): bớt đạn, đổi lại đạn mạnh hơn.

- Ban đầu Intensity = 0.
- Thêm 3 đạn. Mỗi đạn giảm 10% sát thương.
- Khi đứng yên, mỗi lần tung chiêu tích 1 tầng Intensity, tối đa 3 tầng.
- Mỗi tầng: bắn ít đi 1 đạn, nhưng mỗi đạn tăng 20% sát thương.
- Cứ mỗi 0,5 giây di chuyển mất 1 tầng. Dùng kỹ năng dịch chuyển thì mất sạch (khi nào có kỹ năng đó).

**Overloaded Intensity, theo lời chủ dự án:**

- Chỉ rớt ra khi đã có ngọc liên quan đến Intensity.
- Mỗi khi mất đủ 6 tầng Intensity do di chuyển hoặc dùng kỹ năng dịch chuyển thì nhận 1 tầng Overloaded Intensity. Tồn tại 10 giây, tối đa 3 tầng.
- Mỗi tầng: +1,5% tỉ lệ chí mạng và +50% sát thương chí mạng.
- Đạt tối đa 3 tầng thì được cộng tới +4,5% tỉ lệ chí mạng và +150% sát thương chí mạng.

**Empower, theo lời chủ dự án:** khi mang vào, tất cả nâng cấp kỹ năng thông thường tăng 3 cấp. Ví dụ đang có một nâng cấp tối đa 15, thêm Empower thì thành 18.

**Inspiration, theo lời chủ dự án:**

- Tăng ít tốc độ tung chiêu.
- Tung chiêu 20 lần thì tích một Inspiration Charge, tối đa 5. (Ban đầu là 30 lần.)
- Cứ sau 10 giây thì mất 1 charge, dù có tung chiêu hay không.
- Mỗi tầng: +8% tỉ lệ chí mạng và +5% sát thương phép. Đủ 5 tầng: +40% tỉ lệ chí mạng và +25% sát thương phép.

**Spellblade, theo lời chủ dự án:** cộng cho kỹ năng 60% sát thương phép, dựa trên sát thương vật lý hiện tại của kỹ năng đó. Chỉ tính cho những kỹ năng gây hit như Ethereal Knives. Sau này có kỹ năng diện rộng hay hào quang (aura) thì không có tác dụng.

**Frostblink, theo lời chủ dự án:**

- Dịch chuyển đến một vị trí, gây sát thương lên kẻ địch và tạo ra vùng mặt đất đóng băng tại cả điểm đi và điểm đến.
- Chia sẻ thời gian hồi chiêu với các kỹ năng dịch chuyển (Blink) khác.
- Tốc độ cast mặc định 3 giây.
- Các nâng cấp: sát thương băng; độ rộng vùng băng; tốc độ cast giảm phụ thuộc vào quái normal, rare, unique trong khu vực; độ xa khi dịch chuyển. Sau đó thêm chí mạng băng.

**Chill (trạng thái lạnh), theo tài liệu chủ dự án đưa,** kèm lời dặn tinh chỉnh cho hợp game hiện tại:

- Đòn gây sát thương băng thì gây lạnh, dù có chí mạng hay không. Chỉ sát thương băng mới gây lạnh. Bề mặt băng giá cũng gây lạnh mà không cần gây sát thương.
- Kéo dài 2 giây.
- Mức chậm E = 1/2 × (D / T)^0,4 × (1 + M). D là sát thương băng, T là ngưỡng trạng thái của kẻ địch (thường bằng máu tối đa), M là phần tăng hiệu quả làm lạnh, mặc định 0.
- Thấp nhất 5%, yếu hơn thì bỏ. Cao nhất 30%.
- Lạnh độc lập với Đóng băng (Freeze).
- Bảng giá trị mẫu, game khớp đúng từng mốc (hai mốc cuối nằm trên trần 30%):

| Mức chậm | 5% | 10% | 15% | 20% | 25% | 30% | 35% | 40% |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sát thương băng so với ngưỡng trạng thái | 0,32% | 1,79% | 4,93% | 10,12% | 17,68% | 27,89% | 41% | 57,24% |

- Phần tăng hiệu quả làm lạnh nhân vào trước khi áp sàn và trần. Ví dụ tăng 100% thì chỉ cần 0,06% để bắt đầu lạnh và 4,93% để chạm trần.
- Nguồn lạnh không gây sát thương có mức gốc 10%.
- Lạnh được gây ra sau khi đòn đánh đã gây sát thương. Nếu nhiều loại sát thương cùng gây lạnh được thì tính trên tổng của chúng.

**Chilled ground (bề mặt băng giá), theo tài liệu chủ dự án đưa,** cũng kèm lời dặn chỉnh cho hợp game hiện tại:

- Giảm tốc độ hành động như chill thường, nên động tác của kẻ địch cũng chậm theo.
- Mặc định 10%. Loại do bản đồ tạo ra là 10%, 20% hoặc 30% tuỳ cấp bản đồ.
- Mức chậm thực tế hiện ra ngay khi bước lên.
- Loại do người chơi tạo ra chịu ảnh hưởng của các chỉ số về hiệu ứng băng hoặc trạng thái bất lợi không gây sát thương, kể cả từ ngọc hỗ trợ.
- Không tính là chill do người chơi trực tiếp gây ra: không hưởng chỉ số dành riêng cho chill người chơi gây ra, không kích hoạt điều kiện "vừa gây chill", và vẫn làm lạnh được khi người chơi bị cấm gây chill.

**Sát thương băng và Đóng băng (Freeze), theo tài liệu chủ dự án đưa,** cũng kèm lời dặn chỉnh cho hợp game hiện tại:

- Đòn chí mạng gây sát thương băng có thể gây Đóng băng.
- Bị đóng băng thì đông cứng hoàn toàn: không di chuyển, không dùng kỹ năng. Kẻ địch không thể bị làm chậm hoàn toàn thì vẫn dính, nhưng chỉ giảm mạnh tốc độ hành động.
- Đòn băng chí mạng luôn đóng băng (100%). Đòn băng thường thì tuỳ chỉ số "tỉ lệ đóng băng". Loại sát thương khác mặc định không góp vào.
- Kéo dài 0,06 giây cho mỗi 1% ngưỡng trạng thái mà đòn đó gây ra. Dưới 0,3 giây (5%) thì bỏ, tối đa 3 giây (50%). Ví dụ 2.000.000 máu thì cần ít nhất 100.000 sát thương băng.
- Chỉ số tăng thời gian đóng băng hoặc thời gian trạng thái bất lợi tính trước mốc 0,3 giây. Chỉ số đổi tốc độ hết hạn của trạng thái bất lợi thì không, chỉ đổi thời gian thực tế.
- Đóng băng và lạnh là hai trạng thái riêng, miễn nhiễm cái này không che được cái kia.
- Kháng băng và các hiệu ứng giảm sát thương băng làm giảm sát thương băng phải chịu.
- Kỹ năng gây hoặc tác động tới sát thương băng mang thẻ "Ngọc Băng" (Cold Gem).
- Có hiệu ứng chuyển loại sát thương khác thành sát thương băng.

Bản đầu tiên yêu cầu kỹ năng có 20 cấp, mỗi cấp tự thêm 1 dao. Yêu cầu 10 và 11 đã thay cho cách đó.

## 2. Những điều Claude tự quyết

Chủ dự án chưa yêu cầu các điểm này, nên có thể đổi thoải mái. Khi chủ dự án chốt điểm nào thì chuyển nó lên mục 1.

- "Số lượng dao như hiện tại" được hiểu là một thẻ để chọn (+1 dao), chứ không tự tăng theo cấp.
- Mỗi lần lên cấp hiện 3 thẻ ngẫu nhiên khác nhau. Mỗi thẻ độc nhất chưa nhận có 15% khả năng ra, và mỗi lần nhiều nhất một thẻ độc nhất.
- Mức tăng mỗi thẻ: +25% sát thương gốc, +4% tỉ lệ chí mạng kèm +0,1 mức nhân sát thương chí mạng, +10% tốc độ tung chiêu gốc, +10% tốc độ dao gốc.
- Vì bắt đầu với 1 dao, nâng đủ 15 lần thì có 16 dao, thêm Empower là 19.
- Nâng hết mọi thẻ rồi thì lên cấp không hiện bảng chọn nữa.
- Dao nằm lại (Lingering Blades) cắm dưới đất 3 giây, tối đa 320 con trên sân. Quái giẫm lên thì mất máu như trúng dao bay. Dao bay và dao nằm của cùng một lượt phóng tính chung: mỗi lượt, một mục tiêu vẫn chỉ dính một dao.
- Dao xuyên thấu chỉ nằm lại ở chỗ nó dừng hẳn, không để lại dao ở từng mục tiêu đi qua.
- Tầm bay gốc là 380 đơn vị. Dao còn luôn dừng cách mép màn hình ít nhất 34 đơn vị, tính theo cỡ màn hình đang chơi lúc phóng. Nâng tốc độ dao thì bay xa hơn, nhưng vẫn không vượt mép.
- Kẻ địch ngoài tầm dao thì nhân vật không ngắm và không phóng.
- Ring of Blades không tặng thêm dao. Một dao vẫn bay thẳng vào mục tiêu gần nhất.
- Dao hết lượt xuyên thì biến mất khi trúng đích. Mục tiêu đã trúng dao cùng lượt thì dao sau bay qua và không tốn lượt xuyên.
- Cấp nhân vật không có giới hạn.
- Hình nón rộng 100°. Số dao chẵn thì cả chùm lệch nửa bước, luân phiên trái phải mỗi lượt, để luôn có một dao bay thẳng vào mục tiêu.
- Lên cấp hồi 15 máu và đẩy lùi quái xung quanh. Máu tự hồi chậm.
- Quái chia thành 4 loại. Boss tên Cốt Vương.
- Hạ boss là thắng, sau đó có thể chơi vô tận.
- Pinpoint tự gắn vào Ethereal Knives. Ngọc rơi ở chỗ boss chết, nằm trong cột sáng 0,9 giây rồi tự bay về nhân vật. Chơi lại từ đầu thì mất. Mỗi boss rơi đúng một viên trong số chưa có, các viên đủ điều kiện có cơ hội như nhau. Đủ cả năm thì boss không rơi ngọc nữa. Chưa học Ethereal Knives thì boss chỉ có thể rơi Empower, vì bốn viên kia chỉ có ích cho dao.
- Sát thương của Pinpoint nhân sau thẻ nâng cấp: 0,9 × (1 + 0,2 × số tầng), tức 90%, 108%, 126%, 144% khi có 0, 1, 2, 3 tầng.
- Lượt phóng dùng số tầng đang có rồi mới tích thêm. Đứng yên từ đầu thì các lượt lần lượt thêm 3, 2, 1, 0 dao.
- Đứng yên là không bấm di chuyển. Đứng yên không làm mất tầng, kể cả khi không có mục tiêu. Các quãng di chuyển ngắn được cộng dồn cho đủ 0,5 giây; phóng một lượt khi đứng yên thì đếm lại từ đầu.
- Overloaded Intensity: "+50% sát thương chí mạng" là +0,5 vào mức nhân, cùng cách tính với thẻ chí mạng (1,8 lên 2,3 rồi 2,8 rồi 3,3).
- 10 giây là đồng hồ chung cho mọi tầng Quá tải: nhận thêm tầng (kể cả khi đã đủ 3) thì tính lại từ đầu, hết giờ thì mất sạch. Nếu mỗi tầng tự đếm riêng thì ở tốc độ tung chiêu ban đầu không thể lên tới 3 tầng, vì tích rồi mất 6 tầng Cường độ tốn khoảng 7 giây.
- Số tầng Cường độ đã mất được nhớ mãi, không hết hạn. Chỉ tính từ lúc có ngọc.
- Tháo Pinpoint thì Overloaded Intensity cũng tháo theo, và gắn Overloaded Intensity thì tự gắn Pinpoint, vì viên sau vô dụng nếu thiếu viên trước. Chuyện này chỉ xảy ra trong bảng chỉnh nâng cấp.
- Empower cộng cho cả nâng cấp chưa chọn lần nào (0 thành 3), vì chủ dự án nói "tất cả". Thẻ độc nhất không được cộng. Phần cộng nằm ngoài giới hạn, nên có ngọc rồi vẫn chọn thẻ được đủ 15 lần. Thẻ và bảng chỉnh ghi số lần đã chọn kèm "+3", còn giá trị là giá trị thật.
- Inspiration: "tăng ít" được chọn là +10%, nhân sau thẻ tốc độ tung chiêu. "+8% tỉ lệ chí mạng" cộng thẳng như thẻ chí mạng (12% lên 20%), tổng không quá 100%.
- Đồng hồ 10 giây của Cảm hứng bắt đầu chạy từ lúc có tầng đầu tiên, rồi cứ hết 10 giây lại mất một tầng. Nhận thêm tầng không làm đồng hồ tính lại. Số lần tung chiêu đã đếm không hết hạn, chỉ tính từ lúc có ngọc.
- Ethereal Knives là vật lý nên tự nó không hưởng phần sát thương phép của Inspiration. Có Spellblade thì phần phép thêm vào được hưởng: 60% thành 75% khi đủ 5 tầng. Bảng công dụng của ngọc có ghi rõ.
- Spellblade tính trên sát thương vật lý cuối cùng của từng cú đánh, đã gồm nâng cấp, Pinpoint và chí mạng. Dao nằm lại (Lingering Blades) cũng là hit nên cũng được cộng.
- Có hai loại sát thương thì hiện hai số: số chính là vật lý, số nhỏ xanh lam bên cạnh là phép.
- Thẻ "Sát thương" ghi rõ là sát thương vật lý, vì nó là nâng cấp của riêng Ethereal Knives. Quái chưa có kháng vật lý hay kháng phép.
- Quái trâu hơn bằng hai cách: tăng máu gốc, và máu quái thường nhân thêm theo thời gian. Đầu trận giữ gần như cũ, vì tăng ngay từ đầu thì nhân vật chỉ có 1 dao giết không kịp, thiếu kinh nghiệm và sân ngập quái. Để bù lại, quái ra thưa hơn khoảng một phần năm và lên cấp cần ít kinh nghiệm hơn, nên tốc độ lên cấp vẫn như trước.
- Frostblink tự tung như Ethereal Knives, vì người chơi chỉ bấm di chuyển (yêu cầu 3). Hướng dịch chuyển là hướng đang chạy. Đứng yên thì giữ chiêu lại, không có quái trong vùng băng ở cả hai đầu thì cũng giữ.
- Người chơi không tự chọn lúc dịch chuyển, nên game tự tìm chỗ đáp an toàn: lệch tối đa khoảng 23° và ngắn hơn tối đa 30%, không rơi trúng quái, đạn hay vòng đỏ của boss, kể cả khi chạy tiếp 0,4 giây. Không có chỗ nào an toàn thì giữ chiêu. Chỗ đáp luôn trong màn hình. Dịch chuyển không kèm bất tử.
- Kỹ năng không chọn lúc vào game vẫn học được sau: lần lên cấp đầu tiên luôn có thẻ của nó, đứng đầu. Bỏ qua thì các lần sau thẻ vẫn có thể ra như thẻ thường. Nâng cấp của một kỹ năng chỉ ra sau khi đã học kỹ năng đó. Chơi lại từ đầu thì được chọn lại.
- Frostblink giờ có thể là kỹ năng duy nhất, nên được tăng để tự đứng được: sát thương 60–80 lên 90–120, bán kính vùng băng 90 lên 120. Trước khi tăng, chỉ dùng mỗi Frostblink thì bot hạ được boss 1 trên 10 ván.
- Chưa có Ethereal Knives thì nhân vật quay mặt theo hướng chạy thay vì theo kẻ địch gần nhất.
- Trong bảng chỉnh nâng cấp, kỹ năng duy nhất đang có thì không tắt được, và nút về 0 giữ nguyên kỹ năng.
- Sát thương của Frostblink đến từ cú nổ băng ở hai đầu, mỗi quái dính một lần mỗi lượt. Bề mặt băng giá nằm lại 3 giây, không gây sát thương mà làm lạnh quái, cả boss. Không đẩy lùi.
- Công thức Chill giữ nguyên như tài liệu vì hợp sẵn với máu quái trong game. Chỗ duy nhất đổi con số: bề mặt băng giá làm chậm 20% thay vì 10%, vì 10% gần như không nhìn ra. Với boss thì 10% còn thấp hơn mức 15% của chính cú Frostblink, nên mặt đất sẽ thành thừa. Chủ dự án đã chơi thử mức 20% và thấy ổn. Game chưa có cấp bản đồ nên không chia ba mức.
- Game chưa có thứ gì tăng hiệu quả làm lạnh, và chỉ sát thương băng gây lạnh được, nên hai quy tắc đó hiện chưa có chỗ dùng.
- Ngưỡng trạng thái bằng máu tối đa cho mọi quái, kể cả boss. Chưa cần hạ ngưỡng cho boss: khi chưa nâng gì, boss thứ nhất vẫn bị chậm 15%, tới khoảng con boss thứ mười bốn mới không bị lạnh nữa.
- "Tốc độ đánh" của từng loại: pháp sư niệm lâu hơn và bắn thưa hơn; boss báo trước lâu hơn, các loạt đạn thưa ra, cả vòng đòn kéo dài; quái cận chiến chạm trúng rồi phải nghỉ lâu hơn mới đánh tiếp. Đạn đã bắn ra thì bay như thường.
- Nhiều nguồn lạnh không cộng dồn, chỉ nguồn mạnh nhất có tác dụng; nguồn mạnh hết trước thì nguồn yếu hơn tiếp tục. Tốc độ hạ xuống và hồi lại dần trong khoảng 0,2 giây cho khỏi giật.
- Frostblink giờ có chí mạng, vì không có thì không thể đóng băng ai: 12% và gấp 1,8, bằng Ethereal Knives. Gieo riêng cho từng kẻ địch như dao. Quá tải và Cảm hứng là hiệu ứng trên người nhân vật nên tăng chí mạng cho cả Frostblink. Thẻ "Chí mạng" chỉ của Ethereal Knives, thẻ "Chí mạng băng" chỉ của Frostblink, mức tăng bằng nhau: +4% tỉ lệ và +0,1 mức nhân.
- Dính đóng băng lần nữa thì lấy lần còn dài hơn.
- Boss thuộc loại không thể bị chặn đứng: đóng băng thì chậm 50%. Muốn đóng băng boss thì một đòn phải lấy ít nhất 5% máu của nó.
- Bị đóng băng thì cũng không gây sát thương khi chạm vào. Vẫn bị đẩy lùi.
- Chưa làm kháng băng, thẻ "Ngọc Băng" và chuyển loại sát thương: mới có một kỹ năng băng, nên kháng băng chỉ như tăng máu riêng với Frostblink, còn hai thứ kia chưa có gì để tác động. Tương tự, game chưa có thứ gì tăng tỉ lệ đóng băng cho đòn thường, tăng thời gian đóng băng hay đổi tốc độ hết hạn.
- Trong game, chilled ground gọi là "bề mặt băng giá" theo cách gọi mới của chủ dự án, để khỏi nhầm với trạng thái đóng băng.
- Quái thường là walker, runner, mage. Quái hiếm là guard. Độc nhất là boss. Chưa có quái hiếm riêng.
- "Trong khu vực" là hai vùng băng lúc dịch chuyển, đếm cả con chết vì cú đó. Mỗi con làm lần hồi chiêu đó nhanh hơn, cộng dồn với nhau: 3 giây chia cho (1 + tổng). Dù đông quái tới đâu cũng không ngắn hơn 1 giây.
- Sát thương băng thuộc sát thương phép, loại diện rộng: hưởng phần sát thương phép của Inspiration, không hưởng Spellblade. Mỗi lần dịch chuyển tính là một lần tung chiêu cho Inspiration. Empower cộng 3 cấp cho cả nâng cấp của Frostblink.
- Mặc định là tiếng Việt. Tên dịch: Con đường Rougelike, Phi Đao Hư Ảo (Ethereal Knives), Vòng Lưỡi Đao (Ring of Blades), Lưỡi Đao Lưu Lại (Lingering Blades), Ngọc Nhất Điểm (Pinpoint), Cường độ (Intensity), Ngọc Cường Độ Quá Tải (Overloaded Intensity, gọi tắt số tầng là Quá tải), Ngọc Cường Hoá (Empower), Ngọc Cảm Hứng (Inspiration, số tầng gọi là Cảm hứng), Ngọc Kiếm Phép (Spellblade), Dịch Chuyển Băng Giá (Frostblink), Lạnh (Chill), Bề mặt băng giá (Chilled ground), Đóng băng (Freeze). Tên boss bản tiếng Anh là Bone King.

## 3. Vòng chơi

1. Màn hình tiêu đề: cận cảnh nhân vật, vài bộ xương rình sẵn. Bấm Bắt đầu thì camera lùi ra, chọn một trong hai kỹ năng, rồi chúng lao vào.
2. Quái đông dần. Nhân vật tự tung chiêu, người chơi né và nhặt kinh nghiệm.
3. Lên cấp: thời gian chùng xuống rồi dừng hẳn, hiện 3 thẻ. Mỗi thẻ nâng cấp có nhãn tên kỹ năng của nó. Lần đầu luôn có thẻ học kỹ năng còn lại. Chọn xong thời gian trôi lại dần. Lên nhiều cấp một lúc thì chọn lần lượt.
4. Phút 2:30 boss trồi lên. Trong lúc có boss, quái thường chỉ còn sinh 12% nhịp bình thường.
5. Hạ boss: xoá hết đạn, hút toàn bộ kinh nghiệm về, ngọc hỗ trợ rơi ra và bay về nhân vật (ngẫu nhiên một viên chưa có), hiện bảng thắng kèm công dụng của ngọc vừa nhận. Chọn **Chơi vô tận** hoặc **Chơi lại từ đầu**.
6. Chơi vô tận: boss quay lại sau 150 giây kể từ lúc chết, mỗi lần thêm 130% máu gốc.
7. Hết máu là thua, chơi lại từ đầu. Không lưu tiến trình.

**Điều khiển:** WASD hoặc phím mũi tên; giữ và kéo trên màn hình cảm ứng hoặc bằng chuột. Esc hoặc P để tạm dừng, chuyển tab cũng tự tạm dừng. Chọn thẻ bằng chuột, chạm, phím 1–3, hoặc phím mũi tên rồi Enter.

**Công cụ thử nghiệm** nằm trong bảng tạm dừng: tăng 1 cấp, gọi boss, bất tử, và nút **Chỉnh nâng cấp** mở bảng kéo từng nâng cấp từ 0 tới 15, bật tắt thẻ độc nhất, hai kỹ năng và năm viên ngọc, đặt tối đa hoặc về 0 tất cả. Cùng bảng đó có ngôn ngữ, âm thanh, rung màn hình và hiện FPS.

## 4. Con số hiện tại

Tất cả nằm trong `src/config.ts`, trừ đòn của boss ở `src/sim/boss.ts`. Khoảng cách tính bằng đơn vị thế giới; nhân vật cao khoảng 65 đơn vị.

**Nhân vật:** 100 máu, tốc độ 188, hồi 0,6 máu mỗi giây, bất tử 0,55 giây sau khi trúng đòn, hút kinh nghiệm trong tầm 105. Vùng trúng đạn chỉ có bán kính 7, được vẽ thành chấm đỏ trên người khi có đạn.

**Ethereal Knives khi chưa nâng cấp:** 1 dao, 0,6 giây một lượt, sát thương 20–28, chí mạng 12% (gấp 1,8), sát thương vật lý, tầm bay và tầm nhắm 380, tốc độ dao 880.

**Frostblink khi chưa nâng cấp:** hồi 3 giây, sát thương 90–120, chí mạng 12% (gấp 1,8), vùng băng bán kính ngang 120 (dọc 89), dịch chuyển 150 đơn vị.

| Nâng cấp | Mỗi lần nâng | Đủ 15 lần |
| --- | --- | --- |
| Sát thương băng | +25% | +375% |
| Chí mạng băng, cũng là tỉ lệ đóng băng | +4% tỉ lệ, +0,1 mức nhân | 72%, gấp 3,3 |
| Độ rộng vùng băng | +6% bán kính | +90% |
| Hồi chiêu nhanh hơn, mỗi quái thường / hiếm / độc nhất trong vùng băng | 3% / 8% / 20% | 45% / 120% / 300% |
| Độ xa | +6% | +90% |

**Chill:** 2 giây, từ 5% tới 30%. Bề mặt băng giá 20%. Mức chậm của một cú Frostblink trung bình:

| Kẻ địch | Chưa nâng | Nâng sát thương băng 5 lần | 15 lần |
| --- | --- | --- | --- |
| mage ở phút 2:30 | chết | chết | chết |
| guard ở phút 2:30 | 30% | chết | chết |
| guard ở phút 10 | 22% | 30% | 30% |
| Boss lần 1 (2000 máu) | 15% | 21% | 29% |
| Boss lần 2 (4600 máu) | 11% | 15% | 21% |

**Freeze:** 0,06 giây cho mỗi 1% máu tối đa, từ 0,3 tới 3 giây. Boss chậm 50%. Một cú Frostblink chí mạng trung bình (189 sát thương khi chưa nâng):

| Kẻ địch | Chưa nâng | Nâng sát thương băng 5 lần | 15 lần |
| --- | --- | --- | --- |
| guard ở phút 2:30 | 3 giây | chết | chết |
| guard ở phút 10 | 1,4 giây | 3 giây | chết |
| Boss lần 1 (2000 máu) | 0,6 giây | 1,3 giây | 2,7 giây |
| Boss lần 2 (4600 máu) | không | 0,6 giây | 1,2 giây |

**Pinpoint so với khi chưa có ngọc:**

| Tầng Cường độ | Số dao | Sát thương mỗi dao |
| --- | --- | --- |
| 0 | +3 | ×0,9 |
| 1 | +2 | ×1,08 |
| 2 | +1 | ×1,26 |
| 3 | +0 | ×1,44 |

**Overloaded Intensity:** cứ mất 6 tầng Cường độ được 1 tầng Quá tải, tối đa 3, kéo dài 10 giây.

| Tầng Quá tải | Tỉ lệ chí mạng | Mức nhân chí mạng |
| --- | --- | --- |
| 1 | +1,5% | +0,5 |
| 2 | +3% | +1 |
| 3 | +4,5% | +1,5 |

**Empower:** +3 cấp cho sát thương, chí mạng, tốc độ tung chiêu, tốc độ dao, xuyên thấu, thêm dao, và năm nâng cấp của Frostblink.

**Inspiration:** +10% tốc độ tung chiêu. Cứ 20 lần tung chiêu được 1 tầng Cảm hứng, tối đa 5. Cứ 10 giây mất 1 tầng. Mỗi tầng +8% tỉ lệ chí mạng và +5% sát thương phép.

**Spellblade:** mỗi cú đánh thêm sát thương phép bằng 60% sát thương vật lý của nó, nhân với phần tăng sát thương phép.

**Kinh nghiệm từ cấp L lên L+1:** làm tròn của 3 + 1,2L + 0,12L².

| Quái | Máu gốc | Tốc độ | Sát thương chạm | Kinh nghiệm | Xuất hiện sau | Đặc điểm |
| --- | --- | --- | --- | --- | --- | --- |
| walker | 22 | 62 | 9 | 1 | 0 giây | Xương cầm kiếm |
| runner | 15 | 112 | 7 | 1 | 25 giây | Chạy nhanh, khố đỏ |
| mage | 42 | 52 | 8 | 2 | 45 giây | Trùm đầu đỏ, giữ khoảng cách, bắn 1 viên (3 viên sau 100 giây) |
| guard | 110 | 50 | 14 | 3 | 80 giây | Mũ sắt, khiên, chuỳ |
| boss | 2000 | 44 | 22 | 60 | 150 giây | Cốt Vương |

**Độ trâu của quái thường** (t là số giây lúc sinh ra): máu gốc × (1 + (t / 170)^1,5). Tức gấp 1,2 ở phút 1, 1,8 lúc boss đầu ra, 3,3 ở phút 5, 7,6 ở phút 10. Boss không theo công thức này mà thêm 130% máu gốc mỗi lần quay lại: 2000, 4600, 7200.

**Nhịp sinh quái** (t là số giây): 1,3 + 0,022t con mỗi giây, tối đa 6,5. Số quái sống cùng lúc 22 + 0,45t, tối đa 135. Một phần trồi lên từ mặt đất gần người chơi, phần còn lại đi vào từ ngoài màn hình.

**Mỗi viên đạn** gây 9 sát thương, kể cả đạn boss.

**Boss** đánh theo vòng cố định, giữa hai đòn có 1,25 giây đi bộ. Dưới 50% máu thì nổi giận.

| Đòn | Mô tả | Khi nổi giận |
| --- | --- | --- |
| slam | Báo vòng đỏ 0,95 giây rồi giáng kiếm (28 sát thương), toé 18 đạn | 26 đạn |
| ring | 4 vòng, mỗi vòng 20 đạn | 5 vòng, 26 đạn, bay nhanh hơn |
| fan | 3 loạt đạn hình quạt nhắm vào người chơi | Thêm 4 đạn mỗi loạt |
| summon | Gọi 8 bộ xương vây quanh người chơi | 12 bộ |
| spiral | 3 nhánh đạn xoắn ốc | 4 nhánh |

Khi nổi giận, thời gian đi bộ còn 60% và đi nhanh hơn 35%.

## 5. Hình ảnh và âm thanh

**Phong cách:** hoạt hình vector viền đậm, nghĩa địa đá cổ ban đêm. Đầu to, dễ đọc khi đông quái.

**Mỗi màu một vai trò, đừng dùng lẫn:**

| Màu | Dành cho |
| --- | --- |
| Đỏ thẫm `#cf2440` | Tóc nhân vật |
| Xanh băng `#9cecff` | Dao, vuốt, băng và mọi đòn của người chơi, ngọc Pinpoint và Cường độ |
| Cam, đỏ hồng | Đạn và cảnh báo của kẻ địch |
| Xanh lá mạ `#a4e052` | Kinh nghiệm, lên cấp |
| Trắng ngà `#efe4ca` | Xương |
| Vàng `#e9b95a` | Trang sức, số chí mạng, chi tiết giao diện, ngọc Overloaded Intensity và Quá tải (vì tăng chí mạng) |
| Tím `#b58cff` | Ngọc Empower và phần +3 cấp của nó |
| Ngọc lục `#4fe8b6` | Ngọc Inspiration và Cảm hứng |
| Xanh lam `#86a8ff` | Ngọc Spellblade và mọi sát thương phép |

**Nhân vật:** nữ, tóc đỏ buộc đuôi ngựa dài, mắt xanh ngọc, giáp da tím than viền vàng, dải lụa xanh ngọc ở hông, mỗi tay một găng vuốt ba lưỡi. Có Ethereal Knives thì luôn quay mặt về kẻ địch gần nhất; rút lui thì chân chạy lùi.

**Cảm giác đánh:** quái loé trắng, giật người và bị đẩy lùi khi trúng dao. Khi chết thì vỡ thành từng mảnh xương nảy trên đất theo hướng dao. Có số sát thương, tia sáng, rung màn hình nhẹ, và chuyển động chậm khi hạ boss hoặc khi thua.

**Frostblink:** chỗ đi để lại bóng băng của nhân vật tan dần, một vệt sáng rút về chỗ đến. Gai băng đâm lên khắp hai vùng rồi lún xuống, mặt băng nứt nằm lại 3 giây. Vùng vẽ ra đúng bằng vùng có tác dụng. Ô Frostblink dưới thanh máu có lớp phủ quét vòng báo thời gian hồi.

**Đóng băng:** quái nằm trong khối băng trong suốt, giữ nguyên tư thế giữa chừng bước đi. Sắp tan thì khối băng rung, tan thì nứt vỡ. Chết lúc đang đóng băng thì văng thêm mảnh băng kèm tiếng băng vỡ. Boss chỉ bị băng bám quanh chân, cạnh tên ghi "Đóng băng 50%".

**Nhãn kỹ năng trên thẻ:** biểu tượng nhỏ kèm tên, nền nâu chữ vàng cho Ethereal Knives, nền lam chữ xanh băng cho Frostblink. Thẻ học kỹ năng có nền xanh băng.

**Lạnh:** xương ngả xanh, càng lạnh càng đậm, bông tuyết rơi lả tả từ người, động tác chậm theo đúng mức lạnh. Boss bị lạnh thì cạnh tên có ghi phần trăm. Bảng tạm dừng có mục giải thích khi đã học Frostblink.

**Cường độ:** ba tinh thể nhỏ xếp vòng cung dưới chân nhân vật, sáng lên khi tích được tầng. Đang di chuyển thì tinh thể trên cùng vơi dần rồi tắt. Càng nhiều tầng thì dao càng to. Dãy chỉ số dưới thanh máu cũng hiện số tầng, cùng số dao và sát thương thật lúc đó.

**Quá tải:** tia sét vàng xếp vòng ngoài các tinh thể Cường độ, chỉ hiện khi có tầng, nhỏ dần theo thời gian còn lại và nhấp nháy khi sắp hết. Người nhân vật bốc tàn lửa vàng, càng nhiều tầng càng dày. Ở dãy chỉ số, vạch dưới đáy ô ngọc cho biết đã mất bao nhiêu trong 6 tầng Cường độ cần thiết.

**Cảm hứng:** đốm lửa ngọc lục xếp vòng cung trên đầu nhân vật. Đốm sắp mất thì nhỏ dần rồi nhấp nháy, các đốm khác vẫn đầy. Vạch dưới đáy ô ngọc đếm số lần tung chiêu trên đường tới tầng kế tiếp.

**Spellblade:** dao bọc quầng lửa xanh lam, trúng đích thì loé xanh lam.

**Phông chữ:** Grenze Gotisch cho tiêu đề, Be Vietnam Pro cho phần còn lại. Cả hai có tiếng Việt và được đóng gói sẵn.

**Âm thanh:** tổng hợp bằng WebAudio, không có tệp nào. Chưa có nhạc nền.

## 6. Code

TypeScript, three.js, Vite. `npm start` để chạy và tự mở trình duyệt, `npm test` kiểm tra luật chơi, `npm run build` ra một tệp `dist/index.html` duy nhất mở trực tiếp được.

| Tệp | Việc |
| --- | --- |
| `src/config.ts` | Con số cân bằng |
| `src/main.ts` | Vòng lặp, chuyển màn hình, nối luật chơi với hình và tiếng |
| `src/pacer.ts` | Đo nhịp khung hình, tự hạ độ nét khi máy yếu |
| `src/input.ts`, `src/audio.ts` | Điều khiển, âm thanh |
| `src/sim/game.ts` | Luật chơi: nhân vật, dao, dịch chuyển, quái, đạn, kinh nghiệm |
| `src/sim/skill.ts` | Chỉ số Ethereal Knives và Frostblink theo nâng cấp, góc bắn, bốc thẻ |
| `src/sim/boss.ts` | Các đòn của boss |
| `src/sim/world.ts` | Bia mộ, cây, cỏ sinh vô hạn theo toạ độ; vùng tròn trên mặt đất |
| `src/sim/grid.ts` | Tìm quái ở gần cho nhanh |
| `src/gfx/art-*.ts` | Nét vẽ từng mảnh hình |
| `src/gfx/rig-hero.ts`, `rig-bones.ts` | Tư thế và chuyển động |
| `src/gfx/fx.ts` | Hạt, mảnh xương, vệt chém, số sát thương |
| `src/gfx/view.ts` | Camera, thứ tự vẽ, phản ứng với sự kiện |
| `src/gfx/atlas.ts`, `batch.ts`, `ground.ts` | Gom texture, vẽ hàng loạt, nền đất |
| `src/ui/text.ts` | Mọi chữ trên màn hình, tiếng Việt và tiếng Anh |
| `src/ui/draft.ts`, `icons.ts` | Bảng chọn kỹ năng khởi đầu và chọn thẻ, hình trên thẻ |
| `src/ui/tuner.ts` | Bảng chỉnh tay mọi nâng cấp và ngọc |
| `src/ui/hud.ts`, `style.css`, `index.html` | Giao diện trong trận, bảng tạm dừng |

**Nguyên tắc phải giữ:**

1. `src/sim/` không đụng tới three.js hay DOM. Nó báo ra ngoài qua `Listener` (trúng đòn, chết, lên cấp...), còn hình và tiếng tự phản ứng. Nhờ vậy test và chơi thử tự động bằng Node được.
2. Không dùng sprite sheet nhiều khung. Mỗi nhân vật là rig gồm nhiều mảnh, góc khớp là hàm liên tục theo thời gian. Khi đổi trạng thái phải có chuyển tiếp mềm, không để khớp nhảy góc.
3. Bước chân tính theo quãng đường đã đi (`walked`), không theo đồng hồ, để chân không trượt và không giật khi đổi tốc độ.
4. Mọi thứ tiến dần theo `dt`, để 60 Hz hay 144 Hz đều ra cùng kết quả.
5. Tất cả sprite đi qua một `Batch`; cả khung hình chỉ có 3 lệnh vẽ. Đừng thêm mesh riêng cho từng vật.
6. Dao và đạn được vẽ cao hơn vị trí thật 24 đơn vị. Luật chơi tính theo điểm chân.
7. Giao diện chỉ chạm vào DOM khi giá trị hiển thị thật sự đổi.
8. Không viết chữ hiển thị thẳng vào code hay HTML. Thêm vào `text.ts` cho cả hai ngôn ngữ.

**Thêm một loại quái:** khai báo ở `config.ts` (`EnemyKind`, `ENEMIES`, `SPAWN.weights`), thêm vào `pickKind` trong `game.ts`, vẽ trong `art-bones.ts`, thêm tư thế và màu mắt trong `rig-bones.ts`.

**Thêm một nâng cấp:** khai báo ở `config.ts` (`UpgradeId`, `UPGRADES`), tính vào `knifeStats` hoặc `frostStats` trong `skill.ts`, thêm chữ ở `text.ts`, hình ở `icons.ts`, ô chỉ số ở `hud.ts`. Bảng chỉnh nâng cấp và việc bốc thẻ tự có thêm dòng mới. Ghi `of` là kỹ năng chứa nâng cấp đó: thẻ tự có nhãn và chỉ ra sau khi đã học.

**Ngọc hỗ trợ nằm ở đâu:** con số ở `PINPOINT`, `OVERLOAD`, `EMPOWER`, `INSPIRE` và `SPELLBLADE` trong `config.ts`, tính vào `knifeStats` trong `skill.ts`; rơi, nhặt, tích và mất tầng ở `game.ts` (`pickSupport`, `updateGems`, `updateSkill`, `updateIntensity`, `loseIntensity`, `countCast`, `updateBuffs`). Ngọc nào đang gắn thì xem `game.supports`. Lấy chỉ số đang dùng thật qua `game.stats`, đừng gọi `knifeStats(upgrades)` vì sẽ thiếu phần của ngọc. `game.upgrades` là số lần đã chọn (dùng cho giới hạn 15 và việc bốc thẻ), `game.levels` là cấp thật sau Empower (dùng để tính và hiển thị giá trị).

**Thêm một ngọc hỗ trợ:** thêm vào `SupportId` và `SUPPORT_IDS` ở `config.ts` (thêm vào `SUPPORT_NEEDS` nếu chỉ được rơi sau một viên khác, vào `SUPPORT_SKILL` nếu chỉ có ích cho một kỹ năng), con số và cách tính như trên, chữ ở `text.ts` (`supports`), hình ở `icons.ts` và `art-fx.ts`, màu ở `GLOW` trong `view.ts`, ô chỉ số ở `hud.ts`. Bảng chỉnh nâng cấp, bảng tạm dừng và bảng thắng tự có thêm.

**Loại sát thương:** `SKILL.type` là `'physical'` hoặc `'spell'`. Phần tăng riêng cho một loại nằm ở `typeBonus` trong `skill.ts`, và chữ trong `text.ts` tự đổi theo loại. Thêm chiêu phép thì chỉ cần gọi `typeBonus('spell', ...)` là hưởng Inspiration. Mỗi cú đánh báo ra ngoài một `Damage` gồm hai phần vật lý và phép.

**Cách gây sát thương:** `SKILL.kind` là `'hit'`, `'area'` hoặc `'aura'`. Spellblade hỏi qua `bladeShare(kind, ...)`, nên chiêu diện rộng hay hào quang chỉ cần khai báo đúng loại là tự không được cộng.

**Frostblink nằm ở đâu:** con số ở `FROSTBLINK` và `LANDING` trong `config.ts`, chỉ số lấy qua `game.frost` (là `null` khi chưa học), luật ở `updateBlink`, `landing`, `isSafe` trong `game.ts`.

**Chill nằm ở đâu:** con số ở `CHILL` trong `config.ts`, công thức ở `chillEffect` trong `skill.ts` (tham số `more` là M, chiều ngược lại là `chillCost`), luật ở `hitCold` và `updateChill` trong `game.ts`. Chiêu nào gây sát thương băng thì gọi `hitCold` là tự làm lạnh. Bề mặt băng giá được tính riêng trong `updateChill`, không nằm trong `e.chills`. Khi thêm chỉ số tăng hiệu quả thì phải phân biệt: tăng "chill gây ra" chỉ truyền vào `more`; tăng "hiệu ứng băng" hoặc "trạng thái bất lợi không gây sát thương" thì nhân cả vào `CHILL.ground` rồi áp cùng trần. Điều kiện kiểu "vừa gây chill" chỉ xét `e.chills`. Tốc độ hành động của quái là `e.pace`: mọi đồng hồ đánh của quái và boss phải nhân `dt` với nó. Dáng điệu của quái vẽ theo `t - e.lag` để chậm theo mà không nhảy góc.

**Freeze nằm ở đâu:** con số ở `FREEZE` trong `config.ts`, công thức ở `freezeTime` trong `skill.ts`, luật ở `hitCold` và `updateChill` trong `game.ts` (`e.frozen` là số giây còn lại). Đông cứng nghĩa là `e.pace` bằng 0 và `updateEnemies` bỏ qua con đó, giữ nguyên vận tốc cũ để tư thế không nhảy.

**Thêm một kỹ năng Blink khác:** dùng chung `player.blinkCooldown` và `player.blinkWait` là tự chia sẻ hồi chiêu. Nhớ làm mất sạch Cường độ như trong `updateBlink`.

**Thêm một kỹ năng khác:** thêm vào `SkillId`, `SKILL_IDS` và một thẻ có `skill: true` trong `UPGRADES` (tự có trong bảng chọn lúc vào game và lần lên cấp đầu), các nâng cấp của nó ghi `of`. Đã học hay chưa thì xem `game.upgrades[tên kỹ năng]`; kỹ năng khởi đầu được đặt qua `game.learn`. `SKILL`, `game.stats` và ngọc hỗ trợ hiện chỉ thuộc về Ethereal Knives; muốn gắn ngọc cho kỹ năng khác thì phải gom theo từng kỹ năng trước.

## 7. Tình trạng

**Đã kiểm tra:** 86 test luật chơi đều đạt. Bảng chọn kỹ năng và nhãn trên thẻ đã xem trên máy tính, điện thoại dọc (từ 360 điểm ảnh) và điện thoại ngang. Chill đã thử trong trình duyệt trên cỡ màn hình máy tính và điện thoại; test đo được pháp sư, boss và quái cận chiến đều đánh chậm lại đúng 30% khi lạnh 30%. Frostblink đã thử trong trình duyệt trên cỡ màn hình máy tính và điện thoại, kể cả khi nâng tối đa và có đủ năm viên ngọc. Năm viên ngọc đã thử trong trình duyệt từ lúc rơi, nhặt, tích tầng tới mất tầng. Rơi ngẫu nhiên thử trên 150 ván giả lập: ra nhiều thứ tự khác nhau, không ván nào Overloaded Intensity ra trước Pinpoint. Thanh máu trùm không đè lên dãy chỉ số ở mọi bề ngang từ 320 tới 1600. Chọn thẻ, lên hai cấp liền, đổi ngôn ngữ và các cỡ màn hình đã thử trong trình duyệt. Khi nâng tối đa tốc độ tung chiêu và số dao, có cả hai thẻ độc nhất và khoảng 240 dao nằm trên sân, phần tính toán vẫn khoảng 1 ms mỗi khung hình.

**Độ trâu trước và sau yêu cầu 19,** đo bằng cùng một bot chọn thẻ ngẫu nhiên, mỗi ván 8 phút (bản cũ 12 ván, bản mới 48 ván, đã có rơi ngọc ngẫu nhiên):

| | Trước | Sau |
| --- | --- | --- |
| Số dao để hạ một con, nửa phút đầu | 1,0 | 1,2 |
| Phút 1:40 tới 2:30 | 1,2 | 1,8 |
| Phút 4 tới 5:30 | 1,1 | 2,2 |
| Phút 5:30 tới 8 | 1,1 | 2,3 |
| Thời gian hạ boss đầu (mức giữa) | 55 giây | 85 giây |
| Thời gian hạ boss thứ hai (mức giữa) | 29 giây | 37 giây |
| Cấp nhân vật lúc boss đầu ra | 15 | 15 |

Boss thứ hai từng là 59 giây khi boss đầu luôn rơi Pinpoint; giờ nhanh hơn vì boss đầu có thể rơi Empower hoặc Spellblade. Bot không chết ván nào ở cả hai bản. 6 trong 48 ván bản mới bot không hạ kịp boss đầu trước phút 8, vì nó luôn bỏ chạy và chọn thẻ bừa.

**Điểm cân bằng đã biết:** thêm dao và tốc độ tung chiêu là hai thẻ mạnh nhất. Chỉ dồn sát thương, chí mạng hoặc tốc độ dao mà ít dao thì dễ bị quái tràn ngập. Vì tầm bay bị chặn ở mép màn hình, tốc độ dao chỉ tăng tầm được vài lần nâng đầu, sau đó chỉ còn giúp dao tới đích nhanh hơn. Trên điện thoại dọc, tầm bay theo chiều ngang ngắn hơn máy tính.

**Hai cách khởi đầu,** đo bằng bot biết lao sát đám đông khi Frostblink sắp hồi, mỗi dòng 12 ván, tới khi hạ boss đầu hoặc phút 5:30. Nâng cấp chọn bừa:

| Khởi đầu | Kỹ năng thứ hai | Hạ được boss | Thời gian hạ boss (trung bình các ván thắng) | Trúng đòn mỗi phút |
| --- | --- | --- | --- | --- |
| Ethereal Knives | Không lấy | 12/12 | 48 giây | 1,5 |
| Ethereal Knives | Frostblink | 12/12 | 51 giây | 1,5 |
| Frostblink | Ethereal Knives | 12/12 | 38 giây | 1,4 |
| Frostblink | Không lấy | 11/12 | 90 giây | 4,4 |

Chỉ dùng Frostblink là cách chơi khó nhất: phải áp sát quái nên trúng đòn nhiều gấp ba. Người chơi chỉ lo tránh xa quái mà không lấy dao thì lên cấp rất chậm.

Ngay sau khi đáp (0,4 giây) bot trúng đòn ít hơn mức bình thường, nên cú dịch chuyển không đưa người chơi vào chỗ nguy hiểm.

**Freeze:** bot chơi 10 ván mỗi cách khởi đầu, mỗi ván tới lúc hạ boss đầu có khoảng 26 lần đóng băng (64 nếu chỉ dùng Frostblink). Thời gian hạ boss và số lần trúng đòn vẫn trong mức dao động cũ. Dồn mọi lượt vào chí mạng băng (8 ván) thì có 64 tới 191 lần đóng băng mỗi ván, nhưng hạ boss chậm hơn chọn bừa, vì chí mạng tăng sát thương ít hơn thẻ sát thương. Giống như bên dao, nó nên đi kèm sát thương băng.

**Chill:** bot chơi 14 ván mỗi cách, trước và sau khi có Chill, số lần trúng đòn và thời gian hạ boss không khác nhau rõ rệt, chênh lệch nằm trong mức dao động giữa các lần đo. Tức là Chill không làm game dễ hẳn đi.

**Pinpoint:** bot né liên tục nên hơn 90% thời gian ở 0 tầng, tức là gần như chỉ hưởng phần thêm 3 dao. Với một mục tiêu như boss thì 3 tầng luôn hơn, vì mỗi lượt mục tiêu chỉ dính một dao. Với đám đông, tổng sát thương của 0 tầng cao hơn khi chưa có ngọc mà dưới 5 dao, từ trên 5 dao thì 3 tầng cao hơn.

**Overloaded Intensity:** đủ 3 tầng thì sát thương trung bình tăng khoảng 26% khi chưa nâng chí mạng, và khoảng 47% khi thẻ chí mạng đã tối đa. Muốn giữ được phải luân phiên đứng yên khoảng 2 giây rồi chạy 1,5 giây, nên hợp với lối chơi dừng rồi né.

**Inspiration cộng dồn nhanh hay chậm tuỳ tốc độ tung chiêu.** Phải tung trên 2 lần mỗi giây thì số tầng nhận mới nhiều hơn số tầng mất. Đo với một mục tiêu luôn trong tầm, trong 3 phút:

| Số lần nâng tốc độ tung chiêu | Đủ 5 tầng sau | Trung bình |
| --- | --- | --- |
| 0 | Không bao giờ | 0,9 tầng |
| 3 (hoặc 0 nếu có Empower) | 168 giây | 2,5 tầng |
| 5 | 95 giây | 3,5 tầng |
| 10 | 44 giây | 4,1 tầng |
| 15 | 31 giây | 4,4 tầng |

**Spellblade** tăng tổng sát thương 60% trong mọi trường hợp, tới 75% khi đủ 5 tầng Cảm hứng, nên hợp với mọi cách nâng cấp.

**Chưa kiểm tra:**

- FPS trên máy có GPU và trên điện thoại thật.
- Âm thanh nghe thế nào.
- Độ khó với người thật. Bot né gần như hoàn hảo nên không nói lên điều này.

**Việc tiếp theo:** chờ chủ dự án chơi thử và góp ý về độ khó, tốc độ lên cấp và cảm giác đánh.

## 8. Nhật ký

Mới nhất ở trên. Mỗi dòng ghi điều đã đổi và lý do.

- **01/01/2027:** Thêm nâng cấp Chí mạng băng cho Frostblink. Đối chiếu thời gian đóng băng với tài liệu chủ dự án đưa: khớp, không đổi luật.
- **01/01/2027:** Thêm trạng thái Đóng băng (Freeze) cho đòn băng chí mạng, và cho Frostblink chí mạng được. Đổi tên "mặt đất đóng băng" thành "bề mặt băng giá".
- **01/01/2027:** Đối chiếu bề mặt băng giá với tài liệu chủ dự án đưa: khớp, không đổi luật. Ghi rõ chỉ số nào ăn vào mặt đất, chỉ số nào không, để dùng khi thêm nâng cấp sau này.
- **01/01/2027:** Đối chiếu Chill với bảng giá trị mẫu chủ dự án đưa: khớp, không đổi luật. Mục giải thích trong bảng tạm dừng ghi các mốc cụ thể thay cho câu chung chung.
- **01/01/2027:** Vào game chọn một trong hai kỹ năng để khởi đầu. Thẻ nâng cấp có nhãn tên kỹ năng. Tăng sát thương và vùng băng của Frostblink để nó tự đứng được khi là kỹ năng duy nhất. Boss không rơi ngọc chỉ dành cho dao khi chưa có dao.
- **01/01/2027:** Thêm trạng thái lạnh (Chill) cho mọi sát thương băng. Bề mặt băng giá trước đây chỉ làm chậm bước đi 40%, giờ dùng chung trạng thái lạnh: 20% cho cả đi lẫn đánh.
- **01/01/2027:** Thêm kỹ năng thứ hai Frostblink cùng bốn nâng cấp, ra trong lần chọn đầu tiên. Quái có thêm bậc thường, hiếm, độc nhất. Dòng gợi ý trên bảng chọn thẻ không còn ghi riêng Phi Đao Hư Ảo vì thẻ giờ thuộc hai kỹ năng.
- **31/12/2026:** Inspiration còn 20 lần tung chiêu mỗi tầng, và cứ 10 giây mất 1 tầng thay vì mất hết, theo chủ dự án chốt. Thêm ngọc Spellblade, hiện riêng số sát thương phép. Dãy chỉ số trên điện thoại thu nhỏ lại, ngọc trong bảng tạm dừng xếp hai cột trên màn hình rộng.
- **31/12/2026:** Boss rơi ngọc ngẫu nhiên. Thêm ngọc Inspiration và hai loại sát thương. Sửa nhịp tung chiêu trước đây bị làm tròn theo khung hình, làm hao bớt tốc độ tung chiêu. Bảng chỉnh nâng cấp xếp các nút gạt thành hai cột.
- **31/12/2026:** Quái trâu hơn theo yêu cầu: trước đó gần như một dao chết một con suốt ván. Giảm nhịp sinh quái và lượng kinh nghiệm cần để lên cấp cho cân lại.
- **31/12/2026:** Thêm ngọc Empower, giới hạn nâng cấp thường từ 20 xuống 15.
- **31/12/2026:** Overloaded Intensity đủ 3 tầng cộng 4,5% tỉ lệ chí mạng thay vì 4,2%, theo chủ dự án chốt.
- **31/12/2026:** Boss thứ hai rơi ngọc Overloaded Intensity. Phần công dụng của ngọc trong bảng tạm dừng chuyển thành mục bấm để mở cho đỡ dài. Thanh máu trùm tự nằm dưới dãy chỉ số trên màn hình hẹp.
- **31/12/2026:** Boss rơi ngọc hỗ trợ Pinpoint, thêm cơ chế Cường độ. Bảng chỉnh nâng cấp có thêm nút bật tắt ngọc để thử ngay không cần hạ boss.
- **31/12/2026:** Rút tầm bay của dao để dao nằm lại luôn trong màn hình. Thêm bảng chỉnh nâng cấp trong menu, thay hai nút nhận thẻ độc nhất.
- **31/12/2026:** Nâng cấp thường giới hạn 20 lần, chia nhỏ mức tăng cho hợp. Thêm thẻ độc nhất Lingering Blades.
- **31/12/2026:** Ring of Blades bỏ vòng sáng quanh người, chỉ còn đổi hướng bay của dao. Thêm thẻ chí mạng và tốc độ tung chiêu.
- **31/12/2026:** Kinh nghiệm chuyển sang nhân vật, lên cấp thì chọn thẻ nâng cấp, thêm Ring of Blades. Giảm nhịp sinh quái vì số dao tăng chậm hơn trước. Thêm tiếng Anh, dịch hết bản tiếng Việt. Thêm `npm start` và hướng dẫn chạy từng bước.
- **31/12/2026:** Thêm tài liệu thiết kế này theo yêu cầu của chủ dự án.
- **31/12/2026:** Bản chơi thử đầu tiên.
