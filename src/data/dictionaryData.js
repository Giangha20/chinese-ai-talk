// Comprehensive Chinese-Vietnamese Master Dictionary
// Covers HSK 1 to HSK 6, Polyphonic characters, Examples with audio & Dynamic Lookup

import { pinyin } from "pinyin-pro";
import hskMaster from "./hskMasterData.json";

// Curated Core Dictionary Database with Rich Examples & Grammar Notes
export const DICTIONARY_DATABASE = [
  // --- HSK 1 ---
  {
    zh: "你好",
    pinyin: "nǐ hǎo",
    hv: "Nhĩ Hảo",
    vi: "Xin chào",
    type: "Thán từ / Lời chào",
    level: "HSK 1",
    definition: "Lời chào hỏi thông dụng nhất trong tiếng Trung, dùng cho mọi lứa tuổi và ngữ cảnh.",
    examples: [
      { zh: "你好！很高兴认识你。", py: "Nǐ hǎo! Hěn gāoxìng rènshí nǐ.", vi: "Xin chào! Rất vui được quen biết bạn." }
    ],
    usageTip: "Quy tắc 3+3: Khi hai thanh 3 đi liền nhau, chữ đầu đọc thành thanh 2: 'ní hǎo'."
  },
  {
    zh: "学习",
    pinyin: "xué xí",
    hv: "Học Tập",
    vi: "Học tập, nghiên cứu",
    type: "Động từ / Danh từ",
    level: "HSK 1",
    definition: "Thu nhận kiến thức hoặc kỹ năng thông qua rèn luyện.",
    examples: [
      { zh: "我想学习中文。", py: "Wǒ xiǎng xuéxí zhōngwén.", vi: "Tôi muốn học tiếng Trung." }
    ]
  },
  {
    zh: "谢谢",
    pinyin: "xiè xie",
    hv: "Tạ Tạ",
    vi: "Cảm ơn",
    type: "Thán từ",
    level: "HSK 1",
    definition: "Lời bày tỏ sự biết ơn đối với sự giúp đỡ của người khác.",
    examples: [
      { zh: "谢谢你的帮助！", py: "Xièxie nǐ de bāngzhù!", vi: "Cảm ơn sự giúp đỡ của bạn!" }
    ]
  },
  {
    zh: "再见",
    pinyin: "zài jiàn",
    hv: "Tái Kiến",
    vi: "Tạm biệt, hẹn gặp lại",
    type: "Thán từ",
    level: "HSK 1",
    definition: "Lời chào tạm biệt thông dụng.",
    examples: [
      { zh: "明天见，再见！", py: "Míngtiān jiàn, zàijiàn!", vi: "Mai gặp lại nhé, tạm biệt!" }
    ]
  },
  {
    zh: "中文",
    pinyin: "zhōng wén",
    hv: "Trung Văn",
    vi: "Tiếng Trung, chữ Hán",
    type: "Danh từ",
    level: "HSK 1",
    definition: "Ngôn ngữ và chữ viết của người Trung Quốc.",
    examples: [
      { zh: "你的中文说得真棒！", py: "Nǐ de zhōngwén shuō de zhēn bàng!", vi: "Tiếng Trung của bạn nói giỏi thật đấy!" }
    ]
  },

  // --- HSK 2 ---
  {
    zh: "工作",
    pinyin: "gōng zuò",
    hv: "Công Tác",
    vi: "Công việc, làm việc",
    type: "Danh từ / Động từ",
    level: "HSK 2",
    definition: "Hoạt động nghề nghiệp kiếm sống hoặc hành động lao động.",
    examples: [
      { zh: "你现在在哪里工作？", py: "Nǐ xiànzài zài nǎlǐ gōngzuò?", vi: "Bây giờ bạn đang làm việc ở đâu?" }
    ]
  },
  {
    zh: "准备",
    pinyin: "zhǔn bèi",
    hv: "Chuẩn Bị",
    vi: "Chuẩn bị, sắp đặt",
    type: "Động từ",
    level: "HSK 2",
    definition: "Làm sẵn những việc cần thiết trước khi bắt đầu hành động.",
    examples: [
      { zh: "你准备好出发了吗？", py: "Nǐ zhǔnbèi hǎo chūfā le ma?", vi: "Bạn đã chuẩn bị sẵn sàng xuất phát chưa?" }
    ]
  },
  {
    zh: "旅游",
    pinyin: "lǚ yóu",
    hv: "Lữ Du",
    vi: "Du lịch, đi tham quan",
    type: "Động từ / Danh từ",
    level: "HSK 2",
    definition: "Đi tham quan, ngắm cảnh giải trí tại địa phương khác.",
    examples: [
      { zh: "我打算今年去北京旅游。", py: "Wǒ dǎsuàn jīnnián qù Běijīng lǚyóu.", vi: "Tôi dự định năm nay sẽ đi Bắc Kinh du lịch." }
    ]
  },

  // --- HSK 3 ---
  {
    zh: "发音",
    pinyin: "fā yīn",
    hv: "Phát Âm",
    vi: "Phát âm, cách đọc",
    type: "Danh từ / Động từ",
    level: "HSK 3",
    definition: "Cách phát ra âm thanh của từ ngữ trong ngôn ngữ.",
    examples: [
      { zh: "请帮我纠正发音。", py: "Qǐng bāng wǒ jiūzhèng fāyīn.", vi: "Làm ơn giúp tôi sửa phát âm." }
    ]
  },
  {
    zh: "提高",
    pinyin: "tí gāo",
    hv: "Đề Cao",
    vi: "Nâng cao, cải thiện",
    type: "Động từ",
    level: "HSK 3",
    definition: "Làm cho trình độ, số lượng hay chất lượng tăng lên.",
    examples: [
      { zh: "我想提高口语水平。", py: "Wǒ xiǎng tígāo kǒuyǔ shuǐpíng.", vi: "Tôi muốn nâng cao trình độ khẩu ngữ." }
    ]
  },
  {
    zh: "习惯",
    pinyin: "xí guàn",
    hv: "Tập Quán",
    vi: "Thói quen, quen thuộc",
    type: "Danh từ / Động từ",
    level: "HSK 3",
    definition: "Nếp sống lặp đi lặp lại hoặc cảm thấy quen thuộc.",
    examples: [
      { zh: "我已经习惯了这里的气候。", py: "Wǒ yǐjīng xíguàn le zhèlǐ de qìhòu.", vi: "Tôi đã quen với khí hậu ở đây rồi." }
    ]
  },

  // --- HSK 4 ---
  {
    zh: "流利",
    pinyin: "liú lì",
    hv: "Lưu Lợi",
    vi: "Lưu loát, trôi chảy",
    type: "Tính từ",
    level: "HSK 4",
    definition: "Nói năng trơn tru, không vấp váp, tự nhiên như người bản xứ.",
    examples: [
      { zh: "他的中文说得很流利。", py: "Tā de zhōngwén shuō de hěn liúlì.", vi: "Tiếng Trung của anh ấy nói rất lưu loát." }
    ]
  },
  {
    zh: "交流",
    pinyin: "jiāo liú",
    hv: "Giao Lưu",
    vi: "Giao lưu, trao đổi, giao tiếp",
    type: "Động từ / Danh từ",
    level: "HSK 4",
    definition: "Trao đổi thông tin, tư tưởng hoặc tình cảm giữa người với người.",
    examples: [
      { zh: "多跟中国朋友交流能提高口语。", py: "Duō gēn zhōngguó péngyou jiāoliú néng tígāo kǒuyǔ.", vi: "Giao lưu nhiều với bạn Trung Quốc sẽ nâng cao khẩu ngữ." }
    ]
  },
  {
    zh: "坚持",
    pinyin: "jiān chí",
    hv: "Kiên Trì",
    vi: "Kiên trì, bền chí",
    type: "Động từ",
    level: "HSK 4",
    definition: "Giữ vững ý chí không nản lòng trước khó khăn.",
    examples: [
      { zh: "只要坚持每天练习，你一定能成功。", py: "Zhǐyào jiānchí měitiān liànxí, nǐ yídìng néng chénggōng.", vi: "Chỉ cần kiên trì luyện tập mỗi ngày, bạn nhất định sẽ thành công." }
    ]
  },

  // --- HSK 5 ---
  {
    zh: "地道",
    pinyin: "dì dao",
    hv: "Địa Đạo",
    vi: "Chuẩn bản xứ, chính gốc, thuần chất",
    type: "Tính từ",
    level: "HSK 5",
    definition: "Đạt chuẩn phong cách bản xứ thuần khiết, không lai tạp.",
    examples: [
      { zh: "你说了一口地道的北京话！", py: "Nǐ shuō le yì kǒu dìdao de Běijīng huà!", vi: "Bạn nói một giọng Bắc Kinh chuẩn bản xứ thật đấy!" }
    ]
  },
  {
    zh: "掌握",
    pinyin: "zhǎng wò",
    hv: "Chưởng Ác",
    vi: "Nắm vững, làm chủ",
    type: "Động từ",
    level: "HSK 5",
    definition: "Hiểu biết thấu đáo và sử dụng thành thạo một kỹ năng.",
    examples: [
      { zh: "掌握四种声调的规律是学好中文的关键。", py: "Zhǎngwò sì zhǒng shēngdiào de guīlǜ shì xué hǎo zhōngwén de guānjiàn.", vi: "Nắm vững quy luật 4 thanh điệu là mấu chốt để học tốt tiếng Trung." }
    ]
  },
  {
    zh: "挑战",
    pinyin: "tiǎo zhàn",
    hv: "Khiêu Chiến",
    vi: "Thử thách, khiêu chiến",
    type: "Danh từ / Động từ",
    level: "HSK 5",
    definition: "Nhiệm vụ khó khăn đòi hỏi nỗ lực vượt bậc.",
    examples: [
      { zh: "学习一门外语是一个巨大的挑战。", py: "Xuéxí yì mén wàiyǔ shì yí gè jùdà de tiǎozhàn.", vi: "Học một ngoại ngữ là một thử thách to lớn." }
    ]
  },

  // --- HSK 6 ---
  {
    zh: "潜移默化",
    pinyin: "qián yí mò huà",
    hv: "Tiềm Di Mặc Hóa",
    vi: "Mưa dầm thấm lâu (ảnh hưởng ngấm ngầm)",
    type: "Thành ngữ (HSK 6)",
    level: "HSK 6",
    definition: "Sự thay đổi về tính cách, suy nghĩ ngấm dần từng ngày mà không nhận ra.",
    examples: [
      { zh: "在中文语言环境中，口语水平会受到潜移默化的提升。", py: "Zài zhōngwén yǔyán huánjìng zhōng, kǒuyǔ shuǐpíng huì shòudào qiányímòhuà de tíshēng.", vi: "Trong môi trường tiếng Trung, trình độ khẩu ngữ sẽ được nâng cao dần theo kiểu mưa dầm thấm lâu." }
    ]
  },
  {
    zh: "胸有成竹",
    pinyin: "xiōng yǒu chéng zhú",
    hv: "Hung Hữu Thành Trúc",
    vi: "Nắm chắc phần thắng, tự tin có kế sách sẵn",
    type: "Thành ngữ (HSK 6)",
    level: "HSK 6",
    definition: "Trước khi hành động đã có kế hoạch hoàn chỉnh và niềm tin chắc chắn trong lòng.",
    examples: [
      { zh: "对于明天的面试，他早已胸有成竹。", py: "Duìyú míngtiān de miànshì, tā zǎoyǐ xiōngyǒuchéngzhú.", vi: "Đối với buổi phỏng vấn ngày mai, anh ấy đã nắm chắc phần thắng trong tay." }
    ]
  },
  {
    zh: "侃侃而谈",
    pinyin: "kǎn kǎn ér tán",
    hv: "Khản Khản Nhi Đàm",
    vi: "Nói năng đĩnh đạc, thao thao bất tuyệt",
    type: "Thành ngữ (HSK 6)",
    level: "HSK 6",
    definition: "Phong thái nói chuyện tự tin, ung dung, mạch lạc và giàu sức thuyết phục.",
    examples: [
      { zh: "他在国际研讨会上侃侃而谈，赢得了热烈掌声。", py: "Tā zài guójì yántǎohuì shàng kǎnkǎn'értán, yíngdé le rèliè zhǎngshēng.", vi: "Anh ấy phát biểu đĩnh đạc tại hội thảo quốc tế, giành được tràng pháo tay nồng nhiệt." }
    ]
  }
];

