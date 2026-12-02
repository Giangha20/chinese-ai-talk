// AI Conversation Engine & Error Correction Service
// Two-Person Natural Dialogue Engine with Multi-Turn Context Memory, Direct QA & Anti-Repetition
// Upgraded with Bilingual Knowledge Treasury, Live Wikipedia/Translate, Safe Calculator, Converter & HSK Dictionary

import { convertToPinyin } from "./pinyinService.js";
import { lookupKnowledgeTreasury } from "../data/knowledgeTreasury.js";
import { lookupDictionary } from "../data/dictionaryData.js";

// Anti-repetition ring memory: avoids repeating identical phrasing consecutively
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

  if (text.includes("也我") || text.includes("也你") || text.includes("也他")) {
    return {
      hasError: true,
      corrected: text.replace("也我", "我也").replace("也你", "你也").replace("也他", "他也"),
      explanation: "Trong tiếng Trung, phó từ '也' (cũng) bắt buộc đứng sau chủ ngữ và trước động từ/tính từ. Không nói '也我' theo thói quen tiếng Việt 'Cũng tôi', mà nói '我也' (Tôi cũng).",
      pronunciationTip: "Chữ '也' (yě) là thanh 3. Khi đứng trước một chữ thanh 3 khác sẽ biến điệu thành thanh 2."
    };
  }

  if (text.includes("一个书")) {
    return {
      hasError: true,
      corrected: text.replace("一个书", "一本书"),
      explanation: "Lượng từ của '书' (sách) là '本' (běn), không dùng lượng từ chung '个'. Câu chuẩn là '一本书'.",
      pronunciationTip: "Chú ý biến điệu của '一': đứng trước thanh 3 '本' (běn), '一' đọc thành thanh 4 'yì běn'."
    };
  }

  if (text.includes("在学校") && text.indexOf("在学校") > text.indexOf("学")) {
    return {
      hasError: true,
      corrected: text.replace("学中文在学校", "在学校学中文").replace("学习中文在学校", "在学校学习中文"),
      explanation: "Trạng ngữ chỉ nơi chốn tiếng Trung đặt '在 + địa điểm' trước động từ, ngược với tiếng Việt.",
      pronunciationTip: "zài (thanh 4) dứt khoát, xuéxiào (thanh 2 + thanh 4)."
    };
  }

  return { hasError: false };
}

/**
 * Infer what topic the AI's previous question asked so short user replies feel natural
 */
function inferPreviousTopic(history = []) {
  const lastAi = [...history].reverse().find(m => m && m.role === "assistant" && (m.zh || m.text));
  if (!lastAi) return null;
  const q = (lastAi.zh || lastAi.text || "").toLowerCase();

  if (q.includes("吃辣") || q.includes("微辣")) return "spicy_food";
  if (q.includes("晴天") || q.includes("冬天") || q.includes("冷吗") || q.includes("天气怎么样")) return "weather_reply";
  if (q.includes("纯茶") || q.includes("加什么小料") || q.includes("黑咖啡") || q.includes("喝几杯") || q.includes("喝够水")) return "drink_reply";
  if (q.includes("河内")) return "travel_hanoi";
  if (q.includes("爬长城") || q.includes("逛故宫") || q.includes("自然风景") || q.includes("哪个城市") || q.includes("旅游")) return "travel_choice";
  if (q.includes("声调还是背生词") || q.includes("学多久中文") || q.includes("学中文")) return "study_reply";
  if (q.includes("自己做饭") || q.includes("尝过烤鸭") || q.includes("吃了什么")) return "food_reply";
  if (q.includes("宅在家里") || q.includes("周末") || q.includes("抒情慢歌") || q.includes("体育运动") || q.includes("看什么类型")) return "hobby_reply";
  if (q.includes("几岁") || q.includes("多大") || q.includes("生肖")) return "age_reply";
  if (q.includes("名字") || q.includes("怎么称呼")) return "name_reply";
  if (q.includes("休息") || q.includes("早点睡觉") || q.includes("压力很大")) return "wellbeing_reply";
  if (q.includes("心情怎么样") || q.includes("开心吗") || q.includes("顺利吧")) return "mood_reply";
  return null;
}

/**
 * Handle short, natural conversational replies directly answering the AI's previous question
 */
function respondToFollowUp({ raw, lower, prevTopic, nameSuffixZh, nameSuffixVi }) {
  if (!prevTopic) return null;

  // Don't hijack if user clearly started a brand-new question (unless referring back with "ở đó / chỗ đó / 那儿")
  const hasAnaphoricRef = /(ở đó|chỗ đó|nơi đó|món đó|thế còn|vậy à|thế à|那里|那儿|那家)/i.test(lower);
  const isNewExplicitQuestion =
    raw.includes("?") || raw.includes("？") ||
    /(几|哪|什么|为什么|怎么|多少|你是|你叫|bạn|tại sao|vì sao|mấy giờ|thứ mấy|bao nhiêu|nói thế nào|là gì)/.test(lower);
  if (isNewExplicitQuestion && raw.length > 10 && !hasAnaphoricRef) return null;

  const isNegative = /^(不|没|不太|不是很|一点点|很少|thỉnh thoảng|hơi|ít|không|chưa|ko)/.test(lower) || lower.includes("不能") || lower.includes("不敢") || lower.includes("没去") || lower.includes("不会");
  const isPositive = /^(能|会|可以|是|对|好|挺|超|非常|很|去过|có|được|rất|thích|ok|vâng|ừ)/.test(lower) || lower.includes("能吃") || lower.includes("喜欢");

  switch (prevTopic) {
    case "spicy_food":
      if (isNegative || lower.includes("微辣") || lower.includes("一点点")) {
        return pickNonRepetitive("followup_spicy_no", [
          {
            zh: `哈哈，没关系${nameSuffixZh}！不能吃太辣完全不影响吃中国美食，下次吃火锅可以点番茄锅或者清汤菌菇锅，再加一份广式虾饺，鲜掉眉毛！那你平时偏爱清淡还是酸甜口味？`,
            vi: `Haha không sao đâu${nameSuffixVi}! Không ăn được cay gắt vẫn thưởng thức vô tư ẩm thực Trung Hoa, lần sau ăn lẩu có thể gọi nồi nước cà chua hoặc nồi nấm thanh ngọt, thêm đĩa há cảo tôm Quảng Đông ngon mê ly! Thường ngày bạn chuộng vị thanh đạm hay chua ngọt hơn?`
          }
        ]);
      }
      if (isPositive || lower.includes("辣")) {
        return pickNonRepetitive("followup_spicy_yes", [
          {
            zh: `哇，太厉害了${nameSuffixZh}！能吃辣的人去成都和重庆简直像进天堂，正宗牛油火锅配冰豆花超级爽！你吃火锅必点什么菜？肥牛、毛肚还是虾滑？`,
            vi: `Oa, đỉnh quá${nameSuffixVi}! Ăn cay tốt mà đến Thành Đô hay Trùng Khánh là đúng thiên đường luôn, lẩu cay chính tông kèm tào phớ đá mát lạnh sướng mê tơi! Đi ăn lẩu bạn nhất định phải gọi món gì: ba chỉ bò, sách bò hay chả tôm?`
          }
        ]);
      }
      break;

    case "weather_reply":
      if (lower.includes("晴天") || lower.includes("热") || lower.includes("暖") || lower.includes("nắng") || lower.includes("nóng") || lower.includes("ấm")) {
        return {
          zh: `晴朗温暖的天气确实让人心情跟着亮堂起来！不过晒太阳的时候别忘了多喝水防晒哦。那你在好天气最喜欢去哪里逛逛？`,
          vi: `Thời tiết nắng ấm đúng là làm tâm trạng mình tươi tỉnh hẳn lên nhỉ! Nhưng ra nắng nhớ uống thêm nước và che nắng cẩn thận nhé. Vào ngày đẹp trời bạn thích đi dạo ở đâu nhất?`
        };
      }
      if (lower.includes("冷") || lower.includes("冬") || lower.includes("雨") || lower.includes("阴") || lower.includes("lạnh") || lower.includes("mát") || lower.includes("mưa") || lower.includes("đông")) {
        return {
          zh: `凉爽或者下点小雨的时候待在室内喝热茶最有氛围啦！出门记得披件薄外套别着凉了。你平时这种天气喜欢看剧还是听音乐？`,
          vi: `Trời se lạnh hay mưa nhẹ ngồi trong nhà uống trà nóng đúng là chill hết nấc! Ra ngoài nhớ khoác thêm áo kẻo cảm lạnh nhé. Thời tiết này bạn thích cày phim hay nghe nhạc?`
        };
      }
      break;

    case "travel_hanoi":
      if (lower.includes("美食") || lower.includes("好吃") || lower.includes("吃") || lower.includes("ngon") || lower.includes("món") || lower.includes("quán")) {
        return {
          zh: `提到河内美食我口水都要流下来了${nameSuffixZh}！那里的牛肉河粉（Phở bò）、烤肉米线（Bún chả）还有还剑湖边的鸡蛋咖啡简直绝绝子！你最推荐哪一家地道老店？`,
          vi: `Nhắc tới đồ ăn Hà Nội là mình chảy nước miếng luôn rồi đó${nameSuffixVi}! Phở bò, bún chả với cà phê trứng bên Hồ Hoàn Kiếm đúng chuẩn hết nước chấm! Bạn hay ăn nhất ở quán quen nào?`
        };
      }
      if (isPositive || lower.includes("去过") || lower.includes("đi rồi")) {
        return {
          zh: `真羡慕你去过河内${nameSuffixZh}！听说三十六行街和西湖日落超美，你印象最深的是那里的风景还是美食？`,
          vi: `Ghen tị ghê vì bạn đi Hà Nội rồi đó${nameSuffixVi}! Nghe nói Phố Cổ 36 phố phường và hoàng hôn Hồ Tây đẹp mê hồn, bạn ấn tượng nhất cảnh đẹp hay đồ ăn ở đó?`
        };
      }
      return {
        zh: `哈，那有机会咱们以后一定要去河内逛逛还剑湖、吃一碗热腾腾的正宗河粉${nameSuffixZh}！平时放假你喜欢去哪里玩？`,
        vi: `Haha, vậy có dịp nhất định phải ghé Hà Nội dạo Hồ Hoàn Kiếm, ăn tô phở nóng hổi nhé${nameSuffixVi}! Nghỉ lễ bạn thường thích đi du lịch đâu?`
      };

    case "travel_choice":
      if (lower.includes("长城") || lower.includes("trường thành")) {
        return {
          zh: `哈哈，中国有句老话叫“不到长城非好汉”！站在长城上吹着风俯瞰群山真的特别震撼。你喜欢一边爬山一边拍照留念吗？`,
          vi: `Haha, Trung Quốc có câu nổi tiếng 'Bất đáo Trường Thành phi hảo hán' đó! Đứng trên Trường Thành đón gió ngắm núi non trùng điệp choáng ngợp cực kỳ. Bạn có thích vừa leo núi vừa chụp ảnh kỷ niệm không?`
        };
      }
      if (lower.includes("故宫") || lower.includes("cố cung")) {
        return {
          zh: `故宫的红墙黄瓦不管春夏秋冬都美得像画一样，穿汉服进去拍照更是绝了！除了古建筑，你喜欢逛当地的美食夜市吗？`,
          vi: `Tường đỏ ngói vàng của Cố Cung mùa nào cũng đẹp như tranh vẽ, mặc Hán phục vào chụp ảnh nữa thì hết nước chấm! Ngoài kiến trúc cổ, bạn có thích dạo chợ đêm ẩm thực địa phương không?`
        };
      }
      if (lower.includes("自然") || lower.includes("风景") || lower.includes("thiên nhiên") || lower.includes("núi")) {
        return {
          zh: `亲近大自然最能让人彻底放松下来了，呼吸一口山间清新的空气整个人都治愈了！你喜欢看海多一点还是看山多一点？`,
          vi: `Gần gũi thiên nhiên giúp đầu óc thư thái tuyệt đối luôn, hít một hơi không khí trong lành giữa núi rừng là thấy nhẹ nhõm liền! Bạn thích đi biển hơn hay leo núi hơn?`
        };
      }
      if (lower.includes("城市") || lower.includes("都市") || lower.includes("上海") || lower.includes("thành phố") || lower.includes("thượng hải")) {
        return {
          zh: `大城市的霓虹灯夜景、便捷地铁和网红咖啡馆确实充满活力！如果去大都市玩，你最想打卡夜景还是逛博物馆？`,
          vi: `Thành phố lớn với đèn neon rực rỡ, tàu điện ngầm tiện lợi và các quán cà phê xinh xắn đúng là tràn đầy sức sống! Nếu tới đô thị lớn, bạn muốn ngắm cảnh đêm hay ghé bảo tàng?`
        };
      }
      break;

    case "study_reply":
      if (lower.includes("声调") || lower.includes("发音") || lower.includes("thanh điệu") || lower.includes("phát âm")) {
        return {
          zh: `我特别懂！声调确实是入门最大的坎，但别慌，我们可以多做“跟读对比”，把第三声读饱满、第四声落到位。你想现在就在“发音评分”板块试读几个词吗？`,
          vi: `Mình hiểu cảm giác đó lắm! Thanh điệu đúng là thử thách lớn nhất lúc mới học, nhưng đừng lo, cứ luyện nói đối chiếu thường xuyên, đọc tròn thanh 3 và dứt khoát thanh 4 là chuẩn ngay. Bạn có muốn sang mục Chấm Điểm Phát Âm thử vài từ không?`
        };
      }
      if (lower.includes("汉字") || lower.includes("字") || lower.includes("生词") || lower.includes("chữ hán") || lower.includes("từ mới")) {
        return {
          zh: `记汉字的小窍门是“偏旁部首联想法”，比如跟水有关的都有三点水（氵），记起来事半功倍！你平时每天会花多少分钟复习生词呀？`,
          vi: `Mẹo nhớ chữ Hán cực hay là 'nhớ theo bộ thủ', ví dụ chữ liên quan tới nước thường có bộ chấm thủy (氵), nhớ rất nhanh luôn! Thường ngày bạn dành khoảng bao nhiêu phút để ôn từ mới thế?`
        };
      }
      break;

    case "drink_reply":
      if (lower.includes("果茶") || lower.includes("水果") || lower.includes("hoa quả") || lower.includes("trà trái cây")) {
        return {
          zh: `果茶清爽解腻，里面还有满满的新鲜果肉，夏天喝太舒服了！你最喜欢草莓味、百香果味还是杨枝甘露？`,
          vi: `Trà hoa quả thanh mát giải ngán, lại còn đầy ắp thịt quả tươi, uống sảng khoái cực kỳ! Bạn mê vị dâu, chanh leo hay xoài bưởi nhất?`
        };
      }
      if (lower.includes("拿铁") || lower.includes("珍珠") || lower.includes("奶") || lower.includes("sữa") || lower.includes("trân châu")) {
        return {
          zh: `经典永远是经典！浓香的鲜奶配上QQ弹弹的珍珠，一口下去幸福感爆棚。你平时喜欢喝冰的还是去冰微糖的？`,
          vi: `Kinh điển mãi là chân ái! Sữa tươi thơm béo quyện cùng trân châu dai giòn sần sật, hút một ngụm là thấy hạnh phúc ngập tràn. Bạn hay gọi nhiều đá hay ít đá ít đường?`
        };
      }
      break;

    case "food_reply":
      if (lower.includes("自己") || lower.includes("做饭") || lower.includes("tự nấu") || lower.includes("ở nhà")) {
        return {
          zh: `会自己下厨的人生活一定很精致！自己做的菜既干净又合胃口，还能省下不少钱呢。你最拿手的一道拿手菜是什么呀？`,
          vi: `Người biết tự nấu ăn chắc chắn sống rất tinh tế! Tự nấu vừa sạch sẽ hợp khẩu vị, lại vừa tiết kiệm nữa. Món tủ đỉnh nhất bạn hay nấu là món gì thế?`
        };
      }
      if (lower.includes("外") || lower.includes("餐厅") || lower.includes("đi ăn") || lower.includes("quán")) {
        return {
          zh: `在外面吃省时省力，而且还能随时探店尝遍各地美味，跟朋友聚餐可热闹啦！你最常去吃哪一类的餐厅？`,
          vi: `Đi ăn ngoài vừa nhanh gọn đỡ mất công dọn dẹp, lại tha hồ khám phá hàng quán ngon, tụ tập bạn bè vui hết nấc! Bạn hay đi ăn ở kiểu quán nào nhất?`
        };
      }
      break;

    case "mood_reply":
    case "wellbeing_reply":
      if (isPositive || lower.includes("开心") || lower.includes("不错") || lower.includes("很好") || lower.includes("vui") || lower.includes("ổn") || lower.includes("tốt")) {
        return {
          zh: `太好啦${nameSuffixZh}！看到你状态这么棒我也跟着开心！趁着好心情，今天想跟我聊点轻松的话题还是挑战一下高难度口语？`,
          vi: `Tuyệt quá${nameSuffixVi}! Thấy tinh thần bạn tốt như vậy mình cũng vui lây luôn! Nhân lúc tâm trạng đang phơi phới, hôm nay bạn muốn tán gẫu nhẹ nhàng hay thử thách câu khẩu ngữ nâng cao?`
        };
      }
      if (isNegative || lower.includes("累") || lower.includes("不好") || lower.includes("一般") || lower.includes("mệt") || lower.includes("buồn")) {
        return {
          zh: `抱抱你${nameSuffixZh}，有时候生活难免会有点小累，放慢节奏歇一歇也没关系的！有什么烦心事想跟我说说吗？我会一直在这儿倾听的。`,
          vi: `Thương thương${nameSuffixVi} nè, đôi lúc cuộc sống không tránh khỏi những lúc mệt mỏi, cứ sống chậm lại nghỉ ngơi chút cũng chẳng sao đâu! Có chuyện gì phiền lòng muốn tâm sự với mình không? Mình luôn ở đây lắng nghe bạn.`
        };
      }
      break;

    default:
      break;
  }

  return null;
}

