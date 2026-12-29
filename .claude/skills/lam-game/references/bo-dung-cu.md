# Bộ dụng cụ dựng game 3D

> Thuộc `/lam-game`. Đọc trước khi viết `game.js`.

**Trong file này:** 1 Các file · 2 Khung game · 3 Dựng cảnh · 4 Nhân vật · 5 Kho mẫu · 6 Công cụ ·
7 Điều đã học

## 1. Các file

| File | Sửa không |
|---|---|
| `game.js`, `config.js` | Viết mới cho từng game |
| `index.html` | Đổi màu ở `:root`, phần `#hud`, nút cảm ứng, chữ và kiểu chữ. Giữ các `id` của màn hình, cài đặt và tải |
| `sound.js` | Thêm vòng lặp vào `LOOPS`; tiếng riêng viết bằng `tone` và `burst` trong `game.js` |
| `shell.js`, `kit.js`, `person.js`, `view.js`, `save.js` | Chỉ sửa khi có lỗi. Lỗi thật thì sửa cả bản trong `kit/game/`, và báo |

Thứ tự nạp trong `index.html` giữ nguyên. File riêng của game nạp trước `game.js`.

## 2. Khung game

```js
Shell.run({
  save: { best: 0 },            // phần lưu riêng của game; đọc và ghi ở `save`, rồi gọi keep()
  start: () => ({ ... }),       // trạng thái một lượt chơi mới -> `state`; dùng rng() ở đây
  build() { ...; return sun; }, // dựng cảnh một lần; ảnh chưa tải xong lúc này
  scenes: { title: { enter, update }, play: { enter, update }, results: {...}, over: {...} },
  draw(alpha) { ... },          // đặt vật và máy quay cho khung sắp vẽ
  hud() { ... },                // chữ trên màn hình khi đang chơi
  figures: () => [['Tên', vật], ...], // đặt nhân vật và kẻ địch cạnh nhau, đặt máy quay
});
```

- `update(dt)` chạy mỗi `STEP`. `draw` có thể chạy nhiều hoặc ít hơn: giữ vị trí bước trước và vẽ ở
  `between(cũ, mới)`, không thì hình giật.
- `go('play')` vào cảnh; `go('over', true)` đổi màn hình mà giữ trạng thái. `pause` có sẵn.
- `draw` có thể chạy trước bước đầu tiên: mọi thứ nó đọc phải có sẵn sau `start()`.
- Phím: `held('KeyA')`, `pressed('Space')`, `axis()`. Nút cảm ứng ghi vào cùng chỗ qua `data-hold`,
  `data-press`; nhóm có lớp `slides` cho phép trượt ngón giữa các nút.
- Máy quay: `lens(độ)` rồi `camera.lookAt`, rồi `camera.updateMatrixWorld()`, rồi
  `sharp(điểm, cao, nhòe)`. `Kit.shade(sun, điểm)` mỗi khung để bóng đi theo người chơi.
- `events.push({ type })` cho điều muốn lần kiểm tra thấy.

## 3. Dựng cảnh

`Kit.sky` gọi **đầu tiên**: mọi vật liệu tạo sau nó mới có sương và ánh sáng đúng.

| Gọi | Ra gì |
|---|---|
| `Kit.sky(renderer, world, o)` | Trời, nắng, sương. `o`: các tên trong `LOOK` ở `kit.js`. Đổi giờ thì đổi `sun`, `sunColor`, `airColor`, `shade` và ảnh `sky` |
| `Kit.ground(world, { box, cell, height, bare, tint })` | Đất theo hàm `height(x, z)`; `bare(x, z)` 1 là đất trọc |
| `Kit.surface('tên', mét, o)` | Vật liệu thật cho khối bất kỳ: tường, sàn, nhà |
| `Kit.ribbon(...)`, `Kit.roadMaterial({ half, middle, edge })` | Đường nhựa theo một đường cong |
| `Kit.water(world, { y, color, swell, foam })` | Mặt nước rộng; `foam: 0` cho ao hồ |
| `Kit.plants(world, list, { cast })` | Cây, bụi, cỏ. Cây to để `cast: true`, cỏ thì không |
| `Kit.scatter(world, 'mô hình', places, { near, far, tint })` | Nhiều vật giống nhau |
| `Kit.model('mô hình', { paint, low })` | Một vật, cử động được |
| `Kit.seat(height, x, z, r)` | Độ cao để vật to không hở chân trên dốc |
| `Kit.blob`, `Kit.dust`, `Kit.canvasTex`, `Kit.zone` | Bóng dưới chân, bụi, hình vẽ tay, tầm nhìn |