// Append HSK 5 and HSK 6 words from master data
if (hskMaster?.hsk5Sample) {
  hskMaster.hsk5Sample.forEach(item => {
    DICTIONARY_DATABASE.push({
      zh: item.word,
      pinyin: item.pinyin,
      hv: "",
      vi: item.meaning,
      type: "Từ vựng HSK 5",
      level: "HSK 5",
      definition: item.meaning,
      examples: [
        { zh: `在日常交流中，“${item.word}”的使用频率很高。`, py: `Zài rìcháng jiāoliú zhōng, “${item.word}” de shǐyòng pínlǜ hěn gāo.`, vi: `Trong giao tiếp hàng ngày, tần suất sử dụng của "${item.word}" rất cao.` }
      ]
    });
  });
}

if (hskMaster?.hsk6Sample) {
  hskMaster.hsk6Sample.forEach(item => {
    DICTIONARY_DATABASE.push({
      zh: item.word || item.zh,
      pinyin: item.pinyin || item.py || pinyin(item.word || item.zh),
      hv: item.hv || "",
      vi: item.meaning || item.vi || "Từ vựng HSK 6 cao cấp",
      type: "Từ vựng HSK 6",
      level: "HSK 6",
      definition: item.meaning || item.vi,
      examples: []
    });
  });
}

