// AI Conversation Engine & Error Correction Service
// Natural Human-to-Human Conversational Engine with Dynamic Memory & Anti-Repetition
// Calibrated for HSK 1 - 6 & Personas (Teacher Wang, Xiao Ming, Waiter Li, etc.)

import { convertToPinyin } from "./pinyinService.js";

// Anti-repetition ring memory: Stores last used response variants to prevent saying the same sentence
const lastUsedIndices = new Map();

function pickNonRepetitive(categoryKey, optionsList) {
  if (!optionsList || optionsList.length === 0) return { zh: "", vi: "" };
  if (optionsList.length === 1) return optionsList[0];

  const lastIdx = lastUsedIndices.get(categoryKey) ?? -1;
  let newIdx;
  do {
    newIdx = Math.floor(Math.random() * optionsList.length);
  } while (newIdx === lastIdx && optionsList.length > 1);

  lastUsedIndices.set(categoryKey, newIdx);
  return optionsList[newIdx];
}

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
  userName = "Học Viên",
  apiKey = "",
  apiProvider = "gemini"
}) {
  const grammarCheck = checkCommonMistakes(message);

  // If user provided an API Key, invoke Cloud LLM
  if (apiKey && apiKey.trim().length > 10) {
    try {
      if (apiProvider === "gemini") {
        return await callGeminiAPI({ message, history, persona, hskLevel, userName, apiKey, grammarCheck });
      } else if (apiProvider === "openai") {
        return await callOpenAIAPI({ message, history, persona, hskLevel, userName, apiKey, grammarCheck });
      }
    } catch (err) {
      console.warn("Cloud API error, falling back to intelligent conversational engine:", err);
    }
  }

  // Natural Human-to-Human Conversational Engine
  return generateHumanLikeResponse({ message, history, persona, hskLevel, userName, grammarCheck });
}

/**
 * Natural Human-to-Human Conversational Engine with Rich Varied Answers
 */
