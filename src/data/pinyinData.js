// Pinyin & Chinese Phonetics Master Database
// Thanh mẫu (Initials), Vận mẫu (Finals), Thanh điệu (Tones), Khẩu hình & Luyện tập

export const TONE_DETAILS = {
  1: {
    id: 1,
    name: "Thanh 1 (Âm bình - 阴平)",
    symbol: "¯ (ví dụ: mā)",
    contour: "55",
    description: "Âm cao và bằng phẳng, giữ độ cao liên tục từ đầu đến cuối không đổi, ngân vang nhẹ.",
    pitchProfile: [1.0, 1.0, 1.0, 1.0, 1.0],
    technique: "Giữ thanh đới căng đều, mở khoang họng, đọc cao như nốt Sol trong âm nhạc, không hạ giọng ở cuối.",
    commonMistake: "Thường hạ giọng ở cuối khiến biến thành thanh 4 hoặc nói quá thấp giống âm tiếng Việt không dấu.",
    examples: [
      { zh: "妈", py: "mā", vi: "Mẹ" },
      { zh: "高", py: "gāo", vi: "Cao" },
      { zh: "天", py: "tiān", vi: "Trời, ngày" },
      { zh: "吃", py: "chī", vi: "Ăn" },
      { zh: "说", py: "shuō", vi: "Nói" }
    ]
  },
  2: {
    id: 2,
    name: "Thanh 2 (Dương bình - 阳平)",
    symbol: "´ (ví dụ: má)",
    contour: "35",
    description: "Âm vút lên từ độ cao trung bình lên mức cao nhất, giống như ngữ điệu hỏi ngạc nhiên trong tiếng Việt ('Hả?').",
    pitchProfile: [0.6, 0.7, 0.82, 0.93, 1.0],
    technique: "Bắt đầu từ cao độ tầm trung (mức 3), kéo thẳng và vút nhanh lên mức cao nhất (mức 5), âm thanh trong và dứt khoát.",
    commonMistake: "Đọc giống dấu sắc tiếng Việt (vốn bắt đầu cao và gắt hơn) hoặc không lên đủ độ cao.",
    examples: [
      { zh: "麻", py: "má", vi: "Cây gai / Tê" },
      { zh: "来", py: "lái", vi: "Đến" },
      { zh: "学", py: "xué", vi: "Học" },
      { zh: "明", py: "míng", vi: "Sáng / Rõ" },
      { zh: "国", py: "guó", vi: "Đất nước" }
    ]
  },
  3: {
    id: 3,
    name: "Thanh 3 (Thượng thanh - 上声)",
    symbol: "ˇ (ví dụ: mǎ)",
    contour: "214",
    description: "Âm xuống thấp rồi vút nhẹ lên. Bắt đầu từ mức 2, hạ sâu xuống mức 1 (đáy giọng), sau đó vút lên mức 4.",
    pitchProfile: [0.55, 0.35, 0.2, 0.45, 0.78],
    technique: "Hạ giọng xuống thật sâu, thả lỏng thanh đới ở đáy rồi mới đưa hơi lên. Chú ý quy tắc nửa thanh 3 khi đứng trước thanh khác.",
    commonMistake: "Đọc giống dấu hỏi hoặc dấu ngã tiếng Việt, không hạ đủ độ sâu ở giữa âm.",
    examples: [
      { zh: "马", py: "mǎ", vi: "Con ngựa" },
      { zh: "好", py: "hǎo", vi: "Tốt, đẹp" },
      { zh: "你", py: "nǐ", vi: "Bạn" },
      { zh: "我", py: "wǒ", vi: "Tôi" },
      { zh: "很", py: "hěn", vi: "Rất" }
    ]
  },
  4: {
    id: 4,
    name: "Thanh 4 (Khứ thanh - 去声)",
    symbol: "` (ví dụ: mà)",
    contour: "51",
    description: "Âm rơi mạnh dứt khoát từ mức cao nhất (5) xuống mức thấp nhất (1). Âm thanh dứt khoát, mạnh mẽ.",
    pitchProfile: [1.0, 0.8, 0.55, 0.35, 0.15],
    technique: "Lấy hơi sâu, bắt đầu ở điểm cao nhất và lập tức giật mạnh rơi xuống đáy giọng, ngắn và dứt khoát, không kéo dài.",
    commonMistake: "Đọc giống dấu nặng tiếng Việt (bị nghẹn lại ở cổ họng) hoặc không bắt đầu đủ cao nên không tạo được độ rơi 5-1.",
    examples: [
      { zh: "骂", py: "mà", vi: "Mắng chửi" },
      { zh: "去", py: "qù", vi: "Đi" },
      { zh: "是", py: "shì", vi: "Là, đúng" },
      { zh: "看", py: "kàn", vi: "Nhìn, xem" },
      { zh: "爱", py: "ài", vi: "Yêu" }
    ]
  },
  5: {
    id: 5,
    name: "Thanh nhẹ (Khinh thanh - 轻声)",
    symbol: "không dấu (ví dụ: ma)",
    contour: "Nhẹ & Ngắn",
    description: "Âm đọc rất nhẹ, ngắn và lướt qua, cao độ phụ thuộc vào thanh điệu của âm tiết đứng trước nó.",
    pitchProfile: [0.5, 0.45, 0.4, 0.35, 0.3],
    technique: "Thả lỏng toàn bộ cơ quan phát âm, bật hơi cực nhẹ, không nhấn trọng âm vào âm tiết này.",
    commonMistake: "Đọc thành thanh 1 (quá dài và rõ) hoặc nhấn quá mạnh.",
    examples: [
      { zh: "吗", py: "ma", vi: "Không (trợ từ nghi vấn)" },
      { zh: "呢", py: "ne", vi: "Thế còn... (trợ từ)" },
      { zh: "的", py: "de", vi: "Của (trợ từ sở hữu)" },
      { zh: "子", py: "zi", vi: "Hậu tố danh từ (桌子)" },
      { zh: "们", py: "men", vi: "Các (chúng tôi, các bạn)" }
    ]
  }
};

