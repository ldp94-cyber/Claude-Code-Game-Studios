---
name: lam-game-3d
description: "Làm game 3D chạy trên trình duyệt theo bộ kỹ thuật cố định: nhúng sẵn Three.js, WebGL, mô phỏng bằng JavaScript, âm thanh Web Audio tạo bằng thuật toán, tự lưu tiến trình, nút cảm ứng, chơi khi mất mạng, sẵn sàng đóng gói APK. Dùng khi người dùng nói làm game 3D, tạo game 3D, game Three.js, hoặc gõ /lam-game-3d."
argument-hint: "[ý tưởng game]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Skill, AskUserQuestion
---

# Làm game 3D

Thêm một bộ yêu cầu cố định vào `/prototype`. Quy trình làm game (câu hỏi, bản mô tả, dựng, tự
kiểm tra, bàn giao) vẫn là của `/prototype`; skill này chỉ quyết định game được làm bằng gì.

Trả lời bằng tiếng Việt, dễ hiểu với người không lập trình. Chữ trong game cũng là tiếng Việt,
trừ khi người dùng muốn khác; phông chữ phải hiện đủ dấu.

## Phase 1: Lấy ý tưởng

Có ý tưởng sau tên lệnh thì dùng nguyên văn. Không có thì hỏi một câu: "Bạn muốn làm game gì?",
rồi chờ. Không tự gán nghề nghiệp của người dùng vào game.

## Phase 2: Gọi /prototype

Gọi skill `prototype` với `--path html`, theo sau là ý tưởng nguyên văn, rồi đoạn này:

> 3D, renderer webgl. Three.js nhúng sẵn trong thư mục game. Âm thanh tạo bằng Web Audio. Tự lưu
> tiến trình, có Xuất và Nhập tiến trình. Điều khiển được bằng cảm ứng và bằng bàn phím.

Khi viết bản mô tả, "lưu tiến trình" và "điều khiển cảm ứng" là yêu cầu người dùng đã nói: ghi ở
Your systems với dấu `in the slice` và ở Features. Không đưa chúng vào Out of scope.

`/prototype` hỏi gì thì để người dùng trả lời. Bước ghi file và commit theo quy tắc của nó.

## Phase 3: Yêu cầu khi dựng

Áp dụng trong bước dựng của `/prototype`, cùng với `one-shot-files.md` của nó.

| Phần | Yêu cầu |
|---|---|
| Three.js | Lấy bằng `vendor-three.sh`, chế độ `bundled`. Ra `served` thì nói rõ: mở bằng nhấp đúp sẽ không chạy, APK vẫn chạy |
| Hình | Dựng bằng khối hình và vật liệu trong code. Nhắm tới điện thoại tầm trung: `setPixelRatio(Math.min(devicePixelRatio, 2))`, gộp vật thể lặp bằng `InstancedMesh`, chỉ một đèn đổ bóng |
| Mô phỏng | Chạy theo bước cố định `STEP`; ngẫu nhiên qua `rng()`; số cần tinh chỉnh nằm trong `config.js` |
| Âm thanh | Chỉ dùng Web Audio (bộ dao động, nhiễu, bộ lọc). Không có file âm thanh. Có nút tắt tiếng. Dừng khi ứng dụng bị ẩn |
| Cảm ứng | Nút tối thiểu 48 px, dùng Pointer Events, chạm nhiều ngón cùng lúc, `touch-action: none`, chừa `env(safe-area-inset-*)`. Nút cảm ứng ghi vào cùng `down` và `hit` với bàn phím |
| Màn hình | Lấp đầy màn hình ở cả 16:9 và 20:9; đổi kích thước không vỡ giao diện |
| Mất mạng | Không gọi mạng khi chơi: không CDN, không phông web |

## Phase 4: Lưu tiến trình

Chép đoạn này thành `save.js` trong thư mục game, nạp ngay sau `config.js`. Trên web nó dùng
`localStorage`; trong APK nó dùng bộ nhớ riêng của ứng dụng.