`view.last.uniforms` có `cool`, `warm`, `sat`, `edge`, `glow` để chỉnh màu phim theo game. Rắc cảnh
dùng `Kit.rnd`; thứ ảnh hưởng luật chơi dùng `rng()`.

## 4. Nhân vật

```js
const a = new People.Person({ shirt, jeans, skin, hat: 'helmet' | 'beanie' | 'none', gloves, print, lite });
world.add(a.root);                                    // root.rotation.y = -hướng; hướng 0 nhìn về -z
if (a.update(dt, { want: 'stand', speed, lean, air })) tiếngBướcChân();
a.pose();                                             // trong draw
```

- `speed` là m/s thật trên mặt đất: dáng đi, chạy tự ra và chân không trượt.
- Tư thế: `stand ready crouch slide jump land fall cheer reach`, trộn được `{ jump: 0.6, ready: 0.4 }`.
  Thêm tư thế bằng `People.POSE.tên = {...}`, cùng tám khóa.
- Một người đầy đủ là 38.000 tam giác. Trong cảnh nhiều người, chỉ người chơi để đầy đủ, còn lại
  `lite: true`.
- Có một dáng người, chưa có tóc, mặt đơn giản: máy quay nên ở sau lưng hoặc cách trên 4 m, và
  `hat: 'none'` là đầu trọc. Nhân vật khác người (thú, robot, quái) phải dựng riêng.

## 5. Kho mẫu (CC0)

- **Bề mặt:** `road dirt grass rock` (có `_n`), `water_n cloth_n wrinkle_n`; trời `sky` (chiều, nắng thấp).
- **Cây:** `treeA treeB treeC bushA bushB bushC bushD rooi grassA grassB grassC`, vùng khô nắng.
- **Đá:** `namaqualand_boulder_02` rộng 2,5 m, `namaqualand_boulder_05` 1,4 m; vách
  `namaqualand_cliff_01` 8 m, `namaqualand_cliff_02` 20 m, `rock_face_01` 5 m. Vách chỉ có mặt trước,
  hướng +z: quay mặt đó về phía người chơi, lưng chôn vào đồi.
- **Xe:** `car`, các phần `paint glass chrome trim tyre head tail plate`. Đơn giản, chỉ hợp nhìn xa trên 15 m.

Rừng xanh, phố, trong nhà, tuyết: kho chưa có, lấy thêm ở mục 6.

## 6. Công cụ

Chạy từ gốc dự án. `T=.claude/skills/lam-game/kit/tools`. File `.js` cần `NODE_PATH="$(npm root -g)"`
hoặc một nơi khác có `playwright`.

| Lệnh | Việc |
|---|---|
| `python3 $T/get.py <thư mục tạm> "?:barrel"` | Tìm ở Poly Haven; rồi `m:` mô hình, `t:` bề mặt, `h:` bầu trời |
| `bash $T/setup.sh <thư mục tạm>` | Một lần: tạo Python có Blender, in ra đường dẫn. Hai lệnh dưới dùng Python đó |
| `<python> $T/model.py <game> <tên> <file.gltf> --tris 3000 --height 1.2 --source "Poly Haven: ..."` | Gọt mô hình tĩnh cho điện thoại |
| `<python> $T/surface.py <game> <tên> color.jpg --normal .. --rough ..`, hoặc `x.hdr --sky` | Thêm bề mặt hoặc trời |
| `python3 $T/pack.py <game>` | Gói thứ game dùng vào `assets/files.js`, ghi nguồn |
| `node $T/shot.js <game> <ảnh.jpg> 915x412 "go('play'); game.step(300,false)"` | Ảnh đủ chất lượng và số tam giác |
| `node $T/phone-check.js <game>` | Các kiểm tra trên điện thoại giả lập |

- `pack.py` tìm tên viết nguyên trong dấu nháy hoặc làm khóa. Tên ghép bằng code thì nó không thấy:
  liệt kê các tên đó trong một mảng.
- Mô hình từ nguồn khác Poly Haven: đọc giấy phép trước, ghi `--licence`. Không rõ thì không dùng.
- Mô hình có xương và chuyển động riêng: dùng cách nạp GLB của `/lam-game-3d`.
- Máy không cài được Blender: dùng kho mẫu, dựng khối với `Kit.surface`, và báo.

## 7. Điều đã học

- Ánh sáng quyết định phần lớn vẻ thật: nắng thấp hơi ngược, bóng dài, sương nhuốm màu nắng.
- Mép thẳng, mặt phẳng trống và vật lơ lửng làm hỏng ảnh nhanh nhất. Cho cỏ, đá, bụi phủ lên mép.
- Người chơi phải thấy vật cản từ trên 1,5 giây trước khi chạm.
- Giao diện: một con số lớn, còn lại nhỏ. Không quá ba nút cho mỗi tay.
