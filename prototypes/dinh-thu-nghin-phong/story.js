// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
// The words: ten wings, the hand-written opening case, and the case files the other rooms draw on.
(function (root) {
'use strict';
const WINGS = [ // name, wallpaper, floor, trim, moonlight, how the wing ends (rooms 100, 200...)
  { name: 'Tiền Sảnh', wall: '#3b4a52', ink: '#2c3940', floor: '#5a3b26', trim: '#3a2417', moon: '#6f93b8', end: 'Sau trăm cánh cửa, bạn thấy lại tiền sảnh. Trên bàn có tách trà còn ấm, và bên cạnh là danh thiếp của chính bạn.' },
  { name: 'Cánh Thư Viện', wall: '#4a4334', ink: '#393326', floor: '#4b3222', trim: '#2f1d12', moon: '#7d93a8', end: 'Mọi cuốn sách trong cánh này đều chép cùng một câu chuyện: một thám tử bước vào dinh thự. Trang cuối luôn bị xé.' },
  { name: 'Nhà Kính', wall: '#31493d', ink: '#24382e', floor: '#4a4a3c', trim: '#26332a', moon: '#8ab8a4', end: 'Dưới gốc trà mi, bạn đào được một chiếc đồng hồ. Nó chạy ngược, và khắc tên cha bạn.' },
  { name: 'Hầm Rượu', wall: '#4b3f3a', ink: '#3a302c', floor: '#3d3a38', trim: '#2a1e18', moon: '#6a7f96', end: 'Một thùng rượu không có rượu. Trong đó là một trăm lá thư cầu cứu, nét chữ giống hệt nét chữ của bạn.' },
  { name: 'Phòng Nhạc', wall: '#4b3550', ink: '#3a283e', floor: '#4a2e22', trim: '#2b1a16', moon: '#8b86bd', end: 'Cây dương cầm tự chơi bài hát ru. Bạn thuộc lời, dù chưa ai từng hát cho bạn nghe.' },
  { name: 'Nhà Nguyện', wall: '#454652', ink: '#353642', floor: '#4a4848', trim: '#2a2a33', moon: '#8d9bd0', end: 'Trên tường khắc tên những người đã khuất trong nhà. Dòng cuối cùng còn mới, và chưa khắc xong.' },
  { name: 'Gác Chuông', wall: '#4a4a44', ink: '#383833', floor: '#4f3a28', trim: '#2e2219', moon: '#9fb4c8', end: 'Chuông điểm mười ba tiếng. Từ trên cao bạn nhìn thấy dinh thự: nó chỉ có đúng một căn phòng sáng đèn, căn phòng bạn đang đứng.' },
  { name: 'Hành Lang Gương', wall: '#36454f', ink: '#28353d', floor: '#38383f', trim: '#25282e', moon: '#a3c6d8', end: 'Trong tấm gương cuối, ảnh của bạn quay lưng bỏ đi. Từ đó bạn không còn đổ bóng nữa.' },
  { name: 'Nhà Xác', wall: '#46504e', ink: '#36403e', floor: '#454a4a', trim: '#262c2c', moon: '#90b5ae', end: 'Ngăn số 900 đề tên bạn, ngày mất: đêm khai tiệc năm 1936. Bên trong trống không, trừ một ngọn nến chưa thắp.' },
  { name: 'Căn Phòng Số Không', wall: '#32303a', ink: '#24222b', floor: '#2c2a30', trim: '#1c1a20', moon: '#86a89a', end: 'Phòng 1000 chính là phòng 1. Bạn hiểu ra: Kẻ Không Bóng chưa bao giờ săn đuổi bạn. Đó là cái bóng bạn đánh rơi đêm bạn chết, và nó chỉ muốn được trả về. Bạn đưa tay ra. Nến tắt. Lần đầu tiên, căn nhà yên giấc.' },
];
const OPENING = [ // rooms 1 to 10, written by hand
  { room: 'Cửa đóng sập', intro: 'Đà Lạt, tháng Chạp năm 1936. Lá thư mời bạn tới dinh thự Hàn Nguyệt không ký tên. Cửa vừa khép, người gác cổng đã chết.', bit: 'Quản gia Bá thú nhận ngay, bình thản như đọc thực đơn: "Tôi chỉ làm theo lời dặn. Người dặn vẫn còn trong nhà."' },
  { room: 'Mạch máu của căn nhà', intro: 'Dưới lớp gạch có thứ gì đó chảy, xanh nhạt và lạnh. Nối nó lại, cánh cửa sẽ mở.', bit: 'Dòng sáng chạy dọc tường rồi tụ lại sau bức chân dung bà chủ Hàn Nguyệt. Mắt tranh vừa ướt.' },
  { room: 'Chiếc rương ba số', intro: 'Ai đó đã thử mở chiếc rương này trước bạn, nhiều lần, và ghi lại từng lần sai.', bit: 'Trong rương: danh sách khách dự tiệc. Bà Hàn Nguyệt mời bốn người, và gạch tên cả bốn.' },
  { room: 'Vòng đá thức giấc', intro: 'Những phiến đá sáng lên theo thứ tự. Chúng không đợi bạn hiểu. Chúng chỉ đợi bạn lặp lại.', bit: 'Đá thì thầm đúng một câu: "Bà ấy vẫn thở khi nắp quan tài đóng lại."' },
  { room: 'Phòng của người vội đi', intro: 'Cô hầu Mận bỏ trốn nửa chừng. Những thứ cô sợ nhất vẫn nằm lại đây.', bit: 'Trong túi áo bỏ quên có biên nhận của Đốc tờ Lâm: mười hai lọ thuốc ngủ, chỉ trong một tuần.' },
  { room: 'Tiếng động trên gác', intro: 'Thêm một người ngã xuống: ông lão giữ chìa khóa. Ba người ở gần, cả ba đều nói dối bằng cách im lặng.', bit: 'Cậu Hai Thịnh giết người để lấy chùm chìa khóa. "Tôi chỉ muốn ra ngoài," cậu khóc, "mà cửa nào cũng dẫn trở vào."' },
  { room: 'Đồng hồ chết', intro: 'Mọi đồng hồ trong nhà dừng cùng một lúc. Có người đã giấu một chữ vào đó.', bit: '"Hồn ma". Mặt sau tờ giấy là chữ bà Hàn Nguyệt: "Nếu ta chết vì ngủ, đừng tin người bốc thuốc."' },
  { room: 'Những ngọn nến cãi nhau', intro: 'Thắp ngọn này, ngọn bên cạnh lại đổi ý. Phải thắp sáng tất cả cùng một lúc.', bit: 'Khi mọi ngọn nến cùng cháy, trên tường hiện ra năm cái bóng. Trong phòng chỉ có một mình bạn.' },
  { room: 'Lời nguyện đọc ngược', intro: 'Thầy pháp Tư dặn: kẻ sống đọc xuôi, kẻ chết đọc ngược. Đêm nay, hãy đọc ngược.', bit: 'Quan tài bà Hàn Nguyệt bật nắp. Bên trong đầy vết cào, và một chiếc găng trắng.' },
  { room: 'Bữa tiệc cuối cùng', intro: 'Bốn vị khách, một thi thể: bà Hàn Nguyệt. Mọi thứ bạn nhặt được suốt chín phòng dẫn tới đây. Hãy gọi tên hung thủ.', bit: 'Đốc tờ Lâm tháo găng: "Tôi cho bà ấy ngủ, nhưng bà ấy tỉnh dậy. Còn anh, thám tử, anh không thấy lạ sao? Trong danh sách khách mời, tên anh cũng bị gạch rồi."' },
];
const VICTIMS = ['nhà sưu tầm đồ cổ', 'cô giáo dạy đàn', 'ông chủ đồn điền', 'người vẽ chân dung', 'viên thư ký già', 'bà mối', 'người lên dây đồng hồ', 'cô thợ may', 'nhà buôn trà', 'vị khách không tên', 'người chép sách', 'ông lái xe ngựa'];
const WANTS = ['một tờ di chúc sửa lại lúc nửa đêm', 'một món nợ không ai dám nhắc', 'một đứa trẻ bị đổi tên', 'một bức ảnh lẽ ra phải đốt', 'một lời hứa hôn bị nuốt lại', 'một bí mật chôn dưới nền nhà kính', 'một cái tên giả dùng suốt hai mươi năm', 'một viên ngọc không thuộc về ai'];
const ROOM_A = ['Căn phòng', 'Góc khuất', 'Buồng kín', 'Gian phòng', 'Chỗ ngủ', 'Lối cụt', 'Xó tối', 'Phòng chờ'];
const ROOM_B = ['của người không ngủ', 'sau bức tranh', 'không có trong bản vẽ', 'còn hơi ấm', 'bị khóa từ bên trong', 'của tiếng thì thầm', 'ngập mùi nhang', 'quên đóng cửa sổ', 'của đứa trẻ đếm ngược', 'nghe được tiếng thở', 'chờ người về', 'từng có hai cửa'];
const INTRO = {
  deduce: ['Lại một thi thể. Lại những lời khai vừa khít đến đáng ngờ.', 'Không ai bỏ chạy. Đó là điều đáng sợ nhất.', 'Tất cả đều có mặt, trừ sự thật.'],
  search: ['Đồ đạc ở đây bị ai đó xáo trộn, rất cẩn thận.', 'Thứ cần tìm đang ở ngay trước mắt, và nó biết điều đó.', 'Có người dọn phòng này trước bạn vài phút.'],
  cipher: ['Ổ khóa còn dính mồ hôi của người thử trước.', 'Kẻ viết những dòng này muốn bị tìm ra, nhưng không phải ngay.', 'Im lặng cũng là một loại mật mã.'],
  gears: ['Sàn nhà rung khẽ, như có tim đập bên dưới.', 'Căn nhà bị đứt mạch ở đây.', 'Cơ quan này được dựng để giữ thứ gì đó ở lại.'],
  ritual: ['Những phiến đá đã nhớ mặt bạn.', 'Đọc sai một nhịp, và chúng sẽ đọc tên bạn.', 'Nghi thức này còn dang dở từ năm 1936.'],
};
const BITS = [ // rooms 1 to 9 of a case; {v} victim, {w} the motive, {k} the killer named in the tenth room
  ['Hồ sơ mới: {v} được tìm thấy đã lạnh từ lâu, dù người ta vừa trò chuyện cùng lúc bữa tối.', 'Hồ sơ mới: {v} biến mất giữa hai tiếng chuông. Chỉ còn đôi giày xếp ngay ngắn.'],
  ['Mọi đồng hồ trong phòng nạn nhân bị vặn lùi đúng một giờ. Có người cần một giờ đó.', 'Nạn nhân ăn tối với ai đó. Bộ thìa nĩa thứ hai đã được rửa sạch.'],
  ['Trong ngăn kéo có dấu vết của {w}.', 'Nạn nhân viết vội bên lề sách: "Họ đã biết về {w}."'],
  ['Kẻ Không Bóng đứng trong ảnh chụp gia đình, ở hàng sau cùng. Ảnh chụp năm 1902.', 'Dấu chân ướt dẫn tới bức tường, rồi đi tiếp ở phía bên kia.'],
  ['Hàng xóm nghe tiếng cãi vã, rồi tiếng cười. Tiếng cười kéo dài hơn.', 'Có người trả tiền để bạn thôi điều tra. Đồng bạc ấy đúc năm sau.'],
  ['Một lời khai đã bị sửa. Mực còn chưa khô.', 'Hai người khai giống nhau từng chữ, kể cả chỗ vấp.'],
  ['Nạn nhân đã biết trước. Trong túi áo có vé tàu một chiều, và tấm bia đặt sẵn.', 'Nạn nhân từng cố báo cho bạn. Lá thư đề tên bạn, gửi trước khi bạn ra đời.'],
  ['Bạn ghép được mảnh giấy cháy dở: kẻ giết người muốn giấu {w}.', 'Mọi nhánh của vụ án đều quay về {w}.'],
  ['Phía sau cánh cửa kế tiếp, tất cả nghi phạm đã ngồi sẵn. Có người kéo ghế cho bạn.', 'Tiếng chuông gọi đủ mặt. Đã tới lúc gọi tên một người.'],
];
function room(L) {
  if (L.n <= 10) return { ...OPENING[L.n - 1], victim: ['người gác cổng', , , , , 'ông lão giữ chìa khóa', , , , 'bà Hàn Nguyệt'][L.n - 1] };
  const K = root.LEVELS.makeRng(root.LEVELS.seedOf(L.kase + 9000, 3)), r = root.LEVELS.makeRng(L.seed ^ 77);
  const victim = K.pick(VICTIMS), want = K.pick(WANTS), slot = (L.n - 1) % 10;
  const name = L.last ? 'Phiên xét xử của ' + ['nến', 'bóng tối', 'sương', 'gương', 'chuông'][K.int(5)] : `${r.pick(ROOM_A)} ${r.pick(ROOM_B)}`;
  let bit;
  if (L.last) bit = `${L.people[L.answer.who].name} cúi đầu. Tất cả chỉ vì ${want}.` + (L.n % 100 === 0 ? ' ' + WINGS[L.wing].end : '');
  else bit = K.pick([0, 1]) ? r.pick(BITS[slot]) : BITS[slot][(L.kase + slot) % 2];
  bit = bit.replace('{v}', victim).replace('{w}', want);
  return { room: name, intro: L.last ? `Vụ án ${victim}: mọi nghi phạm đã có mặt. Hãy gọi tên hung thủ.` : r.pick(INTRO[L.type]), bit, victim: L.last ? victim : 'nạn nhân' };
}
root.STORY = { WINGS, room };
})(window);