function generateHumanLikeResponse({ message, persona, userName = "Học Viên", grammarCheck }) {
  const raw = message.trim();
  const lower = raw.toLowerCase();
  const cleanLearner = (userName || "").trim();
  const hasCustomName = cleanLearner && cleanLearner.toLowerCase() !== "học viên";
  const nameSuffixZh = hasCustomName ? `，${cleanLearner}` : "";
  const nameSuffixVi = hasCustomName ? ` ${cleanLearner}` : "";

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

  let chosen = null;

  // 1. Vietnamese understanding inquiry ("bạn hiểu tiếng việt không", "nói tiếng việt")
  if (lower.includes("tiếng việt") || lower.includes("越南语") || lower.includes("hiểu tiếng việt")) {
    chosen = pickNonRepetitive("vietnamese_understanding", [
      {
        zh: "哈哈，我当然能听懂并且理解越南语啦！在学习过程中，有任何不懂的地方你随时可以用中文或者越南语问我哦。你想聊点什么？",
        vi: "Haha, dĩ nhiên là mình nghe hiểu và đọc hiểu tiếng Việt rồi! Trong quá trình học, có bất kỳ chỗ nào chưa hiểu bạn cứ thoải mái hỏi mình bằng tiếng Trung hoặc tiếng Việt nhé. Bạn muốn trò chuyện về chủ đề gì nào?"
      },
      {
        zh: "没问题！我懂越南语。我会一边陪你练习地道的中文口语，一边用越南语给你详细解释语法和发音。今天学得开心吗？",
        vi: "Không vấn đề gì cả! Mình hiểu tiếng Việt mà. Mình sẽ vừa đồng hành luyện khẩu ngữ tiếng Trung chuẩn bản xứ cùng bạn, vừa giải thích chi tiết bằng tiếng Việt. Hôm nay bạn học có vui không?"
      }
    ]);
  }

  // 2. Weather Inquiries ("thời tiết", "mưa", "nóng", "lạnh", "nhiệt độ", "bắc kinh")
  else if (lower.includes("天气") || lower.includes("thời tiết") || lower.includes("mưa") || lower.includes("nắng") || lower.includes("lạnh") || lower.includes("nóng") || lower.includes("下雨") || lower.includes("冷") || lower.includes("热") || lower.includes("气温")) {
    if (lower.includes("冷") || lower.includes("lạnh")) {
      chosen = pickNonRepetitive("weather_cold", [
        {
          zh: "北京现在的气温挺低的，尤其是早晚凉风阵阵，出门一定要穿厚外套保暖！你那边冷吗？需要穿长袖了吗？",
          vi: "Nhiệt độ Bắc Kinh lúc này khá thấp, đặc biệt là sáng tối gió thổi se lạnh, ra ngoài nhất định phải mặc áo khoác dày giữ ấm! Chỗ bạn có lạnh không? Đã phải mặc áo dài tay chưa?"
        },
        {
          zh: "哈哈，天冷的时候就想钻在被窝里喝热奶茶！出门记得系好围巾别着凉了。你更喜欢冬天还是夏天？",
          vi: "Haha, trời lạnh là chỉ muốn cuộn tròn trong chăn uống trà sữa nóng thôi! Ra ngoài nhớ quàng khăn kẻo cảm lạnh nhé. Bạn thích mùa đông hơn hay mùa hè hơn?"
        }
      ]);
    } else if (lower.includes("热") || lower.includes("nóng")) {
      chosen = pickNonRepetitive("weather_hot", [
        {
          zh: "要是天气太热，出门千万记得防晒、多喝温水，别在太阳底下晒太久中暑了。你平时夏天喜欢吹空调还是去游泳？",
          vi: "Nếu thời tiết nóng quá, ra ngoài bạn nhớ chống nắng, uống nhiều nước ấm, đừng phơi nắng lâu kẻo say nắng nhé. Mùa hè bạn thích ngồi điều hòa hay đi bơi?"
        },
        {
          zh: "天热的时候来一碗冰镇绿豆汤或者冰淇淋最解暑啦！你那边的最高气温有多少度？",
          vi: "Trời nóng mà làm một bát chè đậu xanh ướp lạnh hay que kem là giải nhiệt tuyệt nhất! Nhiệt độ cao nhất chỗ bạn đang là bao nhiêu độ thế?"
        }
      ]);
    } else if (lower.includes("雨") || lower.includes("mưa")) {
      chosen = pickNonRepetitive("weather_rain", [
        {
          zh: "今天外面阴沉沉的，淅淅沥沥下着小雨，出门务必记得带把伞！你喜欢雨天听着雨声静静看书吗？",
          vi: "Hôm nay ngoài trời âm u, mưa bay lất phất rả rích, ra ngoài nhớ mang theo chiếc ô nhé! Bạn có thích những ngày mưa nghe tiếng mưa rơi tĩnh lặng đọc sách không?"
        },
        {
          zh: "下雨天空气总是特别湿润清新，不过路上有点滑，出门走路和骑车要慢一点哦！你今天需要出门办事吗？",
          vi: "Ngày mưa không khí lúc nào cũng ẩm ướt trong lành, nhưng đường hơi trơn, ra ngoài đi bộ hay đi xe nhớ đi chậm nhé! Hôm nay bạn có việc phải ra ngoài không?"
        }
      ]);
    } else {
      chosen = pickNonRepetitive("weather_general", [
        {
          zh: "今天北京天气挺晴朗的，温度大概在20度左右，秋高气爽，微风吹着特别惬意！你那边的天气怎么样？",
          vi: "Hôm nay thời tiết Bắc Kinh khá nắng ráo, nhiệt độ khoảng 20 độ C, trời thu mát mẻ, gió nhẹ thổi vô cùng dễ chịu! Thời tiết nơi bạn ở thế nào?"
        },
        {
          zh: "今天阳光明媚，蓝天白云的，特别适合出门散步或者跟朋友去公园走走。你平时喜欢晴天还是阴天？",
          vi: "Hôm nay nắng ấm chan hòa, trời xanh mây trắng, rất thích hợp ra ngoài đi dạo hoặc dạo công viên cùng bạn bè. Thường ngày bạn thích trời nắng hay trời râm mát?"
        },
        {
          zh: "哈哈，今天天气非常舒服，不冷也不热。这种天气最适合一边喝茶一边聊聊天啦！你今天心情怎么样？",
          vi: "Haha, hôm nay thời tiết cực kỳ thoải mái, không lạnh cũng không nóng. Thời tiết này hợp nhất là vừa nhâm nhi tách trà vừa hàn huyên tâm sự! Hôm nay tâm trạng bạn thế nào?"
        }
      ]);
    }
  }

  // 3. Food & Dining ("ăn gì", "uống gì", "món ăn", "ngon")
  else if (lower.includes("吃") || lower.includes("菜") || lower.includes("饭") || lower.includes("ăn") || lower.includes("món") || lower.includes("bữa") || lower.includes("ngon") || lower.includes("phở") || lower.includes("bánh mì")) {
    if (lower.includes("你吃") || lower.includes("bạn ăn")) {
      chosen = pickNonRepetitive("food_ai_eats", [
        {
          zh: "哈哈，我今天中午吃了一碗热腾腾的兰州牛肉面，加了好多香菜和辣椒油，香气扑鼻！你今天吃了什么好吃的？",
          vi: "Haha, trưa nay mình vừa ăn một bát mì bò Lan Châu nóng hổi, thêm thật nhiều rau mùi và dầu ớt, thơm nức mũi luôn! Hôm nay bạn đã ăn món gì ngon rồi?"
        },
        {
          zh: "我今天自己下厨做了西红柿炒鸡蛋和清蒸鲈鱼，营养又清淡！你平时喜欢自己做饭还是在外面吃？",
          vi: "Hôm nay mình tự vào bếp nấu món trứng xào cà chua và cá vược hấp, vừa bổ dưỡng lại thanh đạm! Bạn thường ngày thích tự nấu ăn hay đi ăn ngoài?"
        },
        {
          zh: "哎呀，说起吃的我可来劲了！我刚才吃了热乎乎的肉包子和一碗小米粥。你吃饱午饭/晚饭了吗？",
          vi: "Ui chao, nhắc đến ăn uống là mình hào hứng liền! Mình vừa ăn bánh bao nhân thịt nóng hổi với bát cháo kê xong. Bạn đã ăn no bữa trưa/tối chưa?"
        }
      ]);
    } else if (lower.includes("越南") || lower.includes("việt nam")) {
      chosen = pickNonRepetitive("food_vietnamese", [
        {
          zh: "哇，越南美食真的太绝了！我特别迷恋越南牛肉河粉（Phở），汤头熬得真鲜，再挤点青柠汁简直完美。你最拿手做哪道越南菜？",
          vi: "Oa, ẩm thực Việt Nam đỉnh thật sự luôn! Mình cực mê phở bò Việt Nam, nước dùng hầm ngọt thanh, vắt thêm chút chanh tươi là chuẩn bài. Món tủ của bạn là món nào?"
        },
        {
          zh: "越南春卷和法棍面包（Bánh mì）在全世界都很有名！酥脆可口，里面的酱料特别独特。你平时早餐最喜欢吃什么？",
          vi: "Nem rán và bánh mì Việt Nam nổi tiếng khắp thế giới luôn! Giòn rụm thơm ngon, nước sốt bên trong rất độc đáo. Bữa sáng thường ngày bạn thích ăn món gì nhất?"
        }
      ]);
    } else {
      chosen = pickNonRepetitive("food_chinese", [
        {
          zh: "说到中国菜，我首推北京烤鸭！金黄酥脆的烤鸭皮蘸白糖，鸭肉卷在薄饼里吃，一口下去超级满足。你尝过烤鸭吗？",
          vi: "Nhắc đến món Trung, mình đề cử ngay Vịt quay Bắc Kinh! Da vịt vàng giòn chấm đường trắng, thịt vịt cuộn trong bánh tráng mỏng, cắn một miếng sướng mê tơi. Bạn đã từng thử vịt quay chưa?"
        },
        {
          zh: "中国菜讲究“麻、辣、鲜、香”，比如四川麻婆豆腐和重庆火锅，吃完一身汗超级过瘾！你平时能吃辣吗？",
          vi: "Món Trung chú trọng 'tê, cay, tươi, thơm', ví dụ Đậu phụ Ma Bà Tứ Xuyên và lẩu Trùng Khánh, ăn xong toát mồ hôi đã đời luôn! Bình thường bạn ăn cay tốt không?"
        },
        {
          zh: "广式早茶的点心特别精致，比如水晶虾饺、豉汁凤爪和流沙包，甜咸都有。你更偏爱咸香口味还是甜食？",
          vi: "Dimsum trà sáng Quảng Đông cực kỳ tinh tế, như há cảo tôm pha lê, chân gà tàu xì và bánh bao kim sa, đủ vị mặn ngọt. Bạn chuộng đồ mặn thơm hay hảo ngọt hơn?"
        }
      ]);
    }
  }

  // 4. Drinks ("uống gì", "trà sữa", "cà phê")
  else if (lower.includes("喝") || lower.includes("奶茶") || lower.includes("咖啡") || lower.includes("uống") || lower.includes("trà sữa") || lower.includes("cà phê") || lower.includes("nước")) {
    if (lower.includes("奶茶") || lower.includes("trà sữa")) {
      chosen = pickNonRepetitive("drinks_milktea", [
        {
          zh: "哈哈，没有什么烦恼是一杯奶茶解决不了的！我喜欢黑糖珍珠鲜奶，三分甜少冰。你平时点奶茶喜欢加什么小料？",
          vi: "Haha, chẳng có muộn phiền nào mà một ly trà sữa không giải quyết được! Mình thích sữa tươi trân châu đường đen, 30% đường ít đá. Khi gọi trà sữa bạn thích thêm topping gì?"
        },
        {
          zh: "哎呀，奶茶真的是当代年轻人的快乐水！最近乌龙奶芙和杨枝甘露很火，你平时更喜欢纯茶拿铁还是果茶系列？",
          vi: "Ui da, trà sữa đúng là 'nước vui vẻ' của giới trẻ ngày nay! Dạo này trà ô long kem sữa và xoài bưởi sago hot lắm, bạn chuộng trà sữa đậm vị hay dòng trà hoa quả hơn?"
        }
      ]);
    } else if (lower.includes("咖啡") || lower.includes("cà phê")) {
      chosen = pickNonRepetitive("drinks_coffee", [
        {
          zh: "早上一杯热美式或者香浓拿铁，瞬间电量满格！越南滴漏咖啡加炼乳也是风味一绝。你平时每天喝几杯咖啡？",
          vi: "Buổi sáng một ly Americano nóng hay Latte thơm béo là nạp đầy năng lượng ngay! Cà phê phin sữa đặc Việt Nam cũng ngon nức tiếng. Bình thường mỗi ngày bạn uống mấy ly cà phê?"
        },
        {
          zh: "哈哈，我也很爱咖啡的香气！工作或学习累的时候闻一下咖啡豆特别治愈。你喜欢喝苦一点的黑咖啡还是奶咖？",
          vi: "Haha, mình cũng mê hương thơm của cà phê lắm! Lúc làm việc hay học tập mệt mỏi mà ngửi mùi hạt cà phê là thấy dễ chịu liền. Bạn thích cà phê đen đắng hay cà phê sữa?"
        }
      ]);
    } else {
      chosen = pickNonRepetitive("drinks_water", [
        {
          zh: "多喝水对皮肤和喉咙都特别好，特别是练口语的时候，记得在旁边放杯温水润润嗓子哦！你今天喝够水了吗？",
          vi: "Uống nhiều nước rất tốt cho da và cổ họng, nhất là khi luyện nói, nhớ để cốc nước ấm bên cạnh làm dịu giọng nhé! Hôm nay bạn đã uống đủ nước chưa?"
        }
      ]);
    }
  }

  // 5. Time & Date Inquiries ("mấy giờ", "thứ mấy", "khi nào")
  else if (lower.includes("几点") || lower.includes("mấy giờ") || lower.includes("thời gian") || lower.includes("bây giờ")) {
    chosen = {
      zh: `现在是${timePeriodZh}${displayHour}点${currentMinute}分啦！时间过得真快，你今天打算学到几点休息呢？`,
      vi: `Bây giờ là ${displayHour} giờ ${currentMinute} phút ${timePeriodVi} rồi đó! Thời gian trôi nhanh thật, hôm nay bạn dự định học đến mấy giờ thì nghỉ ngơi?`
    };
  }
  else if (lower.includes("星期几") || lower.includes("礼拜几") || lower.includes("thứ mấy") || lower.includes("ngày mấy") || lower.includes("今天几号")) {
    chosen = {
      zh: `今天是星期${currentWeekdayZh}，${now.getMonth() + 1}月${now.getDate()}号。今天一整天过得还充实顺利吧？`,
      vi: `Hôm nay là ${currentWeekdayVi}, ngày ${now.getDate()} tháng ${now.getMonth() + 1}. Cả ngày hôm nay của bạn trôi qua suôn sẻ và ý nghĩa chứ?`
    };
  }

  // 6f (Check FIRST!). Asking if AI remembers learner's name ("tên tôi là gì", "nhớ tên mình không", "我叫什么")
  else if (lower.includes("我叫什么") || lower.includes("我是谁") || lower.includes("tên tôi là gì") || lower.includes("tên mình là gì") || lower.includes("tôi tên gì") || lower.includes("mình tên gì") || lower.includes("tên tôi") || lower.includes("tên mình") || lower.includes("tôi là ai") || lower.includes("mình là ai") || lower.includes("nhớ tên")) {
    chosen = hasCustomName
      ? pickNonRepetitive("learner_name_known", [
          {
            zh: `哈哈，当然记得啦${nameSuffixZh}！你是${cleanLearner}嘛，我们是最好的中文练习伙伴！今天想练习什么话题呀？`,
            vi: `Haha, dĩ nhiên là nhớ chứ${nameSuffixVi}! Bạn là ${cleanLearner} mà, tụi mình là bạn đồng hành luyện tiếng Trung ăn ý nhất đấy! Hôm nay muốn luyện chủ đề gì nào?`
          },
          {
            zh: `你叫${cleanLearner}呀！我一直都记在心里呢。最近中文口语练习得怎么样啦${nameSuffixZh}？`,
            vi: `Bạn tên là ${cleanLearner} chứ ai! Mình luôn ghi nhớ trong lòng đó. Dạo này việc luyện khẩu ngữ tiếng Trung sao rồi${nameSuffixVi}?`
          }
        ])
      : {
          zh: "我还没记住你的名字呢！你可以点击右上角的“设置”，在个人资料里填上你的名字，以后我就一直叫你的名字啦！",
          vi: "Mình chưa lưu tên của bạn đâu! Bạn có thể bấm vào mục Cài Đặt để nhập tên người học, từ giờ mình sẽ luôn gọi đúng tên bạn nha!"
        };
  }

  // 6a. User introduces their name ("我叫...", "我的名字是...", "tôi tên là...", "mình tên là...")
  else if (
    (lower.startsWith("我叫") && !lower.includes("什么")) ||
    (lower.includes("我的名字是") && !lower.includes("什么")) ||
    (lower.startsWith("我是") && !lower.includes("我是谁")) ||
    lower.includes("tôi tên là") ||
    lower.includes("mình tên là")
  ) {
    const rawName = raw.replace(/^(我叫|我的名字是|我是|tôi tên là|mình tên là|tên tôi là|tên là)\s*/i, "").replace(/[。？！.?!]/g, "").trim();
    chosen = pickNonRepetitive("user_name_intro", [
      {
        zh: `哇，${rawName || "朋友"}！很高兴认识你！你的名字真好听。你学中文学了多久啦？`,
        vi: `Oa, ${rawName || "bạn"} ơi! Rất vui được làm quen với bạn! Tên của bạn nghe hay lắm luôn. Bạn đã học tiếng Trung được bao lâu rồi?`
      },
      {
        zh: `你好呀，${rawName || "新朋友"}！今天正式认识你太开心了。平时你喜欢别人怎么称呼你？为什么想学中文呢？`,
        vi: `Chào ${rawName || "bạn mới"} nha! Hôm nay chính thức được làm quen với bạn mình vui quá. Thường ngày bạn thích mọi người gọi bạn thế nào? Vì sao bạn muốn học tiếng Trung thế?`
      }
    ]);
  }

  // 6b. Compliments, Affection & Bonding ("thích bạn", "quý bạn", "dễ thương", "bạn giỏi quá", "我很喜欢你")
  else if (lower.includes("喜欢你") || lower.includes("thích bạn") || lower.includes("quý bạn") || lower.includes("dễ thương") || lower.includes("可爱") || lower.includes("bạn giỏi") || lower.includes("真棒") || lower.includes("厉害") || lower.includes("ngưỡng mộ")) {
    chosen = pickNonRepetitive("bonding_compliments", [
      {
        zh: "哈哈，听到你这么夸我，我心里美滋滋的，都有点不好意思啦！我也特别喜欢跟你聊天，跟你说话超级轻松愉快。你平时一定是个特别幽默体贴的人吧？",
        vi: "Haha, nghe bạn khen thế làm lòng mình nở hoa luôn, có chút ngại ngùng nữa nè! Mình cũng siêu thích nói chuyện cùng bạn, tán gẫu với bạn thoải mái dễ chịu cực kỳ. Thường ngày bạn chắc hẳn là một người rất hài hước và chu đáo đúng không?"
      },
      {
        zh: "哇，太感动了！有你这句话，我今天能开心一整天！以后咱们就是最要好的跨国好朋友啦。你今天遇到了什么有趣的事情吗？",
        vi: "Oa, cảm động quá đi! Có câu nói này của bạn là mình vui cả ngày hôm nay luôn rồi đó! Sau này tụi mình là đôi bạn thân xuyên biên giới nha. Hôm nay bạn có gặp chuyện gì thú vị không?"
      }
    ]);
  }

  // 6c. Free time, Hangout & Scheduling ("rảnh không", "có rảnh", "thời gian rảnh", "有空", "明天你有空吗")
  else if (lower.includes("有空") || lower.includes("rảnh không") || lower.includes("rảnh ko") || lower.includes("thời gian rảnh") || lower.includes("có rảnh") || lower.includes("bận không")) {
    chosen = pickNonRepetitive("scheduling_freetime", [
      {
        zh: "哈哈，只要你想练口语，我全天24小时随时随地都有空陪你！你明天打算什么时间找我聊天？有什么好玩的计划吗？",
        vi: "Haha, chỉ cần bạn muốn luyện khẩu ngữ, mình 24/7 lúc nào cũng rảnh rỗi đồng hành cùng bạn! Ngày mai bạn dự định mấy giờ ghé tìm mình buôn chuyện? Có kế hoạch gì vui không?"
      },
      {
        zh: "陪你练中文可是我的头等大事，不管什么时候我都随时待命！你今天还有别的安排吗，还是要继续跟我畅聊？",
        vi: "Đồng hành luyện tiếng Trung cùng bạn là việc quan trọng hàng đầu của mình mà, bất cứ lúc nào mình cũng sẵn sàng! Hôm nay bạn còn lịch trình gì khác không, hay muốn tiếp tục 'tám' chuyện với mình?"
      }
    ]);
  }

  // 6d. What are you doing ("đang làm gì", "làm gì đấy", "你在干嘛", "你在做什么")
  else if (lower.includes("在干嘛") || lower.includes("在做什么") || lower.includes("đang làm gì") || lower.includes("đang làm j")) {
    chosen = pickNonRepetitive("what_doing", [
      {
        zh: "我正坐在这儿静静地等你的消息呢！你一来找我，我就瞬间精神满满啦。你现在在忙什么呢？在家里还是在外面？",
        vi: "Mình đang ngồi đây yên lặng đợi tin nhắn của bạn nè! Vừa thấy bạn ghé là mình tràn đầy năng lượng liền. Bây giờ bạn đang bận gì thế? Đang ở nhà hay ra ngoài rồi?"
      },
      {
        zh: "哈哈，我正在一边听着轻音乐，一边期待着你的中文练习呢！你今天一天都做了些什么呀？",
        vi: "Haha, mình đang vừa nghe nhạc không lời nhẹ nhàng vừa ngóng đợi bạn vào luyện tiếng Trung nè! Cả ngày hôm nay bạn đã làm những gì rồi?"
      }
    ]);
  }

  // 6e. Off work, coming home ("tan làm", "đi làm về", "tan học", "下班", "放学")
  else if (lower.includes("下班") || lower.includes("放学") || lower.includes("đi làm về") || lower.includes("tan làm") || lower.includes("tan học")) {
    chosen = pickNonRepetitive("off_work", [
      {
        zh: "今天辛苦啦！忙碌了一整天，终于可以卸下疲惫好好休息了。快喝口水、坐下来歇歇。今晚打算吃点什么犒劳自己？",
        vi: "Hôm nay vất vả cho bạn rồi! Bận rộn cả ngày, cuối cùng cũng được trút bỏ mệt mỏi nghỉ ngơi thật đã rồi. Mau uống ngụm nước, ngồi xuống thư giãn nhé. Tối nay bạn tính ăn món gì tự thưởng cho bản thân nào?"
      }
    ]);
  }

  // 6. Name, Identity & Greetings ("tên là gì", "bạn là ai", "xin chào")
  else if (lower.includes("叫什么") || lower.includes("名字") || lower.includes("你是谁") || lower.includes("tên") || lower.includes("bạn là ai") || lower.includes("ai thế") || lower.includes("xưng hô")) {
    chosen = pickNonRepetitive("identity_name", [
      {
        zh: `哈喽${nameSuffixZh}！我是你的${persona.role}——${persona.name.split(" ")[0]}！全天24小时在这儿陪你唠嗑、练口语。今天你想聊点什么呀？`,
        vi: `Hê-lô${nameSuffixVi}! Mình là ${persona.role} của bạn – ${persona.name.split(" ")[0]} đây! Mình ở đây 24/7 đồng hành tâm sự, luyện khẩu ngữ cùng bạn. Hôm nay bạn muốn trò chuyện gì nào?`
      },
      {
        zh: `我是${persona.name.split(" ")[0]}呀${nameSuffixZh}！你的专属中文口语AI私教。别拘束，就把我当成你最铁的中国朋友就好！你今天心情怎么样？`,
        vi: `Mình là ${persona.name.split(" ")[0]} nè${nameSuffixVi}! Gia sư AI khẩu ngữ tiếng Trung riêng của bạn. Đừng e ngại nhé, cứ coi mình như người bạn Trung Quốc thân thiết nhất của bạn vậy! Hôm nay tâm trạng bạn thế nào?`
      }
    ]);
  }
  else if (lower.includes("你好") || lower.includes("xin chào") || lower.includes("chào") || lower.includes("hello") || lower.includes("hi") || lower.includes("哈喽") || lower.includes("嗨")) {
    chosen = pickNonRepetitive("greetings_human", [
      {
        zh: `哈喽${nameSuffixZh}！今天又看到你来打卡练习啦，真有毅力！今天想跟我聊点什么好玩的事情？`,
        vi: `Hê-lô${nameSuffixVi}! Hôm nay lại thấy bạn ghé luyện tập rồi, kiên trì thật đấy! Hôm nay muốn trò chuyện với mình về chuyện gì vui nào?`
      },
      {
        zh: `你好呀${nameSuffixZh}！很高兴又听到你的声音。今天一整天过得开心吗？`,
        vi: `Xin chào${nameSuffixVi} nha! Rất vui được gặp lại và nghe giọng bạn. Hôm nay cả ngày trôi qua có vui vẻ không?`
      },
      {
        zh: `嗨${nameSuffixZh}！今天精力充沛吧？准备好跟我一起用中文轻松聊上几句了吗？`,
        vi: `Hi${nameSuffixVi}! Hôm nay tràn đầy năng lượng chứ? Đã sẵn sàng cùng mình nói vài câu tiếng Trung thật thoải mái chưa nào?`
      }
    ]);
  }

  // 7. Age & Personal background ("bao nhiêu tuổi", "mấy tuổi", "quê ở đâu")
  else if (lower.includes("几岁") || lower.includes("多大") || lower.includes("年龄") || lower.includes("tuổi") || lower.includes("năm sinh") || lower.includes("sinh năm")) {
    chosen = pickNonRepetitive("persona_age", [
      {
        zh: `哈哈，我今年${persona.id === "male_young" ? "22" : persona.id === "female_cute" ? "20" : "30"}岁啦，正是精力满满的时候！你呢？你今年多大年纪了？`,
        vi: `Haha, năm nay mình ${persona.id === "male_young" ? "22" : persona.id === "female_cute" ? "20" : "30"} tuổi rồi, đúng độ tuổi tràn đầy nhiệt huyết! Còn bạn thì sao? Bạn năm nay bao nhiêu tuổi rồi?`
      },
      {
        zh: "年龄只是一个数字嘛！最重要的是我们都保持着对世界的好奇和对学语言的热情。你属什么生肖的呀？",
        vi: "Tuổi tác chỉ là một con số thôi mà! Quan trọng nhất là tụi mình luôn giữ được sự hiếu kỳ với thế giới và đam mê học ngôn ngữ. Bạn cầm tinh con giáp gì thế?"
      }
    ]);
  }

  // 8. Learning Chinese & HSK Advice ("học tiếng trung", "khó không", "hsk", "phát âm")
  else if (lower.includes("学中文") || lower.includes("汉语") || lower.includes("hsk") || lower.includes("难不难") || lower.includes("phát âm") || lower.includes("thanh điệu") || lower.includes("chữ hán") || lower.includes("khó") || lower.includes("làm sao học") || lower.includes("bắt đầu từ đâu")) {
    chosen = pickNonRepetitive("learn_chinese", [
      {
        zh: "哈哈，实话实说，中文的四个声调和汉字笔画一开始确实让人头大，但只要多开口、不怕出丑，语感出来后就会顺理成章！你觉得最难的是声调还是背生词？",
        vi: "Haha, nói thật lòng nhé, 4 thanh điệu và nét chữ Hán ban đầu đúng là khiến người ta đau đầu thật, nhưng chỉ cần mở lời nói nhiều, không sợ sai, khi bắt được nhịp điệu rồi thì mọi thứ sẽ trôi chảy ngay! Bạn thấy khó nhất là thanh điệu hay học từ mới?"
      },
      {
        zh: "学中文最好的捷径就是“像小孩子学说话一样”，别太纠结语法规则，每天跟我唠上十分钟，不知不觉口语就溜了！你每天通常学多久中文？",
        vi: "Đường tắt tốt nhất để học tiếng Trung chính là 'như đứa trẻ tập nói', đừng quá gò bó vào quy tắc ngữ pháp, mỗi ngày cứ tán gẫu với mình 10 phút là khẩu ngữ tự khắc trôi chảy! Thường ngày bạn học tiếng Trung bao lâu?"
      },
      {
        zh: "其实越南朋友学中文有天然优势，因为很多发音和词汇都属于汉越词，比如“准备（zhǔnbèi）”、“国家（guójiā）”。你发现这个规律了吗？",
        vi: "Thật ra các bạn Việt Nam học tiếng Trung có lợi thế trời ban đấy, vì cực kỳ nhiều từ vựng là từ Hán-Việt tương đồng, ví dụ 'chuẩn bị', 'quốc gia'. Bạn đã để ý thấy quy luật này chưa?"
      }
    ]);
  }

  // 9. Feelings & Emotional States ("mệt", "buồn ngủ", "đói", "vui", "buồn", "áp lực")
  else if (lower.includes("累") || lower.includes("困") || lower.includes("饿") || lower.includes("渴") || lower.includes("开心") || lower.includes("mệt") || lower.includes("buồn ngủ") || lower.includes("đói") || lower.includes("khát") || lower.includes("vui") || lower.includes("buồn") || lower.includes("áp lực") || lower.includes("chán")) {
    if (lower.includes("累") || lower.includes("mệt") || lower.includes("困") || lower.includes("buồn ngủ")) {
      chosen = pickNonRepetitive("feelings_tired", [
        {
          zh: "哎呀，今天肯定忙了一整天吧！辛苦了，快靠着椅背伸个懒腰，喝口热水。工作或者学习压力很大吗？",
          vi: "Ui da, hôm nay bạn chắc bận bịu cả ngày rồi đúng không! Vất vả cho bạn rồi, mau dựa lưng vào ghế vươn vai một cái, uống ngụm nước ấm nhé. Công việc hay học tập áp lực lắm hả?"
        },
        {
          zh: "累了就千万别硬撑着啦！闭目养神十分钟，或者去洗把脸。咱们随便闲聊几句放松一下，今晚记得早点睡觉哦！",
          vi: "Mệt rồi thì đừng cố gượng ép bản thân nhé! Nhắm mắt thư giãn 10 phút, hoặc đi rửa mặt chút đi. Tụi mình tán gẫu vài câu cho xả stress thôi, tối nay nhớ ngủ sớm nha!"
        }
      ]);
    } else if (lower.includes("开心") || lower.includes("vui") || lower.includes("高兴")) {
      chosen = pickNonRepetitive("feelings_happy", [
        {
          zh: "哇，隔着屏幕都能感受到你的好心情！遇到什么特开心的事情了？快跟我分享分享，让我也沾沾你的喜气！",
          vi: "Oa, cách màn hình mà mình cũng cảm nhận được tâm trạng rạng rỡ của bạn luôn! Có chuyện gì vui thế? Mau chia sẻ với mình để mình ké chút niềm vui với nào!"
        },
        {
          zh: "太棒了！人生就要多一些开心的日子。今天是有什么好消息发生，还是买了喜欢的东西呀？",
          vi: "Tuyệt quá! Đời người là phải có thật nhiều ngày vui vẻ như thế chứ. Hôm nay có tin vui gì hay bạn vừa mua được món đồ yêu thích thế?"
        }
      ]);
    } else {
      chosen = pickNonRepetitive("feelings_down", [
        {
          zh: "听你这么说，我能真切体会到你的不容易。抱抱你！生活中总会有起起落落，没关系的，一切都会好起来的。想跟我吐吐槽吗？",
          vi: "Nghe bạn tâm sự, mình thật sự thấu hiểu nỗi niềm không dễ dàng của bạn. Ôm bạn một cái thật chặt nè! Cuộc sống luôn có những lúc thăng trầm, không sao đâu, mọi thứ rồi sẽ ổn thôi. Bạn có muốn trút bầu tâm sự với mình không?"
        }
      ]);
    }
  }

  // 10. Daily Routine, Weekend & Hobbies ("đang làm gì", "cuối tuần", "sở thích", "nhạc", "phim", "thể thao")
  else if (lower.includes("喜欢") || lower.includes("爱好") || lower.includes("干嘛") || lower.includes("做什么") || lower.includes("thích") || lower.includes("sở thích") || lower.includes("làm gì") || lower.includes("cuối tuần") || lower.includes("nhạc") || lower.includes("phim") || lower.includes("bóng đá") || lower.includes("bơi") || lower.includes("歌") || lower.includes("电影") || lower.includes("bài hát")) {
    if (lower.includes("歌") || lower.includes("nhạc") || lower.includes("bài hát") || lower.includes("hát")) {
      chosen = pickNonRepetitive("hobbies_music", [
        {
          zh: "学中文听歌超级管用！我首推周杰伦的《青花瓷》和《告白气球》，旋律悠扬抓耳，发音也很清晰；或者陈奕迅的《十年》。你平时喜欢听抒情慢歌还是动感节奏的？",
          vi: "Học tiếng Trung qua bài hát cực kỳ hiệu quả luôn! Mình đề xuất ngay bài 'Sứ Thanh Hoa' và 'Bóng Bay Tỏ Tình' của Châu Kiệt Luân, giai điệu da diết bắt tai, phát âm rất rõ ràng; hoặc bài 'Mười Năm' của Trần Dịch Tấn. Thường ngày bạn chuộng nhạc ballad nhẹ nhàng hay tiết tấu sôi động?"
        },
        {
          zh: "中文流行金曲很多都特别治愈，比如周深的《大鱼》或者毛不易的《消愁》，歌词写得跟诗一样美。你听过哪首中文歌吗？",
          vi: "Rất nhiều ca khúc nhạc hoa kinh điển nghe êm dịu cực kỳ, ví dụ như 'Đại Ngư' của Châu Thâm hay 'Tiêu Sầu' của Mao Bất Dị, ca từ trau chuốt đẹp tựa như thơ. Bạn đã từng nghe bài hát tiếng Trung nào chưa?"
        }
      ]);
    } else if (lower.includes("电影") || lower.includes("phim") || lower.includes("看剧")) {
      chosen = pickNonRepetitive("hobbies_movies", [
        {
          zh: "看中国电影学口语是绝佳选择！推荐你看喜剧温情片《你好，李焕英》或者科幻大片《流浪地球》；如果想看青春爱情片，《不能说的秘密》绝对经典。你平时偏爱什么类型的电影？",
          vi: "Xem phim Trung Quốc để học khẩu ngữ là lựa chọn số một luôn! Mình gợi ý bạn xem phim gia đình cảm động 'Xin Chào Lý Hoán Anh' hoặc bom tấn viễn tưởng 'Địa Cầu Lưu Lạc'; nếu thích thanh xuân vườn trường thì 'Bí Mật Không Thể Nói' kinh điển luôn. Bạn thích thể loại phim nào?"
        }
      ]);
    } else {
      chosen = pickNonRepetitive("hobbies_daily", [
        {
          zh: "哈哈，我坐在这儿一边品茶，一边满心期待地等你的消息呢！我平时很爱听老情歌、看电影和做美食。你周末最喜欢做什么来消遣？",
          vi: "Haha, mình đang ngồi nhâm nhi tách trà, vừa háo hức đợi tin nhắn của bạn nè! Thường ngày mình mê nghe nhạc trữ tình, xem phim và nấu ăn ngon. Cuối tuần bạn thích làm gì để giải trí nhất?"
        },
        {
          zh: "我的爱好可多啦！看悬疑电影、弹吉他、还有跟世界各地的朋友聊大天。你平时喜欢宅在家里还是出门探店？",
          vi: "Sở thích của mình nhiều lắm nha! Xem phim trinh thám hồi hộp, gảy đàn guitar, và trò chuyện với bạn bè khắp nơi. Thường ngày bạn thích ở lì trong nhà hay đi khám phá quán xá bên ngoài?"
        },
        {
          zh: "哈哈，生命在于运动和热爱！我偶尔会去慢跑或者打羽毛球，出出汗一身轻。你有自己钟爱的体育运动吗？",
          vi: "Haha, cuộc sống nằm ở vận động và đam mê mà! Thỉnh thoảng mình đi chạy bộ chậm hoặc đánh cầu lông, toát mồ hôi là người nhẹ bẫng. Bạn có môn thể thao tâm đắc nào không?"
        }
      ]);
    }
  }

  // 11. Travel & Places ("du lịch", "ở đâu", "đi đâu", "bắc kinh", "vạn lý trường thành", "thượng hải", "chỗ nào chơi", "gợi ý điểm đến")
  else if (lower.includes("哪里") || lower.includes("哪儿") || lower.includes("去哪") || lower.includes("旅游") || lower.includes("好玩") || lower.includes("地方") || lower.includes("推荐") || lower.includes("ở đâu") || lower.includes("đi đâu") || lower.includes("du lịch") || lower.includes("chỗ nào") || lower.includes("địa điểm") || lower.includes("gợi ý") || lower.includes("thắng cảnh") || lower.includes("bắc kinh") || lower.includes("trường thành") || lower.includes("thượng hải") || lower.includes("hà nội") || lower.includes("đi chơi")) {
    chosen = pickNonRepetitive("travel_places", [
      {
        zh: "中国好玩的地方太多了！如果你是第一次来，我首推北京：故宫的红墙金瓦、八达岭长城的雄伟壮丽，亲身感受古都风华绝对震撼！你想先去爬长城还是逛故宫？",
        vi: "Trung Quốc có vô số điểm tham quan tuyệt vời! Nếu bạn đi lần đầu, mình đề cử hàng đầu là Bắc Kinh: tường đỏ ngói vàng của Cố Cung, sự hùng vĩ tráng lệ của Vạn Lý Trường Thành, tận mắt cảm nhận phong thái cố đô sẽ làm bạn choáng ngợp! Bạn muốn leo Trường Thành hay dạo Cố Cung trước?"
      },
      {
        zh: "要是喜欢自然风光，我强烈推荐四川九寨沟和湖南张家界，山水奇秀宛如人间仙境；如果喜欢现代都市，上海的外滩夜景和陆家嘴摩天大楼绝对迷人。你更偏爱自然风景还是繁华大都市？",
        vi: "Nếu bạn mê cảnh quan thiên nhiên, mình nhiệt liệt tiến cử Cửu Trại Câu Tứ Xuyên và Trương Gia Giới Hồ Nam, non nước kỳ vĩ như chốn bồng lai tiên cảnh; còn nếu chuộng đô thị hiện đại thì cảnh đêm Bến Thượng Hải và các tòa nhà chọc trời Lục Gia Chủy sẽ làm bạn mê mẩn. Bạn thích cảnh thiên nhiên hay phố thị phồn hoa hơn?"
      },
      {
        zh: "喜欢历史和美食的话，强烈推荐去西安看兵马俑、回民街吃羊肉泡馍；或者去成都看可爱的大熊猫、吃正宗麻辣火锅，生活慢节奏超舒服！你平时能吃辣吗？",
        vi: "Nếu thích lịch sử và ẩm thực, mình khuyên bạn nhất định nên đến Tây An ngắm Binh mã dũng, phố Hồi giáo thưởng thức mì thịt cừu hầm; hoặc ghé Thành Đô xem gấu trúc dễ thương, ăn lẩu cay tê chính tông, nhịp sống thong thả dễ chịu cực kỳ! Bạn có ăn cay tốt không?"
      }
    ]);
  }

  // 12. Politeness ("cảm ơn", "tạm biệt", "xin lỗi")
  else if (lower.includes("谢谢") || lower.includes("cảm ơn") || lower.includes("thank")) {
    chosen = pickNonRepetitive("politeness_thanks", [
      {
        zh: "客气啥！跟我聊天随时都可以，看到你的中文表达越来越流利，我打心底里替你高兴！咱们继续聊？",
        vi: "Khách sáo làm chi nè! Trò chuyện với mình lúc nào cũng được mà, thấy khẩu ngữ tiếng Trung của bạn ngày một lưu loát là mình vui từ đáy lòng luôn! Tụi mình buôn tiếp nhé?"
      },
      {
        zh: "不用谢啦！互相交流、共同进步才是最棒的。有什么想练习的随时开口，我都在这里陪着你！",
        vi: "Không có chi đâu mà! Cùng nhau giao lưu, cùng nhau tiến bộ mới là điều tuyệt vời nhất. Có gì muốn luyện tập cứ lên tiếng nhé, mình luôn ở đây đồng hành cùng bạn!"
      }
    ]);
  }
  else if (lower.includes("再见") || lower.includes("tạm biệt") || lower.includes("bye") || lower.includes("晚安") || lower.includes("ngủ ngon")) {
    chosen = pickNonRepetitive("politeness_bye", [
      {
        zh: "好嘞！今天聊得超级开心，你的中文越来越有范儿了！回去好好休息，明天记得再来找我打卡哦，晚安！",
        vi: "Oki nè! Hôm nay tâm sự vui dã man, tiếng Trung của bạn ngày càng có phong thái rồi đấy! Về nghỉ ngơi cho khỏe, mai nhớ lại ghé tìm mình giữ chuỗi học nhé, chúc ngủ ngon!"
      },
      {
        zh: "拜拜啦！祝你今晚做个甜甜的美梦，明天也是元气满满的一天！随时想聊随时叫我哦！",
        vi: "Bye bye nha! Chúc bạn tối nay có giấc mơ thật ngọt ngào, ngày mai lại là một ngày tràn đầy sinh khí! Lúc nào muốn tán gẫu cứ ới mình một câu nhé!"
      }
    ]);
  }

  // 13. Dynamic Context Mirroring for any other statements (Never repetitive)
  else {
    chosen = pickNonRepetitive("dynamic_human_mirror", [
      {
        zh: `哈哈，听你这么一说，我还真觉得蛮有道理的！关于“${raw}”，你身边其他朋友也是这么看的吗？`,
        vi: `Haha, nghe bạn nói như vậy, mình thấy cũng có lý lắm luôn á! Về chuyện “${raw}”, bạn bè xung quanh bạn cũng nhìn nhận như vậy hả?`
      },
      {
        zh: `哇，这个话题很有意思！你刚才那句“${raw}”用词非常地道。接下来关于这件事你有什么想法或者打算吗？`,
        vi: `Oa, chủ đề này thú vị ghê! Câu “${raw}” bạn vừa nói dùng từ rất chuẩn bản xứ đấy. Tiếp theo về chuyện này bạn có suy nghĩ hay dự định gì không?`
      },
      {
        zh: `原来是这样呀！我完全能明白你的想法。针对“${raw}”，平时你更倾向于怎么处理呢？`,
        vi: `Ra là như vậy đó hả! Mình hoàn toàn hiểu được suy nghĩ của bạn rồi. Đối với “${raw}”, thường ngày bạn hay xử lý thế nào?`
      },
      {
        zh: `嘿，跟你聊天真的很长见识！你说到“${raw}”，瞬间勾起了我的好奇心，能跟我再多讲讲相关的细节吗？`,
        vi: `Hì, trò chuyện cùng bạn đúng là mở mang thêm nhiều điều thật! Bạn vừa nhắc đến “${raw}” làm mình tò mò ghê, bạn kể thêm chút chi tiết cho mình nghe với được không?`
      },
      {
        zh: `太棒了，你的中文语感越来越自然了！关于“${raw}”，如果换成是你在做决定，你会怎么选择呢？`,
        vi: `Tuyệt vời, cảm xạ khẩu ngữ tiếng Trung của bạn ngày càng tự nhiên rồi đấy! Về chuyện “${raw}”, nếu đổi lại là bạn đưa ra quyết định, bạn sẽ lựa chọn thế nào?`
      }
    ]);
  }

  const zh = chosen.zh;
  const vi = chosen.vi;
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
async function callGeminiAPI({ message, history, persona, hskLevel, userName = "Học Viên", apiKey, grammarCheck }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const systemInstruction = `
Bạn là ứng dụng giáo viên tiếng Trung thông minh "CHINESE AI TALK – 智能中文口语".
Bạn đang nhập vai nhân vật: ${persona.name} (${persona.role}).
Tính cách & văn phong: ${persona.promptPersona}.
Tên người học: ${userName}. Hãy gọi tên người học một cách tự nhiên thân thiện khi phù hợp.
Trình độ người học: ${hskLevel}.

QUY TẮC BẮT BUỘC:
1. TRẢ LỜI TRỰC TIẾP VÀO CÂU HỎI VÀ NGỮ CẢNH CỦA NGƯỜI NÓI. TUYỆT ĐỐI KHÔNG TRẢ LỜI SÁO RỖNG HAY LẶP LẠI MÃI MỘT CÂU.
2. Giao tiếp tự nhiên, dí dỏm, ấm áp như người thật trò chuyện (có từ cảm thán như 哈哈, 哇, 哎呀, 是嘛).
3. Đặt một câu hỏi mở tự nhiên ở cuối câu để duy trì hội thoại.

YÊU CẦU ĐẦU RA BẮT BUỘC (JSON thuần, không có backticks):
{
  "zh": "Câu trả lời tiếng Trung tự nhiên, trực diện, không rập khuôn",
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
async function callOpenAIAPI({ message, history, persona, hskLevel, userName = "Học Viên", apiKey, grammarCheck: _grammarCheck }) {
  const endpoint = "https://api.openai.com/v1/chat/completions";

  const messages = [
    {
      role: "system",
      content: `Bạn là ứng dụng giáo viên tiếng Trung thông minh "CHINESE AI TALK – 智能中文口语". Nhân vật: ${persona.name}. Tên người học: ${userName}. Trình độ: ${hskLevel}. TRẢ LỜI TRỰC TIẾP VÀO CÂU HỎI, TỰ NHIÊN NHƯ NGƯỜI THẬT, KHÔNG LẶP CÂU. Trả về JSON thuần: {"zh": "...", "pinyin": "...", "vi": "...", "errorCorrection": null}`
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
