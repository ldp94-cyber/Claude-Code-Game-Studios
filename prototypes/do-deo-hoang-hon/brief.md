# Game Brief: Đổ Đèo Hoàng Hôn

## In your words
"Đồ hoạ vậy" · "Phân tích hình ảnh sao đẹp đưọc v" · "Nhân vật chạy rất mượt" · "Làm game này" (kèm video trượt ván dài đổ đèo ven biển lúc nắng chiều).

**Pitch:** Đổ đèo ven biển bằng ván dài lúc hoàng hôn: ôm cua sát mặt đường, lách xe, về đích trước đối thủ.

**Genre:** đua xuống dốc (downhill longboard)

**Controls:** Cảm ứng: giữ nút ◀ ▶ để nghiêng, nút CÚI để tăng tốc, nút TRƯỢT để rê ván. Phím: A/D hoặc mũi tên, W/lên để cúi, Space để trượt, P dừng.

**Question:** Cảm giác lao dốc và ôm cua sát đường có mượt và đã không?

**Hooks:** Rê ván chạm tay xuống đường ở khúc cua gắt: giảm tốc vừa đủ để không văng, đồng thời ăn điểm.

**Intent:** soft or no failure *(guessed)*

## Look and references
- Look: chân thực, nắng chiều ngược sáng, nhựa đường loáng nắng, cỏ khô vàng, vách đá sa thạch, biển xanh, sương ấm phía xa; nhòe tốc độ ở rìa màn hình.
- References: video người chơi gửi (không khí, góc máy, ánh sáng). Tên, nhân vật, áo, tuyến đường và giao diện làm riêng.
- View: 3D · Camera: thấp, sau lưng, bám trễ nhẹ, mở rộng khi nhanh.

## First minute
Người chơi thấy con đèo dốc xuống biển, bấm là lao đi. Đoạn đầu thẳng để thử cúi người tăng tốc. Khúc cua đầu rộng để thử nghiêng. Khúc cua gắt đầu tiên có biển mũi tên: giữ TRƯỢT, tay chạm đường, điểm nhảy lên.

## Challenge
*(provisional)* Cua gắt đầu tiên trong khoảng 20 giây; vào quá nhanh mà không rê ván sẽ văng khỏi đường. Sau đó thêm xe ngược chiều và cua liên tiếp. Ngã mất vài giây rồi đi tiếp, không phải chơi lại từ đầu.

## Core loop
- Cúi người lấy tốc độ → nghiêng ôm cua → rê ván ở cua gắt lấy điểm → bám và vượt đối thủ → về đích, phá kỷ lục.

## Goal & fail state
- Về đích nhanh hơn đối thủ; giữ kỷ lục thời gian và điểm. Ngã chỉ mất thời gian. *(guessed)*

## Features
- [x] Một con đèo ven biển dài khoảng 1,5 phút, có cua rộng và cua gắt
- [x] Nhân vật chuyển tư thế mượt: đứng, cúi, nghiêng, rê ván chạm tay, ngã, ăn mừng
- [x] Đối thủ chạy cùng đường
- [x] Xe ngược chiều, điểm lách xe sát
- [x] Điểm rê ván, thời gian, tốc độ, bản đồ khúc cua sắp tới
- [x] Điều khiển cảm ứng và bàn phím
- [x] Tự lưu kỷ lục, xuất và nhập tiến trình, mức đồ họa, âm thanh

## Keep
-

## Avoid
- Tên, nhân vật, hình áo, tuyến đường và giao diện của game trong video

## Out of scope
- Nhiều con đèo, cửa hàng, đổi nhân vật: grow it
- Bảng xếp hạng online: needs a server

## Build order
1. Con đèo, lái ván, rê ván, đối thủ, xe, về đích.

---
**Kill condition:** Sau hai lần chỉnh mà ôm cua vẫn cứng.
**Who it's for / what they feel:** Người chơi điện thoại thích tốc độ và cảnh đẹp.
