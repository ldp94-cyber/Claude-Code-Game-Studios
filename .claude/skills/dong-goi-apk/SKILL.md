---
name: dong-goi-apk
description: "Đóng gói game web thành file APK đã ký để cài vào điện thoại Android, giữ tiến trình khi cập nhật bản mới. Dùng khi người dùng nói đóng gói APK, xuất APK, cài game vào điện thoại, cập nhật bản APK, hoặc gõ /dong-goi-apk."
argument-hint: "[tên game trong prototypes/]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Edit, AskUserQuestion, Bash(bash .claude/scripts/build-apk.sh *), Bash(bash .claude/scripts/one-shot-check.sh *), Bash(npm run build), Bash(git status *), Bash(git check-ignore *)
---

# Đóng gói APK

Trả lời bằng tiếng Việt, dễ hiểu với người không lập trình.

**Điều quan trọng nhất:** bản cập nhật chỉ giữ được tiến trình khi có **cùng mã ứng dụng** và
**cùng khóa ký** với bản đã cài. Script từ chối khi một trong hai bị đổi. Không tìm cách lách qua.

## Phase 1: Chọn game và kiểm tra

1. Tìm game: `prototypes/<tên>/index.html`, hoặc dự án web ở thư mục gốc (có `package.json`). Có
   nhiều game mà người dùng chưa nói tên thì hỏi.
2. Game phải chạy được. Chưa kiểm tra từ lần sửa cuối thì chạy `one-shot-check.sh` trước; lỗi thì
   dừng và báo.
3. Tìm `save.js` trong game. Không có, hoặc game gọi thẳng `localStorage`: nói rõ và đề nghị thêm
   theo Phase 4 của `.claude/skills/lam-game-3d/SKILL.md`. Game không có gì để lưu thì bỏ qua.
4. Chạy `bash .claude/scripts/build-apk.sh prototypes/<tên> --check`. Có dòng `missing` ở `node`
   hoặc `jdk` thì dừng và nói cần cài gì. `android-sdk missing` là bình thường ở lần đầu.

## Phase 2: Hỏi

**Lần đầu** (chưa có `apk.conf` trong thư mục game), hỏi gộp một lần:

- Tên hiện dưới biểu tượng.
- Mã ứng dụng, ví dụ `com.tencuaban.tengame`: chữ thường, không dấu. Gợi ý một mã, không đưa tên
  thật hay email của người dùng vào nếu họ chưa đồng ý. **Mã này không đổi được về sau.**
- Màn hình ngang, dọc hay cả hai.
- Khi `android-sdk missing`: có đồng ý với giấy phép Android SDK của Google
  (https://developer.android.com/studio/terms) và tải khoảng 400 MB không. Chỉ thêm
  `--accept-licenses` khi họ đồng ý.

**Lần sau** (đã có `apk.conf`): không hỏi lại tên, mã, hướng màn hình. Thiếu
`builds/keys/<tên>.jks` hoặc `<tên>.pass.txt` thì xin người dùng gửi lại đúng hai file đã nhận ở
lần đầu và đặt vào `builds/keys/`. **Không tạo khóa mới và không xóa `cert` trong `apk.conf`** trừ
khi họ đã mất khóa và hiểu rằng người chơi phải gỡ bản cũ; khi đó nhắc họ Xuất tiến trình trước.

Biểu tượng: `icon.png` vuông 512 px trong thư mục game. Không có thì APK dùng biểu tượng mặc định;
nói rõ điều đó.

## Phase 3: Đóng gói

Script ghi `builds/`, `prototypes/<tên>/dist/` và `prototypes/<tên>/apk.conf`. Hỏi "Cho tôi ghi các
file này nhé?" cùng lượt với Phase 2; lần sau thì yêu cầu đóng gói là đủ. Rồi chạy, cho lệnh 10 phút:

```bash
bash .claude/scripts/build-apk.sh prototypes/<tên> --id <mã> --name "<tên>" --orientation <hướng>
```

Dự án web ở thư mục gốc: `npm run build` trước, rồi dùng `.` làm thư mục và thêm `--web dist`.

| Mã thoát | Làm gì |
|---|---|
| 0 | Sang Phase 4 |
| 1 | Đọc lỗi, sửa nếu là lỗi của game, không thì báo nguyên văn dòng `not_done` |
| 3 | Thiếu công cụ hoặc SDK: nói thiếu gì |
| 4 | Chưa đồng ý giấy phép: hỏi lại |
| 6 | Sai mã ứng dụng hoặc sai khóa: xin đúng khóa cũ |

Tải SDK bị mạng chặn: cần cho phép `dl.google.com` trong cài đặt môi trường.

## Phase 4: Bàn giao

1. Gửi file `apk` cho người dùng bằng công cụ gửi file nếu có, không thì nêu đường dẫn.
2. Dòng `key new`: gửi thêm `builds/keys/<tên>.jks` và `<tên>.pass.txt`, chỉ cho người dùng, và nói:
   "Cất hai file này ở nơi an toàn. Mất chúng thì không cập nhật đè lên bản cũ được." Không in mật
   khẩu ra khung chat, không commit hai file này.
3. Đề nghị commit `apk.conf`. File này không chứa bí mật.
4. Hướng dẫn cài: mở APK trên điện thoại, cho phép cài từ nguồn không xác định khi máy hỏi.

Bảng kết quả, mỗi dòng **ĐẠT**, **LỖI** hoặc **CHƯA KIỂM TRA**:

| Mục | Nguồn |
|---|---|
| Đóng gói, phiên bản | dòng `apk`, `version` |
| Chữ ký đúng khóa | dòng `signed` |
| Biểu tượng | dòng `icon` |
| Cài và chơi trên máy thật | luôn CHƯA KIỂM TRA cho đến khi người dùng báo |
| Cập nhật vẫn giữ tiến trình | luôn CHƯA KIỂM TRA cho đến khi người dùng cài đè và báo |

Không nói APK "chạy tốt" khi hai dòng cuối chưa ĐẠT.

## Giới hạn cần nói với người dùng

- Gỡ game hoặc xóa dữ liệu ứng dụng là mất tiến trình. Dùng Xuất tiến trình trước khi gỡ hoặc đổi máy.
- Tiến trình trên bản web không tự sang APK. Xuất ở web, Nhập trong APK.
- APK chỉ cài được trên Android 7 trở lên, không cài được trên iPhone.
- Đưa lên Google Play cần thêm bước khác (file AAB, tài khoản nhà phát triển), skill này không làm.

## Bước tiếp theo

- Cài thử, chơi, tắt hẳn ứng dụng, mở lại xem tiến trình còn không, rồi báo kết quả.
- Muốn sửa game: nói điều muốn đổi, rồi chạy lại `/dong-goi-apk <tên game>` để có bản mới cài đè.
