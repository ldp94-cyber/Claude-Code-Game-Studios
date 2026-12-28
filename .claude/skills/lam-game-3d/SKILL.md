---
name: lam-game-3d
description: "Làm game 3D hình ảnh chân thực, tối ưu cho điện thoại, theo bộ kỹ thuật cố định: nhúng sẵn Three.js, WebGL, mô phỏng bằng JavaScript, âm thanh Web Audio tạo bằng thuật toán, tự lưu tiến trình, nút cảm ứng, chơi khi mất mạng, sẵn sàng đóng gói APK. Dùng khi người dùng nói làm game 3D, tạo game 3D, game Three.js, hoặc gõ /lam-game-3d."
argument-hint: "[ý tưởng game] [--don-gian]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Skill, AskUserQuestion, Bash(npm i three@0.186.1 *), Bash(node dong-mo-hinh.mjs *)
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
| Hình | Theo mục Chế độ chân thực; với `--don-gian` thì dựng bằng khối hình và vật liệu trong code. Nhắm tới điện thoại tầm trung: `setPixelRatio(Math.min(devicePixelRatio, 2))`, gộp vật thể lặp bằng `InstancedMesh`, chỉ một đèn đổ bóng |
| Mô phỏng | Chạy theo bước cố định `STEP`; ngẫu nhiên qua `rng()`; số cần tinh chỉnh nằm trong `config.js` |
| Âm thanh | Chỉ dùng Web Audio (bộ dao động, nhiễu, bộ lọc). Không có file âm thanh. Có nút tắt tiếng. Dừng khi ứng dụng bị ẩn |
| Cảm ứng | Nút tối thiểu 48 px, dùng Pointer Events, chạm nhiều ngón cùng lúc, `touch-action: none`, chừa `env(safe-area-inset-*)`. Nút cảm ứng ghi vào cùng `down` và `hit` với bàn phím |
| Màn hình | Lấp đầy màn hình ở cả 16:9 và 20:9; đổi kích thước không vỡ giao diện |
| Mất mạng | Không gọi mạng khi chơi: không CDN, không phông web |

## Chế độ chân thực (mặc định)

Áp dụng cùng Phase 3. Bỏ qua cả mục này khi người dùng gõ `--don-gian` hoặc muốn hình đơn giản,
hoạt hình, pixel. Ở chế độ này, hình lấy từ mô hình và vật liệu thật thay cho khối hình trong code,
và thêm vào đoạn gửi `/prototype`: "Hình chân thực: mô hình GLB, vật liệu PBR, ánh sáng HDRI. Một
cảnh nhỏ, làm đẹp trước khi mở rộng."

**Đích là điện thoại.** Dùng `WebGLRenderer`, không dùng WebGPU. Các số dưới đây là mức khởi điểm,
chỉnh lại theo số đo trên máy thật của người dùng.

| Phần | Yêu cầu |
|---|---|
| Ngân sách mức Vừa | tối đa 250.000 tam giác và 150 lệnh vẽ mỗi khung (`renderer.info.render`), tổng file mô hình và HDRI dưới 40 MB |
| Ánh sáng | HDRI 1K qua `HDRLoader` và `PMREMGenerator` vào `scene.environment`; chưa có HDRI thì dùng `RoomEnvironment`. `toneMapping = ACESFilmicToneMapping` |
| Bóng | Một `DirectionalLight` đổ bóng, khung bóng ôm sát nhân vật, `PCFShadowMap`. Cảnh tĩnh dùng `lightMap` hoặc `aoMap` nếu mô hình có sẵn; không có thì nói rõ là chưa có bóng tính sẵn |
| Vật liệu | `MeshStandardMaterial`; ảnh 1K, 2K chỉ cho nhân vật chính. `MeshPhysicalMaterial` chỉ cho kính hoặc nước ở gần |
| Vật ở xa | `THREE.LOD`, sương mù che đường chân trời, `InstancedMesh` cho cây, đá, cỏ |
| Hậu kỳ | Chỉ quầng sáng nhẹ (`UnrealBloomPass`) ở mức Cao, kết bằng `OutputPass`. Không dùng AO thời gian thực, phản chiếu màn hình, xóa phông |
| Chuyển động | `AnimationMixer` với chuyển động có trong GLB, chuyển cảnh mềm bằng `crossFadeTo` |

