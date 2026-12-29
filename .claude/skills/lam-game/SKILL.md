---
name: lam-game
description: "Làm trọn một game chơi được trên điện thoại chỉ từ một câu lệnh: tự viết bản mô tả, tự dựng từ bộ dụng cụ có sẵn (cảnh thật, nhân vật cử động, nút cảm ứng, lưu tiến trình), tự kiểm tra, rồi đưa đường link chơi thử. Không hỏi giữa chừng; điều gì tự đoán thì liệt kê ở cuối. Dùng khi người dùng gõ /lam-game, hoặc muốn có game ngay mà không trả lời câu hỏi."
argument-hint: "[ý tưởng game] [--hoi]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Skill, AskUserQuestion, Bash(bash .claude/scripts/one-shot-new.sh *), Bash(bash .claude/scripts/vendor-three.sh *), Bash(bash .claude/scripts/one-shot-check.sh *), Bash(bash .claude/scripts/one-shot-share.sh *), Bash(python3 .claude/skills/lam-game/kit/tools/*), Bash(bash .claude/skills/lam-game/kit/tools/setup.sh *)
---

# Làm game từ một câu lệnh

Quy trình là của `/prototype`, yêu cầu 3D là của `/lam-game-3d`. Skill này thêm ba thứ: chạy
một mạch không hỏi, khởi đầu từ bộ dụng cụ thay vì trang trắng, và chọn công cụ hợp với game.

Trả lời bằng tiếng Việt, dễ hiểu với người không lập trình. Chữ trong game cũng tiếng Việt, trừ
khi người dùng muốn khác. Không đưa nghề nghiệp của người dùng vào game.

## Phase 1: Quyền và ý tưởng

**Người dùng tự gõ `/lam-game`** là đã đồng ý cho: tạo và sửa `prototypes/<tên>/`, viết
`design/game-brief.md` khi chưa có, tải thứ miễn phí (CC0) vào game đó, và đăng một trang chơi thử
riêng tư. **Claude tự gọi skill này** thì chưa có sự đồng ý đó: viết bản mô tả ra trước, hỏi
"May I write this to `prototypes/<tên>/`?" một lần, chờ rồi mới làm.

Dù ai gọi, vẫn dừng lại hỏi trước khi: tiêu tiền hoặc điểm trả phí, cài phần mềm lên máy người
dùng, xóa hoặc ghi đè thứ có sẵn, đưa game ra công khai, commit.

- Có ý tưởng sau tên lệnh: dùng nguyên văn.
- Không có: hỏi đúng một câu "Bạn muốn làm game gì?" rồi chờ.
- `--hoi`: để `/prototype` hỏi như thường lệ; các phần còn lại giữ nguyên.

## Phase 2: Chọn đường làm

| Ý tưởng | Đường làm |
|---|---|
| 3D, hoặc không nói rõ | Bộ dụng cụ trong `kit/`, chạy trên điện thoại |
| 2D, xếp hình, bài, chữ, hình vẽ phẳng | `/prototype` dựng bằng code, thêm `save.js`, nút cảm ứng và phần Lưu tiến trình của `/lam-game-3d` |
| Đòi thứ cần máy tính riêng: Godot, Unity, pixel vẽ bằng Aseprite, hình hoặc giọng do AI tạo | Đọc `references/12-repo.md`. Làm phần làm được ngay bằng một trong hai đường trên và nói rõ phần nào chưa có. Không dừng giữa chừng |

Nhiều người chơi qua mạng: làm bản chơi một mình hoặc chung máy trước, và nói rõ.

## Phase 3: Bản mô tả

Đọc `.claude/skills/prototype/references/one-shot-1-card.md` và `.claude/genres/chipsets.yaml`.
Theo file đó ở nhánh **Nobody there**: không hỏi, mọi câu lấy mặc định và ghi *provisional*.
Thêm:

- Người dùng nêu tên một game có sẵn: làm game gốc cùng thể loại, tên, nhân vật, cảnh riêng.
- Ghi vào Features và Your systems (`in the slice`): lưu tiến trình, điều khiển cảm ứng.
- Một màn chơi được từ đầu tới lúc thắng hoặc thua. Một cảnh nhỏ mà đẹp, không phải ba cảnh sơ sài.
- `design/game-brief.md` đã là của game khác: để yên, viết `prototypes/<tên>/brief.md`.

Ghi lại từng điều tự đoán để báo ở Phase 6. Nói một câu game sắp làm là gì, rồi làm tiếp ngay.

## Phase 4: Dựng

Đọc `.claude/skills/prototype/references/one-shot-2-build.md`; các luật của nó giữ nguyên. Đường 2D
theo file đó. Đường 3D đọc thêm `references/bo-dung-cu.md`, rồi:

```bash
bash .claude/scripts/one-shot-new.sh <tên> --title "<tên game>" --question "<câu hỏi>"
python3 .claude/skills/lam-game/kit/tools/begin.py prototypes/<tên> --title "<tên game>" --question "<câu hỏi>"
bash .claude/scripts/vendor-three.sh prototypes/<tên>
```

1. **Thay hết `game.js`, `config.js` và phần trên màn hình của `index.html`.** `game.js` đi kèm là
   màn mẫu; game bàn giao mà còn màn đó là chưa làm.
2. Chọn giờ trong ngày, màu, địa hình, vật và nhân vật theo bản mô tả. Hai game làm bằng bộ này
   không được trông giống nhau.
3. Thiếu vật quan trọng: lấy ở Poly Haven bằng `get.py`, hoặc dựng bằng code cho ra hình dáng thật.
   Còn hình tạm thì ghi `placeholder: true` và báo tên.
4. `python3 .claude/skills/lam-game/kit/tools/pack.py prototypes/<tên>` sau mỗi lần dùng thêm vật.
5. Mỗi lần dựng xong một phần thì chụp bằng `shot.js` và nhìn tận mắt. Chỗ nào xấu thì sửa ngay.

## Phase 5: Kiểm tra

1. Kiểm tra nhỏ của `/prototype`: `references/one-shot-2c-self-check.md` của nó, có `--record`.
2. `phone-check.js` của bộ dụng cụ: cảm ứng, hai ngón, lưu, xuất và nhập, mất mạng, màn dọc.
3. Ba ảnh `shot.js` ở mức Vừa: màn hình chính, giữa màn chơi, cảnh nặng nhất. Dòng `frame` phải
   dưới 250.000 tam giác và 150 lệnh vẽ; vượt thì giảm, còn vượt thì báo số thật.
4. Mỗi dòng ghi **ĐẠT**, **LỖI** hoặc **CHƯA KIỂM TRA**. Có LỖI thì sửa rồi chạy lại.

Độ mượt trên máy thật, tiếng nghe thế nào và chơi có vui không luôn là CHƯA KIỂM TRA cho đến khi
người dùng chơi. Không viết máy tự chơi, không chỉnh độ khó bằng script.

## Phase 6: Bàn giao

Có công cụ đăng trang thì chạy `one-shot-share.sh`, đăng bản `dist/` ở chế độ riêng tư. Không có thì
đưa đường dẫn `prototypes/<tên>/index.html`. Báo gọn, theo thứ tự:

1. Đường link và cách chơi trong một câu.
2. Kết quả kiểm tra, kể cả LỖI và CHƯA KIỂM TRA.
3. Những điều tự đoán, để người dùng đổi.
4. Hình tạm, vật mượn, phần đã phải bỏ vì thiếu công cụ.
5. Một câu hỏi cuối: có lưu bản này vào git không. Đồng ý thì theo mục 2 của
   `.claude/skills/prototype/references/one-shot-3-handover.md`. Bàn giao xong là **COMPLETE**; còn
   LỖI chưa sửa được là **BLOCKED**, kèm lý do.

## Bước tiếp theo

- Đổi gì cứ nói: `/prototype` có phần sửa game đã làm.
- Chơi trên điện thoại, bật **Cài đặt → Hiện bảng đo**, gửi ảnh chụp để chỉnh độ mượt.
- Đã ưng: `/dong-goi-apk <tên>` để có file cài vào điện thoại Android.