```js
'use strict';
// Saves: app storage inside the APK, localStorage on the web. Read once at start, then in memory.
window.Save = (() => {
  const KEY = 'SAVE_KEY'; // <game folder name>.save, never changed after the first release
  const VERSION = 1;      // raise it when the shape of the data changes, and handle it in migrate()
  const app = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
  let data = null, ok = true, queue = Promise.resolve();
  const migrate = s => s.data; // s.v is the version it was saved with
  const parse = t => {
    const s = JSON.parse(t);
    if (!s || typeof s.v !== 'number' || s.v > VERSION || !s.data || typeof s.data !== 'object') throw new Error('not a save');
    return migrate(s);
  };
  const write = (key, value) => {
    queue = queue.then(async () => {
      if (app) await app.set({ key, value }); else localStorage.setItem(key, value);
      ok = true;
    }).catch(() => { ok = false; });
    return queue;
  };
  const pack = () => JSON.stringify({ v: VERSION, data });
  const ready = (async () => {
    let t = null;
    try { t = app ? (await app.get({ key: KEY })).value : localStorage.getItem(KEY); } catch (e) { ok = false; }
    if (t) try { data = parse(t); } catch (e) { await write(KEY + '.bad', t); } // kept aside, never thrown away
  })();
  return {
    ready,                                    // wait for it before the title screen
    get data() { return data; },              // null: no save yet
    get ok() { return ok; },                  // false: the last read or write failed, tell the player
    set(d) { data = JSON.parse(JSON.stringify(d)); return write(KEY, pack()); },
    export() { return btoa(unescape(encodeURIComponent(pack()))); },
    async import(code) {                      // false: not a save code, nothing changed
      let d;
      try { d = parse(decodeURIComponent(escape(atob(code.trim())))); } catch (e) { return false; }
      data = d; await write(KEY, pack()); return ok;
    },
  };
})();
```

- Thay `SAVE_KEY` bằng `<tên thư mục>.save`.
- **Lưu lúc nào:** qua màn, nhặt vật phẩm quan trọng, đổi cài đặt, và ở sự kiện
  `visibilitychange` khi trang bị ẩn. Không lưu mỗi khung hình.
- **Lưu cái gì:** màn đã mở, điểm cao, tiền, vật phẩm, cài đặt. Không lưu vật thể Three.js.
- **Màn hình chính** có "Chơi tiếp" khi có bản lưu. "Chơi mới" hỏi lại trước khi ghi đè.
- **Cài đặt** có "Xuất tiến trình" (hiện mã trong ô chữ để chép) và "Nhập tiến trình" (dán mã, hỏi
  lại trước khi ghi đè). `Save.ok` là `false` thì hiện thông báo không lưu được.
- **Khi kiểm tra:** có `manual=1`, `seed=` hoặc `scene=` trong địa chỉ thì không đọc và không ghi
  bản lưu, để mỗi lần kiểm tra cho cùng kết quả.

## Phase 5: Kiểm tra thêm trước khi bàn giao

Ngoài phần tự kiểm tra của `/prototype`, chạy game trong trình duyệt và ghi kết quả từng dòng:

1. Lưu, tải lại trang, tiến trình còn nguyên.
2. Xuất mã, xóa bản lưu, nhập mã, tiến trình trở lại. Nhập mã sai không làm mất bản đang có.
3. Giả lập điện thoại 915×412 có cảm ứng: chơi được chỉ bằng nút cảm ứng.
4. Ngắt mạng, tải lại trang, game vẫn chạy và không có yêu cầu mạng nào.

Mỗi dòng ghi **ĐẠT**, **LỖI** hoặc **CHƯA KIỂM TRA** kèm lý do. Có dòng LỖI thì sửa rồi kiểm tra
lại. Có dòng CHƯA KIỂM TRA thì không nói game đã kiểm tra xong. Trình duyệt giả lập không phải
điện thoại thật: độ mượt và cảm giác bấm luôn là CHƯA KIỂM TRA cho đến khi người dùng chơi thử.

## Bước tiếp theo

- Muốn sửa game: nói điều muốn đổi.
- Đã ưng game: `/dong-goi-apk <tên game>` để có file APK cài vào điện thoại Android.
