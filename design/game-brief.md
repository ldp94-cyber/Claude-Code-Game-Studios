# Game Brief: Bếp Nhí Vòng Quanh Thế Giới

## In your words
> Tạo cho tôi trò chơi nấu ăn đặc sắc bằng tháo tác nấu món hơn 500 món ăn từ châu á -> châu âu, hơn 500 món nước pha chế từ châu á -> châu âu

> Cho bé tầm dưới 10 tuổi chơi

> After play: Test lại các chữ không lỗi, thêm agent âm thanh sinh động, thêm các agent làm chỉnh chu chạy test

> After play: Hiệu ứng hình ảnh quá đơn điệu, là chi tiết và tốt nhất

> After play: Áp dụng three.js vào game

**Pitch:** Bé làm đầu bếp nhí, tự tay thái, xào, hấp, lắc, rót hơn 1.000 món ăn và thức uống để đãi những vị khách thú dễ thương trên hành trình từ châu Á sang châu Âu.

**Genre:** nấu ăn bằng thao tác tay *(guessed)*

**Controls:** một ngón tay hoặc chuột: chạm, kéo, vuốt, xoay tròn, nhấn giữ *(provisional)*

**Question:** Bé có tự chơi được mà không cần người lớn đọc hộ, và có muốn nấu thêm món nữa không? *(guessed)*

**Hooks:** món ăn đổi hình, đổi màu ngay dưới tay bé · sổ sưu tập hơn 1.000 món Á–Âu

**Intent:** soft or no failure *(provisional)*

## Look and references
- Look: hoạt hình rực rỡ, hình bo tròn, viền nâu ấm. Mặt bếp gỗ mật ong; mỗi nước một căn bếp riêng (gạch, rèm, dây treo, thắng cảnh ngoài cửa sổ). Mọi hình có khối sáng tối, món ăn có màu tươi nhất màn hình. Mọi hình đều được vẽ, không dùng emoji. *(guessed)*
- Signature: cái nồi có khuôn mặt, đổi nét mặt theo việc bé đang làm *(guessed)*
- References: Cooking Mama (mỗi bước là một thao tác nhỏ), Toca Kitchen (không thua, khách phản ứng vui) *(guessed)*
- View: 3D bằng three.js, chữ và nút vẽ 2D ở trên; máy không có WebGL hoặc quá chậm tự về hình phẳng 2D *(you said: three.js)* · Camera: đứng yên trong mỗi thao tác, nghiêng theo việc đang làm *(provisional)*

## First minute
Bạn gấu trúc bước vào, bong bóng hiện hình một món. Bàn tay mẫu chỉ cách vuốt để thái, rồi thả nguyên liệu vào nồi và xoay tròn để khuấy. Khói bốc lên, nồi cười, món được bày ra đĩa. Gấu trúc ăn, nhảy mừng, tặng sao, và món đầu tiên được dán vào sổ sưu tập *(guessed)*.

## Challenge
Không thua, không bị giục giờ, khách luôn chờ. Từ khoảng món thứ 4 có thêm thao tác cần canh, như tắt bếp khi món vừa vàng. Làm lệch thì được 1–2 sao thay vì 3, và được nấu lại ngay. Các nước sau có món nhiều bước hơn *(provisional)*.

## Core loop
- Chọn món khách gọi hoặc tự chọn trong sổ → làm 3–6 bước bằng tay *(guessed)*
- Khách thưởng thức → nhận sao và hình dán *(guessed)*
- Đủ sao → mở nước mới với món mới *(guessed)*

## Goal & fail state
- Đi từ Việt Nam đến hết châu Âu và sưu tầm đủ món. Không có thua cuộc. *(provisional)*

## Features
- [x] Hơn 500 món ăn Á–Âu, món nào cũng nấu được
- [x] Hơn 500 thức uống Á–Âu, thức nào cũng pha được
- [x] 15–20 thao tác khác nhau (thái, xào, chiên, hấp, nướng, nhào, lắc, rót, ép…)
- [x] Bản đồ hành trình từ Á sang Âu, mở dần bằng sao *(guessed)*
- [x] Khách thú có biểu cảm *(guessed)*
- [x] Sổ sưu tập, tìm món theo nước *(guessed)*
- [x] Hướng dẫn bằng hình, đọc tên món bằng giọng nói nếu máy có giọng tiếng Việt, tự lưu tiến trình *(guessed)*
- [x] Âm thanh sinh động: mỗi thao tác một tiếng riêng, nhạc nền theo từng vùng, tiếng kêu của 10 bạn thú
- [x] 28 căn bếp theo nước, bản đồ quả cầu thắng cảnh, hiệu ứng riêng cho từng thao tác, tự giảm khi máy chậm
- [x] Căn bếp, dụng cụ, nguyên liệu, món ăn và 10 bạn thú dạng khối 3D có ánh sáng và bóng đổ; bật tắt được trong mục Người lớn

## Keep
-

## Avoid
- "Hiệu ứng hình ảnh quá đơn điệu" *(you said)*
- Tên, nhân vật và hình ảnh của Cooking Mama hay Toca Kitchen

## Out of scope
- Đồ uống có cồn: thay bằng bản không cồn cho bé *(guessed)*
- Quảng cáo, mua hàng, chơi mạng, thu thập thông tin của bé *(guessed)*
- Máy bếp công nghiệp: add it as a feature *(guessed)*

## Build order
1. Một món đi trọn từ gọi món đến nhận sao, rồi đủ thao tác, đủ 1.000 món, bản đồ và sổ sưu tập

---
**Kill condition:** bé không tự qua được món đầu tiên *(guessed)*

**Who it's for / what they feel:** bé dưới 10 tuổi, thấy mình khéo tay và tò mò về món ăn các nước

**Games you love / don't:** chưa nêu
