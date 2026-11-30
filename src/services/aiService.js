// AI Conversation Engine & Error Correction Service
// Supports Cloud LLM (Gemini / OpenAI) + Built-in Pedagogical Intelligent Fallback calibrated for HSK 1 - 6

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
      console.warn("Cloud API error, falling back to local pedagogical engine:", err);
    }
  }

  // Built-in intelligent bilingual engine calibrated to HSK 1 - HSK 6
  return generatePedagogicalResponse({ message, history, persona, hskLevel, grammarCheck });
}

/**
 * Built-in Pedagogical Response Generator with HSK 1 - 6 calibration
 */
function generatePedagogicalResponse({ message, history, persona, hskLevel, grammarCheck }) {
  const msg = message.toLowerCase();
  let zh = "";
  let vi = "";

  // Greetings
  if (msg.includes("你好") || msg.includes("xin chào") || msg.includes("chào") || msg.includes("hello") || msg.includes("hi")) {
    if (hskLevel === "HSK 1") {
      zh = "你好！很高兴认识你。你今天好吗？";
      vi = "Xin chào! Rất vui được quen bạn. Hôm nay bạn khỏe không?";
    } else if (hskLevel === "HSK 5" || hskLevel === "HSK 6" || hskLevel === "Bản Xứ") {
      zh = "您好！很高兴与您交流。请问今天您想探讨什么文化或商务话题？";
      vi = "Kính chào bạn! Rất vinh hạnh được đàm đạo cùng bạn. Xin hỏi hôm nay bạn muốn trao đổi về chủ đề văn hóa hay thương mại nào?";
    } else {
      zh = "你好！很高兴能和你聊天。今天感觉怎么样？想聊点什么主题呢？";
      vi = "Xin chào! Rất vui được trò chuyện cùng bạn. Hôm nay bạn cảm thấy thế nào? Muốn trò chuyện về chủ đề gì nào?";
    }
  } 
  // Name inquiry
  else if (msg.includes("名字") || msg.includes("tên") || msg.includes("叫什么")) {
    zh = `我是你的${persona.role}${persona.name.split(" ")[0]}。请问你叫什么名字？`;
    vi = `Mình là ${persona.role} ${persona.name.split(" ")[0]} của bạn đây. Xin hỏi bạn tên là gì thế?`;
  }
  // Self introduction
  else if (msg.includes("我叫") || msg.includes("我是") || msg.includes("tôi tên") || msg.includes("mình tên")) {
    if (hskLevel === "HSK 5" || hskLevel === "HSK 6") {
      zh = "幸会幸会！久仰大名。听你的中文表达相当流利，平时一定下了不少苦功吧？";
      vi = "Hân hạnh được diện kiến! Nghe cách bạn diễn đạt tiếng Trung rất lưu loát, bình thường ắt hẳn đã bỏ ra không ít công sức khổ luyện đúng không?";
    } else {
      zh = "很高兴认识你！你的中文名字真好听。你学中文多长时间了？";
      vi = "Rất vui được làm quen với bạn! Tên tiếng Trung của bạn hay quá. Bạn học tiếng Trung được bao lâu rồi?";
    }
  }
  // Food / Dining
  else if (msg.includes("吃") || msg.includes("菜") || msg.includes("饭") || msg.includes("ăn") || msg.includes("ngon")) {
    if (hskLevel === "HSK 1") {
      zh = "中国菜很好吃！你喜欢吃米饭还是面条？";
      vi = "Món ăn Trung Quốc rất ngon! Bạn thích ăn cơm hay ăn mì?";
    } else if (hskLevel === "HSK 5" || hskLevel === "HSK 6") {
      zh = "中华饮食文化博大精深，讲究“色香味俱全”。除了著名的八大菜系，你对川菜的“麻辣”还是粤菜的“清鲜”更感兴趣？";
      vi = "Văn hóa ẩm thực Trung Hoa uyên bác tinh thâm, chú trọng 'sắc hương vị toàn mỹ'. Ngoài 8 đại trường phái ẩm thực nổi tiếng, bạn có hứng thú hơn với vị 'tê cay' Tứ Xuyên hay vị 'thanh tươi' Quảng Đông?";
    } else {
      zh = "中国菜有很多著名的菜系，比如川菜、粤菜和湘菜。你平时喜欢吃辣的还是清淡的？";
      vi = "Ẩm thực Trung Hoa có rất nhiều trường phái nổi tiếng, ví dụ Tứ Xuyên, Quảng Đông và Hồ Nam. Thường ngày bạn thích ăn cay hay ăn thanh đạm?";
    }
  }
  // HSK 5 & 6 advanced responses
  else if (hskLevel === "HSK 5" || hskLevel === "HSK 6" || hskLevel === "Bản Xứ") {
    const advancedPool = [
      {
        zh: "你方才的表达见解独到，用词非常地道。针对这个问题，我们不妨从更宏观的文化视角来深入探讨。",
        vi: "Ý kiến diễn đạt vừa rồi của bạn rất độc đáo, dùng từ vô cùng chuẩn bản xứ. Về vấn đề này, chúng ta hãy thử đào sâu dưới góc nhìn văn hóa rộng mở hơn."
      },
      {
        zh: "正如古语所云：“学无止境”。你在高阶词汇和成语的运用上已经游刃有余，接下来想聊聊文学还是经济议题？",
        vi: "Đúng như cổ nhân từng nói: 'Học vô chỉ cảnh' (Học không bao giờ cùng). Bạn đã vận dụng từ vựng cao cấp và thành ngữ rất điêu luyện, tiếp theo muốn đàm đạo về văn học hay kinh tế?"
      }
    ];
    const pick = advancedPool[Math.floor(Math.random() * advancedPool.length)];
    zh = pick.zh;
    vi = pick.vi;
  }
  // Standard contextual pool
  else {
    const responses = [
      {
        zh: "你说的很清楚！用中文交流最重要的是多开口。我们接着聊聊你的日常生活吧，平时周末你喜欢做些什么？",
        vi: "Bạn nói rất rõ ràng đấy! Giao tiếp tiếng Trung quan trọng nhất là mở lời thật nhiều. Tụi mình tiếp tục nói về cuộc sống thường ngày nhé, cuối tuần bạn thích làm gì?"
      },
      {
        zh: "太棒了，你的语感越来越好了！针对刚才的内容，你可以试着用更完整的句子来表达吗？",
        vi: "Tuyệt vời quá, cảm nhận ngôn ngữ của bạn ngày càng tốt hơn rồi! Với nội dung vừa rồi, bạn có thể thử dùng một câu hoàn chỉnh hơn để diễn đạt không?"
      },
      {
        zh: "我完全理解你的意思。在中文里，我们也很常这样说。你平时喜欢看中国电视剧或者听中文歌吗？",
        vi: "Mình hoàn toàn hiểu ý bạn. Trong tiếng Trung, người bản xứ cũng rất hay nói như vậy. Thường ngày bạn có thích xem phim truyền hình hay nghe nhạc tiếng Trung không?"
      }
    ];
    const pick = responses[Math.floor(Math.random() * responses.length)];
    zh = pick.zh;
    vi = pick.vi;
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
Trình độ người học: ${hskLevel} (tự động điều chỉnh vốn từ và độ phức tạp theo cấp độ này).

YÊU CẦU ĐẦU RA BẮT BUỘC:
Trả về duy nhất định dạng JSON thuần (không có backticks \`\`\`json) với cấu trúc:
{
  "zh": "Câu phản hồi tiếng Trung tự nhiên, chuẩn xác, có câu hỏi gợi mở tiếp theo",
  "pinyin": "Phiên âm Pinyin đầy đủ có dấu thanh chuẩn xác cho câu zh",
  "vi": "Bản dịch nghĩa tiếng Việt tự nhiên, chính xác",
  "errorCorrection": null hoặc {
    "userSentence": "Câu người học vừa nói",
    "correctedSentence": "Câu tiếng Trung chuẩn bản xứ",
    "explanation": "Giải thích lỗi ngữ pháp/từ vựng bằng tiếng Việt",
    "pronunciationTip": "Mẹo khẩu hình hoặc thanh điệu cho câu này",
    "repeatPrompt": "Mời người học đọc lại câu chuẩn"
  }
}
`;

  const contents = [];
  history.slice(-6).forEach(h => {
    contents.push({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: h.role === "user" ? h.text : JSON.stringify({ zh: h.zh, pinyin: h.pinyin, vi: h.vi }) }]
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
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.statusText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = JSON.parse(text);

  return {
    zh: parsed.zh || "你好！",
    pinyin: parsed.pinyin || convertToPinyin(parsed.zh),
    vi: parsed.vi || "",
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
 * Call OpenAI API
 */
async function callOpenAIAPI({ message, history, persona, hskLevel, apiKey, grammarCheck }) {
  const endpoint = "https://api.openai.com/v1/chat/completions";

  const systemPrompt = `
Bạn là ứng dụng giáo viên tiếng Trung "CHINESE AI TALK – 智能中文口语".
Nhân vật: ${persona.name} (${persona.role}). Cấp độ người học: ${hskLevel}.
Trả về định dạng JSON:
{
  "zh": "Câu tiếng Trung",
  "pinyin": "Pinyin có dấu chuẩn",
  "vi": "Dịch tiếng Việt",
  "errorCorrection": null hoặc object sửa lỗi
}
`;

  const messages = [{ role: "system", content: systemPrompt }];
  history.slice(-6).forEach(h => {
    messages.push({
      role: h.role === "user" ? "user" : "assistant",
      content: h.role === "user" ? h.text : JSON.stringify({ zh: h.zh, pinyin: h.pinyin, vi: h.vi })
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
      response_format: { type: "json_object" },
      temperature: 0.7
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`);
  }

  const data = await response.json();
  const parsed = JSON.parse(data.choices[0].message.content);

  return {
    zh: parsed.zh,
    pinyin: parsed.pinyin || convertToPinyin(parsed.zh),
    vi: parsed.vi,
    errorCorrection: parsed.errorCorrection || null
  };
}
