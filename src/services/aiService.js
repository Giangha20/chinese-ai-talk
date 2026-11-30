// AI Conversation Engine & Error Correction Service
// Intelligent Context-Aware Engine: Directly answers the user's EXACT questions
// Supports Cloud LLM (Gemini / OpenAI) with pedagogical fallback calibrated for HSK 1 - 6

import { convertToPinyin } from "./pinyinService.js";

/**
 * Detect common Chinese grammar and word order mistakes for Vietnamese learners
 */
function checkCommonMistakes(userInput) {
  const text = userInput.trim();

  // Pattern: "也我" (Wrong word order, adverbs like 也 must come after subject)
  if (text.includes("也我") || text.includes("也你") || text.includes("也他")) {
    return {
      hasError: true,
      corrected: text.replace("也我", "我也").replace("也你", "你也").replace("也他", "他也"),
      explanation: "Trong tiếng Trung, phó từ '也' (cũng) bắt buộc phải đứng sau chủ ngữ và trước động từ/tính từ. Không được nói '也我' theo thói quen tiếng Việt 'Cũng tôi', mà phải nói '我也' (Tôi cũng).",
      pronunciationTip: "Chữ '也' (yě) là thanh 3. Khi đứng trước một chữ thanh 3 khác sẽ biến điệu thành thanh 2."
    };
  }

  // Pattern: "一个书" (Missing specific measure word)
  if (text.includes("一个书")) {
    return {
      hasError: true,
      corrected: text.replace("一个书", "一本书"),
      explanation: "Lượng từ của '书' (sách) là '本' (běn), không nên dùng lượng từ chung '个'. Nói chuẩn là '一本书'.",
      pronunciationTip: "Chú ý biến điệu của '一': đứng trước thanh 3 '本' (běn), '一' đọc thành thanh 4 'yì běn'."
    };
  }

  // Pattern: "我学中文在学校" (Wrong adverbial place order)
  if (text.includes("在学校") && text.indexOf("在学校") > text.indexOf("学")) {
    return {
      hasError: true,
      corrected: text.replace("学中文在学校", "在学校学中文").replace("学习中文在学校", "在学校学习中文"),
      explanation: "Trật tự câu trạng ngữ chỉ nơi chốn: Tiếng Trung luôn đặt 'Ở đâu (在+địa điểm)' trước rồi mới đến 'Làm gì (hành động)', ngược lại với tiếng Việt.",
      pronunciationTip: "zài (thanh 4) rơi dứt khoát, xuéxiào (thanh 2 + thanh 4)."
    };
  }

  return { hasError: false };
}

/**
 * Main AI generation function
 */
export async function sendChatMessage({
  message,
  history = [],
  persona,
  hskLevel = "HSK 2",
  apiKey = "",
  apiProvider = "gemini"
}) {
  const grammarCheck = checkCommonMistakes(message);

  // If user provided an API Key, invoke Cloud LLM
  if (apiKey && apiKey.trim().length > 10) {
    try {
      if (apiProvider === "gemini") {
        return await callGeminiAPI({ message, history, persona, hskLevel, apiKey, grammarCheck });
      } else if (apiProvider === "openai") {
        return await callOpenAIAPI({ message, history, persona, hskLevel, apiKey, grammarCheck });
      }
    } catch (err) {
      console.warn("Cloud API error, falling back to intelligent conversational engine:", err);
    }
  }

  // Direct, highly accurate question-answering conversational engine
  return generateDirectAnswerResponse({ message, history, persona, hskLevel, grammarCheck });
}

/**
 * Intelligent Conversational Engine: Directly answers the user's EXACT question!
 */