### Nguồn mô hình

1. Hỏi người dùng có sẵn mô hình không. Không có thì gợi ý Poly Haven và ambientCG (CC0) hoặc
   Mixamo (nhân vật, cần tài khoản Adobe), và nêu đúng tên món cần tải.
2. Mạng chặn trang đó thì nhờ người dùng tải về rồi gửi vào, hoặc xin mở đúng trang đó.
3. Đọc giấy phép của từng món. Không rõ giấy phép thì không dùng. Ghi nguồn và giấy phép vào
   `assets/provenance.yaml`.
4. Chưa có mô hình thì dựng tạm bằng khối, ghi `placeholder: true`, và nói với người dùng: **"hình
   hiện tại chưa phải bản chân thực"**. Không gọi bản đó là chân thực.

### Nén và đóng mô hình vào game

File gốc để trong `prototypes/<tên>/.src/` (bản chia sẻ và APK không chép thư mục này). Cài công cụ
trong thư mục tạm, không cài vào dự án:

```bash
npm i three@0.186.1 @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 ktx2-encoder@0.6.0 sharp@0.35.6
```

Chép đoạn này thành `dong-mo-hinh.mjs` ở thư mục tạm đó, rồi chạy
`node dong-mo-hinh.mjs <thư mục game> [cỡ ảnh, mặc định 1024]`:

```js
// dong-mo-hinh.mjs — .src/*.glb and .src/*.hdr -> assets/files.js, so a double-clicked page can load them.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, quantize, textureCompress } from '@gltf-transform/functions';
import { ktx2 } from 'ktx2-encoder/gltf-transform';
import sharp from 'sharp';
const [game, size = '1024'] = process.argv.slice(2), src = path.join(game, '.src'), px = Number(size);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), files = {}, log = console.log;
const imageDecoder = async b => {
  const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};
for (const f of fs.readdirSync(src).sort()) {
  let bytes;
  if (f.endsWith('.hdr')) bytes = fs.readFileSync(path.join(src, f));
  else if (f.endsWith('.glb')) {
    const doc = await io.read(path.join(src, f));
    await doc.transform(dedup(), prune(), weld(), quantize(), textureCompress({ encoder: sharp, targetFormat: 'png', resize: [px, px] }));
    // Colour textures are sRGB; normal, roughness and the rest are data, and shade wrong when marked as colour.
    const base = { isUASTC: true, generateMipmap: true, imageDecoder };
    console.log = () => {};
    await doc.transform(ktx2({ ...base, slots: /baseColor|emissive|sheenColor|specularColor|diffuse/ }));
    await doc.transform(ktx2({ ...base, isSetKTX2SRGBTransferFunc: false, isPerceptual: false }));
    console.log = log;
    for (const t of doc.getRoot().listTextures()) if (t.getMimeType() !== 'image/ktx2') log(`not_compressed\t${f}\t${t.getName()} ${t.getMimeType()}`);
    bytes = await io.writeBinary(doc);
    let tris = 0;
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3;
    log(`triangles\t${f}\t${tris}`);
  } else { log(`skipped\t${f}\tonly .glb and .hdr`); continue; }
  files[f] = Buffer.from(bytes).toString('base64'); log(`file\t${f}\t${bytes.length}`);
}
const three = path.join(path.dirname(createRequire(import.meta.url).resolve('three')), '..');
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm'])
  files[f] = fs.readFileSync(path.join(three, 'examples/jsm/libs/basis', f)).toString('base64');
fs.mkdirSync(path.join(game, 'assets'), { recursive: true });
fs.writeFileSync(path.join(game, 'assets/files.js'), 'window.FILES = ' + JSON.stringify(files) + ';\n');
// Bundled into one plain script, KTX2Loader has no address of its own and stops the whole page: give it one.
const lib = path.join(game, 'vendor/three.js'), code = fs.existsSync(lib) ? fs.readFileSync(lib, 'utf8') : '';
const fixed = code.replace(/new URL\("(\.\.\/libs\/basis\/[^"]+)",[\w$]+\.url\)/g, 'new URL("$1","file:///")');
if (fixed !== code) fs.writeFileSync(lib, fixed);
const done = (fixed.match(/new URL\("\.\.\/libs\/basis\/[^"]+","file:\/\/\/"\)/g) || []).length;
log(`three\t${done === 2 ? 'patched' : 'not_patched'}\tvendor/three.js`);
if (done !== 2) process.exitCode = 1;
log(`total\tassets/files.js\t${fs.statSync(path.join(game, 'assets/files.js')).size}`);
```

