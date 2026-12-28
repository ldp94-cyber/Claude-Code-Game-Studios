# Game Brief: Dinh Thự Nghìn Phòng

## In your words
"Tạo tựa game giải đố, hấp dẫn, kịch tính, ma mị, phá án. với 1000 màng chơi, bao gồm nhiều thể loại
Kết  hợp với three.js.
Game người lớn chơi"

1–8. Các câu hỏi: "Lấy hết mặc định"

After play: "Nhúng sẵn Three.js, dùng WebGL để dựng hình, JavaScript để mô phỏng,"

After play: "Thêm vật lý cho đồ vật"

After play: "Nhúng sẵn Three.js, dùng WebGL để dựng hình, JavaScript để mô phỏng, Web Audio để tạo hiệu ứng âm thanh bằng thuật toán và localStorage để lưu tiến trình"

After play: "/lam-game-3d" · "Nâng cấp Dinh Thự"

After play: "Tiếng nhỏ, tối ưu lại menu cho ma mị, bắt mắt"

After play: "Thêm bản gợi ý, âm thanh sinh đọng"

After play: "Thêm chi tiết các đồ vật"

**Pitch:** Bạn là thám tử bị nhốt trong dinh thự có 1000 căn phòng; mỗi phòng giấu một mảnh của chuỗi án mạng, và phải giải xong trước khi ngọn nến cuối cùng tắt. *(provisional)*

**Genre:** Phá án + giải đố logic + thoát khỏi phòng kín

**Controls:** Chuột hoặc chạm: kéo nền để xoay phòng, kéo đồ vật để cầm, dời và ném, cuộn để phóng to, bấm để xem xét. Phím H gợi ý, N sổ tay, Esc tạm dừng. *(guessed)*

**Question:** Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không? *(guessed)*

**Hooks:** Ngọn nến vừa là đồng hồ, vừa là nguồn sáng: nến càng ngắn, phòng càng tối và thứ trong bóng tối càng lại gần. *(guessed)*

**Intent:**

## Look and references
- Look: mô hình phòng gothic thu nhỏ, tương phản sáng tối mạnh; nền xanh đen, ánh nến hổ phách, đỏ thẫm chỉ dành cho án mạng, xanh lục nhạt cho điều siêu nhiên; có sương, bụi bay và bóng đổ động. Mọi hình đều được vẽ, không emoji, không hình tròn trơn. *(provisional)*
- Signature: một bóng người không có chủ, mỗi lần nến ngắn đi lại đứng ở chỗ khác. *(guessed)*
- References: The Room (cơ quan, vật thể chạm được), Return of the Obra Dinn (xác nhận theo nhóm), The Case of the Golden Idol (điền chỗ trống). *(guessed)*
- View: 3D · Camera: xoay quanh phòng, phóng to được *(provisional)*

## First minute
Cửa dinh thự đóng sập, một ngọn nến bật sáng. Người chơi xoay phòng, thấy một vật lấp lánh, bấm vào thì vật chứng bay vào sổ tay. Đủ ba vật chứng, sổ tay hỏi: ai, ở đâu, bằng gì? Điền đúng cả nhóm thì nến bùng lên, cảnh án mạng hiện lại bằng bóng đổ trên tường, và cánh cửa kế tiếp mở ra. *(guessed)*

## Challenge
Màn 1–4 dạy từng loại câu đố. Từ khoảng màn 5 thời gian bắt đầu gắt thật. Nến tắt thì chơi lại màn đó. Trả lời sai làm nến cháy ngắn đi. Về sau có thêm nghi phạm, manh mối gián tiếp và mật mã dài hơn. *(provisional)*

## Core loop
- Vào phòng, quan sát và thu manh mối.
- Suy luận và giải câu đố trước khi nến tắt.
- Nhận sao và một mảnh hồ sơ vụ án, rồi mở phòng kế tiếp.
- Thua thì chơi lại ngay phòng đó.

**Leads:** phá án dẫn manh mối, sổ tay và điều kiện thắng; logic dẫn luật chơi và việc chứng minh giải được; kinh dị chỉ dẫn không khí và áp lực.

## Goal & fail state
- Thắng: giải phòng trước khi nến tắt; mục tiêu bản đầu là hết chương mở đầu 10 phòng và vạch mặt hung thủ đầu tiên. *(guessed)*
- Thua: nến tắt, chơi lại phòng đó. *(provisional)*

## Features
- [x] 1000 màn cố định theo số, khó dần, mỗi màn được kiểm tra là giải được
- [x] 5 loại câu đố: suy luận ai/ở đâu/hung khí, tìm vật chứng trong phòng 3D, mật mã, xoay cơ quan, ghi nhớ nghi thức
- [x] Phòng 3D bằng three.js với nến, sương, bóng đổ và bóng người di chuyển
- [x] Sổ tay manh mối và xác nhận theo nhóm
- [x] Bảng gợi ý có ba mức: cách giải (miễn phí), Đốm lửa ma chỉ nơi cần nhìn, Lời thì thầm nói thẳng một phần đáp án và tốn nhiều nến hơn
- [x] Màn hình chọn 1000 phòng, chấm sao, tự lưu tiến độ
- [x] Vật lý cho đồ vật: có trọng lượng, rơi, va chạm, lăn; kéo dời và ném được; phòng tìm vật chứng có đống đồ phải bới; bóng người hất tung đồ đạc
- [x] Lưu tiến trình, xuất và nhập bằng mã; chơi tiếp hoặc chơi mới
- [x] Điều khiển cảm ứng: nút từ 48 px, một ngón xoay hoặc kéo đồ, hai ngón phóng to
- [x] Cài đặt đồ họa Thấp / Vừa / Cao, 30 hoặc 60 hình/giây, bảng đo
- [x] Menu ma mị: chữ cháy như nến, sấm chớp, Kẻ Không Bóng lại gần, nghìn cánh cửa, bước vào phòng qua lỗ khóa
- [x] Âm thanh to hơn, có tiếng vọng, nhạc hộp ở cửa chính, thanh âm lượng
- [ ] Hình chân thực: phòng, sàn, tường, ghế, bàn, cây, sách, khung tranh đã dùng mẫu quét thật; nhân vật, vật chứng và đồ gỗ còn lại vẫn là hình dựng tạm
- [ ] Chương mở đầu viết tay và âm thanh căng dần

## Your systems
- 1000 màn chơi · in the slice
- nhiều thể loại câu đố · in the slice
- phá án · in the slice
- vật lý đồ vật · in the slice
- lưu tiến trình · in the slice
- điều khiển cảm ứng · in the slice
- hình chân thực · in the slice
- cốt truyện · thin stand-in *(guessed)*

## Keep

## Avoid
- Nội dung tình dục; máu me tả cận cảnh *(provisional)*

## Out of scope
- Cốt truyện viết tay cho cả 1000 màn: grow it
- Nghi phạm biết trả lời và nói dối: add it as a feature
- Bảng manh mối nối nhiều vụ án: add it as a feature

## Build order
1. Phòng 3D có nến, 5 loại câu đố, thắng/thua, chương mở đầu 10 phòng
2. Bộ sinh và kiểm chứng 1000 màn, màn hình chọn phòng, lưu tiến độ
3. Âm thanh, bóng người, tái hiện vụ án

---
**Kill condition:** sau 10 phòng mà người chơi không muốn mở phòng 11. *(guessed)*

**Who it's for / what they feel:** người lớn thích suy luận và rùng rợn, chơi từng phiên ngắn. *(guessed)*

**Games you love / don't:** *(chưa có)*