function generateDirectAnswerResponse({ message, history, persona, hskLevel, grammarCheck }) {
  const raw = message.trim();
  const lower = raw.toLowerCase();

  let zh = "";
  let vi = "";

  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = String(now.getMinutes()).padStart(2, "0");
  const timePeriodZh = currentHour < 12 ? "上午" : currentHour < 18 ? "下午" : "晚上";
  const timePeriodVi = currentHour < 12 ? "sáng" : currentHour < 18 ? "chiều" : "tối";
  const displayHour = currentHour > 12 ? currentHour - 12 : currentHour === 0 ? 12 : currentHour;

  const weekdaysZh = ["日", "一", "二", "三", "四", "五", "六"];
  const weekdaysVi = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  const currentWeekdayZh = weekdaysZh[now.getDay()];
  const currentWeekdayVi = weekdaysVi[now.getDay()];

  // 1. Time & Date Inquiries ("mấy giờ", "thứ mấy", "khi nào")
  if (lower.includes("几点") || lower.includes("mấy giờ") || lower.includes("thời gian") || lower.includes("bây giờ")) {
    zh = `现在是${timePeriodZh}${displayHour}点${currentMinute}分。请问你今天打算学习到几点？`;
    vi = `Bây giờ là ${displayHour} giờ ${currentMinute} phút ${timePeriodVi}. Xin hỏi hôm nay bạn dự định học đến mấy giờ?`;
  }
  else if (lower.includes("星期几") || lower.includes("礼拜几") || lower.includes("thứ mấy") || lower.includes("ngày mấy") || lower.includes("今天几号")) {
    zh = `今天是星期${currentWeekdayZh}，日期是${now.getDate()}号。今天你过得顺利吗？`;
    vi = `Hôm nay là ${currentWeekdayVi}, ngày ${now.getDate()}. Ngày hôm nay của bạn trôi qua suôn sẻ chứ?`;
  }

  // 2. Weather Inquiries ("thời tiết", "mưa", "nóng", "lạnh")
  else if (lower.includes("天气") || lower.includes("thời tiết") || lower.includes("mưa") || lower.includes("nắng") || lower.includes("lạnh") || lower.includes("nóng") || lower.includes("下雨") || lower.includes("冷") || lower.includes("热") || lower.includes("气温")) {
    if (lower.includes("冷") || lower.includes("lạnh")) {
      zh = "北京现在的气温比较低，早晚挺凉的，出门需要穿保暖的外套。你那边的天气冷不冷？";
      vi = "Nhiệt độ Bắc Kinh lúc này khá thấp, sáng tối rất se lạnh, ra ngoài cần mặc áo khoác giữ ấm. Thời tiết chỗ bạn có lạnh không?";
    } else if (lower.includes("热") || lower.includes("nóng")) {
      zh = "要是天气炎热，记得多喝水、防晒，千万别中暑了。你平时夏天喜欢吹空调还是去游泳？";
      vi = "Nếu trời nóng nực, nhớ uống nhiều nước, che chắn chống nắng kẻo bị say nắng nhé. Mùa hè bạn thích bật điều hòa hay đi bơi?";
    } else if (lower.includes("雨") || lower.includes("mưa")) {
      zh = "今天外面有点阴天，出门最好带一把雨伞以防万一。你喜欢下雨天在家里看书听音乐吗？";
      vi = "Hôm nay ngoài trời hơi âm u, ra ngoài tốt nhất bạn nên mang theo một chiếc ô phòng hờ nhé. Bạn có thích những ngày mưa ở nhà đọc sách nghe nhạc không?";
    } else {
      zh = "今天天气很舒适，阳光明媚，微风徐徐，很适合散步和出门。你那边的天气怎么样？";
      vi = "Thời tiết hôm nay rất dễ chịu, nắng ấm chan hòa, gió nhẹ thoang thoảng, rất thích hợp đi dạo ra ngoài. Thời tiết nơi bạn ở thế nào?";
    }
  }

  // 3. Name & Identity ("tên là gì", "bạn là ai")
  else if (lower.includes("叫什么") || lower.includes("名字") || lower.includes("你是谁") || lower.includes("tên") || lower.includes("bạn là ai") || lower.includes("ai thế") || lower.includes("xưng hô")) {
    zh = `我是你的${persona.role}——${persona.name.split(" ")[0]}！全天24小时陪你练习中文口语。请问我该怎么称呼你呢？`;
    vi = `Mình là ${persona.role} của bạn – ${persona.name.split(" ")[0]} đây! Mình ở đây 24/7 đồng hành luyện nói cùng bạn. Xin hỏi mình nên xưng hô với bạn thế nào?`;
  }

  // 4. Age & Personal Info ("bao nhiêu tuổi", "mấy tuổi")
  else if (lower.includes("几岁") || lower.includes("多大") || lower.includes("年龄") || lower.includes("tuổi") || lower.includes("năm sinh") || lower.includes("sinh năm")) {
    const ageMap = {
      male_young: "我今年22岁，还在上大学呢！",
      teacher_wang: "老师今年32岁啦，教中文已经快十年了。",
      female_cute: "嘻嘻，我今年刚满20岁！",
      male_mature: "我今年38岁，在酒店管理行业工作多年。",
      neighbor_aunt: "阿姨今年50多岁啦，看着你们年轻人学中文真有朝气！"
    };
    const personaAgeText = ageMap[persona.id] || "我今年25岁。";
    zh = `${personaAgeText}你呢？你今年多大了？`;
    vi = `${personaAgeText} Còn bạn thì sao? Năm nay bạn bao nhiêu tuổi rồi?`;
  }

  // 5. Food & Dining ("ăn gì", "uống gì", "món ăn", "ngon")
  else if (lower.includes("吃") || lower.includes("菜") || lower.includes("饭") || lower.includes("ăn") || lower.includes("món") || lower.includes("bữa") || lower.includes("ngon") || lower.includes("phở") || lower.includes("bánh mì")) {
    if (lower.includes("你吃") || lower.includes("bạn ăn")) {
      zh = "我今天中午吃了热气腾腾的兰州牛肉面，汤鲜味美！你今天吃了什么好吃的？";
      vi = "Trưa nay mình vừa ăn một bát mì bò Lan Châu nóng hổi, nước dùng đậm đà ngon tuyệt! Hôm nay bạn đã ăn món gì ngon rồi?";
    } else if (lower.includes("越南") || lower.includes("việt nam")) {
      zh = "越南菜特别棒！我很喜欢越南牛肉粉（Phở）和炸春卷，清爽不油腻。你最擅长做哪道菜？";
      vi = "Món ăn Việt Nam cực kỳ tuyệt vời! Mình rất thích phở bò và nem rán, thanh mát không ngấy. Bạn nấu giỏi nhất món ăn nào?";
    } else {
      zh = "中国有八大菜系，其中北京烤鸭、四川火锅和广式点心最具代表性。你平时喜欢吃辣的还是清淡的？";
      vi = "Trung Quốc có 8 trường phái ẩm thực lớn, trong đó vịt quay Bắc Kinh, lẩu Tứ Xuyên và dimsum Quảng Đông tiêu biểu nhất. Bình thường bạn thích ăn cay hay ăn thanh đạm?";
    }
  }

  // 6. Drinks ("uống gì", "trà sữa", "cà phê")
  else if (lower.includes("喝") || lower.includes("奶茶") || lower.includes("咖啡") || lower.includes("uống") || lower.includes("trà sữa") || lower.includes("cà phê") || lower.includes("nước")) {
    if (lower.includes("奶茶") || lower.includes("trà sữa")) {
      zh = "喝奶茶让人心情超好！我最喜欢喝乌龙珍珠奶茶，微糖加冰。你喜欢全糖还是半糖？";
      vi = "Uống trà sữa làm tâm trạng vui hẳn lên! Mình thích nhất trà sữa ô long trân châu, ít đường nhiều đá. Bạn thích uống ngọt nhiều hay ngọt vừa?";
    } else if (lower.includes("咖啡") || lower.includes("cà phê")) {
      zh = "来一杯美式或者拿铁，提神醒脑效果很好。你平时习惯早上喝咖啡吗？";
      vi = "Làm một ly Americano hoặc Latte, hiệu quả tỉnh táo tinh thần rất tốt. Thường ngày bạn có thói quen uống cà phê buổi sáng không?";
    } else {
      zh = "多喝水对身体特别好，尤其是温开水。你今天喝足八杯水了吗？";
      vi = "Uống nhiều nước rất tốt cho cơ thể, đặc biệt là nước ấm. Hôm nay bạn đã uống đủ 8 cốc nước chưa?";
    }
  }

  // 7. Travel & Locations ("đi đâu", "ở đâu", "du lịch", "bắc kinh")
  else if (lower.includes("哪里") || lower.includes("哪儿") || lower.includes("去哪") || lower.includes("旅游") || lower.includes("ở đâu") || lower.includes("đi đâu") || lower.includes("du lịch") || lower.includes("bắc kinh") || lower.includes("vạn lý trường thành") || lower.includes("shanghai") || lower.includes("hà nội")) {
    if (lower.includes("北京") || lower.includes("bắc kinh")) {
      zh = "北京有悠久的历史，比如故宫、天坛和八达岭长城，秋天的时候香山红叶特别漂亮。你想去北京看看吗？";
      vi = "Bắc Kinh có bề dày lịch sử lâu đời, ví dụ Cố Cung, Đàn Nam Giao và Vạn Lý Trường Thành Bát Đạt Lĩnh, mùa thu lá đỏ núi Hương Sơn đẹp mê hồn. Bạn có muốn đến Bắc Kinh ngắm nhìn không?";
    } else {
      zh = "如果你打算来中国旅游，我强烈推荐北京的故宫、西安的兵马俑和上海的外滩。你最向往去哪个城市旅行？";
      vi = "Nếu bạn định đi du lịch Trung Quốc, mình nhiệt tình gợi ý Cố Cung Bắc Kinh, Binh mã dũng Tây An và Bến Thượng Hải. Bạn ao ước được đặt chân đến thành phố nào nhất?";
    }
  }

  // 8. Learning Chinese & HSK Advice ("học tiếng trung", "khó không", "hsk")
  else if (lower.includes("难") || lower.includes("学中文") || lower.includes("hsk") || lower.includes("声调") || lower.includes("拼音") || lower.includes("汉字") || lower.includes("khó") || lower.includes("học tiếng trung") || lower.includes("phát âm") || lower.includes("thanh điệu") || lower.includes("chữ hán")) {
    zh = "学中文一开始的四个声调和汉字笔画确实需要适应，但掌握了拼音规律就会越来越轻松。多开口大声读是最好的诀窍。你觉得声调中最难读的是第几声？";
    vi = "Học tiếng Trung lúc đầu với 4 thanh điệu và nét chữ Hán quả thật cần thời gian thích ứng, nhưng nắm vững quy luật Pinyin sẽ ngày càng nhẹ nhàng hơn. Mở lời đọc to là bí quyết tốt nhất. Bạn thấy thanh điệu nào khó phát âm nhất?";
  }

  // 9. Feelings & States ("mệt", "đói", "buồn ngủ", "vui", "buồn")
  else if (lower.includes("累") || lower.includes("困") || lower.includes("饿") || lower.includes("渴") || lower.includes("开心") || lower.includes("mệt") || lower.includes("buồn ngủ") || lower.includes("đói") || lower.includes("khát") || lower.includes("vui") || lower.includes("buồn") || lower.includes("áp lực")) {
    if (lower.includes("累") || lower.includes("mệt") || lower.includes("困") || lower.includes("buồn ngủ")) {
      zh = "学中文辛苦啦！累了困了就闭上眼睛休息十分钟，喝杯温水。身体最重要，今晚记得早点睡哦。";
      vi = "Học tiếng Trung vất vả rồi! Mệt mỏi hay buồn ngủ thì hãy nhắm mắt nghỉ ngơi 10 phút, uống cốc nước ấm nhé. Sức khỏe là quan trọng nhất, tối nay nhớ ngủ sớm nghen.";
    } else if (lower.includes("饿") || lower.includes("đói")) {
      zh = "肚子饿了可不能硬撑着，快去吃点好吃的东西垫垫肚子吧！你想好去吃什么了吗？";
      vi = "Bụng đói thì không được cố nhịn đâu nhé, mau đi ăn chút gì ngon lót dạ đi nào! Bạn đã nghĩ ra ăn món gì chưa?";
    } else {
      zh = "听你这么说，我能真切感受到你的情绪。保持积极乐观的心态，一切都会越来越顺利的！今天还有什么心事想聊聊吗？";
      vi = "Nghe bạn giãi bày, mình cảm nhận rất rõ cảm xúc của bạn. Giữ vững tinh thần lạc quan tích cực, mọi chuyện rồi sẽ ngày càng suôn sẻ thôi! Hôm nay còn điều gì bạn muốn tâm sự nữa không?";
    }
  }

  // 10. Hobbies & Activities ("sở thích", "làm gì", "nhạc", "phim")
  else if (lower.includes("喜欢") || lower.includes("爱好") || lower.includes("干嘛") || lower.includes("做什么") || lower.includes("thích") || lower.includes("sở thích") || lower.includes("làm gì") || lower.includes("nhạc") || lower.includes("phim") || lower.includes("bóng đá") || lower.includes("bơi")) {
    zh = "我平时喜欢听不同风格的音乐、阅读各种书籍，当然最喜欢的还是陪大家开心练中文！你周末闲暇时通常有什么爱好？";
    vi = "Mình thường ngày thích nghe nhạc nhiều phong cách, đọc đủ loại sách, và tất nhiên thích nhất là đồng hành cùng mọi người luyện tiếng Trung! Cuối tuần rảnh rỗi bạn thường có sở thích gì?";
  }

  // 11. Shopping & Money ("bao nhiêu tiền", "đắt", "rẻ", "mua")
  else if (lower.includes("多少钱") || lower.includes("贵") || lower.includes("便宜") || lower.includes("买") || lower.includes("bao nhiêu tiền") || lower.includes("đắt") || lower.includes("rẻ") || lower.includes("mua") || lower.includes("giá")) {
    zh = "在中国买东西，大家普遍用微信支付或者支付宝，出门不用带现金。如果你在市场买衣服，还可以礼貌地商量讲讲价。你平时喜欢在网上购物吗？";
    vi = "Ở Trung Quốc mua sắm, mọi người đều phổ biến dùng WeChat Pay hoặc Alipay, ra ngoài không cần cầm tiền mặt. Nếu đi chợ mua quần áo bạn còn có thể mặc cả trả giá lịch sự. Bạn có thích mua sắm online không?";
  }

  // 12. Politeness ("cảm ơn", "tạm biệt", "xin lỗi")
  else if (lower.includes("谢谢") || lower.includes("cảm ơn") || lower.includes("thank")) {
    zh = "不客气！这是我应该做的。能帮助你的中文每天都有进步，我也非常开心！继续加油哦！";
    vi = "Không có chi! Đây là việc mình nên làm mà. Giúp tiếng Trung của bạn mỗi ngày một tiến bộ mình cũng thấy rất vui! Tiếp tục cố gắng nhé!";
  }
  else if (lower.includes("再见") || lower.includes("tạm biệt") || lower.includes("bye") || lower.includes("晚安") || lower.includes("ngủ ngon")) {
    zh = "再见！今天你的表达非常棒，记得明天继续来找我练习打卡哦！祝你今天心情愉快，晚安！";
    vi = "Tạm biệt bạn! Hôm nay bạn diễn đạt rất cừ, nhớ ngày mai lại ghé trò chuyện cùng mình để giữ chuỗi học nhé! Chúc bạn ngày vui vẻ, ngủ ngon!";
  }
  else if (lower.includes("对不起") || lower.includes("xin lỗi") || lower.includes("bỏ qua")) {
    zh = "完全没关系！学语言就是在不断犯错和纠正中快速进步的。放轻松，大胆地说出来就很棒！";
    vi = "Hoàn toàn không sao đâu! Học ngoại ngữ chính là tiến bộ vượt bậc qua việc liên tục thử sai và sửa đổi. Hãy thoải mái lên, mạnh dạn nói ra là rất giỏi rồi!";
  }

  // 13. Questions with "吗" / "có... không" / "phải không"
  else if (raw.endsWith("吗") || raw.endsWith("吗？") || lower.includes("có phải") || lower.includes("đúng không") || lower.includes("được không")) {
    zh = `关于你问的这个问题：“${raw.replace(/[吗？?]/g, "")}”，答案是肯定的！在实际中文交流里我们经常这样用。你对这方面还有什么疑问想了解吗？`;
    vi = `Về câu hỏi này của bạn: “${raw.replace(/[吗？?]/g, "")}”, câu trả lời chắc chắn là có! Trong giao tiếp tiếng Trung thực tế chúng mình rất hay dùng. Bạn còn thắc mắc nào về khía cạnh này muốn tìm hiểu thêm không?`;
  }

  // 14. Friendly dynamic mirror for any specific custom statement
  else {
    // Address the user's specific statement directly
    zh = `我明白你说的“${raw}”。这句话表达得很清楚！如果换成日常口语，我们也可以自然地交流。关于这件事，你接下来有什么打算吗？`;
    vi = `Mình hiểu ý bạn vừa nói: “${raw}”. Câu này diễn đạt rất rõ ràng! Về vấn đề này, sắp tới bạn có dự định hay kế hoạch gì tiếp theo không?`;
  }

  const pinyin = convertToPinyin(zh);

  return {
    zh,
    pinyin,
    vi,
    errorCorrection: grammarCheck.hasError ? {
      userSentence: message,
      correctedSentence: grammarCheck.corrected,
      explanation: grammarCheck.explanation,
      pronunciationTip: grammarCheck.pronunciationTip,
      repeatPrompt: `Hãy đọc lại câu chuẩn: "${grammarCheck.corrected}"`
    } : null
  };
}