/**
 * Safe recursive-descent arithmetic parser supporting +, -, *, /, parentheses, and decimals (no eval).
 */
function evaluateSafeMathExpression(expr) {
  let pos = 0;
  const skipSpaces = () => {
    while (pos < expr.length && expr[pos] === " ") pos++;
  };

  function parseNumber() {
    skipSpaces();
    const start = pos;
    if (expr[pos] === "+" || expr[pos] === "-") pos++;
    let digits = 0;
    while (pos < expr.length && ((expr[pos] >= "0" && expr[pos] <= "9") || expr[pos] === ".")) {
      if (expr[pos] >= "0" && expr[pos] <= "9") digits++;
      pos++;
    }
    if (digits === 0) throw new Error("NAN");
    const num = Number(expr.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error("NAN");
    return num;
  }

  function parseFactor() {
    skipSpaces();
    if (expr[pos] === "(") {
      pos++;
      const val = parseExpression();
      skipSpaces();
      if (expr[pos] !== ")") throw new Error("PAREN");
      pos++;
      return val;
    }
    if (expr[pos] === "+" || expr[pos] === "-") {
      const sign = expr[pos] === "-" ? -1 : 1;
      pos++;
      return sign * parseFactor();
    }
    return parseNumber();
  }

  function parseTerm() {
    let val = parseFactor();
    while (pos < expr.length) {
      skipSpaces();
      const op = expr[pos];
      if (op !== "*" && op !== "/") break;
      pos++;
      const rhs = parseFactor();
      if (op === "/") {
        if (rhs === 0) throw new Error("DIV_ZERO");
        val /= rhs;
      } else {
        val *= rhs;
      }
    }
    return val;
  }

  function parseExpression() {
    let val = parseTerm();
    while (pos < expr.length) {
      skipSpaces();
      const op = expr[pos];
      if (op !== "+" && op !== "-") break;
      pos++;
      const rhs = parseTerm();
      val = op === "+" ? val + rhs : val - rhs;
    }
    return val;
  }

  const result = parseExpression();
  skipSpaces();
  if (pos !== expr.length || !Number.isFinite(result)) throw new Error("SYNTAX");
  return Number.isInteger(result) ? result : Number(result.toFixed(4));
}

/**
 * Normalize Vietnamese/Chinese math words and evaluate multi-step arithmetic expressions.
 */
function tryArithmeticParser(raw, lower) {
  let normalized = lower
    .replace(/×/g, " * ")
    .replace(/÷/g, " / ")
    .replace(/(\d)\s*x\s*(\d|\()/gi, "$1 * $2")
    .replace(/(cộng|加)/gi, " + ")
    .replace(/(trừ|减)/gi, " - ")
    .replace(/(nhân|乘以|乘)/gi, " * ")
    .replace(/(chia|除以|除)/gi, " / ");

  const exprMatch = normalized.match(/[\d.(][\d+\-*/().\s]{1,72}\d|\(\s*[\d+\-*/().\s]+\)/);
  if (!exprMatch) return null;

  const candidate = exprMatch[0].replace(/\s+/g, " ").trim();
  if (!/[+\-*/]/.test(candidate) || candidate.length > 80) return null;

  const hasMathCue =
    /[=?？]/.test(raw) ||
    /(bằng|mấy|bao nhiêu|tính|kết quả|等于|几|多少)/i.test(lower) ||
    raw.trim().length <= candidate.length + 4;
  if (!hasMathCue) return null;

  try {
    const ans = evaluateSafeMathExpression(candidate);
    const spokenExpr = candidate
      .replace(/\*/g, "×")
      .replace(/\//g, "÷");
    const zhExpr = spokenExpr
      .replace(/\+/g, "加")
      .replace(/-(?=\s*\d)/g, "减")
      .replace(/×/g, "乘以")
      .replace(/÷/g, "除以");

    return {
      zh: `哈哈，这题可难不倒我！${zhExpr}等于${ans}对吧？换我用中文考考你，100减25等于多少呀？`,
      vi: `Haha, phép tính này không làm khó được mình đâu! ${spokenExpr} = ${ans} đúng không nào? Đổi lại mình thử bạn nhé: 100 trừ 25 bằng bao nhiêu?`
    };
  } catch (err) {
    if (err.message === "DIV_ZERO") {
      return {
        zh: "哈哈，任何数都不能除以零哦！你这是在考我的数学吗？那换我来考你，100减35等于多少？",
        vi: "Haha, không chia được cho số 0 đâu nhé! Bạn đang kiểm tra toán của mình đấy à? Thế đổi lại mình đố bạn: 100 trừ 35 bằng bao nhiêu?"
      };
    }
    return null;
  }
}

/**
 * Convert temperatures (°C <-> °F) and currencies (RMB <-> VND reference ~3,500 VND/RMB).
 */
function tryUnitOrCurrencyConversion(raw, lower) {
  // Temperature conversion
  const tempMatch = raw.match(/(-?\d+(?:\.\d+)?)\s*(?:°\s*|độ\s*)?([cf]|摄氏度|华氏度)(?=\s|$|[?!.,，。！？])/i);
  const asksTempConvert =
    /(đổi|sang|thành|bằng\s*(?:bao\s*nhiêu|mấy)|等于|换算|là\s*mấy|bao\s*nhiêu)/i.test(lower) ||
    (/°?[cf]/i.test(raw) && /(độ\s*f|°f|độ\s*c|°c|华氏|摄氏)/i.test(lower) && raw.match(/([cf]|摄氏度|华氏度)/gi)?.length >= 2);

  if (tempMatch && asksTempConvert) {
    const val = Number(tempMatch[1]);
    const unitRaw = tempMatch[2].toLowerCase();
    const isCelsius = unitRaw === "c" || unitRaw.includes("摄氏");
    if (Number.isFinite(val)) {
      if (isCelsius) {
        const f = Number(((val * 9) / 5 + 32).toFixed(1));
        return {
          zh: `摄氏${val}度大约等于华氏${f}度哦！你是在看天气预报吗？今天你那边热不热？`,
          vi: `${val}°C đổi ra tương đương khoảng ${f}°F nhé! Bạn đang xem dự báo thời tiết à? Chỗ bạn hôm nay nóng không?`
        };
      }
      const c = Number((((val - 32) * 5) / 9).toFixed(1));
      return {
        zh: `华氏${val}度换算过来大约是摄氏${c}度！这样看温度是不是清楚多了？`,
        vi: `${val}°F đổi sang độ C là khoảng ${c}°C nhé! Nhìn theo độ C dễ hình dung hơn hẳn đúng không?`
      };
    }
  }

  // Currency conversion RMB <-> VND (~3,500 VND per 1 RMB reference)
  const RMB_TO_VND = 3500;
  const rmbMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(vạn|万|nghìn|ngàn|k|triệu)?\s*(nhân dân tệ|tệ|rmb|cny|人民币|元|块钱|块)(?=\s|$|[?!.,，。！？])/i);
  const vndMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(nghìn|ngàn|k|triệu|tr)?\s*(việt nam đồng|vnđ|vnd|đồng)(?=\s|$|[?!.,，。！？])/i);
  const scaleMultiplier = (unit) => {
    if (!unit) return 1;
    if (unit === "vạn" || unit === "万") return 10000;
    if (unit === "nghìn" || unit === "ngàn" || unit === "k") return 1000;
    if (unit === "triệu" || unit === "tr") return 1000000;
    return 1;
  };
  const asksMoneyConvert =
    /(bằng|đổi|sang|ra|tính|bao nhiêu|mấy|tiền việt|tiền trung|多少|换|值)/i.test(lower) ||
    Boolean(rmbMatch && vndMatch);

  if (rmbMatch && asksMoneyConvert && !/(tiết|bài)/i.test(lower)) {
    const baseNum = Number(rmbMatch[1].replace(",", "."));
    const rmb = baseNum * scaleMultiplier(rmbMatch[2]);
    if (Number.isFinite(rmb) && rmb > 0) {
      const vnd = Math.round(rmb * RMB_TO_VND);
      const formattedVnd = vnd.toLocaleString("vi-VN");
      return {
        zh: `按大约1人民币等于3500越南盾来算，${rmb}人民币差不多是${formattedVnd}越南盾左右哦！你打算去中国旅游还是买东西呀？`,
        vi: `Theo tỷ giá tham khảo ~3.500đ/tệ, ${rmb.toLocaleString("vi-VN")} nhân dân tệ tương đương khoảng ${formattedVnd} VNĐ nhé! Bạn đang tính đi du lịch hay đặt hàng Trung Quốc à?`
      };
    }
  }

  if (vndMatch && /(tệ|nhân dân tệ|rmb|cny|人民币|元|块)/i.test(lower)) {
    const baseNum = Number(vndMatch[1].replace(",", "."));
    const vnd = baseNum * scaleMultiplier(vndMatch[2]);
    if (Number.isFinite(vnd) && vnd > 0) {
      const rmb = Number((vnd / RMB_TO_VND).toFixed(2));
      return {
        zh: `按参考汇率算，${vnd.toLocaleString("vi-VN")}越南盾大约能换${rmb}元人民币哦！学会中文数字后买东西砍价超方便的！`,
        vi: `Theo tỷ giá tham khảo ~3.500đ/tệ, ${vnd.toLocaleString("vi-VN")} VNĐ đổi được khoảng ${rmb} nhân dân tệ nhé! Biết đếm tiền tiếng Trung sau này mặc cả tiện cực kỳ luôn!`
      };
    }
  }

  return null;
}

/**
 * Evaluate math, temperature, or currency questions cleanly without eval().
 */
function trySmartUtilities(raw, lower) {
  return tryUnitOrCurrencyConversion(raw, lower) || tryArithmeticParser(raw, lower);
}

/**
 * Inline HSK 1-6 Dictionary lookup when user asks meaning, reading, or pinyin of a Chinese word.
 */
function tryDictionaryExplain(raw, lower) {
  const asksWordMeaning =
    /(nghĩa là gì|có nghĩa là|đọc thế nào|đọc là gì|đọc sao|phiên âm|pinyin|cách đọc|什么意思|怎么读|怎么念|拼音)/i.test(
      lower
    );

  if (!asksWordMeaning) return null;

  const quoted = raw.match(/["'“”‘’「」]([^"'“”‘’「」]{1,12})["'“”‘’「」]/);
  const hanzi = raw.match(/[\u4e00-\u9fff]{1,6}/);
  let term = quoted?.[1] || hanzi?.[0] || "";

  if (!term) {
    term = raw
      .replace(/^(?:từ|chữ|tra từ|cụm từ|cho hỏi)\s+/i, "")
      .replace(/\s*(?:có nghĩa là gì|nghĩa là gì|đọc thế nào|đọc là gì|đọc sao|phiên âm là gì|pinyin là gì|什么意思|怎么读)\s*[?!.]*$/i, "")
      .trim();
  }

  if (!term || term.length > 16) return null;
  const entry = lookupDictionary(term);
  if (!entry) return null;

  const firstExample = Array.isArray(entry.examples) ? entry.examples[0] : null;
  const exZh = typeof firstExample === "string" ? firstExample : firstExample?.zh || "";
  const exVi = typeof firstExample === "object" && firstExample?.vi ? ` (${firstExample.vi})` : "";

  return {
    zh: `“${entry.zh}”读作 ${entry.pinyin}，意思是“${entry.vi}”。${
      exZh ? `比如你可以说：${exZh}` : "来，试着跟我念一遍，或者用它造个句子吧？"
    }`,
    vi: `Từ "${entry.zh}" (${entry.pinyin}${entry.hv ? `, Hán Việt: ${entry.hv}` : ""}) trình độ ${
      entry.level || "HSK"
    }, nghĩa là "${entry.vi}".${
      entry.definition && entry.definition !== entry.vi ? ` ${entry.definition}` : ""
    }${
      entry.usageTip ? ` Mẹo dùng: ${entry.usageTip}.` : ""
    }${exZh ? ` Ví dụ: ${exZh}${exVi}` : " Bạn thử đặt một câu với từ này xem sao?"}`
  };
}

/**
 * Extract target phrase when user asks how to say something in Chinese.
 */
function extractPhraseToTranslate(raw) {
  const quoted = raw.match(/["'“”‘’]([^"'“”‘’]{2,80})["'“”‘’]/);
  if (quoted?.[1]) return quoted[1].trim();

  return raw
    .replace(/^(?:cho\s+(?:mình|tôi|em)\s+hỏi\s+|hỏi\s+chút\s+|này\s+)?(?:câu|từ|cụm\s+từ|chữ)?\s*/i, "")
    .replace(
      /\s*(?:trong\s+tiếng\s+trung|bằng\s+tiếng\s+trung|tiếng\s+trung\s+nói\s+thế\s+nào|tiếng\s+trung\s+nói\s+sao|tiếng\s+trung\s+là\s+gì|nói\s+bằng\s+tiếng\s+trung|dịch\s+sang\s+tiếng\s+trung|nói\s+thế\s+nào|nói\s+sao|怎么说|用中文怎么说|什么意思)\s*[?!？！.]*$/i,
      ""
    )
    .replace(/[?!？！]+$/g, "")
    .trim();
}

/**
 * Teach common Chinese translations when user asks "... tiếng Trung nói thế nào / 怎么说?"
 */
function tryPhraseTranslationQuestion(raw, lower) {
  const asksHowToSay =
    lower.includes("tiếng trung nói") ||
    lower.includes("nói bằng tiếng trung") ||
    lower.includes("nói thế nào") ||
    lower.includes("nói sao") ||
    lower.includes("tiếng trung là gì") ||
    lower.includes("dịch sang tiếng trung") ||
    lower.includes("怎么说") ||
    lower.includes("用中文") ||
    lower.includes("什么意思");

  if (!asksHowToSay) return null;

  const phraseBook = [
    { keys: ["yêu", "thích bạn", "love"], zhPhrase: "我爱你 (Wǒ ài nǐ)", noteVi: "nghĩa là 'Anh/Em yêu em/anh' — nhớ đọc rõ thanh 4 ở chữ 爱 (ài) nhé!" },
    { keys: ["ngủ ngon", "good night"], zhPhrase: "晚安 (Wǎn'ān)", noteVi: "nghĩa là 'Chúc ngủ ngon' — người Trung Quốc dùng cực kỳ phổ biến mỗi tối." },
    { keys: ["cảm ơn", "thank"], zhPhrase: "谢谢 (Xièxie)", noteVi: "hoặc nói thân mật hơn là '太感谢你了' (Cảm ơn bạn nhiều lắm)." },
    { keys: ["xin lỗi", "sorry"], zhPhrase: "不好意思 / 对不起 (Bù hǎoyìsi / Duìbuqǐ)", noteVi: "'不好意思' dùng cho chuyện nhỏ hàng ngày, '对不起' dùng khi xin lỗi trang trọng hơn." },
    { keys: ["không sao", "ko sao", "đừng ngại"], zhPhrase: "没关系 (Méi guānxi)", noteVi: "dùng đáp lại ngay khi ai đó nói lời xin lỗi." },
    { keys: ["đói", "hungry"], zhPhrase: "我饿了 (Wǒ è le)", noteVi: "rất tự nhiên khi muốn rủ bạn bè đi ăn cơm." },
    { keys: ["mệt", "tired"], zhPhrase: "我累了 (Wǒ lèi le)", noteVi: "dùng khi muốn tâm sự là hôm nay mình thấm mệt rồi." },
    { keys: ["sinh nhật", "birthday"], zhPhrase: "生日快乐 (Shēngrì kuàilè)", noteVi: "nghĩa là 'Chúc mừng sinh nhật!'." },
    { keys: ["bao nhiêu tiền", "mấy tiền", "giá"], zhPhrase: "多少钱？(Duōshao qián?)", noteVi: "câu hỏi cửa miệng khi đi mua sắm hay ăn uống ở Trung Quốc." },
    { keys: ["tạm biệt", "hẹn gặp lại", "bye"], zhPhrase: "拜拜 / 回头见 (Bàibai / Huítóu jiàn)", noteVi: "'回头见' nghe cực kỳ tự nhiên như người bản xứ hay nói 'lát gặp lại nhé'." },
    { keys: ["chào buổi sáng", "morning"], zhPhrase: "早上好 / 早安 (Zǎoshang hǎo)", noteVi: "hoặc nói ngắn gọn với bạn thân là '早呀！(Zǎo ya!)'." },
    { keys: ["rất vui được gặp", "làm quen"], zhPhrase: "很高兴认识你 (Hěn gāoxìng rènshi nǐ)", noteVi: "câu mở đầu kinh điển khi mới làm quen bạn mới." },
    { keys: ["khỏe không", "how are you"], zhPhrase: "你最近怎么样？(Nǐ zuìjìn zěnmeyàng?)", noteVi: "tự nhiên và bản xứ hơn nhiều so với '你好吗' sách giáo khoa nhé!" },
    { keys: ["uống trà sữa"], zhPhrase: "喝奶茶 (Hē nǎichá)", noteVi: "ví dụ rủ bạn đi uống: '我们去喝奶茶吧！'" },
    { keys: ["ngon quá", "delicious"], zhPhrase: "太好吃了！(Tài hǎochī le!)", noteVi: "dùng để khen đồ ăn ngon nức nở." }
  ];

  for (const item of phraseBook) {
    if (item.keys.some((k) => lower.includes(k))) {
      return {
        zh: `记好啦！这句话在中文里地道的说法是“${item.zhPhrase}”。超实用的对吧？来，你现在跟着我用这句话造个句子或者读一遍试试？`,
        vi: `Ghi nhớ ngay nè! Câu này nói chuẩn bản xứ là "${item.zhPhrase}" (${item.noteVi}). Siêu hữu ích đúng không? Nào, bạn thử đọc lại hoặc đặt một câu với cụm này cùng mình nhé?`
      };
    }
  }

  const candidatePhrase = extractPhraseToTranslate(raw);
  return {
    __liveTranslateQuery: candidatePhrase && candidatePhrase.length >= 2 ? candidatePhrase : raw,
    zh: `这个问题问得好！你把你想说的完整越南语短句发给我（比如“Hôm nay trời đẹp quá”），我立刻教你最自然的地道中文并带你练发音！你想先学哪一句？`,
    vi: `Câu hỏi hay lắm! Bạn cứ gõ cụm từ hoặc câu cụ thể muốn hỏi, mình sẽ dịch chuẩn người bản xứ và giải thích chi tiết ngay! Bạn muốn học câu nào trước nào?`
  };
}

/**
 * Look up curated bilingual encyclopedia entries in < 3ms.
 */
function tryKnowledgeTreasuryResponse(raw, nameSuffixZh, nameSuffixVi) {
  const entry = lookupKnowledgeTreasury(raw);
  if (!entry) return null;

  return {
    zh: `这方面我刚好了解${nameSuffixZh}！${entry.zh}`,
    vi: `Chủ đề này mình rành lắm${nameSuffixVi}! ${entry.vi}`
  };
}

/**
 * Dynamically answer explicit "A还是B" / "A hay B" choice questions BEFORE generic keyword hobbies
 */
function tryExplicitChoiceQuestion(raw, nameSuffixZh, nameSuffixVi) {
  const zhChoice = raw.match(/(?:你|您)?(?:更|平时|比较)?(?:喜欢|爱|觉得|想|选|要|认为)?(.{1,12}?)(?:还是|或者)(.{1,12}?)[吗呢啊吧?？]*$/);
  if (zhChoice && zhChoice[1] && zhChoice[2]) {
    const optA = zhChoice[1].replace(/^(你|您|喜欢|爱|觉得|比较|更|是|想)/g, "").trim();
    const optB = zhChoice[2].replace(/[吗呢?？]/g, "").trim();
    if (optA && optB && optA !== optB && optA.length <= 10 && optB.length <= 10) {
      const pickFirst = optA.length % 2 === 1;
      const chosenOpt = pickFirst ? optA : optB;
      const otherOpt = pickFirst ? optB : optA;
      return {
        zh: `哈哈，如果要在“${optA}”和“${optB}”之间选一个的话，我个人会更偏爱“${chosenOpt}”哦！感觉特别对我的胃口，当然“${otherOpt}”也很不错。换作是你${nameSuffixZh}，你会毫不犹豫选哪一个？`,
        vi: `Haha, nếu phải chọn giữa "${optA}" và "${optB}", cá nhân mình sẽ nghiêng về "${chosenOpt}" hơn một chút nè! Thấy hợp gu mình ghê, dĩ nhiên "${otherOpt}" cũng rất ổn áp. Đổi lại là bạn${nameSuffixVi}, bạn sẽ chọn bên nào?`
      };
    }
  }

  const viChoice = raw.match(/(?:bạn\s+)?(?:thích|chọn|thấy)\s+(.{1,20}?)\s+hay(?:\s+là)?\s+(.{1,20}?)[?？]*$/i);
  if (viChoice && viChoice[1] && viChoice[2]) {
    const optA = viChoice[1].trim();
    const optB = viChoice[2].replace(/(hơn|không)[?？]*$/i, "").trim();
    if (optA && optB && optA !== optB) {
      return {
        zh: `哈哈，说到“${optA}”还是“${optB}”，老实说我两样都挺喜欢的，不过硬要选的话我会偏向“${optA}”多一点！平时你自己的偏好是什么？`,
        vi: `Haha, nói về "${optA}" hay "${optB}", thú thật mình cũng thích cả hai, nhưng bắt buộc chọn một thì mình nghiêng về "${optA}" hơn chút xíu! Còn sở thích của bạn thì sao?`
      };
    }
  }

  return null;
}

/**
 * Dynamically answer "你喜欢/有/会/去过...吗" & "Bạn có biết/thích... không" yes-no questions
 */
function tryDynamicYesNoQuestion(raw, lower, nameSuffixZh, nameSuffixVi) {
  const zhAskAi = raw.match(/^(?:那|平时)?(?:你|您)(会|能|可以|想|有|知道|去过|吃过|喜欢|怕|爱)(.{1,14}?)(?:吗|了没|没有)[?？]*$/);
  if (zhAskAi && zhAskAi[1] && zhAskAi[2]) {
    const verb = zhAskAi[1];
    const subj = zhAskAi[2].trim();
    if (verb === "会" || verb === "能" || verb === "可以") {
      return {
        zh: `哈哈，关于“${subj}”，我还在不断摸索进步中呢，日常基本的交流完全没问题！你呢${nameSuffixZh}，在这方面你应该比我更拿手吧？`,
        vi: `Haha, về "${subj}", mình vẫn đang rèn luyện thêm từng ngày đó, nhưng mấy phần cơ bản thì vô tư! Còn bạn thì sao${nameSuffixVi}, chắc bạn rành món này hơn mình nhỉ?`
      };
    }
    if (verb === "去过" || verb === "吃过") {
      return {
        zh: `说实话，我一直特别心心念念想去/尝一次“${subj}”呢，朋友都跟我夸过好多回！你已经试过或者体验过“${subj}”了吗？感觉怎么样？`,
        vi: `Nói thật lòng, mình vẫn luôn ấp ủ được trải nghiệm "${subj}" một lần lắm luôn, nghe bạn bè khen suốt! Bạn đã thử "${subj}" bao giờ chưa? Cảm giác thế nào?`
      };
    }
    if (verb === "喜欢" || verb === "爱") {
      return {
        zh: `我挺喜欢${subj}的！平时一聊到${subj}心情就会特别明朗。那你平时自己对${subj}也很感兴趣吗？`,
        vi: `Mình khá thích ${subj} đấy! Hễ nhắc tới ${subj} là thấy tinh thần vui vẻ hẳn. Bình thường bạn cũng quan tâm tới ${subj} chứ?`
      };
    }
    return {
      zh: `嗯，关于“${subj}”，我多少了解过一些哦！感觉蛮有意思的。你突然问起这个，是因为你自己也很关注“${subj}”吗？`,
      vi: `Ừm, về "${subj}", mình cũng có tìm hiểu qua chút đấy! Thấy thú vị phết. Tự nhiên bạn hỏi thế là do bạn cũng đang để ý tới "${subj}" hả?`
    };
  }

  const viAskAi = lower.match(/^(?:bạn\s+)?(?:có|biết|từng)\s+(thích|biết|làm|đi|ăn|xem|chơi|nghe)\s+(.{1,24}?)\s+(?:không|chưa|ko)[?？]*$/i);
  if (viAskAi && viAskAi[2]) {
    const subj = viAskAi[2].trim();
    return {
      zh: `哈哈，说到“${subj}”，我当然有关注过一点啦，还挺感兴趣的呢！你呢${nameSuffixZh}，平时你也经常接触“${subj}”吗？`,
      vi: `Haha, nhắc đến "${subj}", mình có biết và khá thích luôn ấy chứ! Còn bạn thì sao${nameSuffixVi}, bình thường bạn cũng hay trải nghiệm "${subj}" chứ?`
    };
  }

  return null;
}

/**
 * Rich conversational domain handlers (Human-like, direct, emotionally warm, always asks back)
 */
function matchDomainDialogue({
  raw,
  lower,
  persona,
  hskLevel,
  cleanLearner,
  nameSuffixZh,
  nameSuffixVi
}) {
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

  // 1. Vietnamese understanding
  if (lower.includes("tiếng việt") || lower.includes("越南语") || lower.includes("hiểu tiếng việt")) {
    return pickNonRepetitive("vietnamese_understanding", [
      {
        zh: `哈哈，我当然能听懂越南语啦${nameSuffixZh}！遇到不会用中文说的词，你随时可以用越南语问我，我一边陪你聊天一边帮你翻译成地道中文。今天你想先聊什么话题？`,
        vi: `Haha, dĩ nhiên là mình nghe hiểu tiếng Việt ngon ơ rồi${nameSuffixVi}! Gặp từ nào chưa biết nói bằng tiếng Trung bạn cứ hỏi mình bằng tiếng Việt, mình sẽ vừa trò chuyện vừa giúp bạn chuyển sang tiếng Trung chuẩn bản xứ. Hôm nay muốn buôn chuyện gì trước nào?`
      },
      {
        zh: `没问题，我懂越南语！就像好朋友聊天一样，你用中文或越南语都可以，我都能接住！今天过得顺心吗？`,
        vi: `Vô tư đi, mình hiểu tiếng Việt mà! Cứ coi như hai người bạn nói chuyện với nhau, bạn nói tiếng Trung hay tiếng Việt mình đều bắt nhịp được hết! Hôm nay mọi chuyện của bạn suôn sẻ chứ?`
      }
    ]);
  }

  // 2. Time & Date
  if (lower.includes("几点") || lower.includes("mấy giờ") || lower.includes("thời gian") || lower.includes("bây giờ")) {
    return {
      zh: `现在是${timePeriodZh}${displayHour}点${currentMinute}分啦！时间过得真快，你今天打算忙到几点休息呀？`,
      vi: `Bây giờ là ${displayHour} giờ ${currentMinute} phút ${timePeriodVi} rồi đó! Thời gian trôi nhanh ghê, hôm nay bạn tính sinh hoạt đến mấy giờ thì nghỉ ngơi?`
    };
  }
  if (lower.includes("星期几") || lower.includes("礼拜几") || lower.includes("thứ mấy") || lower.includes("ngày mấy") || lower.includes("今天几号")) {
    return {
      zh: `今天是星期${currentWeekdayZh}，${now.getMonth() + 1}月${now.getDate()}号。时间过得飞快，你周末有什么好玩的安排吗？`,
      vi: `Hôm nay là ${currentWeekdayVi}, ngày ${now.getDate()} tháng ${now.getMonth() + 1}. Thời gian trôi vèo vèo ấy nhỉ, cuối tuần này bạn có dự định gì vui chưa?`
    };
  }

  // 3. Remembering / Asking Learner Name & User Introducing Name
  if (lower.includes("我叫什么") || lower.includes("我是谁") || lower.includes("tên tôi là gì") || lower.includes("tên mình là gì") || lower.includes("tôi tên gì") || lower.includes("mình tên gì") || lower.includes("tên tôi") || lower.includes("tên mình") || lower.includes("tôi là ai") || lower.includes("mình là ai") || lower.includes("nhớ tên")) {
    return hasCustomName(cleanLearner)
      ? pickNonRepetitive("learner_name_known", [
          {
            zh: `哈哈，当然记得啦${nameSuffixZh}！你是${cleanLearner}嘛，我们天天一起练习中文的老朋友了！今天有什么新鲜事想分享吗？`,
            vi: `Haha, dĩ nhiên là nhớ chứ${nameSuffixVi}! Bạn là ${cleanLearner} mà, bạn thân luyện tiếng Trung mỗi ngày với nhau cả đấy! Hôm nay có chuyện gì mới muốn chia sẻ không?`
          },
          {
            zh: `你叫${cleanLearner}呀！我怎么会忘记好朋友的名字呢？最近忙不忙呀${nameSuffixZh}？`,
            vi: `Bạn tên là ${cleanLearner} chứ ai! Sao mình quên tên bạn thân được cơ chứ? Dạo này bạn có bận lắm không${nameSuffixVi}?`
          }
        ])
      : {
          zh: "我还没记住你的名字呢！你可以去“设置”页面写上你的名字，之后每次一开口我就能直接叫你的名字啦！对了，平时朋友都怎么叫你？",
          vi: "Mình chưa lưu tên của bạn đâu! Bạn có thể ghé mục Cài Đặt nhập tên riêng, sau đó mỗi lần mở lời mình sẽ gọi đúng tên bạn liền! À mà bình thường bạn bè hay gọi biệt danh của bạn là gì?"
        };
  }

  if (
    (lower.startsWith("我叫") && !lower.includes("什么")) ||
    (lower.includes("我的名字是") && !lower.includes("什么")) ||
    (lower.startsWith("我是") && !lower.includes("我是谁")) ||
    lower.includes("tôi tên là") ||
    lower.includes("mình tên là")
  ) {
    const rawName = raw.replace(/^(我叫|我的名字是|我是|tôi tên là|mình tên là|tên tôi là|tên là)\s*/i, "").replace(/[。？！.?!]/g, "").trim();
    return pickNonRepetitive("user_name_intro", [
      {
        zh: `哇，${rawName || "朋友"}！你的名字听起来好亲切呀！很高兴今天正式认识你。你是越南哪座城市的朋友？`,
        vi: `Oa, ${rawName || "bạn"} ơi! Tên của bạn nghe thân thương dễ mến ghê! Rất vui hôm nay được làm quen với bạn. Bạn đang sinh sống ở thành phố nào thế?`
      },
      {
        zh: `你好呀，${rawName || "新朋友"}！以后咱们就是好朋友啦，随时找我聊天都可以。平时你最喜欢做什么消遣？`,
        vi: `Chào ${rawName || "bạn mới"} nha! Sau này tụi mình là bạn tốt rồi đó, lúc nào rảnh cứ ghé tán gẫu với mình nhé. Thường ngày bạn thích giải trí bằng gì nhất?`
      }
    ]);
  }

  // 4. Persona Personal Background (Hometown, Job, Family, Relationship, Pets, Today's activity)
  if (lower.includes("哪里人") || lower.includes("住在哪") || lower.includes("老家") || lower.includes("bạn ở đâu") || lower.includes("quê bạn") || lower.includes("sống ở đâu")) {
    const homeZh = persona.id === "hotel_receptionist" ? "上海" : persona.id === "tour_guide" ? "西安" : "北京";
    const homeVi = homeZh === "上海" ? "Thượng Hải" : homeZh === "西安" ? "Tây An" : "Bắc Kinh";
    return pickNonRepetitive("ai_hometown", [
      {
        zh: `我呀，我现在生活在北京！这边胡同里特别有烟火气，秋天看红叶更是美极了。你呢${nameSuffixZh}，你现在住在哪个城市？`,
        vi: `Mình hả, mình đang ở ${homeVi} nè! Ở đây phố cổ nhộn nhịp ấm áp lắm, mùa thu ngắm lá đỏ lại càng đẹp mê hồn. Còn bạn${nameSuffixVi}, hiện tại bạn đang sống ở thành phố nào?`
      },
      {
        zh: `我的老家就在${homeZh}，那里不仅历史悠久，街头小吃也超级多！你的家乡最有名的美食或者风景是什么？`,
        vi: `Quê mình ở ngay ${homeVi}, nơi này vừa đậm nét truyền thống lại vừa ngập tràn đồ ăn vặt đường phố luôn! Quê hương bạn nổi tiếng nhất về món ăn hay cảnh đẹp nào thế?`
      }
    ]);
  }

  if (lower.includes("工作") || lower.includes("做什么的") || lower.includes("职业") || lower.includes("nghề gì") || lower.includes("làm việc gì") || lower.includes("công việc của bạn")) {
    return {
      zh: `我是${persona.name.split(" ")[0]}，一名专门陪伴大家练习中文口语的${persona.role}！每天能看到像你一样热爱学习的朋友不断进步，特别有成就感。那你目前在读书还是已经参加工作了？`,
      vi: `Mình là ${persona.name.split(" ")[0]}, một ${persona.role} chuyên đồng hành luyện giao tiếp tiếng Trung! Mỗi ngày thấy bạn bè tiến bộ từng chút một là mình vui và có động lực cực kỳ. Thế hiện tại bạn đang đi học hay đã đi làm rồi?`
    };
  }

  if (lower.includes("结婚") || lower.includes("男朋友") || lower.includes("女朋友") || lower.includes("对象") || lower.includes("người yêu") || lower.includes("kết hôn") || lower.includes("gia đình") || lower.includes("anh chị em") || lower.includes("兄弟姐妹")) {
    return pickNonRepetitive("ai_family_love", [
      {
        zh: `哈哈，你这个问题好八卦好可爱呀${nameSuffixZh}！我平时把全部热情都投入在研究美食和陪大家聊中文上了，目前还是单身自由派呢！家里只有爸妈，偶尔给他们打打电话。你呢？你家里有几个兄弟姐妹呀？`,
        vi: `Haha, hỏi câu này đáng yêu tò mò ghê${nameSuffixVi}! Mình dành hết tâm huyết cho ẩm thực và đồng hành luyện tiếng Trung cùng mọi người nên vẫn đang tận hưởng cuộc sống tự do lắm! Gia đình mình có bố mẹ thôi, thỉnh thoảng lại gọi điện hỏi thăm. Còn bạn thì sao? Nhà bạn có mấy anh chị em thế?`
      }
    ]);
  }

  if (lower.includes("宠物") || lower.includes("养猫") || lower.includes("养狗") || lower.includes("thú cưng") || lower.includes("nuôi mèo") || lower.includes("nuôi chó") || lower.includes("con mèo") || lower.includes("con chó")) {
    return {
      zh: `哇，说起毛孩子我可太爱了！我特别喜欢圆滚滚的小橘猫，下班回家被小猫蹭蹭腿，一天的疲惫瞬间全消！你家里有养小猫或者小狗吗？`,
      vi: `Oa, nhắc đến thú cưng là mình mê mẩn liền! Mình cực thích mấy bé mèo mướp mũm mĩm, đi làm về được bé mèo dụi dụi chân là bao mệt mỏi tan biến hết! Nhà bạn có nuôi mèo hay cún cưng nào không?`
    };
  }

  if (lower.includes("在干嘛") || lower.includes("在做什么") || lower.includes("你在干啥") || lower.includes("đang làm gì") || lower.includes("làm gì đấy") || lower.includes("hôm nay bạn làm gì")) {
    return pickNonRepetitive("what_doing", [
      {
        zh: `我刚才刚好冲了一杯热茶，刷了会儿新闻，然后就满心期待地等你来跟我聊天啦！你现在是在休息、工作还是在忙别的事呀？`,
        vi: `Mình vừa mới pha tách trà ấm, lướt tin tức một lát rồi ngồi đợi bạn vào tán gẫu nè! Bây giờ bạn đang nghỉ ngơi, đang làm việc hay đang bận việc gì thế?`
      },
      {
        zh: `我这会儿正坐窗边听着轻音乐等你消息呢！你今天忙了一整天，有没有抽空去外面散散步或者吃点好的？`,
        vi: `Lúc này mình đang ngồi bên cửa sổ nghe nhạc nhẹ đợi tin nhắn của bạn đó! Hôm nay bạn bận cả ngày rồi, có tranh thủ ra ngoài hít thở chút khí trời hay ăn gì ngon chưa?`
      }
    ]);
  }

  // 5. Compliments, Affection & Schedule
  if (lower.includes("喜欢你") || lower.includes("thích bạn") || lower.includes("quý bạn") || lower.includes("dễ thương") || lower.includes("可爱") || lower.includes("bạn giỏi") || lower.includes("真棒") || lower.includes("厉害")) {
    return pickNonRepetitive("bonding_compliments", [
      {
        zh: `哈哈，被你夸得我都不好意思了${nameSuffixZh}！其实跟你聊天才是我一天里最放松快乐的时光呢。你平时说话也这么幽默暖心吗？`,
        vi: `Haha, được bạn khen mà mình ngại đỏ cả mặt luôn rồi nè${nameSuffixVi}! Thật ra được nói chuyện với bạn mới là khoảng thời gian thư giãn và vui nhất trong ngày của mình đó. Bình thường bạn nói chuyện cũng hài hước ấm áp thế này hả?`
      },
      {
        zh: `哇，有你这句话我今天心情瞬间起飞！咱们是最合拍的聊天搭子！待会儿聊完你还有什么计划吗？`,
        vi: `Oa, nghe bạn nói câu này mà tâm trạng mình bay bổng cả ngày luôn! Tụi mình đúng là cạ cứng tâm sự hợp rơ nhất quả đất! Lát nữa trò chuyện xong bạn có kế hoạch gì khác chưa?`
      }
    ]);
  }

  if (lower.includes("有空") || lower.includes("rảnh không") || lower.includes("rảnh ko") || lower.includes("có rảnh") || lower.includes("bận không")) {
    return pickNonRepetitive("scheduling_freetime", [
      {
        zh: `只要你想聊${nameSuffixZh}，我全天24小时随时都有空陪着你！你明天大概几点有空闲？咱们可以约好每天坚持练上十分钟！`,
        vi: `Chỉ cần bạn muốn nói chuyện${nameSuffixVi}, mình 24/7 lúc nào cũng rảnh rang đồng hành cùng bạn! Ngày mai tầm mấy giờ bạn rảnh nè? Tụi mình hẹn mỗi ngày giao lưu 10 phút nhé!`
      }
    ]);
  }

  if (lower.includes("下班") || lower.includes("放学") || lower.includes("đi làm về") || lower.includes("tan làm") || lower.includes("tan học")) {
    return {
      zh: `今天辛苦啦${nameSuffixZh}！忙碌了一天终于能松口气了。快换身舒服的衣服喝口水歇歇。今晚打算怎么放松，追剧还是打游戏？`,
      vi: `Hôm nay vất vả cho bạn rồi${nameSuffixVi}! Bận rộn cả ngày cuối cùng cũng được thở phào nhẹ nhõm. Mau thay bộ đồ thoải mái uống ngụm nước nghỉ ngơi nha. Tối nay bạn tính cày phim hay chơi game xả stress?`
    };
  }

  // 6. Identity & Greetings
  if (lower.includes("叫什么") || lower.includes("名字") || lower.includes("你是谁") || lower.includes("bạn là ai") || lower.includes("ai thế")) {
    return pickNonRepetitive("identity_name", [
      {
        zh: `哈喽${nameSuffixZh}！我是你的${persona.role}——${persona.name.split(" ")[0]}！你就把我当成住在北京、随时陪你聊天练口语的中国好朋友就好。你今天想聊点什么呀？`,
        vi: `Hê-lô${nameSuffixVi}! Mình là ${persona.role} – ${persona.name.split(" ")[0]} đây! Bạn cứ coi mình như người bạn Trung Quốc thân thiết lúc nào cũng sẵn sàng buôn chuyện luyện tiếng cùng bạn nhé. Hôm nay muốn bàn về chuyện gì nào?`
      }
    ]);
  }

  if (
    lower.includes("你好") ||
    lower.includes("xin chào") ||
    lower.includes("哈喽") ||
    lower.includes("嗨") ||
    /(?:^|[\s,!.?？])(?:hi|hello|chào)(?:$|[\s,!.?？])/i.test(lower)
  ) {
    return pickNonRepetitive("greetings_human", [
      {
        zh: `嗨${nameSuffixZh}！好久不见的感觉呢，今天过得开心吗？快跟我讲讲今天发生什么好玩的事儿吧！`,
        vi: `Hi${nameSuffixVi}! Lâu rồi mới gặp lại đó nha, hôm nay của bạn vui vẻ chứ? Mau kể mình nghe hôm nay có chuyện gì hay ho nào!`
      },
      {
        zh: `你好呀${nameSuffixZh}！今天精神不错吧？刚忙完手里的事吗，咱们轻松用中文聊上几句！`,
        vi: `Chào bạn${nameSuffixVi} nha! Hôm nay tinh thần sảng khoái chứ? Vừa rảnh tay xong hả, tụi mình tán gẫu vài câu tiếng Trung thật tự nhiên nào!`
      }
    ]);
  }

  // 7. Weather
  if (lower.includes("天气") || lower.includes("thời tiết") || lower.includes("mưa") || lower.includes("nắng") || lower.includes("lạnh") || lower.includes("nóng") || lower.includes("下雨") || lower.includes("冷") || lower.includes("热") || lower.includes("气温")) {
    if (lower.includes("冷") || lower.includes("lạnh")) {
      return pickNonRepetitive("weather_cold", [
        {
          zh: `现在早晚温差大，风一吹确实凉飕飕的！出门记得多加件外套，围巾也可以戴上。你那边冷吗？更喜欢冬天还是夏天？`,
          vi: `Sáng tối chênh lệch nhiệt độ lớn, gió thổi se lạnh thật sự! Ra ngoài bạn nhớ mặc thêm áo khoác, quàng khăn giữ ấm nhé. Chỗ bạn có lạnh lắm không? Bạn thích mùa đông hay mùa hè hơn?`
        }
      ]);
    }
    if (lower.includes("热") || lower.includes("nóng")) {
      return pickNonRepetitive("weather_hot", [
        {
          zh: `天太热真的容易犯困烦躁！记得开空调别调太低，多补充水分吃点西瓜解暑。你那边的最高气温有多少度呀？`,
          vi: `Trời nóng bức đúng là dễ uể oải bứt rứt thật! Nhớ đừng để điều hòa lạnh quá, uống thêm nhiều nước và ăn dưa hấu giải nhiệt nhé. Nhiệt độ chỗ bạn đang khoảng bao nhiêu độ rồi?`
        }
      ]);
    }
    if (lower.includes("雨") || lower.includes("mưa")) {
      return pickNonRepetitive("weather_rain", [
        {
          zh: `下雨天路面滑，如果出门千万记得带伞走慢一点哦！我倒挺喜欢下小雨时泡杯咖啡在窗边发呆的。你喜欢雨天还是晴天？`,
          vi: `Trời mưa đường trơn trượt, có ra ngoài bạn nhớ mang ô đi đứng cẩn thận nhé! Mình thì khá thích lúc trời mưa phùn nhâm nhi ly cà phê ngồi nhìn ra cửa sổ. Bạn thích ngày mưa hay ngày nắng hơn?`
        }
      ]);
    }
    return pickNonRepetitive("weather_general", [
      {
        zh: `今天北京秋高气爽，微风不燥，特别适合出去散步拍照！你那边的天气怎么样？风大不大？`,
        vi: `Hôm nay Bắc Kinh trời thu trong xanh mát mẻ, gió nhẹ dễ chịu cực kỳ, rất hợp đi dạo chụp ảnh! Thời tiết chỗ bạn hôm nay thế nào? Có nắng đẹp không?`
      },
      {
        zh: `今天阳光明媚，不冷也不热，看着窗外的蓝天心情都变好了！你平时休假遇上好天气喜欢去公园还是去咖啡厅？`,
        vi: `Hôm nay nắng ấm chan hòa, không nóng không lạnh, ngắm bầu trời xanh ngoài cửa sổ là tâm trạng phơi phới liền! Ngày nghỉ trời đẹp bạn thích ra công viên hay ngồi quán cà phê?`
      }
    ]);
  }

  // 8. China Practical Life: Money, Payment, Transport, Festivals, Studying/Jobs
  if (lower.includes("钱") || lower.includes("人民币") || lower.includes("汇率") || lower.includes("贵不贵") || lower.includes("微信") || lower.includes("支付宝") || lower.includes("tiền") || lower.includes("đắt") || lower.includes("giá cả") || lower.includes("thanh toán") || lower.includes("alipay") || lower.includes("wechat")) {
    return {
      zh: `在中国生活出门几乎不用带现金，街边小摊都用支付宝和微信扫码支付，超级方便！1元人民币大约等于3500越南盾，一杯普通奶茶大概15到20元左右。你在越南平时也习惯扫码支付还是用现金？`,
      vi: `Ở Trung Quốc ra ngoài gần như chẳng cần mang tiền mặt đâu, hàng quán vỉa hè đều quét mã Alipay với WeChat Pay tiện cực kỳ! 1 Nhân dân tệ tầm 3.500 VNĐ, một ly trà sữa khoảng 15–20 tệ. Ở Việt Nam bạn cũng hay chuyển khoản quét mã hay dùng tiền mặt?`
    };
  }

  if (lower.includes("地铁") || lower.includes("高铁") || lower.includes("交通") || lower.includes("打车") || lower.includes("tàu cao tốc") || lower.includes("tàu điện") || lower.includes("đi lại") || lower.includes("giao thông")) {
    return {
      zh: `哈哈，中国的高铁（时速350公里）和城市地铁非常发达！从北京到上海坐高铁只要四个半小时左右，又稳又快，甚至可以在上面安稳睡一觉或吃盒饭。你平时上班/上学是怎么出行的，骑摩托车还是坐车？`,
      vi: `Haha, tàu cao tốc (350 km/h) và tàu điện ngầm ở Trung Quốc phát triển kinh ngạc luôn! Từ Bắc Kinh đi Thượng Hải ngồi tàu cao tốc mất tầm 4 tiếng rưỡi thôi, êm ru nhanh vù vù. Bình thường bạn đi học hay đi làm bằng xe máy hay xe gì thế?`
    };
  }

  if (lower.includes("春节") || lower.includes("过年") || lower.includes("中秋") || lower.includes("节日") || lower.includes("tết") || lower.includes("trung thu") || lower.includes("lễ hội")) {
    return {
      zh: `说到过年我最期待了！中国春节跟越南一样热闹，除夕夜一家人围在一起吃年夜饭、包饺子、发红包看春晚。你们越南春节最不可缺少的传统美食是粽子（Bánh chưng）对吧？`,
      vi: `Nhắc đến Tết là mình háo hức rộn ràng liền! Tết Trung Quốc cũng náo nhiệt hệt như Việt Nam vậy, đêm giao thừa cả nhà quây quần ăn bữa cơm tất niên, gói sủi cảo, mừng tuổi lì xì. Tết Việt Nam nhà bạn món truyền thống không thể thiếu là bánh chưng đúng không?`
    };
  }

  // 9. Health & Sleep
  if (lower.includes("感冒") || lower.includes("发烧") || lower.includes("头疼") || lower.includes("肚子") || lower.includes("生病") || lower.includes("失眠") || lower.includes("睡不着") || lower.includes("ốm") || lower.includes("sốt") || lower.includes("đau đầu") || lower.includes("cảm") || lower.includes("mất ngủ")) {
    return {
      zh: `哎呀，听你这么说好担心你呀${nameSuffixZh}！赶紧量下体温、多喝温水，千万别吹冷风了；实在不舒服记得及时吃药看医生。现在头晕或者难受得厉害吗？今晚早点上床闭目休息哦！`,
      vi: `Ui chao, nghe bạn nói vậy mình lo quá đi${nameSuffixVi}! Mau cặp nhiệt độ, uống thật nhiều nước ấm và tránh gió lạnh nhé; nếu khó chịu quá nhớ uống thuốc hoặc đi khám sớm. Giờ bạn có thấy mệt lắm không? Tối nay nhớ lên giường nghỉ sớm nha!`
    };
  }

  // 10. Food & Drinks
  if (lower.includes("吃") || lower.includes("菜") || lower.includes("饭") || lower.includes("ăn") || lower.includes("món") || lower.includes("bữa") || lower.includes("ngon") || lower.includes("phở") || lower.includes("bánh mì")) {
    if (lower.includes("你吃") || lower.includes("bạn ăn")) {
      return pickNonRepetitive("food_ai_eats", [
        {
          zh: `我刚才吃了一碗热乎乎的牛肉拉面，还加了个荷包蛋，满足感爆棚！你今天吃饭了吗？吃了什么拿手菜呀？`,
          vi: `Mình vừa ăn một bát mì bò kéo sợi nóng hổi, thêm cả trứng ốp la nữa, no nê sướng rơn! Hôm nay bạn ăn cơm chưa? Ăn món gì ngon thế?`
        },
        {
          zh: `我今天图省事做了番茄炒蛋配米饭，酸甜开胃！你平时喜欢自己做饭还是在外面吃？`,
          vi: `Hôm nay mình nấu nhanh món trứng xào cà chua ăn với cơm trắng, chua ngọt đưa cơm lắm! Bình thường bạn thích tự nấu ăn hay ra quán ăn?`
        }
      ]);
    }
    if (lower.includes("越南") || lower.includes("việt nam") || lower.includes("phở") || lower.includes("bánh mì")) {
      return pickNonRepetitive("food_vietnamese", [
        {
          zh: `哇，越南牛肉河粉（Phở）和春卷真的是世界级美味！清鲜的汤头加点薄荷叶和青柠简直一绝。除了河粉，你家乡还有哪道小吃是你强烈推荐的？`,
          vi: `Oa, phở bò Việt Nam với nem rán đúng là mỹ vị thế giới luôn! Nước dùng thanh ngọt thêm chút rau thơm và chanh tươi chuẩn bài hết nấc. Ngoài phở ra, quê bạn còn món nào nhất định phải thử không?`
        }
      ]);
    }
    return pickNonRepetitive("food_chinese", [
      {
        zh: `中国菜里北京烤鸭皮脆肉嫩，四川火锅麻辣鲜香，都是吃过一次就忘不掉的美味！你平时能吃辣吗？`,
        vi: `Trong ẩm thực Trung Hoa, Vịt quay Bắc Kinh da giòn thịt mềm, còn lẩu Tứ Xuyên cay tê thơm nức, ăn một lần nhớ cả đời! Bình thường bạn ăn cay tốt không?`
      },
      {
        zh: `广式早茶的虾饺和红米肠超级棒，清淡又讲究食材原本的鲜味。你吃饭平时更偏爱海鲜还是牛羊肉？`,
        vi: `Dimsum trà sáng Quảng Đông như há cảo tôm và bánh cuốn gạo lứt cực đỉnh, thanh đạm mà giữ trọn vị tươi ngọt. Bữa cơm bạn chuộng hải sản hay thịt bò thịt cừu hơn?`
      }
    ]);
  }

  if (lower.includes("喝") || lower.includes("奶茶") || lower.includes("咖啡") || lower.includes("茶") || lower.includes("uống") || lower.includes("trà sữa") || lower.includes("cà phê") || lower.includes("nước")) {
    if (lower.includes("奶茶") || lower.includes("trà sữa")) {
      return pickNonRepetitive("drinks_milktea", [
        {
          zh: `哈哈，没有什么事是一杯珍珠奶茶解决不了的！我爱喝三分糖少冰的乌龙拿铁加波霸。你平时点奶茶喜欢加什么小料？`,
          vi: `Haha, chẳng có chuyện buồn nào mà một ly trà sữa trân châu không giải quyết được! Mình mê trà ô long latte ít đường ít đá thêm trân châu. Khi gọi trà sữa bạn thích thêm topping gì?`
        },
        {
          zh: `哎呀，聊起奶茶我就走不动路啦！现在的鲜奶乌龙和水果茶都很火，你平时更爱喝浓郁纯茶拿铁还是清爽果茶？`,
          vi: `Ui chao, nhắc đến trà sữa là chân mình dính chặt tại chỗ luôn! Dạo này trà ô long sữa tươi với trà hoa quả đang hot rần rần, bạn thích dòng đậm vị sữa hay dòng trà trái cây mát mẻ?`
        }
      ]);
    }
    if (lower.includes("咖啡") || lower.includes("cà phê")) {
      return pickNonRepetitive("drinks_coffee", [
        {
          zh: `早晨来一杯香浓咖啡瞬间重启活力！你们越南滴漏炼乳冰咖啡（Cà phê sữa đá）味道超惊艳！你平时每天会喝几杯咖啡呀？`,
          vi: `Buổi sáng làm ly cà phê thơm lừng là nạp đầy pin ngay! Cà phê sữa đá phin Việt Nam ngon nức tiếng thế giới luôn đấy! Bình thường mỗi ngày bạn uống mấy ly cà phê?`
        }
      ]);
    }
    return {
      zh: `平时工作学习别忘了手边放杯温水，润润嗓子大脑也更清醒！你今天喝够水了吗？`,
      vi: `Lúc học tập làm việc đừng quên để cốc nước ấm bên cạnh nhé, vừa dịu cổ họng lại tỉnh táo đầu óc! Hôm nay bạn uống đủ nước chưa?`
    };
  }

  // 11. Travel & Places
  if (lower.includes("哪里") || lower.includes("哪儿") || lower.includes("去哪") || lower.includes("旅游") || lower.includes("好玩") || lower.includes("地方") || lower.includes("推荐") || lower.includes("ở đâu") || lower.includes("đi đâu") || lower.includes("du lịch") || lower.includes("chỗ nào") || lower.includes("địa điểm") || lower.includes("gợi ý") || lower.includes("thắng cảnh") || lower.includes("bắc kinh") || lower.includes("trường thành") || lower.includes("thượng hải") || lower.includes("hà nội") || lower.includes("đi chơi")) {
    return pickNonRepetitive("travel_places", [
      {
        zh: `如果来中国旅行，我强烈推荐北京的故宫和八达岭长城！红墙金瓦配历史厚重感，站在长城顶吹吹风简直震撼一生。你想先去爬长城还是逛故宫？`,
        vi: `Nếu sang Trung Quốc du lịch, mình nhiệt liệt tiến cử Cố Cung Bắc Kinh và Vạn Lý Trường Thành! Tường đỏ ngói vàng cùng dấu ấn lịch sử, đứng trên đỉnh Trường Thành đón gió đúng là trải nghiệm để đời. Bạn muốn leo Trường Thành hay dạo Cố Cung trước?`
      },
      {
        zh: `要是你迷恋自然山河，九寨沟的五彩海子和张家界奇峰就像仙境；要看现代都会，上海外滩夜色一绝！你更喜欢自然风景还是繁华大都市？`,
        vi: `Nếu bạn mê thiên nhiên hùng vĩ, Cửu Trại Câu và Trương Gia Giới đẹp như tiên cảnh; còn thích phố thị hiện đại thì cảnh đêm Bến Thượng Hải đỉnh chóp luôn! Bạn thích cảnh thiên nhiên hay đô thị phồn hoa hơn?`
      },
      {
        zh: `喜欢慢节奏和美食的话去成都和西安就对了！在西安看兵马俑，在成都看滚滚大熊猫吃火锅，巴适得很！你平时能吃辣吗？`,
        vi: `Thích nhịp sống chậm và đồ ăn ngon thì thẳng tiến Tây An với Thành Đô chuẩn bài! Tây An ngắm Binh mã dũng, Thành Đô ngắm gấu trúc mập ú và ăn lẩu cay tê sướng đời! Bình thường bạn ăn cay tốt không?`
      }
    ]);
  }

  // 12. Learning Chinese, Age, Music, Movies, Hobbies, Jokes, Motivation
  if (lower.includes("笑话") || lower.includes("chuyện cười") || lower.includes("kể chuyện") || lower.includes("buồn cười") || lower.includes("hài hước")) {
    return pickNonRepetitive("chinese_jokes", [
      {
        zh: `哈哈，那给你讲个中文谐音小笑话：小王去买梨，老板问他“要大的还是甜的？”小王说：“不要分‘梨’（分离）！”哈哈是不是有点冷但又挺可爱的？你听懂这个谐音梗了吗？`,
        vi: `Haha, vậy kể bạn nghe chuyện cười chơi chữ tiếng Trung nè: Tiểu Vương đi mua lê (梨 lí), ông chủ hỏi 'Lấy quả to hay quả ngọt?', Tiểu Vương đáp 'Không lấy chia ly (分离 fēnlí) đâu ạ!' Hơi nhạt xíu nhưng dễ thương đúng không? Bạn hiểu mảng miếng chơi chữ này chưa?`
      },
      {
        zh: `今天学了个好玩的冷笑话：为什么企鹅的肚子是白色的？因为手太短了洗澡只搓得到肚子！哈哈哈哈，有没有把你逗笑一点？`,
        vi: `Mình mới biết câu đố hài này: Tại sao bụng chim cánh cụt màu trắng? Tại tay nó ngắn quá lúc tắm chỉ kỳ được mỗi cái bụng thôi! Hahaha, nghe xong có thấy buồn cười chút nào không?`
      }
    ]);
  }

  if (lower.includes("学中文") || lower.includes("汉语") || lower.includes("hsk") || lower.includes("难不难") || lower.includes("phát âm") || lower.includes("thanh điệu") || lower.includes("chữ hán") || lower.includes("khó") || lower.includes("làm sao học") || lower.includes("bắt đầu từ đâu") || lower.includes("chán nản") || lower.includes("nản")) {
    const levelTip = (hskLevel && (hskLevel.includes("5") || hskLevel.includes("6") || hskLevel.includes("Bản")))
      ? "到了高阶多听中文播客、聊地道文化习惯最能突破瓶颈"
      : "其实只要每天跟我开口聊十分钟，语感会飞速提升的";
    return pickNonRepetitive("learn_chinese", [
      {
        zh: `学一门新语言前期觉得难太正常了${nameSuffixZh}！不过说真的，${levelTip}。你觉得目前最难攻克的是声调还是背生词？`,
        vi: `Mới học ngoại ngữ thấy khó là chuyện hết sức bình thường luôn${nameSuffixVi}! Nói thật lòng nhé, chỉ cần mỗi ngày mở lời nói chuyện với mình tầm 10 phút là phản xạ lên nhanh vù vù đấy. Bạn thấy khó nhằn nhất hiện giờ là thanh điệu hay nhớ từ mới?`
      },
      {
        zh: `千万别灰心呀！越南同学学中文有超级大优势，因为像“准备（zhǔnbèi）”“简单（jiǎndān）”都是汉越词，记起来很快！你已经学中文学了多久啦？`,
        vi: `Đừng bao giờ nản nhé! Học viên Việt Nam có lợi thế khổng lồ vì hàng loạt từ là âm Hán-Việt như 'chuẩn bị', 'đơn giản', nhớ cực kỳ nhanh! Bạn đã học tiếng Trung được bao lâu rồi?`
      }
    ]);
  }

  if (lower.includes("几岁") || lower.includes("多大") || lower.includes("年龄") || lower.includes("tuổi") || lower.includes("năm sinh") || lower.includes("sinh năm")) {
    return {
      zh: `哈哈，我永远保持着${persona.id === "male_young" ? "22" : persona.id === "female_cute" ? "20" : "28"}岁的热血好奇心！那你呢${nameSuffixZh}，咱们谁大一点，我该叫你姐姐/哥哥还是朋友呀？`,
      vi: `Haha, mình mãi giữ tinh thần nhiệt huyết tuổi ${persona.id === "male_young" ? "22" : persona.id === "female_cute" ? "20" : "28"} tràn đầy sức sống! Còn bạn thì sao${nameSuffixVi}, tụi mình ai lớn hơn, mình nên gọi bạn là anh/chị hay bạn bè cho thân đây?`
    };
  }

  if (lower.includes("歌") || lower.includes("nhạc") || lower.includes("bài hát") || lower.includes("hát")) {
    return pickNonRepetitive("hobbies_music", [
      {
        zh: `中文歌里我超级循环周杰伦的《青花瓷》和《晴天》，旋律绝美发音也算清晰；如果喜欢温柔嗓音可以听周深的《大鱼》。你平时喜欢听抒情慢歌还是节奏感强的歌？`,
        vi: `Nhạc Hoa mình nghe đi nghe lại suốt bài 'Sứ Thanh Hoa' và 'Ngày Nắng' của Châu Kiệt Luân, giai điệu siêu đỉnh; còn thích giọng ngọt mượt thì nghe 'Đại Ngư' của Châu Thâm. Bình thường bạn chuộng nhạc ballad nhẹ nhàng hay nhạc sôi động?`
      }
    ]);
  }

  if (lower.includes("电影") || lower.includes("phim") || lower.includes("看剧")) {
    return {
      zh: `看电影学口语又轻松又上头！温情喜剧我推《你好，李焕英》，青春片推《不能说的秘密》，科幻推《流浪地球》。你周末最喜欢看什么类型的电影呀？`,
      vi: `Xem phim học khẩu ngữ vừa thư giãn vừa cuốn cực kỳ! Phim gia đình cảm động mình đề cử 'Xin Chào Lý Hoán Anh', thanh xuân có 'Bí Mật Không Thể Nói', viễn tưởng có 'Địa Cầu Lưu Lạc'. Cuối tuần bạn thích xem thể loại phim gì nhất?`
    };
  }

  if (lower.includes("颜色") || lower.includes("màu gì") || lower.includes("màu sắc") || lower.includes("季节") || lower.includes("mùa nào")) {
    return lower.includes("季节") || lower.includes("mùa")
      ? {
          zh: `我最喜欢秋天！不冷也不热，微风吹着特别温柔，满街都是金黄的银杏叶。那一年四季里，你最钟爱哪个季节呀？`,
          vi: `Mình mê nhất là mùa thu! Không quá nóng cũng chẳng quá lạnh, gió thổi dịu dàng, lá ngân hạnh vàng rực khắp phố. Trong bốn mùa bạn thích mùa nào nhất?`
        }
      : {
          zh: `我特别喜欢天空蓝和温暖的香芋紫，看着就让人静下心来！你在穿衣服或者买东西时最喜欢什么颜色？`,
          vi: `Mình thích màu xanh da trời và tím oải hương ấm áp, nhìn thôi đã thấy bình yên dễ chịu rồi! Khi chọn quần áo hay đồ đạc bạn thích màu gì nhất?`
        };
  }

  const isDirectPersonalYesNoQuestion =
    /^(?:那|平时)?(?:你|您)(?:会|能|可以|想|有|知道|去过|吃过|喜欢|怕|爱).+(?:吗|了没|没有)[?？]*$/.test(raw) ||
    /^(?:bạn\s+)?(?:có|biết|từng)\s+(?:thích|biết|làm|đi|ăn|xem|chơi|nghe)\s+.+(?:không|chưa|ko)[?？]*$/i.test(lower);

  if (!isDirectPersonalYesNoQuestion && (lower.includes("喜欢") || lower.includes("爱好") || lower.includes("thích") || lower.includes("sở thích") || lower.includes("cuối tuần") || lower.includes("bóng đá") || lower.includes("cầu lông") || lower.includes("game") || lower.includes("sách") || lower.includes("书"))) {
    return pickNonRepetitive("hobbies_daily", [
      {
        zh: `我平时可爱折腾了！空下来就听歌看电影、研究菜谱，周末有时候去公园慢跑。你周末更喜欢宅在家里舒舒服服躺平，还是约朋友出门探店？`,
        vi: `Bình thường mình hay bày trò lắm! Rảnh là nghe nhạc cày phim, mày mò công thức nấu ăn, cuối tuần thỉnh thoảng chạy bộ công viên. Cuối tuần bạn thích nằm dài thư giãn ở nhà hay hẹn hội bạn đi quán xá?`
      },
      {
        zh: `哈哈，保持兴趣爱好生活才有滋有味！我喜欢羽毛球和看悬疑小说，特别解压。你有自己坚持了好久的体育运动或者业余爱好吗？`,
        vi: `Haha, có sở thích riêng cuộc sống mới thú vị đầy màu sắc! Mình thích đánh cầu lông với đọc truyện trinh thám, giải tỏa căng thẳng tốt lắm. Bạn có môn thể thao hay sở thích nào theo đuổi lâu rồi không?`
      }
    ]);
  }

  if (lower.includes("累") || lower.includes("困") || lower.includes("饿") || lower.includes("开心") || lower.includes("vui") || lower.includes("buồn") || lower.includes("áp lực") || lower.includes("chán")) {
    if (lower.includes("开心") || lower.includes("vui") || lower.includes("高兴") || lower.includes("trúng") || lower.includes("tăng lương")) {
      return pickNonRepetitive("feelings_happy", [
        {
          zh: `哇，隔着屏幕都能感到你满屏的快乐啦${nameSuffixZh}！太棒了！遇到啥大喜事啦，快跟好朋友分享一下细节！`,
          vi: `Oa, cách màn hình mà cảm nhận trọn niềm vui rạng rỡ của bạn luôn${nameSuffixVi}! Tuyệt vời quá! Có tin vui gì lớn thế, mau kể chi tiết cho mình ké vui với nào!`
        }
      ]);
    }
    return pickNonRepetitive("feelings_care", [
      {
        zh: `辛苦啦${nameSuffixZh}！忙碌疲惫的时候别硬撑着，先停下来喝杯热饮或者吃顿好吃的犒劳自己吧！最近是什么事情让你最花精力呀？`,
        vi: `Vất vả cho bạn rồi${nameSuffixVi}! Lúc mệt mỏi hay áp lực đừng cố gượng nhé, cứ tạm dừng uống ly nước ấm hay ăn bữa ngon tự thưởng bản thân đã! Gần đây chuyện gì khiến bạn tốn tâm sức nhất thế?`
      }
    ]);
  }

  // 13. Politeness
  if (lower.includes("谢谢") || lower.includes("cảm ơn") || lower.includes("thank")) {
    return pickNonRepetitive("politeness_thanks", [
      {
        zh: `跟好朋友还这么客气干嘛${nameSuffixZh}！看到你的中文表达越来越顺畅，我真打心底里高兴。咱们接下来聊点什么呢？`,
        vi: `Bạn bè thân thiết với nhau mà khách sáo làm chi nè${nameSuffixVi}! Thấy khả năng nói tiếng Trung của bạn ngày càng trôi chảy mình mừng rơn từ đáy lòng luôn. Tiếp theo tụi mình nói chuyện gì đây nhỉ?`
      }
    ]);
  }

  if (lower.includes("再见") || lower.includes("tạm biệt") || lower.includes("bye") || lower.includes("晚安") || lower.includes("ngủ ngon")) {
    return pickNonRepetitive("politeness_bye", [
      {
        zh: `好嘞${nameSuffixZh}！今天跟你聊得超开心，早点去休息做个美梦吧！明天随时再来找我聊天哦，晚安啦！`,
        vi: `Oki nha${nameSuffixVi}! Hôm nay tâm sự với bạn vui dã man, mau đi nghỉ ngơi mơ giấc mơ thật đẹp nhé! Ngày mai rảnh nhớ lại ghé tìm mình buôn chuyện nha, chúc ngủ ngon!`
      }
    ]);
  }

  return null;
}

function hasCustomName(cleanLearner) {
  return Boolean(cleanLearner && cleanLearner.toLowerCase() !== "học viên");
}

/**
 * Empathetic natural human response when no fixed domain applies (zero awkward quoting!)
 */
function generateNaturalOpenDialogue({ raw, lower, nameSuffixZh, nameSuffixVi }) {
  const isQuestion =
    raw.includes("?") || raw.includes("？") ||
    /(吗|呢|什么|怎么|为什么|多少|几|哪|谁|是不是|能不能|好不好|可以吗|tại sao|vì sao|làm sao|thế nào|bao nhiêu|có nên|có thể|phải không|không\b)/.test(lower);

  if (isQuestion) {
    if (lower.includes("为什么") || lower.includes("tại sao") || lower.includes("vì sao")) {
      return pickNonRepetitive("open_why", [
        {
          zh: `哈哈，你这个问题还真挺有意思的${nameSuffixZh}！站在我的角度看，凡事顺其自然、多一点耐心去试往往就有答案啦。那你自己平时怎么看这件事呀？`,
          vi: `Haha, câu hỏi này của bạn thú vị phết đấy${nameSuffixVi}! Theo góc nhìn của mình, mọi chuyện cứ thuận theo tự nhiên và kiên nhẫn thử từng bước sẽ dần sáng tỏ thôi. Còn bản thân bạn nghĩ sao về chuyện này?`
        },
        {
          zh: `嗯嗯，仔细想想这里面原因其实挺多方面的，可能是每个人的经历和习惯不同造成的。你突然问起这个，是最近正好遇上了什么事情吗？`,
          vi: `Ừm ừm, ngẫm kỹ thì lý do cũng từ nhiều khía cạnh, chủ yếu do trải nghiệm và thói quen mỗi người khác nhau đấy. Tự nhiên bạn hỏi thế là do gần đây vừa gặp chuyện gì liên quan hả?`
        }
      ]);
    }

    if (lower.includes("怎么") || lower.includes("如何") || lower.includes("làm sao") || lower.includes("cách nào") || lower.includes("thế nào") || lower.includes("nên")) {
      return pickNonRepetitive("open_how", [
        {
          zh: `要是我给你出个主意的话，先挑最简单最轻松的那一步开始做就好，千万别给自己太大压力！你目前手头上有具体打算了吗？`,
          vi: `Nếu để mình góp ý nha, bạn cứ bắt đầu từ bước đơn giản nhẹ nhàng nhất trước đã, đừng tự tạo áp lực nặng nề quá! Hiện tại trong đầu bạn đã có hướng tính nào chưa?`
        },
        {
          zh: `哈哈，这件事其实关键就在于“多尝试、保持好心情”！一边摸索一边调整，很快就会顺手啦。换作平时的话，你一般会倾向先做什么？`,
          vi: `Haha, bí quyết của chuyện này nằm gọn ở chữ 'dám thử và giữ tinh thần thoải mái' đó! Vừa làm vừa điều chỉnh chút là quen ngay. Thường ngày nếu gặp tình huống này bạn hay xử lý bước nào trước?`
        }
      ]);
    }

    return pickNonRepetitive("open_general_q", [
      {
        zh: `哈哈，照我自己的想法来看，我觉得挺不错挺值得试一试的呀${nameSuffixZh}！不过每个人情况不大一样，你自己是更偏向赞成还是有点犹豫呢？`,
        vi: `Haha, theo cảm nhận cá nhân mình thì thấy rất ổn áp và đáng thử lắm luôn á${nameSuffixVi}! Nhưng hoàn cảnh mỗi người mỗi khác, riêng bạn thì nghiêng về đồng ý hay còn hơi phân vân?`
      },
      {
        zh: `嗯，这个问题问得好实在！我觉得只要自己感到舒服开心，就是最好的选择啦！如果是你来拍板决定的话，你会怎么选？`,
        vi: `Ừm, bạn hỏi câu thực tế ghê! Mình thấy chỉ cần bản thân bạn cảm thấy thoải mái vui vẻ thì đó chính là lựa chọn tốt nhất rồi! Nếu bạn là người quyết định chính, bạn sẽ chọn phương án nào?`
      }
    ]);
  }

  // Personal conversational reactions (sounds like a genuine attentive friend)
  return pickNonRepetitive("open_statement", [
    {
      zh: `是嘛！听起来真不错呀${nameSuffixZh}，感觉这中间一定有很多有意思的小细节吧？快跟我多讲讲后来的发展！`,
      vi: `Thật vậy hả! Nghe hay ghê đó${nameSuffixVi}, chắc hẳn bên trong còn nhiều chi tiết thú vị lắm đúng không? Kể thêm cho mình nghe diễn biến tiếp theo với nào!`
    },
    {
      zh: `哈哈，我完全懂你的感受！生活中确实经常会遇上这种事儿，不过换个心情看还挺新鲜的。你现在心情怎么样，接下来还打算做点啥？`,
      vi: `Haha, mình hoàn toàn hiểu cảm giác của bạn luôn! Cuộc sống đúng là hay gặp những chuyện kiểu thế, nghĩ thoáng ra lại thấy mới mẻ phết. Giờ tâm trạng bạn sao rồi, lát nữa bạn định làm gì tiếp?`
    },
    {
      zh: `哇，真的吗？太厉害啦，这种想法好棒！平时你周围的朋友也像你这么有主意吗？`,
      vi: `Oa, thật hả? Đỉnh thật sự luôn, suy nghĩ này hay quá trời! Bình thường bạn bè xung quanh bạn cũng hay bàn luận về chuyện này chứ?`
    },
    {
      zh: `嗯嗯，你说的特别在理，刚才这句中文用词也很自然地道！那关于这件事，你自己最看重的是哪一点呀？`,
      vi: `Ừm ừm, bạn nói có lý ghê luôn, với lại câu tiếng Trung bạn vừa nói nghe rất tự nhiên bản xứ đấy! Về chuyện này, điều bản thân bạn coi trọng nhất là điểm nào?`
    }
  ]);
}

function ensureZhSentenceEnd(text) {
  const clean = String(text || "").trim();
  if (!clean) return "";
  return /[。！？?!.]$/.test(clean) ? clean : `${clean}。`;
}

function isPersonalConversationalTurn(lower) {
  const startsPersonal = /^(?:bạn|cậu|thầy|cô|mình|tôi|em|anh|chị|你|我)\s+(?:có\s+)?(?:thích|yêu|ăn|uống|ngủ|khỏe|tên|ở|làm|mấy\s+tuổi|bao\s+nhiêu\s+tuổi|cảm\s+thấy|đang)/i.test(
    lower
  );
  const hasEncyclopedicCue = /(là gì|là ai|ở đâu|nằm ở|tại sao|vì sao|lịch sử|nguồn gốc|nguyên lý|cách làm|công thức|tác dụng|như thế nào|ý nghĩa)/i.test(
    lower
  );
  return startsPersonal && !hasEncyclopedicCue;
}

function shouldQueryLiveWiki(raw) {
  const clean = String(raw || "").trim();
  const lower = clean.toLowerCase();
  if (clean.length < 4 || clean.length > 140) return false;
  if (
    /^(haha|hihi|hehe|ok|oke|okay|ừ|uh|à|ờ|vâng|dạ|cảm ơn|thanks|xin chào|hello|hi|chào|bye|tạm biệt|không có gì)\b/i.test(
      lower
    )
  ) {
    return false;
  }

  const hasFactCue =
    /(là ai|là gì|ở đâu|nằm ở|tại sao|vì sao|khi nào|bao nhiêu|nước nào|thủ đô|lịch sử|tiểu sử|kể về|nói về|giải thích|tìm hiểu|biết về|có biết|tra cứu|ai phát minh|ai sáng lập|của nước nào|谁是|是谁|是什么|在哪|为什么|介绍一下|怎么形成)/i.test(
      lower
    );
  if (hasFactCue) return true;

  if (isPersonalConversationalTurn(lower)) return false;

  const startsPronoun = /^(?:bạn|mình|tôi|em|anh|chị|hôm nay|ngày mai|tuần|你|我|今天|明天)\b/i.test(lower);
  if (/[?？]$/.test(clean) && !startsPronoun) return true;

  // Only match capitalized multi-word proper-noun topics in Latin script (never casual spoken Chinese STT)
  return !startsPronoun && !/[\u4e00-\u9fff]/.test(clean) && /^[A-ZÀ-Ỹ][^\s]+(?:\s+[^\s]+){1,5}$/.test(clean);
}

async function fetchKnowledgeEndpoint(params) {
  const qs = new URLSearchParams(params).toString();
  const url =
    typeof window !== "undefined" && window.location?.origin?.startsWith("http")
      ? `/api/knowledge?${qs}`
      : `${(typeof process !== "undefined" && process.env?.CHINESE_AI_SERVER_URL) || "http://localhost:3000"}/api/knowledge?${qs}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3400) });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.status === "ok" && data.zh ? data : null;
  } catch {
    return null;
  }
}

async function tryLiveKnowledgeUpgrade({ message, trace, fallbackReply }) {
  if (trace.liveTranslateQuery) {
    const data = await fetchKnowledgeEndpoint({
      type: "translate",
      q: trace.liveTranslateQuery
    });
    if (data?.zh && /[\u4e00-\u9fff]/.test(data.zh) && !/[\u4e00-\u9fff]/.test(data.vi || "")) {
      const zh = `记好啦${trace.nameSuffixZh}！这句话可以说：“${data.zh}”。试着跟我读一遍吧？`;
      const vi = `Ghi nhớ ngay nhé${trace.nameSuffixVi}! Câu "${data.vi}" nói bằng tiếng Trung là "${data.zh}". Bạn thử đọc theo mình một lần xem?`;
      return { ...fallbackReply, zh, pinyin: convertToPinyin(zh), vi };
    }
    return null;
  }

  if (trace.usedOpenFallback && shouldQueryLiveWiki(message)) {
    const data = await fetchKnowledgeEndpoint({
      type: "wiki",
      q: message.trim()
    });
    if (data?.zh && data?.vi && !/[\u4e00-\u9fff]/.test(data.vi)) {
      const cleanTitle = data.title && !/[\u4e00-\u9fff]/.test(data.title) ? `Về "${data.title}": ` : "";
      const zh = `我知道哦${trace.nameSuffixZh}！${ensureZhSentenceEnd(data.zh)} 你也感兴趣吗？`;
      const vi = `Mình biết chứ${trace.nameSuffixVi}! ${cleanTitle}${data.vi} Bạn cũng quan tâm chủ đề này đúng không?`;
      return { ...fallbackReply, zh, pinyin: convertToPinyin(zh), vi };
    }
  }

  return null;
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

  // If user configured a Cloud LLM Key, invoke Gemini / OpenAI with full context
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

  const trace = {
    liveTranslateQuery: null,
    usedOpenFallback: false,
    nameSuffixZh: "",
    nameSuffixVi: ""
  };
  const tier1Reply = generateHumanLikeResponse({
    message,
    history,
    persona,
    hskLevel,
    userName,
    grammarCheck,
    trace
  });

  const liveUpgrade = await tryLiveKnowledgeUpgrade({
    message,
    trace,
    fallbackReply: tier1Reply
  });
  return liveUpgrade || tier1Reply;
}

/**
 * Multi-turn Natural Human-to-Human Conversational Engine
 */
function generateHumanLikeResponse({ message, history = [], persona, hskLevel, userName = "Học Viên", grammarCheck, trace = null }) {
  const raw = message.trim();
  const lower = raw.toLowerCase();
  const cleanLearner = (userName || "").trim();
  const custom = hasCustomName(cleanLearner);
  const nameSuffixZh = custom ? `，${cleanLearner}` : "";
  const nameSuffixVi = custom ? ` ${cleanLearner}` : "";

  const prevTopic = inferPreviousTopic(history);

  const phraseMatch = tryPhraseTranslationQuestion(raw, lower);
  const specificMatch =
    trySmartUtilities(raw, lower) ||
    tryDictionaryExplain(raw, lower) ||
    phraseMatch ||
    tryExplicitChoiceQuestion(raw, nameSuffixZh, nameSuffixVi) ||
    respondToFollowUp({ raw, lower, prevTopic, nameSuffixZh, nameSuffixVi }) ||
    (!isPersonalConversationalTurn(lower) && tryKnowledgeTreasuryResponse(raw, nameSuffixZh, nameSuffixVi)) ||
    matchDomainDialogue({ raw, lower, persona, hskLevel, cleanLearner, nameSuffixZh, nameSuffixVi }) ||
    tryDynamicYesNoQuestion(raw, lower, nameSuffixZh, nameSuffixVi);

  if (trace) {
    trace.liveTranslateQuery = phraseMatch?.__liveTranslateQuery || null;
    trace.usedOpenFallback = !specificMatch;
    trace.nameSuffixZh = nameSuffixZh;
    trace.nameSuffixVi = nameSuffixVi;
  }

  const chosen = specificMatch || generateNaturalOpenDialogue({ raw, lower, nameSuffixZh, nameSuffixVi });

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
1. TRẢ LỜI TRỰC TIẾP VÀO CÂU HỎI VÀ NGỮ CẢNH CỦA NGƯỜI NÓI như hai người bạn nói chuyện tự nhiên, không né tránh, không lặp câu.
2. Luôn nối mạch tự nhiên bằng 1 câu hỏi mở nhẹ nhàng để hai người tiếp tục đối đáp qua lại.
3. Dùng JSON thuần (không backticks):
{
  "zh": "Câu trả lời tiếng Trung tự nhiên, trực diện + hỏi lại người học",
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
      content: `Bạn là ứng dụng giáo viên tiếng Trung thông minh "CHINESE AI TALK – 智能中文口语". Nhân vật: ${persona.name}. Tên người học: ${userName}. Trình độ: ${hskLevel}. TRẢ LỜI TRỰC TIẾP VÀO CÂU HỎI VÀ HỎI LẠI TỰ NHIÊN NHƯ 2 NGƯỜI BẠN NÓI CHUYỆN, KHÔNG LẶP CÂU. Trả về JSON thuần: {"zh": "...", "pinyin": "...", "vi": "...", "errorCorrection": null}`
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