export const INITIALS_DATA = [
  { pinyin: "b", read: "p (vô thanh, không bật hơi)", role: "Thanh mẫu hai môi", tip: "Hai môi khép chặt, mở ra tự nhiên không bật hơi, giống âm 'p' nhẹ.", example: "bā (八 - Tám)" },
  { pinyin: "p", read: "p (bật hơi mạnh)", role: "Thanh mẫu hai môi bật hơi", tip: "Hai môi khép chặt, sau đó bật luồng hơi mạnh ra ngoài, để tờ giấy trước miệng sẽ bay.", example: "pǎo (跑 - Chạy)" },
  { pinyin: "m", read: "m (mũi)", role: "Thanh mẫu hai môi mũi", tip: "Hai môi khép, luồng khí thoát qua khoang mũi, giống hệt chữ 'm' tiếng Việt.", example: "mā (妈 - Mẹ)" },
  { pinyin: "f", read: "ph", role: "Thanh mẫu môi - răng", tip: "Răng trên chạm nhẹ môi dưới, luồng khí ma sát thoát ra ngoài, giống 'ph' tiếng Việt.", example: "fēi (飞 - Bay)" },
  { pinyin: "d", read: "t (không bật hơi)", role: "Thanh mẫu đầu lưỡi giữa", tip: "Đầu lưỡi chạm ngạc trên rồi hạ xuống, phát âm như chữ 't' trong tiếng Việt.", example: "dà (大 - Lớn)" },
  { pinyin: "t", read: "th (bật hơi)", role: "Thanh mẫu đầu lưỡi giữa bật hơi", tip: "Đầu lưỡi chạm ngạc trên rồi bật mạnh luồng khí dứt khoát ra, đọc như 'th' tiếng Việt.", example: "tā (他 - Anh ấy)" },
  { pinyin: "n", read: "n (mũi)", role: "Thanh mẫu đầu lưỡi mũi", tip: "Đầu lưỡi áp vào chân răng trên, luồng khí thoát qua mũi, giống 'n' tiếng Việt.", example: "nǐ (你 - Bạn)" },
  { pinyin: "l", read: "l", role: "Thanh mẫu bên", tip: "Đầu lưỡi chạm ngạc trên, luồng khí thoát qua hai bên rìa lưỡi, giống 'l' tiếng Việt.", example: "lái (来 - Đến)" },
  { pinyin: "g", read: "c / k (không bật hơi)", role: "Thanh mẫu gốc lưỡi", tip: "Gốc lưỡi nâng lên chạm ngạc mềm, hạ xuống tạo âm 'c/k' không bật hơi.", example: "gē (哥 - Anh trai)" },
  { pinyin: "k", read: "kh (bật hơi mạnh)", role: "Thanh mẫu gốc lưỡi bật hơi", tip: "Gốc lưỡi nâng chạm ngạc mềm rồi bật mạnh hơi ra ngoài, đọc như 'kh' sâu trong họng.", example: "kàn (看 - Xem, nhìn)" },
  { pinyin: "h", read: "h / kh nhẹ", role: "Thanh mẫu gốc lưỡi ma sát", tip: "Gốc lưỡi tiếp cận ngạc mềm, luồng khí ma sát thoát ra, mềm hơn chữ 'kh' tiếng Việt.", example: "hǎo (好 - Tốt)" },
  { pinyin: "j", read: "ch (mặt lưỡi)", role: "Thanh mẫu mặt lưỡi trước", tip: "Mặt lưỡi áp vào ngạc cứng, mép miệng kéo sang hai bên, không bật hơi, nghe như 'chi'.", example: "jiā (家 - Nhà)" },
  { pinyin: "q", read: "ch (bật hơi mạnh)", role: "Thanh mẫu mặt lưỡi bật hơi", tip: "Mặt lưỡi áp ngạc cứng rồi bật mạnh luồng khí xì ra ngoài, khẩu hình bè sang hai bên.", example: "qù (去 - Đi)" },
  { pinyin: "x", read: "x (mặt lưỡi)", role: "Thanh mẫu mặt lưỡi ma sát", tip: "Mặt lưỡi nâng gần ngạc cứng, luồng khí ma sát nhẹ, miệng cười bè hai mép, nghe như 'xi'.", example: "xiè (谢 - Cảm ơn)" },
  { pinyin: "zh", read: "tr (uốn lưỡi, không bật hơi)", role: "Thanh mẫu uốn lưỡi", tip: "Đầu lưỡi uốn cong lên chạm ngạc cứng, hạ nhẹ xuống không bật hơi, âm trầm chắc.", example: "zhōng (中 - Trung)" },
  { pinyin: "ch", read: "tr (uốn lưỡi, bật hơi mạnh)", role: "Thanh mẫu uốn lưỡi bật hơi", tip: "Đầu lưỡi uốn cong lên ngạc cứng rồi bật luồng hơi cực mạnh ra ngoài.", example: "chī (吃 - Ăn)" },
  { pinyin: "sh", read: "s (uốn lưỡi, xì hơi)", role: "Thanh mẫu uốn lưỡi ma sát", tip: "Đầu lưỡi uốn cong gần chạm ngạc cứng, luồng hơi ma sát lách qua khe hẹp, nghe dày và sâu.", example: "shì (是 - Là)" },
  { pinyin: "r", read: "r (uốn lưỡi, rung thanh đới)", role: "Thanh mẫu uốn lưỡi hữu thanh", tip: "Vị trí giống 'sh' nhưng thanh đới rung lên, nghe mềm mại lai giữa 'r' và 'd'.", example: "rén (人 - Người)" },
  { pinyin: "z", read: "ch/tz (đầu lưỡi trước, không bật hơi)", role: "Thanh mẫu đầu lưỡi trước", tip: "Đầu lưỡi áp thẳng vào mặt sau răng cửa trên, mở nhẹ phát âm 'ch/tz' phẳng lưỡi.", example: "zài (在 - Ở, tại)" },
  { pinyin: "c", read: "x/ts (đầu lưỡi trước, bật hơi)", role: "Thanh mẫu đầu lưỡi trước bật hơi", tip: "Đầu lưỡi áp răng cửa trên rồi bật mạnh luồng hơi ra, tạo tiếng 'xì' sắc nhọn.", example: "cài (菜 - Món ăn)" },
  { pinyin: "s", read: "x (đầu lưỡi trước, xì nhẹ)", role: "Thanh mẫu đầu lưỡi trước ma sát", tip: "Đầu lưỡi thẳng gần chân răng trên, luồng khí xì êm qua khe răng, giống 'x' tiếng Việt.", example: "sān (三 - Số 3)" },
  { pinyin: "y", read: "d / i", role: "Bán nguyên âm", tip: "Khẩu hình giống nguyên âm 'i', khi đứng đầu âm tiết phát âm như âm 'd' lướt nhẹ.", example: "yī (一 - Số 1)" },
  { pinyin: "w", read: "u / o", role: "Bán nguyên âm", tip: "Môi chúm tròn giống 'u', khi đứng đầu âm tiết phát âm như âm 'u/o' lướt.", example: "wǒ (我 - Tôi)" }
];