Chạy sau `vendor-three.sh`, và chạy lại mỗi lần lấy lại Three.js: nó sửa một chỗ trong
`vendor/three.js` mà thiếu thì trang đen. Dòng `three not_patched` là lỗi, dừng lại và báo. Có dòng
`skipped` hoặc `not_compressed` thì báo người dùng tên file đó. Three.js lấy kèm: `loaders/GLTFLoader loaders/KTX2Loader
loaders/HDRLoader environments/RoomEnvironment postprocessing/EffectComposer postprocessing/RenderPass
postprocessing/UnrealBloomPass postprocessing/OutputPass`.

### Tải mô hình và mức đồ họa

Chép thành `realistic.js`, nạp sau `vendor/three.js`, `assets/files.js` và `save.js`:

```js
'use strict';
// realistic.js — loads the packed models, and keeps the picture as sharp as the phone can hold.
window.Realistic = (renderer, { cheap = false, level = 'vua', fps = 60 } = {}) => {
  const LEVELS = { // ratio: the most pixels per CSS pixel; shadow: map size, 0 is none
    thap: { ratio: 1, shadow: 0, bloom: false },
    vua: { ratio: 1.5, shadow: 1024, bloom: false },
    cao: { ratio: 2, shadow: 2048, bloom: true },
  };
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(u => { // a packed file is read from FILES, never fetched from disk
    const b64 = (window.FILES || {})[u.split('/').pop()];
    return b64 ? 'data:application/octet-stream;base64,' + b64 : u;
  });
  const ktx2 = new THREE.KTX2Loader(manager).setTranscoderPath('').detectSupport(renderer);
  const gltf = new THREE.GLTFLoader(manager).setKTX2Loader(ktx2);
  let scale = 1, last = 0, drawn = 0, sum = 0, slow = 0, n = 0, good = 0, onChange = () => {}, box = null;
  const q = {
    manager,
    get level() { return level; }, get config() { return LEVELS[level]; },
    get ratio() { return cheap ? 0.5 : Math.min(devicePixelRatio, LEVELS[level].ratio) * scale; },
    get fps() { return fps; },
    onChange(f) { onChange = f; f(q); },       // resize the renderer and composer, set shadows, here
    set(l, f = fps) { if (LEVELS[l]) { level = l; fps = f; scale = 1; sum = n = good = slow = last = 0; onChange(q); } },
    model: name => gltf.loadAsync(name),       // rejects when the file is missing or broken: show it
    async sky(scene, name) {                   // an .hdr in FILES, or the built-in room without one
      const p = new THREE.PMREMGenerator(renderer);
      const t = name ? await new THREE.HDRLoader(manager).loadAsync(name) : null;
      if (t) { t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; }
      scene.environment = (t ? p.fromEquirectangular(t) : p.fromScene(new THREE.RoomEnvironment(), 0.04)).texture;
      p.dispose();
    },
    due(now) {                                 // milliseconds; false: skip drawing this frame
      if (cheap) return true;
      if (last && now - last < 1000 / fps - 2) return false;
      const ms = last ? now - last : 0; last = now;
      if (!ms || ms > 250) return true;        // the first frame, or back from the background
      sum += ms; n++; slow = Math.max(slow, ms); drawn++;
      if (sum < 2000) return true;
      const real = n * 1000 / sum;
      good = real > fps * 0.95 ? good + 1 : 0;
      const was = scale;
      if (real < fps * 0.85) scale = Math.max(0.6, scale * 0.85);
      else if (good >= 5) { scale = Math.min(1, scale * 1.1); good = 0; }
      if (box) {
        const i = renderer.info.render;
        box.textContent = `${real.toFixed(0)}/${fps} fps · chậm nhất ${slow.toFixed(0)} ms · ${level} ×${scale.toFixed(2)} · `
          + `${Math.round(i.triangles / 1000)}k tam giác · ${i.calls} lệnh vẽ · ${renderer.domElement.width}×${renderer.domElement.height}`;
      }
      sum = n = slow = 0;
      if (scale !== was) onChange(q);
      return true;
    },
    meter(on) {                                // the readings the person screenshots and sends back
      if (box) { box.remove(); box = null; }
      if (!on) return;
      box = document.createElement('div'); box.textContent = 'đang đo…';
      box.style.cssText = 'position:fixed;left:env(safe-area-inset-left,0);top:0;z-index:99;padding:4px 8px;font:14px sans-serif;color:#fff;background:#000a;pointer-events:none';
      document.body.append(box);
    },
  };
  return q;
};
```

