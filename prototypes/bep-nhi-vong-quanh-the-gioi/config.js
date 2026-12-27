// PROTOTYPE - NOT FOR PRODUCTION
// Question: Bé có tự chơi được mà không cần người lớn đọc hộ, và có muốn nấu thêm món nữa không?
// Date: 2026-12-27
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  musicVolume: { value: 0.12, min: 0, max: 0.4, step: 0.02 },        // nhạc nền, so với volume
  // Hành trình
  starsPerCountry: { value: 6, min: 1, max: 20, step: 1 },           // số sao để mở thêm một nước
  harderFromCountry: { value: 14, min: 0, max: 28, step: 1 },        // từ nước thứ mấy món có thêm bước
  easyGuests: { value: 3, min: 0, max: 10, step: 1 },                // số khách đầu chưa gọi món phải canh lửa
  threeStarAt: { value: 0.8, min: 0.5, max: 1, step: 0.01 },         // điểm trung bình để được 3 sao
  twoStarAt: { value: 0.5, min: 0.1, max: 0.8, step: 0.01 },
  hintAfter: { value: 4, min: 1, max: 15, step: 0.5 },               // giây không chạm thì bàn tay mẫu hiện lại
  // Số lần phải làm ở mỗi thao tác
  cuts: { value: 4, min: 2, max: 8, step: 1 },
  peelStrips: { value: 4, min: 2, max: 7, step: 1 },
  pounds: { value: 8, min: 3, max: 20, step: 1 },
  kneads: { value: 8, min: 4, max: 16, step: 1 },
  stirTurns: { value: 3, min: 1, max: 10, step: 0.5 },               // vòng khuấy
  whiskDistance: { value: 3200, min: 800, max: 9000, step: 100 },    // điểm ảnh kéo qua lại
  tosses: { value: 4, min: 2, max: 10, step: 1 },
  shakes: { value: 10, min: 4, max: 24, step: 1 },                   // lần đổi chiều khi lắc
  dips: { value: 6, min: 2, max: 14, step: 1 },
  squeezes: { value: 3, min: 1, max: 8, step: 1 },
  sprinkleTime: { value: 1.6, min: 0.5, max: 5, step: 0.1 },         // giây rắc
  scrubDistance: { value: 170, min: 60, max: 600, step: 10 },        // điểm ảnh chà mỗi vết bẩn
  // Tốc độ các thao tác cần canh (giây)
  fryTime: { value: 4.2, min: 1.5, max: 10, step: 0.1 },             // từ sống tới vàng
  steamTime: { value: 6, min: 2, max: 14, step: 0.5 },               // kim chạy hết đồng hồ
  bakeTime: { value: 6, min: 2, max: 14, step: 0.5 },
  grillTime: { value: 6, min: 2, max: 15, step: 0.5 },
  stackSpeed: { value: 0.32, min: 0.1, max: 1, step: 0.02 },         // lượt qua lại mỗi giây
  pourTime: { value: 2.2, min: 0.8, max: 6, step: 0.1 },             // giây rót tới vạch
  shapeTime: { value: 1.4, min: 0.5, max: 4, step: 0.1 },            // giây nặn tới vòng
  blendTime: { value: 2.8, min: 1, max: 8, step: 0.1 },
  tolerance: { value: 1, min: 0.4, max: 2.5, step: 0.05 },           // độ rộng lượng của mọi vùng xanh
};