export const SPECIAL_PRACTICE_DRILLS = [
  {
    id: "tone1",
    category: "Thanh điệu",
    title: "Chinh phục Thanh 1 (Cao - Bằng phẳng)",
    description: "Thanh 1 đòi hỏi cao độ 5-5 chuẩn xác, không được hạ giọng.",
    items: [
      { zh: "今天", py: "jīn tiān", vi: "Hôm nay", hint: "Cả 2 từ đều thanh 1, giữ cao độ cao đều" },
      { zh: "飞机", py: "fēi jī", vi: "Máy bay", hint: "Hai âm thanh 1 liên tiếp, ngân vang" },
      { zh: "吃冰淇淋", py: "chī bīng qí lín", vi: "Ăn kem", hint: "Chữ 吃 và 冰 là thanh 1 chuẩn" },
      { zh: "春风", py: "chūn fēng", vi: "Gió xuân", hint: "Âm vang, trong sáng, thanh 1" }
    ]
  },
  {
    id: "tone2",
    category: "Thanh điệu",
    title: "Chinh phục Thanh 2 (Vút cao 3-5)",
    description: "Luyện vút giọng từ giữa lên cao nhất mà không bị gắt như dấu sắc.",
    items: [
      { zh: "明天", py: "míng tiān", vi: "Ngày mai", hint: "míng vút lên, tiān giữ cao bằng" },
      { zh: "学习", py: "xué xí", vi: "Học tập", hint: "Cả 2 từ đều là thanh 2, vút 2 nhịp liên tiếp" },
      { zh: "中国", py: "zhōng guó", vi: "Trung Quốc", hint: "zhōng thanh 1, guó thanh 2 vút lên" },
      { zh: "平时", py: "píng shí", vi: "Bình thường", hint: "Hai thanh 2 nhẹ nhàng, không gắt" }
    ]
  },
  {
    id: "tone3",
    category: "Thanh điệu",
    title: "Chinh phục Thanh 3 & Biến điệu 3-3",
    description: "Hạ đáy giọng và quy tắc: 2 thanh 3 đi liền nhau thì thanh đầu đọc thành thanh 2.",
    items: [
      { zh: "你好", py: "nǐ hǎo -> ní hǎo", vi: "Xin chào", hint: "Quy tắc 3+3: Bạn đọc chữ nǐ thành ní hǎo" },
      { zh: "我很远", py: "wǒ hěn yuǎn", vi: "Tôi rất xa", hint: "Biến điệu chuỗi 3 thanh 3" },
      { zh: "手表", py: "shǒu biǎo -> shóu biǎo", vi: "Đồng hồ đeo tay", hint: "shǒu biến thành thanh 2" },
      { zh: "很好", py: "hěn hǎo -> hén hǎo", vi: "Rất tốt", hint: "hěn biến thành thanh 2" }
    ]
  },
  {
    id: "tone4",
    category: "Thanh điệu",
    title: "Chinh phục Thanh 4 (Rơi mạnh 5-1)",
    description: "Giật mạnh dứt khoát từ trên cao rơi xuống vực, không nghẹn cổ họng.",
    items: [
      { zh: "再见", py: "zài jiàn", vi: "Tạm biệt", hint: "Cả 2 từ đều rơi mạnh dứt khoát 5-1" },
      { zh: "谢谢", py: "xiè xie", vi: "Cảm ơn", hint: "Chữ đầu thanh 4 mạnh, chữ sau thanh nhẹ" },
      { zh: "认识你很高兴", py: "rèn shi nǐ hěn gāo xìng", vi: "Rất vui được quen bạn", hint: "Chú ý rèn và xìng thanh 4" },
      { zh: "去大学", py: "qù dà xué", vi: "Đến trường đại học", hint: "qù và dà rơi dứt khoát" }
    ]
  },
  {
    id: "retroflex_vs_dental",
    category: "Cặp âm khó",
    title: "Phân biệt zh - ch - sh - r vs z - c - s",
    description: "Cặp âm uốn lưỡi sâu (ngạc cứng) đối lập với âm đầu lưỡi răng trước phẳng.",
    items: [
      { zh: "四是四十是十", py: "sì shì sì shí shì shí", vi: "4 là 4, 10 là 10 (bài vè kinh điển)", hint: "sì (phẳng lưỡi) vs shí, shì (uốn cong lưỡi)" },
      { zh: "知道 / 自豪", py: "zhī dào / zì háo", vi: "Biết / Tự hào", hint: "zh uốn lưỡi vs z thẳng đầu lưỡi" },
      { zh: "吃饭 / 跑步", py: "chī fàn / pǎo bù", vi: "Ăn cơm / Chạy bộ", hint: "ch uốn lưỡi bật hơi cực mạnh" },
      { zh: "出差 / 促销", py: "chū chāi / cù xiāo", vi: "Đi công tác / Khuyến mãi", hint: "chū chāi uốn cong vs cù thẳng" }
    ]
  },
  {
    id: "difficult_finals",
    category: "Vận mẫu khó",
    title: "Vận mẫu mũi & Tròn môi (ü, ian, uang, eng)",
    description: "Luyện giữ khẩu hình tròn môi ü và các đuôi mũi chuẩn xác.",
    items: [
      { zh: "月亮", py: "yuè liang", vi: "Mặt trăng", hint: "Khẩu hình tròn môi từ đầu đến cuối" },
      { zh: "去旅游", py: "qù lǚ yóu", vi: "Đi du lịch", hint: "qù và lǚ giữ chặt môi chúm tròn" },
      { zh: "北京天安门", py: "běi jīng tiān ān mén", vi: "Thiên An Môn Bắc Kinh", hint: "Phân biệt đuôi ing, ian, an, en" },
      { zh: "光辉", py: "guāng huī", vi: "Hào quang", hint: "Vận mẫu u-a-ng mở rộng họng" }
    ]
  },
  {
    id: "sandhi_rules",
    category: "Quy tắc biến điệu",
    title: "Biến điệu của '一' (yī) và '不' (bù)",
    description: "Đứng trước thanh 4 đổi thành thanh 2; đứng trước thanh 1, 2, 3 đổi thành thanh 4.",
    items: [
      { zh: "一个人", py: "yí gè rén", vi: "Một người", hint: "gè là thanh 4 nên yī biến thành yí (thanh 2)" },
      { zh: "一天", py: "yì tiān", vi: "Một ngày", hint: "tiān là thanh 1 nên yī biến thành yì (thanh 4)" },
      { zh: "不要", py: "bú yào", vi: "Đừng / Không muốn", hint: "yào là thanh 4 nên bù biến thành bú (thanh 2)" },
      { zh: "不好", py: "bù hǎo", vi: "Không tốt", hint: "hǎo là thanh 3 nên bù giữ thanh 4 dứt khoát" }
    ]
  }
];