- Tạo với `cheap: CHEAP`. Chỉ vẽ khi `due(now)` trả về `true`; bước mô phỏng vẫn chạy đủ.
- Khi có `EffectComposer`, đặt `renderer.info.autoReset = false` và gọi `renderer.info.reset()` đầu
  mỗi khung, nếu không bảng đo chỉ đếm lượt vẽ cuối.
- Trong `onChange`: `setPixelRatio(q.ratio)` cho renderer và composer, đổi cỡ bóng (gọi
  `light.shadow.map?.dispose()` rồi đặt `light.shadow.map = null`), bật hoặc tắt quầng sáng.
- Chờ tải xong mới vào màn hình chính, có thanh tiến độ. Tải lỗi thì hiện tên file lỗi, không để
  màn hình đen.
- **Cài đặt** có: đồ họa Thấp / Vừa / Cao, 30 hoặc 60 hình/giây, và "Hiện bảng đo". Lưu các lựa
  chọn này bằng `Save`.

### Kiểm tra thêm cho chế độ chân thực

Thêm các dòng này vào bảng ở Phase 5, cùng ba mức ĐẠT, LỖI, CHƯA KIỂM TRA:

5. Mọi mô hình tải được, `normalMap.colorSpace` không phải `srgb`, không có lỗi trong console khi mở thẳng từ file.
6. Tam giác, lệnh vẽ và dung lượng nằm trong ngân sách: ghi số đo được.
7. Ảnh chụp `--full` của cảnh chính, xem tận mắt: không có vật liệu đen, bệt hoặc thiếu ảnh.
8. Còn món nào là hình tạm: nêu tên. Còn hình tạm thì dòng "Hình chân thực" là CHƯA ĐẠT.
9. Độ mượt trên điện thoại: CHƯA KIỂM TRA cho đến khi người dùng gửi ảnh bảng đo sau khoảng 5 phút
   chơi (máy nóng lên mới lộ tụt khung hình). Dựa vào ảnh đó để chỉnh mức mặc định và ngân sách.

## Phase 4: Lưu tiến trình

Áp dụng ở mọi chế độ. Chép đoạn này thành `save.js` trong thư mục game, nạp ngay sau `config.js`. Trên web nó dùng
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