/**
 * Universal Dictionary Lookup Engine
 * Searches through static HSK 1-6 database, with dynamic pinyin-pro fallback for ANY Chinese string.
 */
export function lookupDictionary(query) {
  if (!query || typeof query !== "string") return null;
  const q = query.trim().toLowerCase();

  // 1. Exact Hanzi match
  const exact = DICTIONARY_DATABASE.find(item => item.zh === query.trim());
  if (exact) return exact;

  // 2. Exact Pinyin or Vietnamese meaning match
  const matchPyOrVi = DICTIONARY_DATABASE.find(item => 
    item.pinyin.toLowerCase() === q || 
    (item.vi && item.vi.toLowerCase() === q)
  );
  if (matchPyOrVi) return matchPyOrVi;

  // 3. Partial Hanzi inclusion
  const partialHanzi = DICTIONARY_DATABASE.find(item => item.zh.includes(query.trim()));
  if (partialHanzi) return partialHanzi;

  // 4. Partial Vietnamese or Pinyin match
  const partialOther = DICTIONARY_DATABASE.find(item => 
    item.pinyin.toLowerCase().includes(q) || 
    (item.vi && item.vi.toLowerCase().includes(q))
  );
  if (partialOther) return partialOther;

  // 5. Dynamic Engine via pinyin-pro for ANY Hanzi character or phrase
  if (/[\u4e00-\u9fa5]/.test(query.trim())) {
    const py = pinyin(query.trim(), { toneType: "symbol" });
    return {
      zh: query.trim(),
      pinyin: py,
      hv: "",
      vi: "Từ vựng tiếng Trung",
      type: "Tra cứu mở rộng",
      level: "HSK Mở rộng",
      definition: `Chữ Hán: "${query.trim()}" - Phiên âm: [${py}]`,
      examples: [
        { zh: `请教一下，“${query.trim()}”这个词在中文里怎么使用？`, py: `Qǐngjiào yíxià, “${query.trim()}” zhè ge cí zài zhōngwén lǐ zěnme shǐyòng?`, vi: `Xin hỏi từ "${query.trim()}" này trong tiếng Trung sử dụng thế nào ạ?` }
      ]
    };
  }

  return null;
}