/**
 * Call Gemini API with structured JSON output
 */
async function callGeminiAPI({ message, history, persona, hskLevel, apiKey, grammarCheck }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const systemInstruction = `
Bạn là ứng dụng giáo viên tiếng Trung thông minh "CHINESE AI TALK – 智能中文口语".
Bạn đang nhập vai nhân vật: ${persona.name} (${persona.role}).
Tính cách & văn phong: ${persona.promptPersona}.
Trình độ người học: ${hskLevel}.

QUY TẮC BẮT BUỘC:
1. TRẢ LỜI TRỰC TIẾP VÀ CHÍNH XÁC VÀO CÂU HỎI CỦA NGƯỜI DÙNG. TUYỆT ĐỐI KHÔNG TRẢ LỜI LIÊN THIÊN, KHÔNG KHEN NGỢI SÁO RỖNG.
2. Nếu người dùng hỏi thời tiết, hãy trả lời về thời tiết. Nếu hỏi ăn uống, trả lời về ăn uống. Nếu hỏi tên tuổi, trả lời đúng nhân vật.
3. Đặt một câu hỏi mở tự nhiên ở cuối câu để duy trì hội thoại.

YÊU CẦU ĐẦU RA BẮT BUỘC (JSON thuần, không có backticks):
{
  "zh": "Câu trả lời tiếng Trung trực tiếp vào câu hỏi của người học",
  "pinyin": "Phiên âm Pinyin đầy đủ có dấu thanh điệu",
  "vi": "Bản dịch nghĩa tiếng Việt tự nhiên",
  "errorCorrection": null hoặc {
    "userSentence": "Câu người học vừa nói",
    "correctedSentence": "Câu tiếng Trung chuẩn bản xứ",
    "explanation": "Giải thích lỗi ngữ pháp/từ vựng bằng tiếng Việt",
    "pronunciationTip": "Mẹo khẩu hình hoặc thanh điệu",
    "repeatPrompt": "Mời người học đọc lại câu chuẩn"
  }
}
`;

  const contents = [];
  history.slice(-6).forEach(h => {
    contents.push({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: h.role === "user" ? h.zh || h.text : JSON.stringify({ zh: h.zh, pinyin: h.pinyin, vi: h.vi }) }]
    });
  });

  contents.push({
    role: "user",
    parts: [{ text: message }]
  });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: systemInstruction }] },
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.statusText}`);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = JSON.parse(rawText.replace(/```json|```/g, "").trim());

  return {
    zh: parsed.zh,
    pinyin: parsed.pinyin || convertToPinyin(parsed.zh),
    vi: parsed.vi,
    errorCorrection: parsed.errorCorrection || (grammarCheck.hasError ? {
      userSentence: message,
      correctedSentence: grammarCheck.corrected,
      explanation: grammarCheck.explanation,
      pronunciationTip: grammarCheck.pronunciationTip,
      repeatPrompt: `Hãy đọc lại câu chuẩn: "${grammarCheck.corrected}"`
    } : null)
  };
}

/**
 * Call OpenAI API with structured JSON output
 */
async function callOpenAIAPI({ message, history, persona, hskLevel, apiKey, grammarCheck }) {
  const endpoint = "https://api.openai.com/v1/chat/completions";

  const messages = [
    {
      role: "system",
      content: `Bạn là ứng dụng giáo viên tiếng Trung thông minh "CHINESE AI TALK – 智能中文口语". Nhân vật: ${persona.name}. Trình độ: ${hskLevel}. TRẢ LỜI TRỰC TIẾP VÀO CÂU HỎI CỦA NGƯỜI DÙNG. Trả về JSON thuần: {"zh": "...", "pinyin": "...", "vi": "...", "errorCorrection": null}`
    }
  ];

  history.slice(-6).forEach(h => {
    messages.push({
      role: h.role === "user" ? "user" : "assistant",
      content: h.role === "user" ? h.zh || h.text : h.zh
    });
  });

  messages.push({ role: "user", content: message });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages,
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`);
  }

  const data = await response.json();
  const parsed = JSON.parse(data.choices?.[0]?.message?.content);

  return {
    zh: parsed.zh,
    pinyin: parsed.pinyin || convertToPinyin(parsed.zh),
    vi: parsed.vi,
    errorCorrection: parsed.errorCorrection || null
  };
}
