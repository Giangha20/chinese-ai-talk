// AI Conversation Engine & Error Correction Service
// Two-Person Natural Dialogue Engine with Multi-Turn Context Memory, Direct QA & Anti-Repetition
// Upgraded with Bilingual Knowledge Treasury, Live Wikipedia/Translate, Safe Calculator, Converter & HSK Dictionary

import { convertToPinyin } from "./pinyinService.js";
import { lookupKnowledgeTreasury } from "../data/knowledgeTreasury.js";
import { lookupDictionary, searchDictionaryEntries } from "../data/dictionaryData.js";
import {
  hasTermSafe,
  analyzeEmotionalState,
  buildEmpatheticResponse,
  buildEmotionSystemGuidance
} from "./emotionEngine.js";
import {
  extractDeepUserMemory,
  buildMemorySystemContext,
  analyzeChineseGrammar,
  tryConversationDepthExtension,
  trySocialChineseCoaching,
  tryIntelligentDecisionAdvisor,
  tryDynamicContextFollowUp,
  buildSmartOpenReflection
} from "./reasoningEngine.js";

function hasTerm(lowerText, terms) {
  return hasTermSafe(lowerText, terms);
}

/**
 * Resolve pure Chinese persona display name & role for Chinese sentences (no Vietnamese mixing).
 */
function getPersonaIdentity(persona) {
  const rawName = String(persona?.name || "小华");
  const zhMatch = rawName.match(/^([\u4e00-\u9fff]+)/);
  const idMap = {
    teacher_wang: { zhName: "王老师", zhRole: "中文老师" },
    friend_xiaoming: { zhName: "小明", zhRole: "中国好朋友" },
    restaurant_waiter: { zhName: "小李", zhRole: "餐厅服务员" },
    hotel_receptionist: { zhName: "张经理", zhRole: "酒店经理" },
    shopping_clerk: { zhName: "小张", zhRole: "店铺店员" },
    office_colleague: { zhName: "陈同事", zhRole: "职场伙伴" },
    hsk_examiner: { zhName: "刘考官", zhRole: "HSK考官" },
    tour_guide: { zhName: "小陈", zhRole: "导游" },
    neighbor_granny: { zhName: "张奶奶", zhRole: "热心邻居" }
  };
  const fallback = idMap[persona?.id] || {
    zhName: zhMatch?.[1] || (persona?.role?.toLowerCase().includes("giáo") ? "王老师" : "小明"),
    zhRole: "中文口语伙伴"
  };
  return {
    zhName: zhMatch?.[1] || fallback.zhName,
    zhRole: fallback.zhRole,
    viName: rawName,
    viRole: persona?.role || "bạn luyện nói tiếng Trung"
  };
}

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
  return analyzeChineseGrammar(userInput);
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

  // Foreign currencies <-> VND (USD ~25,400, EUR ~27,500, JPY ~170, KRW ~18.5)
  const fxRates = [
    { re: /(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu)?\s*(usd|đô la|đô mỹ|đô|美元|\$)(?=\s|$|[?!.,，。！？])/i, rate: 25400, zhName: "美元", viName: "USD" },
    { re: /(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu)?\s*(eur|euro|ơ-rô|欧元)(?=\s|$|[?!.,，。！？])/i, rate: 27500, zhName: "欧元", viName: "Euro" },
    { re: /(\d+(?:[.,]\d+)?)\s*(vạn|万|k|nghìn|ngàn|triệu)?\s*(yên nhật|yên|jpy|日元)(?=\s|$|[?!.,，。！？])/i, rate: 170, zhName: "日元", viName: "Yên Nhật" },
    { re: /(\d+(?:[.,]\d+)?)\s*(vạn|万|k|nghìn|ngàn|triệu)?\s*(won|krw|韩元)(?=\s|$|[?!.,，。！？])/i, rate: 18.5, zhName: "韩元", viName: "Won Hàn Quốc" }
  ];
  if (asksMoneyConvert) {
    for (const fx of fxRates) {
      const m = lower.match(fx.re);
      if (m) {
        const val = Number(m[1].replace(",", ".")) * scaleMultiplier(m[2]);
        if (Number.isFinite(val) && val > 0) {
          const vnd = Math.round(val * fx.rate);
          const vndFmt = vnd.toLocaleString("vi-VN");
          return {
            zh: `按常见参考汇率算，${val}${fx.zhName}大约等于${vndFmt}越南盾哦！不过实际兑换汇率每天会稍微浮动，以银行当天牌价为准哈。`,
            vi: `Theo tỷ giá tham khảo thị trường, ${val.toLocaleString("vi-VN")} ${fx.viName} tương đương khoảng ${vndFmt} VNĐ nhé! (Tỷ giá thực tế có thể chênh nhẹ tùy ngân hàng từng ngày).`
          };
        }
      }
    }
  }

  // Time & Length & Mass unit conversions ("1 ngày có bao nhiêu giây?", "5km bằng bao nhiêu mét?", "2 tiếng mấy phút?")
  const unitRules = [
    { from: /(năm\s+nhuận|năm|年)/i, to: /(ngày|hôm|天)/i, factor: (txt) => (/nhuận/i.test(txt) ? 366 : 365), fromVi: "năm", toVi: "ngày", fromZh: "年", toZh: "天" },
    { from: /(tuần|礼拜|星期|周)/i, to: /(giờ|tiếng|小时)/i, factor: () => 168, fromVi: "tuần", toVi: "giờ", fromZh: "周", toZh: "小时" },
    { from: /(tuần|礼拜|星期|周)/i, to: /(ngày|天)/i, factor: () => 7, fromVi: "tuần", toVi: "ngày", fromZh: "周", toZh: "天" },
    { from: /(ngày|hôm|天)/i, to: /(giờ|tiếng|小时)/i, factor: () => 24, fromVi: "ngày", toVi: "giờ", fromZh: "天", toZh: "小时" },
    { from: /(ngày|hôm|天)/i, to: /(phút|分钟)/i, factor: () => 1440, fromVi: "ngày", toVi: "phút", fromZh: "天", toZh: "分钟" },
    { from: /(ngày|hôm|天)/i, to: /(giây|秒)/i, factor: () => 86400, fromVi: "ngày", toVi: "giây", fromZh: "天", toZh: "秒" },
    { from: /(giờ|tiếng|小时)/i, to: /(phút|分钟)/i, factor: () => 60, fromVi: "giờ", toVi: "phút", fromZh: "小时", toZh: "分钟" },
    { from: /(giờ|tiếng|小时)/i, to: /(giây|秒)/i, factor: () => 3600, fromVi: "giờ", toVi: "giây", fromZh: "小时", toZh: "秒" },
    { from: /(phút|分钟)/i, to: /(giây|秒)/i, factor: () => 60, fromVi: "phút", toVi: "giây", fromZh: "分钟", toZh: "秒" },
    { from: /(km|cây số|kilômét|公里|千米)/i, to: /(\bm\b|mét|米)/i, factor: () => 1000, fromVi: "km", toVi: "mét", fromZh: "公里", toZh: "米" },
    { from: /(dặm|mile|英里)/i, to: /(km|kilômét|公里)/i, factor: () => 1.6093, fromVi: "dặm", toVi: "km", fromZh: "英里", toZh: "公里" },
    { from: /(\bm\b|mét|米)/i, to: /(cm|centimét|xăng-ti-mét|厘米)/i, factor: () => 100, fromVi: "mét", toVi: "cm", fromZh: "米", toZh: "厘米" },
    { from: /(tấn|吨)/i, to: /(kg|kí|kilôgam|公斤|千克)/i, factor: () => 1000, fromVi: "tấn", toVi: "kg", fromZh: "吨", toZh: "公斤" },
    { from: /(kg|kí|kilôgam|公斤|千克)/i, to: /(\bg\b|gam|gram|克)/i, factor: () => 1000, fromVi: "kg", toVi: "gam", fromZh: "公斤", toZh: "克" }
  ];
  const unitNumMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  if (unitNumMatch && /(bao nhiêu|mấy|bằng|đổi|sang|là|有几|有多少|等于)/i.test(lower)) {
    const numVal = Number(unitNumMatch[1].replace(",", "."));
    if (Number.isFinite(numVal) && numVal > 0 && numVal <= 1e7) {
      for (const u of unitRules) {
        if (u.from.test(lower) && u.to.test(lower)) {
          const out = Number((numVal * u.factor(lower)).toFixed(4));
          const outStr = out.toLocaleString("vi-VN");
          return {
            zh: `很简单哦！${numVal}${u.fromZh}等于${out}${u.toZh}！记单位换算其实找规律就行，平时生活中这个还挺常用吧？`,
            vi: `Dễ ợt luôn! ${numVal} ${u.fromVi} bằng ${outStr} ${u.toVi} nhé! Bạn đang cần đổi đơn vị để tính bài toán hay việc hàng ngày thế?`
          };
        }
      }
    }
  }

  return null;
}

/**
 * Evaluate math (arithmetic, percentages, powers, square roots), temperature, currency, or unit questions cleanly without eval().
 */
function trySmartUtilities(raw, lower) {
  const unitAns = tryUnitOrCurrencyConversion(raw, lower);
  if (unitAns) return unitAns;

  // Percentage discount / increase / share (e.g. "20% của 500000", "500k giảm 30%", "200k tăng 15%")
  const pctShare = lower.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:của|x|\*)\s*(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu|tr)?/i);
  if (pctShare) {
    const pct = Number(pctShare[1].replace(",", "."));
    const mult = pctShare[3] === "k" || pctShare[3] === "nghìn" || pctShare[3] === "ngàn" ? 1000 : pctShare[3] === "triệu" || pctShare[3] === "tr" ? 1e6 : 1;
    const total = Number(pctShare[2].replace(",", ".")) * mult;
    if (Number.isFinite(pct) && Number.isFinite(total)) {
      const res = Number(((pct / 100) * total).toFixed(4));
      return {
        zh: `${total}的${pct}%等于${res}哦！这个折扣/比例算得还准吧？`,
        vi: `${pct}% của ${total.toLocaleString("vi-VN")} là ${res.toLocaleString("vi-VN")} nhé!`
      };
    }
  }
  const pctAdjust = lower.match(/(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|triệu|tr)?\s*(?:được\s*)?(giảm|tăng|chiết khấu)\s*(?:đi\s*)?(\d+(?:[.,]\d+)?)\s*%/i);
  if (pctAdjust) {
    const mult = pctAdjust[2] === "k" || pctAdjust[2] === "nghìn" || pctAdjust[2] === "ngàn" ? 1000 : pctAdjust[2] === "triệu" || pctAdjust[2] === "tr" ? 1e6 : 1;
    const base = Number(pctAdjust[1].replace(",", ".")) * mult;
    const isDrop = pctAdjust[3] !== "tăng";
    const pct = Number(pctAdjust[4].replace(",", "."));
    if (Number.isFinite(base) && Number.isFinite(pct)) {
      const finalVal = Number((isDrop ? base * (1 - pct / 100) : base * (1 + pct / 100)).toFixed(4));
      return {
        zh: `${base}${isDrop ? "打折减" : "增加"}${pct}%之后是${finalVal}哦！购物算折扣超实用！`,
        vi: `${base.toLocaleString("vi-VN")} ${isDrop ? "giảm" : "tăng"} ${pct}% thì còn/thành ${finalVal.toLocaleString("vi-VN")} nhé!`
      };
    }
  }

  // Power ("2 mũ 10") or Square Root ("căn bậc hai của 144", "sqrt(144)")
  const powMatch = lower.match(/(-?\d+(?:[.,]\d+)?)\s*(?:mũ|\^)\s*(-?\d+(?:[.,]\d+)?)/i);
  if (powMatch) {
    const a = Number(powMatch[1].replace(",", "."));
    const b = Number(powMatch[2].replace(",", "."));
    if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(b) <= 30) {
      const val = Number(Math.pow(a, b).toFixed(6));
      if (Number.isFinite(val)) {
        return {
          zh: `${a}的${b}次方等于${val}哦！指数增长是不是超级惊人？`,
          vi: `${a} mũ ${b} bằng ${val.toLocaleString("vi-VN")} nhé!`
        };
      }
    }
  }
  const sqrtMatch = lower.match(/(?:căn bậc (?:hai|2)\s*(?:của)?|sqrt\s*\(?)\s*(\d+(?:[.,]\d+)?)/i);
  if (sqrtMatch) {
    const n = Number(sqrtMatch[1].replace(",", "."));
    if (Number.isFinite(n) && n >= 0) {
      const s = Number(Math.sqrt(n).toFixed(6));
      return {
        zh: `${n}的平方根是${s}哦！`,
        vi: `Căn bậc hai của ${n} là ${s} nhé!`
      };
    }
  }

  return tryArithmeticParser(raw, lower);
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
 * Extract clean target phrase when user asks how to say something in Chinese.
 */
function extractPhraseToTranslate(raw) {
  const quoted = raw.match(/["'“”‘’]([^"'“”‘’]{2,80})["'“”‘’]/);
  if (quoted?.[1]) return quoted[1].trim();

  let clean = String(raw || "")
    .replace(/^(?:cho\s+(?:mình|tôi|em)\s+hỏi\s+|hỏi\s+chút\s+|này\s+)?(?:câu|từ|cụm\s+từ|chữ)?\s*/i, "")
    .replace(
      /\s*(?:(?:ở|trong|sang|bằng|với)\s+)?(?:tiếng\s+trung(?:\s+quốc)?\s*)?(?:nói\s+thế\s+nào|nói\s+như\s+thế\s+nào|nói\s+sao|viết\s+thế\s+nào|gọi\s+là\s+gì|dịch\s+(?:ra|sang)\s+tiếng\s+trung|tiếng\s+trung\s+là\s+gì|là\s+gì|怎么说|用中文怎么说|用汉语怎么说|什么意思)\s*[?!？！.]*$/i,
      ""
    )
    .replace(/\s+(?:ở|trong|sang|bằng)\s*$/i, "")
    .replace(/[?!？！.]+$/g, "")
    .trim();

  clean = clean.replace(/^(?:từ|cụm từ|câu|chữ)\s+/i, "").trim();
  return clean;
}

/**
 * Teach Chinese translations: checks curated idioms -> 4,870 HSK 1-6 dictionary -> live translate.
 */
function tryPhraseTranslationQuestion(raw, lower) {
  const asksHowToSay =
    lower.includes("tiếng trung nói") ||
    lower.includes("nói bằng tiếng trung") ||
    lower.includes("nói thế nào") ||
    lower.includes("nói như thế nào") ||
    lower.includes("nói sao") ||
    lower.includes("tiếng trung là gì") ||
    lower.includes("trong tiếng trung là gì") ||
    lower.includes("trong tiếng trung gọi là") ||
    lower.includes("trong tiếng trung nói") ||
    lower.includes("dịch sang tiếng trung") ||
    lower.includes("怎么说") ||
    lower.includes("用中文怎么");

  if (!asksHowToSay) return null;

  // If the question is actually asking a conceptual grammar/culture/science explanation (e.g. "Pinyin trong tiếng Trung là gì?") rather than translating a Vietnamese phrase, yield to KnowledgeTreasury/Wiki!
  if (
    !/(nói|dịch|怎么说)/i.test(lower) &&
    /(bộ thủ|thanh điệu|pinyin|ngữ pháp|biến điệu|giản thể|phồn thể|lộ trình|bao nhiêu chữ|con giáp|chữ\s+)/i.test(lower)
  ) {
    return null;
  }

  const candidatePhrase = extractPhraseToTranslate(raw);
  const candidateLower = candidatePhrase.toLowerCase();

  const phraseBook = [
    { keys: ["anh yêu em", "em yêu anh", "thích bạn", "love"], zhPhrase: "我爱你 (Wǒ ài nǐ)", noteVi: "nghĩa là 'Anh/Em yêu em/anh' — nhớ đọc rõ thanh 4 ở chữ 爱 (ài) nhé!" },
    { keys: ["ngủ ngon", "good night"], zhPhrase: "晚安 (Wǎn'ān)", noteVi: "nghĩa là 'Chúc ngủ ngon' — người Trung Quốc dùng cực kỳ phổ biến mỗi tối." },
    { keys: ["cảm ơn", "thank"], zhPhrase: "谢谢 (Xièxie)", noteVi: "hoặc nói thân mật hơn là '太感谢你了' (Cảm ơn bạn nhiều lắm)." },
    { keys: ["xin lỗi", "sorry"], zhPhrase: "不好意思 / 对不起 (Bù hǎoyìsi / Duìbuqǐ)", noteVi: "'不好意思' dùng cho chuyện nhỏ hàng ngày, '对不起' dùng khi xin lỗi trang trọng hơn." },
    { keys: ["không sao", "ko sao", "đừng ngại"], zhPhrase: "没关系 (Méi guānxi)", noteVi: "dùng đáp lại ngay khi ai đó nói lời xin lỗi." },
    { keys: ["đói", "hungry"], zhPhrase: "我饿了 (Wǒ è le)", noteVi: "rất tự nhiên khi muốn rủ bạn bè đi ăn cơm." },
    { keys: ["mệt", "tired"], zhPhrase: "我累了 (Wǒ lèi le)", noteVi: "dùng khi muốn tâm sự là hôm nay mình thấm mệt rồi." },
    { keys: ["sinh nhật", "birthday"], zhPhrase: "生日快乐 (Shēngrì kuàilè)", noteVi: "nghĩa là 'Chúc mừng sinh nhật!'." },
    { keys: ["bao nhiêu tiền", "mấy tiền"], zhPhrase: "多少钱？(Duōshao qián?)", noteVi: "câu hỏi cửa miệng khi đi mua sắm hay ăn uống ở Trung Quốc." },
    { keys: ["tạm biệt", "hẹn gặp lại", "bye"], zhPhrase: "拜拜 / 回头见 (Bàibai / Huítóu jiàn)", noteVi: "'回头见' nghe cực kỳ tự nhiên như người bản xứ hay nói 'lát gặp lại nhé'." },
    { keys: ["chào buổi sáng", "morning"], zhPhrase: "早上好 / 早安 (Zǎoshang hǎo)", noteVi: "hoặc nói ngắn gọn với bạn thân là '早呀！(Zǎo ya!)'." },
    { keys: ["rất vui được gặp", "làm quen"], zhPhrase: "很高兴认识你 (Hěn gāoxìng rènshi nǐ)", noteVi: "câu mở đầu kinh điển khi mới làm quen bạn mới." },
    { keys: ["khỏe không", "how are you"], zhPhrase: "你最近怎么样？(Nǐ zuìjìn zěnmeyàng?)", noteVi: "tự nhiên và bản xứ hơn nhiều so với '你好吗' sách giáo khoa nhé!" },
    { keys: ["uống trà sữa"], zhPhrase: "喝奶茶 (Hē nǎichá)", noteVi: "ví dụ rủ bạn đi uống: '我们去喝奶茶吧！'" },
    { keys: ["ngon quá", "delicious"], zhPhrase: "太好吃了！(Tài hǎochī le!)", noteVi: "dùng để khen đồ ăn ngon nức nở." }
  ];

  for (const item of phraseBook) {
    if (item.keys.some((k) => hasTerm(candidateLower || lower, [k]))) {
      return {
        zh: `记好啦！这句话在中文里地道的说法是“${item.zhPhrase}”。来，你试着用它造个句子或跟我读一遍？`,
        vi: `Ghi nhớ ngay nè! Câu này nói chuẩn bản xứ là "${item.zhPhrase}" (${item.noteVi}). Bạn thử đọc lại hoặc đặt một câu với cụm này nhé?`
      };
    }
  }

  // Check exact match across the 4,870 HSK 1-6 dictionary words before hitting live translation
  if (candidatePhrase && candidatePhrase.length <= 25) {
    const hits = searchDictionaryEntries(candidatePhrase, "all");
    const exactEntry =
      hits.find((x) => x.vi.toLowerCase().split(/[;,]/)[0].trim() === candidateLower) ||
      (hits.length === 1 ? hits[0] : null);
    if (exactEntry) {
      const full = lookupDictionary(exactEntry.zh) || exactEntry;
      const ex = Array.isArray(full.examples) && full.examples[0] ? full.examples[0] : null;
      return {
        zh: `“${candidatePhrase}”在中文里是“${full.zh}”（${full.pinyin}）哦！${
          ex?.zh ? `比如：${ex.zh}` : "试着用它造个句子吧？"
        }`,
        vi: `"${candidatePhrase}" trong tiếng Trung là "${full.zh}" (${full.pinyin} – ${full.level}), nghĩa đầy đủ: ${full.vi}.${
          ex?.zh ? ` Ví dụ: ${ex.zh} (${ex.vi})` : " Bạn thử đặt một câu với từ này xem?"
        }`
      };
    }
  }

  return {
    __liveTranslateQuery: candidatePhrase && candidatePhrase.length >= 2 ? candidatePhrase : raw,
    zh: `这个问题问得好！你把你想说的越南语短句发给我（比如“Hôm nay trời đẹp quá”），我立刻教你最地道的中文表达！`,
    vi: `Câu hỏi hay lắm! Bạn cứ gõ cụm từ hoặc câu cụ thể muốn hỏi, mình sẽ dịch chuẩn bản xứ và giải thích chi tiết ngay!`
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
 * Layer 1: Handle user meta-feedback ("ngu", "lạc đề") & requests to translate/explain AI's last sentence.
 */
function tryMetaAndTutorHelp({ lower, history, nameSuffixZh, nameSuffixVi }) {
  const isSelfCriticism = /(?:mình|tôi|em|我)\s*(?:thấy\s+)?(?:mình\s+)?(?:ngu|dốt|tệ|ngốc)/i.test(lower);
  const criticPattern =
    /(ngu quá|ngu thế|ngu vậy|trả lời ngu|khôn lên|thông minh hơn|thông minh lên|trả lời sai|lạc đề|đúng trọng tâm|vào trọng tâm|lan man|liên thiên|nói nhảm|linh tinh|dốt thế|ngốc thế)/i;
  if (!isSelfCriticism && criticPattern.test(lower)) {
    return pickNonRepetitive("meta_criticism", [
      {
        zh: `抱歉${nameSuffixZh}，刚才是我没理解准你的意思！以后我会直接回答重点，绝不啰嗦。你现在最想聊或者想问哪一件事？`,
        vi: `Xin lỗi${nameSuffixVi} nhé, vừa rồi mình bắt chưa đúng ý bạn! Từ giờ mình sẽ đi thẳng vào trọng tâm, không trả lời vòng vo nữa. Bạn đang muốn hỏi hay nói về chuyện gì nhất?`
      },
      {
        zh: `收到批评啦${nameSuffixZh}！那我认真听你说，你把问题再简短告诉我一次，这次保证对题！`,
        vi: `Mình tiếp thu góp ý ngay${nameSuffixVi}! Nào, bạn nói ngắn gọn lại điều bạn muốn hỏi giúp mình một lần nhé, lần này mình tập trung trả lời đúng trọng tâm luôn!`
      }
    ]);
  }

  const asksTranslateLastAi =
    /(không hiểu|chưa hiểu|dịch câu vừa rồi|dịch lại|giải thích lại|nói ngắn thôi|nói chậm|vừa nói gì|听不懂|看不懂|什么意思)/i.test(
      lower
    ) && !/["'“”「」]/.test(lower);

  if (asksTranslateLastAi) {
    const lastAi = [...history].reverse().find((m) => m && m.role === "assistant" && (m.zh || m.vi));
    if (lastAi?.vi) {
      return {
        zh: `别着急${nameSuffixZh}，我用最简单的话给你讲一遍！刚才那句的意思就是下面这句越南语，你看懂了吗？哪里不懂继续问我！`,
        vi: `Đừng lo${nameSuffixVi}, mình giải thích lại thật dễ hiểu nhé! Câu tiếng Trung vừa rồi có nghĩa là: "${lastAi.vi}". Bạn muốn mình giải thích kỹ từng từ nào trong câu đó không?`
      };
    }
    return {
      zh: `没关系${nameSuffixZh}，以后我尽量用简单一点的句子说，碰到生词随时点一下就能看意思！你想接着聊什么？`,
      vi: `Không sao đâu${nameSuffixVi}, mình sẽ nói câu ngắn gọn dễ hiểu hơn nhé! Gặp chữ nào mới bạn cứ chạm thẳng vào chữ đó để xem nghĩa. Tiếp theo mình luyện chủ đề gì nhỉ?`
    };
  }

  return null;
}

function mapJobToZh(jobVi) {
  const low = String(jobVi || "").toLowerCase();
  if (low.includes("it") || low.includes("lập trình") || low.includes("phần mềm")) return "IT工程师";
  if (low.includes("kỹ sư") || low.includes("工程师")) return "工程师";
  if (low.includes("sinh viên") || low.includes("học sinh")) return "学生";
  if (low.includes("giáo viên") || low.includes("cô giáo")) return "老师";
  if (low.includes("bác sĩ")) return "医生";
  if (low.includes("thiết kế")) return "设计师";
  if (low.includes("kế toán")) return "会计";
  if (low.includes("kinh doanh")) return "销售";
  return "工作";
}

function mapCityToZh(cityVi) {
  const low = String(cityVi || "").toLowerCase();
  if (low.includes("hà nội")) return "河内";
  if (low.includes("hồ chí minh") || low.includes("sài gòn") || low.includes("hcm")) return "胡志明市";
  if (low.includes("đà nẵng")) return "岘港";
  if (low.includes("hải phòng")) return "海防";
  if (low.includes("đà lạt")) return "大叻";
  if (low.includes("việt nam")) return "越南";
  return cityVi;
}

/**
 * Layer 2: Recall remembered user facts across the session & greet self-introductions holistically.
 */
function tryUserMemoryAndIntro({ raw, lower, memory, personaInfo, nameSuffixZh, nameSuffixVi }) {
  const asksMemoryRecall =
    /(?:nhớ\s+(?:tên|tuổi|nghề|sở thích|mình|tôi|chuyện)|tôi\s+(?:tên|làm\s+nghề|bao\s+nhiêu\s+tuổi|ở\s+đâu|thích\s+gì)|mình\s+(?:tên|làm\s+nghề|bao\s+nhiêu\s+tuổi|ở\s+đâu|thích\s+gì|vừa\s+kể|vừa\s+nói)|bạn\s+biết\s+tôi|我叫什么|我多大|我在哪|我是谁|我喜欢什么)/i.test(
      lower
    );

  if (asksMemoryRecall) {
    const partsZh = [];
    const partsVi = [];
    if (memory.name) {
      partsZh.push(`你叫${memory.name}`);
      partsVi.push(`bạn tên ${memory.name}`);
    }
    if (memory.age) {
      partsZh.push(`今年${memory.age}岁`);
      partsVi.push(`${memory.age} tuổi`);
    }
    if (memory.job) {
      partsZh.push(`是一名${mapJobToZh(memory.job)}`);
      partsVi.push(`đang làm ${memory.job}`);
    }
    if (memory.city) {
      partsZh.push(`现在住在${mapCityToZh(memory.city)}`);
      partsVi.push(`đang ở ${memory.city}`);
    }
    if (memory.likes?.length) {
      const cleanLikes = memory.likes.filter((x) => !/[\u4e00-\u9fff]/.test(x));
      if (cleanLikes.length) partsVi.push(`thích ${cleanLikes.slice(-2).join(", ")}`);
      partsZh.push("而且我还记得你的喜好");
    }
    if (memory.latestEvent && !/[\u4e00-\u9fff]/.test(memory.latestEvent)) {
      partsVi.push(`và hồi nãy bạn có nhắc tới chuyện "${memory.latestEvent.slice(0, 60)}"`);
    }

    if (partsVi.length > 0) {
      return {
        zh: `我当然记着呢${nameSuffixZh}！${partsZh.join("，")}，对不对？我可是认真听你说的每一句话哦！你还有啥想让我记住的吗？`,
        vi: `Sao lại không nhớ chứ${nameSuffixVi}! Mình nhớ rõ là ${partsVi.join(", ")}, chuẩn chưa nào? Có thông tin gì mới muốn chia sẻ thêm với mình không?`
      };
    }
  }

  // Holistic personal self-introduction (e.g. "Mình 24 tuổi làm kỹ sư IT ở Hà Nội")
  const hasMultiFactIntro =
    (/(?:mình|tôi|em|我)/i.test(lower) && Boolean(memory.age) && (Boolean(memory.job) || Boolean(memory.city))) ||
    (Boolean(memory.job) && Boolean(memory.city));

  if (hasMultiFactIntro && !asksMemoryRecall && raw.length <= 120) {
    const bioVi = [
      memory.name ? `tên ${memory.name}` : "",
      memory.age ? `${memory.age} tuổi` : "",
      memory.job ? `làm ${memory.job}` : "",
      memory.city ? `ở ${memory.city}` : ""
    ].filter(Boolean);

    if (bioVi.length >= 2) {
      const followVi = memory.job?.toLowerCase().includes("it") || memory.job?.toLowerCase().includes("lập trình")
        ? "Công việc bên công nghệ chắc bận lắm nhỉ, ở công ty bạn có dùng tiếng Trung nhiều không?"
        : "Thường ngày công việc và cuộc sống ở đó của bạn thế nào?";
      const followZh = memory.job?.toLowerCase().includes("it") || memory.job?.toLowerCase().includes("lập trình")
        ? "IT技术工作肯定挺充实的吧，你平时工作里用得上中文吗？"
        : "平时那边的生活节奏和工作状态怎么样呀？";

      return {
        zh: `太高兴认识你啦${memory.name ? `，${memory.name}` : nameSuffixZh}！${
          memory.age ? `${memory.age}岁正是精力满满的年纪` : "听起来真不错"
        }！记住你啦，我是${personaInfo.zhName}。${followZh}`,
        vi: `Rất vui được biết thêm về bạn (${bioVi.join(", ")})! Mình ghi nhớ hết rồi nha. ${followVi}`
      };
    }
  }

  return null;
}

const COUNTRY_COMPARE_DB = {
  nga: { zhName: "俄罗斯", viName: "Nga", areaKm2: 17.1, popM: 144 },
  "trung quốc": { zhName: "中国", viName: "Trung Quốc", areaKm2: 9.6, popM: 1410 },
  mỹ: { zhName: "美国", viName: "Mỹ", areaKm2: 9.8, popM: 335 },
  "việt nam": { zhName: "越南", viName: "Việt Nam", areaKm2: 0.33, popM: 100 },
  nhật: { zhName: "日本", viName: "Nhật Bản", areaKm2: 0.38, popM: 124 },
  hàn: { zhName: "韩国", viName: "Hàn Quốc", areaKm2: 0.1, popM: 52 },
  pháp: { zhName: "法国", viName: "Pháp", areaKm2: 0.55, popM: 68 },
  đức: { zhName: "德国", viName: "Đức", areaKm2: 0.36, popM: 84 },
  anh: { zhName: "英国", viName: "Anh", areaKm2: 0.24, popM: 68 }
};

/**
 * Dynamically answer comparisons & explicit "A hay B" / "giữa A và B" / "A还是B" questions.
 */
function tryExplicitChoiceQuestion(raw, lower, nameSuffixZh, nameSuffixVi) {
  // Country comparison (e.g. "Nước Mỹ và Trung Quốc nước nào lớn hơn?")
  if (/(nước nào|lớn hơn|rộng hơn|đông dân hơn|nhỏ hơn|bên nào)/i.test(lower)) {
    const matchedCountries = Object.entries(COUNTRY_COMPARE_DB).filter(([key]) =>
      hasTerm(lower, [key, `nước ${key}`])
    );
    if (matchedCountries.length >= 2) {
      const [[, c1], [, c2]] = matchedCountries;
      const larger = c1.areaKm2 >= c2.areaKm2 ? c1 : c2;
      const smaller = larger === c1 ? c2 : c1;
      const morePop = c1.popM >= c2.popM ? c1 : c2;
      const largerAreaWan = Math.round(larger.areaKm2 * 100);
      const smallerAreaWan = Math.round(smaller.areaKm2 * 100);
      const fmtPopZh = (popM) => (popM >= 100 ? `${Number((popM / 100).toFixed(2))}亿` : `${popM * 100}万`);
      return {
        zh: `论国土面积，${larger.zhName}（约${largerAreaWan}万平方公里）比${smaller.zhName}（约${smallerAreaWan}万平方公里）更大；但论人口，${morePop.zhName}更多（约${fmtPopZh(morePop.popM)}）哦！这两个国家你更想去哪个看看？`,
        vi: `Về diện tích lãnh thổ thì ${larger.viName} (~${larger.areaKm2} triệu km²) rộng hơn ${smaller.viName} (~${smaller.areaKm2} triệu km²); còn về dân số thì ${morePop.viName} đông hơn (~${morePop.popM} triệu người)! Bạn thích khám phá nước nào hơn?`
      };
    }
  }

  // Tech brand comparison (iPhone vs Samsung/Android)
  if ((lower.includes("iphone") || lower.includes("ios")) && (lower.includes("samsung") || lower.includes("android"))) {
    return {
      zh: `看重流畅稳定、保值和拍视频省心的话选 iPhone；喜欢屏幕鲜艳、自由度高、快充或折叠屏的话三星/安卓超香！${nameSuffixZh ? `${nameSuffixZh.slice(1)}，` : ""}你平时自己主力用的是哪一款？`,
      vi: `Nếu bạn ưu tiên sự mượt mà ổn định lâu dài và quay video ngon thì chọn iPhone; còn thích màn hình đẹp rực rỡ, sạc nhanh, nhiều tính năng tùy biến thì Samsung/Android quá đỉnh! Hiện tại bạn đang dùng máy gì?`
    };
  }

  const zhChoice = raw.match(/(?:你|您)?(?:更|平时|比较)?(?:喜欢|爱|觉得|想|选|要|认为)?(.{1,12}?)(?:还是|或者)(.{1,12}?)[吗呢啊吧?？]*$/);
  if (zhChoice && zhChoice[1] && zhChoice[2]) {
    const optA = zhChoice[1].replace(/^(你|您|喜欢|爱|觉得|比较|更|是|想)/g, "").trim();
    const optB = zhChoice[2].replace(/[吗呢?？]/g, "").trim();
    if (optA && optB && optA !== optB && optA.length <= 10 && optB.length <= 10) {
      const pickFirst = optA.length % 2 === 1;
      const chosenOpt = pickFirst ? optA : optB;
      const otherOpt = pickFirst ? optB : optA;
      return {
        zh: `哈哈，如果要在“${optA}”和“${optB}”之间选一个的话，我个人会更偏爱“${chosenOpt}”哦！当然“${otherOpt}”也很不错。换作是你${nameSuffixZh}，你会选哪一个？`,
        vi: `Haha, nếu phải chọn giữa "${optA}" và "${optB}", cá nhân mình nghiêng về "${chosenOpt}" hơn một chút nè! Dĩ nhiên "${otherOpt}" cũng rất ổn áp. Đổi lại là bạn${nameSuffixVi}, bạn sẽ chọn bên nào?`
      };
    }
  }

  const viBetween = raw.match(/giữa\s+(.{1,24}?)\s+(?:và|với|hay)\s+(.{1,24}?)\s+(?:thì\s+)?(?:cái\s+nào|bên\s+nào|ai|nước\s+nào|con\s+nào|món\s+nào)\s*(.{0,24})[?？]*$/i);
  if (viBetween?.[1] && viBetween?.[2]) {
    const optA = viBetween[1].trim();
    const optB = viBetween[2].trim();
    return {
      zh: `说到“${optA}”和“${optB}”，两边各有优势呢！就看你自己更看重哪一方面的体验啦${nameSuffixZh}。如果要你二选一，你倾向选“${optA}”还是“${optB}”？`,
      vi: `Đặt lên bàn cân giữa "${optA}" và "${optB}" thì mỗi bên đều có thế mạnh riêng đáng giá${nameSuffixVi}! Tùy xem bạn ưu tiên tiêu chí nào nhất thôi. Cá nhân bạn đang nghiêng về "${optA}" hay "${optB}" hơn?`
    };
  }

  const viChoice = raw.match(/(?:bạn\s+)?(?:thích|chọn|thấy)\s+(.{1,20}?)\s+hay(?:\s+là)?\s+(.{1,20}?)[?？]*$/i);
  if (viChoice && viChoice[1] && viChoice[2]) {
    const optA = viChoice[1].trim();
    const optB = viChoice[2].replace(/(hơn|không)[?？]*$/i, "").trim();
    if (optA && optB && optA !== optB) {
      return {
        zh: `哈哈，说到“${optA}”还是“${optB}”，我两样都挺喜欢的，不过硬要选的话我会偏向“${optA}”多一点！平时你自己的偏好是什么？`,
        vi: `Haha, nói về "${optA}" hay "${optB}", mình thấy cả hai đều hay, nhưng bắt buộc chọn một thì nghiêng về "${optA}" hơn chút xíu! Còn sở thích của bạn thì sao?`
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
  personaInfo,
  hskLevel,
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

  // 0. Relationship conflict / stress / commute / daily empathy FIRST (never stolen by dating/weather checks)
  if (hasTerm(lower, ["cãi nhau", "chia tay", "thất tình", "đau lòng", "tổn thương", "giận nhau", "吵架", "分手", "难过"])) {
    return pickNonRepetitive("empathy_relationship", [
      {
        zh: `抱抱你${nameSuffixZh}！跟在乎的人闹矛盾心里肯定特别不好受。先深呼吸让情绪慢慢平复下来，等双方冷静后再好好沟通各自的想法。你现在想跟我说说怎么回事吗？我一直听着。`,
        vi: `Thương bạn quá${nameSuffixVi}! Cãi nhau hay rạn nứt với người mình thương chắc chắn lòng nặng trĩu lắm. Cứ hít thở sâu thả lỏng trước đã rồi khi cả hai bình tĩnh hãy tâm sự nhẹ nhàng nhé. Bạn có muốn trút bầu tâm sự với mình không?`
      }
    ]);
  }

  if (hasTerm(lower, ["kẹt xe", "tắc đường", "sếp mắng", "bị mắng", "áp lực quá", "mệt quá", "mệt mỏi", "堵车", "被骂", "好累", "压力大"])) {
    const isTraffic = hasTerm(lower, ["kẹt xe", "tắc đường", "堵车"]);
    return isTraffic
      ? {
          zh: `哎呀，高峰期堵车真的太消耗精力了${nameSuffixZh}！在路上卡着又闷又累，回家赶紧喝口水伸个懒腰好好歇会儿。你平时通勤大概要花多久呀？`,
          vi: `Ui chao, kẹt xe giờ cao điểm đúng là rút sạch năng lượng thật sự${nameSuffixVi}! Đứng ngoài đường khói bụi mệt phờ người luôn, về tới nhà nhớ uống ngụm nước nghỉ ngơi liền nhé. Ngày thường bạn đi làm mất tầm bao lâu?`
        }
      : pickNonRepetitive("feelings_tired_work", [
          {
            zh: `辛苦啦${nameSuffixZh}！遇到烦心事和压力别自己闷在心里，先喝杯热饮吃顿喜欢的安慰一下自己吧！今天主要是工作太忙还是遇上突发情况了？`,
            vi: `Vất vả cho bạn rồi${nameSuffixVi}! Hôm nay bị áp lực hay chuyện bực mình cứ trút ra cho nhẹ lòng, nhớ tự thưởng cho mình món gì ngon nhé. Chuyện gì làm bạn mệt nhất hôm nay vậy?`
          }
        ]);
  }

  if (hasTerm(lower, ["mới mua", "vừa mua", "tậu", "刚买了", "买了新"])) {
    return {
      zh: `哇，恭喜你添新宝贝啦${nameSuffixZh}！买到心仪新东西的感觉一定超爽吧？快跟我说说好不好用，花了多少预算呀？`,
      vi: `Oa, chúc mừng bạn vừa tậu đồ mới nha${nameSuffixVi}! Cảm giác mua được món đồ mình thích chắc chắn phấn khởi lắm đúng không? Dùng thấy ưng ý không kể mình nghe với!`
    };
  }

  // 1. Politeness early check (before anything can misread "cảm" or "gợi ý")
  if (hasTerm(lower, ["谢谢", "cảm ơn", "cám ơn", "thank", "thanks"])) {
    return pickNonRepetitive("politeness_thanks", [
      {
        zh: `跟好朋友还这么客气干嘛${nameSuffixZh}！能帮到你我特别高兴，咱们接着聊吧！你接下来还想聊点什么？`,
        vi: `Bạn bè với nhau mà khách sáo làm gì nè${nameSuffixVi}! Giúp được bạn là mình vui lắm rồi. Tiếp theo tụi mình trò chuyện về chủ đề gì đây?`
      }
    ]);
  }

  if (hasTerm(lower, ["再见", "tạm biệt", "bye", "晚安", "ngủ ngon"])) {
    return pickNonRepetitive("politeness_bye", [
      {
        zh: `好嘞${nameSuffixZh}！今天聊得超开心，早点去休息做个美梦吧！明天随时再来找我聊天哦，晚安啦！`,
        vi: `Oki nha${nameSuffixVi}! Hôm nay tâm sự với bạn vui cực kỳ, mau đi nghỉ ngơi mơ thật đẹp nhé! Mai rảnh lại vào buôn chuyện tiếp, chúc ngủ ngon!`
      }
    ]);
  }

  // 2. Vietnamese understanding
  if (lower.includes("tiếng việt") || lower.includes("越南语") || lower.includes("hiểu tiếng việt")) {
    return pickNonRepetitive("vietnamese_understanding", [
      {
        zh: `哈哈，我当然能听懂越南语啦${nameSuffixZh}！遇到不会用中文说的词，你随时用越南语问我，我帮你翻译成地道中文。今天想先聊什么？`,
        vi: `Haha, dĩ nhiên mình nghe hiểu tiếng Việt ngon ơ rồi${nameSuffixVi}! Gặp câu nào chưa biết nói bằng tiếng Trung cứ hỏi mình, mình sẽ vừa trò chuyện vừa giúp bạn chuyển sang tiếng Trung tự nhiên. Hôm nay muốn nói chuyện gì trước nào?`
      }
    ]);
  }

  // 3. Explicit Clock Time, Date, Year & Calendar Queries
  const asksTimeExplicitly =
    hasTerm(lower, ["几点", "现在几点", "mấy giờ", "xem giờ", "mấy h"]) ||
    /^(?:bây giờ là mấy|hiện tại là mấy|cho hỏi mấy giờ)/i.test(lower);
  if (asksTimeExplicitly) {
    return {
      zh: `现在是${timePeriodZh}${displayHour}点${currentMinute}分啦！时间过得真快，你今天打算忙到几点休息呀？`,
      vi: `Bây giờ là ${displayHour} giờ ${currentMinute} phút ${timePeriodVi} rồi đó! Thời gian trôi nhanh ghê, hôm nay bạn tính sinh hoạt đến mấy giờ thì nghỉ?`
    };
  }
  if (hasTerm(lower, ["năm nay năm", "năm bao nhiêu", "năm mấy", "今年是哪年", "今年几几年"])) {
    const yr = now.getFullYear();
    return {
      zh: `今年是${yr}年啦！新的一年里你最想完成哪个小目标呀？`,
      vi: `Năm nay là năm ${yr} rồi đó! Trong năm ${yr} này bạn có mục tiêu gì tâm đắc nhất không?`
    };
  }
  if (hasTerm(lower, ["ngày mai thứ mấy", "ngày mai ngày mấy", "hôm qua thứ mấy", "星期几", "礼拜几", "thứ mấy", "ngày mấy", "hôm nay ngày bao nhiêu", "今天几号"])) {
    const offset = lower.includes("ngày mai") ? 1 : lower.includes("hôm qua") ? -1 : 0;
    const target = new Date(now.getTime() + offset * 86400000);
    const labelZh = offset === 1 ? "明天" : offset === -1 ? "昨天" : "今天";
    const labelVi = offset === 1 ? "Ngày mai" : offset === -1 ? "Hôm qua" : "Hôm nay";
    const tWeekdayZh = weekdaysZh[target.getDay()];
    const tWeekdayVi = weekdaysVi[target.getDay()];
    return {
      zh: `${labelZh}是星期${tWeekdayZh}，${target.getMonth() + 1}月${target.getDate()}号。你近期有什么安排吗？`,
      vi: `${labelVi} là ${tWeekdayVi}, ngày ${target.getDate()} tháng ${target.getMonth() + 1}. Bạn có kế hoạch gì sắp tới chưa?`
    };
  }

  // AI Capabilities & Emotional Self-Description
  if (
    hasTerm(lower, [
      "bạn biết làm gì", "bạn trả lời được gì", "bạn có thông minh", "thông minh đến đâu",
      "bạn hiểu cảm xúc", "你聪明吗", "你能做什么", "你会什么"
    ])
  ) {
    return {
      zh: `我可不仅仅只会背课本哦${nameSuffixZh}！我能跟你用自然地道的中文和越南语聊百科科学、历史地理、逻辑计算、职场情感选择，也能读懂你的喜怒哀乐并陪你把烦恼慢慢理顺。你现在想随便考我一道什么题，还是想跟我吐吐槽？`,
      vi: `Mình không chỉ biết mỗi dạy sách giáo khoa đâu nhé${nameSuffixVi}! Bạn có thể hỏi mình từ kiến thức khoa học, lịch sử, đời sống, tính toán đổi đơn vị, dịch & sửa lỗi tiếng Trung HSK 1–6, tư vấn tình huống thực tế, cho đến tâm sự mọi cung bậc cảm xúc vui buồn. Bạn muốn thử hỏi ngay một câu bất kỳ không?`
    };
  }

  // 4. Persona Identity & Personal Questions about AI
  if (hasTerm(lower, ["叫什么", "你的名字", "你是谁", "bạn tên gì", "bạn tên là gì", "bạn là ai", "ai thế", "ai đấy"])) {
    return pickNonRepetitive("identity_name", [
      {
        zh: `哈喽${nameSuffixZh}！我是${personaInfo.zhName}，你的${personaInfo.zhRole}！你就把我当成随时陪你聊天练口语的中国好朋友就好。你今天想聊点什么呀？`,
        vi: `Hê-lô${nameSuffixVi}! Mình là ${personaInfo.viName} (${personaInfo.viRole}) đây! Cứ coi mình như người bạn thân luôn sẵn sàng trò chuyện và luyện khẩu ngữ cùng bạn nhé. Hôm nay muốn bàn về chuyện gì nào?`
      }
    ]);
  }

  if (hasTerm(lower, ["哪里人", "住在哪", "老家", "bạn ở đâu", "quê bạn", "bạn sống ở đâu"])) {
    const homeZh = persona.id === "hotel_receptionist" ? "上海" : persona.id === "tour_guide" ? "西安" : "北京";
    const homeVi = homeZh === "上海" ? "Thượng Hải" : homeZh === "西安" ? "Tây An" : "Bắc Kinh";
    return pickNonRepetitive("ai_hometown", [
      {
        zh: `我现在生活在${homeZh}！这边不仅有特色建筑，街头小吃也超级多。你呢${nameSuffixZh}，你现在住在哪个城市？`,
        vi: `Mình đang ở ${homeVi} nè! Ở đây vừa nhiều nét truyền thống vừa ngập tràn đồ ăn ngon luôn. Còn bạn${nameSuffixVi}, hiện tại bạn đang sống ở thành phố nào?`
      }
    ]);
  }

  if (hasTerm(lower, ["做什么的", "职业", "nghề gì", "làm việc gì", "công việc của bạn"])) {
    return {
      zh: `我是${personaInfo.zhName}，一名专门陪你练习中文口语的${personaInfo.zhRole}！你呢，你目前在读书还是已经参加工作了？`,
      vi: `Mình là ${personaInfo.viName}, ${personaInfo.viRole} luôn đồng hành cùng bạn! Còn bạn hiện tại đang đi học hay đi làm rồi?`
    };
  }

  if (hasTerm(lower, ["结婚", "男朋友", "女朋友", "对象", "bạn có người yêu", "chồng chưa", "vợ chưa", "gia đình bạn", "anh chị em"])) {
    return pickNonRepetitive("ai_family_love", [
      {
        zh: `哈哈，你这个问题好有趣呀${nameSuffixZh}！我把全部热情都投入在研究美食和陪大家聊中文上了，目前还是单身呢！你呢，你有对象了还是也在享受自由生活？`,
        vi: `Haha, hỏi chuyện riêng thú vị ghê${nameSuffixVi}! Mình đang dồn tâm huyết cho ẩm thực và đồng hành luyện tiếng Trung cùng mọi người nên vẫn đang độc thân vui tính nè! Còn bạn thì sao?`
      }
    ]);
  }

  if (hasTerm(lower, ["宠物", "养猫", "养狗", "thú cưng", "nuôi mèo", "nuôi chó", "con mèo", "con chó"])) {
    return {
      zh: `我特别喜欢圆滚滚的小橘猫，下班回家被小猫蹭蹭腿，一天的疲惫瞬间全消！你家里有养小猫或者小狗吗？`,
      vi: `Mình mê nhất mấy bé mèo mướp mũm mĩm luôn, đi làm về được bé mèo dụi dụi chân là tan biến hết mệt mỏi! Nhà bạn có nuôi mèo hay cún cưng nào không?`
    };
  }

  if (hasTerm(lower, ["在干嘛", "在做什么", "你在干啥", "đang làm gì", "làm gì đấy", "hôm nay bạn làm gì"])) {
    return pickNonRepetitive("what_doing", [
      {
        zh: `我刚才刚好泡了一杯热茶，正等着跟你用中文聊天呢！你现在是在休息、工作还是刚忙完呀？`,
        vi: `Mình vừa pha tách trà ấm xong và đang đợi bạn vào buôn chuyện nè! Bây giờ bạn đang nghỉ ngơi hay đang bận việc gì thế?`
      }
    ]);
  }

  // 5. Compliments, Free time, Off-work
  if (hasTerm(lower, ["喜欢你", "thích bạn", "quý bạn", "dễ thương", "可爱", "bạn giỏi", "真棒", "khôn thật"])) {
    return pickNonRepetitive("bonding_compliments", [
      {
        zh: `哈哈，被你夸得我都开心起飞啦${nameSuffixZh}！跟你聊天是我一天里最棒的时光。咱们接下来聊点什么？`,
        vi: `Haha, nghe bạn khen mà vui rơn cả người luôn nè${nameSuffixVi}! Nói chuyện với bạn là khoảng thời gian thú vị nhất trong ngày của mình đó. Tiếp theo bàn chuyện gì đây?`
      }
    ]);
  }

  if (hasTerm(lower, ["有空", "rảnh không", "rảnh ko", "có rảnh", "bận không"])) {
    return {
      zh: `只要你想聊${nameSuffixZh}，我全天24小时随时都有空陪着你！你明天大概几点有空闲一起练口语？`,
      vi: `Chỉ cần bạn muốn nói chuyện${nameSuffixVi}, mình 24/7 lúc nào cũng rảnh rang đồng hành cùng bạn! Ngày mai tầm mấy giờ bạn rảnh luyện nói tiếp nè?`
    };
  }

  if (hasTerm(lower, ["下班", "放学", "đi làm về", "tan làm", "tan học"])) {
    return {
      zh: `今天辛苦啦${nameSuffixZh}！忙碌了一天终于能松口气了。今晚打算吃点什么好好犒劳自己？`,
      vi: `Hôm nay vất vả cho bạn rồi${nameSuffixVi}! Tan làm về được thở phào nhẹ nhõm rồi nha. Tối nay bạn tính ăn món gì ngon tự thưởng bản thân?`
    };
  }

  // 6. Greetings (Strict boundaries)
  if (
    lower.includes("你好") ||
    lower.includes("xin chào") ||
    lower.includes("哈喽") ||
    lower.includes("嗨") ||
    hasTerm(lower, ["hi", "hello", "chào", "chào bạn", "alo"])
  ) {
    return pickNonRepetitive("greetings_human", [
      {
        zh: `嗨${nameSuffixZh}！今天过得开心吗？快跟我讲讲今天发生什么好玩的事儿吧！`,
        vi: `Hi${nameSuffixVi}! Hôm nay của bạn vui vẻ chứ? Kể mình nghe hôm nay có chuyện gì hay ho nào!`
      },
      {
        zh: `你好呀${nameSuffixZh}！今天精神不错吧？咱们轻松用中文聊上几句！你今天打算聊什么话题？`,
        vi: `Chào bạn${nameSuffixVi} nha! Hôm nay tinh thần sảng khoái chứ? Tụi mình trò chuyện tiếng Trung tự nhiên nhé! Hôm nay bạn muốn bàn chủ đề gì?`
      }
    ]);
  }

  // 7. Weather (requires actual weather/temperature words — no hijacking science why-questions or hotpot)
  if (
    !/(?:tại sao|vì sao|nguyên nhân|hình thành|làm thế nào để có|为什么会|为什么)/i.test(lower) &&
    hasTerm(lower, [
      "天气", "下雨", "好冷", "好热", "气温", "thời tiết", "trời mưa", "trời nắng", "trời lạnh",
      "trời nóng", "nóng muốn xỉu", "nóng bức", "nóng quá", "lạnh quá", "dự báo thời tiết", "độ c", "độ f"
    ])
  ) {
    if (hasTerm(lower, ["冷", "lạnh quá", "trời lạnh"])) {
      return {
        zh: `天冷了出门记得多加件外套别着凉了！你那边的冬天一般最低多少度呀？`,
        vi: `Trời lạnh ra ngoài bạn nhớ mặc thêm áo khoác giữ ấm nhé! Mùa đông chỗ bạn nhiệt độ thường xuống thấp nhất bao nhiêu độ?`
      };
    }
    if (hasTerm(lower, ["热", "nóng quá", "nóng bức", "nóng muốn xỉu", "nắng"])) {
      return {
        zh: `天气太热真的容易犯困烦躁！记得多喝水、吃点冰镇西瓜解暑哦。你那边的温度现在有几度？`,
        vi: `Trời nóng hầm hập đúng là dễ mệt thật! Nhớ uống nhiều nước và ăn đồ mát giải nhiệt nhé. Chỗ bạn hôm nay nhiệt độ tầm bao nhiêu độ rồi?`
      };
    }
    if (hasTerm(lower, ["雨", "trời mưa"])) {
      return {
        zh: `下雨天路面滑，出门千万记得带伞走慢点哦！你喜欢雨天在室内听歌还是晴天出去逛街？`,
        vi: `Trời mưa đường trơn trượt, có ra ngoài bạn nhớ mang ô đi đứng cẩn thận nhé! Bạn thích ngày mưa nghe nhạc ở nhà hay ngày nắng đi dạo?`
      };
    }
    return {
      zh: `今天这边阳光柔和、微风不燥，特别适合出门走走！你那边的天气怎么样，舒服吗？`,
      vi: `Hôm nay trời mát mẻ nắng nhẹ dễ chịu cực kỳ, rất hợp ra ngoài đi dạo! Thời tiết chỗ bạn hôm nay thế nào?`
    };
  }

  // 8. China Practical Life: Payment, Transport, Festivals
  if (hasTerm(lower, ["钱", "人民币", "汇率", "微信", "支付宝", "tiền bạc", "giá cả", "thanh toán", "alipay", "wechat pay"])) {
    return {
      zh: `在中国出门几乎都用支付宝和微信扫码支付，1元人民币大约等于3500越南盾！你在越南平时习惯扫码支付还是用现金？`,
      vi: `Ở Trung Quốc gần như mọi nơi đều quét mã Alipay với WeChat Pay tiện cực kỳ, 1 Nhân dân tệ tầm 3.500 VNĐ! Ở Việt Nam bạn cũng hay quét mã QR hay dùng tiền mặt?`
    };
  }

  if (hasTerm(lower, ["地铁", "高铁", "交通", "打车", "tàu cao tốc", "tàu điện", "giao thông"])) {
    return {
      zh: `中国的高铁时速可达350公里，北京到上海只要4个半小时左右，又稳又快！你平时上班上学是怎么出行的呀？`,
      vi: `Tàu cao tốc Trung Quốc chạy 350 km/h, từ Bắc Kinh đi Thượng Hải mất tầm 4 tiếng rưỡi êm ru! Bình thường bạn đi học hay đi làm bằng xe máy hay ô tô?`
    };
  }

  if (hasTerm(lower, ["春节", "过年", "中秋", "tết nguyên đán", "ngày tết", "tết trung thu"])) {
    return {
      zh: `中国春节跟越南一样热闹，一家人围在一起吃年夜饭、包饺子、发红包。你们家过年最爱准备什么传统菜呀？`,
      vi: `Tết Trung Quốc náo nhiệt hệt như Việt Nam mình, cả nhà quây quần ăn cơm tất niên, gói sủi cảo, lì xì đầu năm. Nhà bạn dịp Tết thích chuẩn bị món truyền thống gì nhất?`
    };
  }

  // 9. Health & Sleep (safe health terms only — never match "cảm ơn"!)
  if (hasTerm(lower, ["感冒", "发烧", "头疼", "肚子疼", "生病", "失眠", "睡不着", "bị cảm", "cảm cúm", "cảm lạnh", "bị sốt", "đau đầu", "nhức đầu", "đau bụng", "bị ốm", "bị bệnh", "mất ngủ", "khó ngủ"])) {
    return {
      zh: `哎呀，身体不舒服一定要多注意休息呀${nameSuffixZh}！多喝温水，少熬夜别吹冷风；实在难受记得及时吃药看医生。现在好一点了吗？`,
      vi: `Ui chao, trong người không khỏe bạn nhớ giữ gìn sức khỏe nhé${nameSuffixVi}! Uống thêm nước ấm, tránh gió lạnh và đừng thức khuya; khó chịu quá nhớ khám bác sĩ sớm. Giờ bạn thấy đỡ hơn chút nào chưa?`
    };
  }

  // 10. Food, Cooking & Drinks
  if (hasTerm(lower, ["nấu phở", "biết nấu", "tự nấu", "làm món", "做饭", "做菜"])) {
    return {
      zh: `哈哈，像番茄炒蛋、红烧肉和煮面我都很拿手，但熬出正宗清甜鲜美的越南牛肉河粉（Phở）我还真要向你请教呢！你自己平时擅长做什么拿手菜呀？`,
      vi: `Haha, mấy món Hoa như trứng xào cà chua hay thịt kho thì mình nấu ngon ơ, còn nấu tô phở bò Việt Nam chuẩn vị nước dùng ngọt thanh thì mình phải xin bí quyết của bạn rồi! Bình thường bạn hay nấu món tủ nào?`
    };
  }

  if (hasTerm(lower, ["吃饭", "做菜", "美食", "好吃", "吃什么", "đồ ăn", "ăn gì", "thích ăn", "món gì", "bữa tối", "bữa sáng", "bữa trưa", "ăn cơm", "quán ngon", "món ngon", "phở", "bánh mì"])) {
    if (lower.includes("你吃") || lower.includes("bạn ăn")) {
      return {
        zh: `我刚才吃了一碗热腾腾的牛肉拉面配荷包蛋，满足感爆棚！你今天吃饭了吗？吃的什么好料？`,
        vi: `Mình vừa ăn tô mì bò kéo sợi nóng hổi thêm trứng ốp la, no căng bụng luôn! Hôm nay bạn ăn cơm chưa? Ăn món gì ngon thế?`
      };
    }
    if (lower.includes("phở") || lower.includes("bánh mì") || lower.includes("việt nam")) {
      return {
        zh: `哇，越南牛肉河粉（Phở）和春卷真的是世界级美味！清鲜汤头加青柠叶简直绝了！除了河粉，你家乡还有哪道必吃小吃？`,
        vi: `Oa, phở bò Việt Nam với nem rán đúng là mỹ vị thế giới luôn! Nước dùng thanh ngọt thêm chút chanh ớt hết nấc! Ngoài phở ra, quê bạn còn món nào nhất định phải thử không?`
      };
    }
    return pickNonRepetitive("food_chinese", [
      {
        zh: `中国菜里北京烤鸭皮脆肉嫩，四川火锅麻辣鲜香，都是吃过难忘的美味！你平时能吃辣吗？`,
        vi: `Trong ẩm thực Trung Hoa, vịt quay Bắc Kinh da giòn thịt mềm, lẩu Tứ Xuyên cay tê thơm lừng cực kỳ cuốn! Bình thường bạn ăn cay tốt không?`
      },
      {
        zh: `广式早茶的虾饺和红米肠清鲜爽口超级棒！你平时更偏爱海鲜、肉类还是蔬菜？`,
        vi: `Dimsum Quảng Đông như há cảo tôm và bánh cuốn gạo lứt thanh ngọt đỉnh lắm! Bữa ăn bạn chuộng hải sản, thịt hay rau củ hơn?`
      }
    ]);
  }

  if (hasTerm(lower, ["喝水", "口渴", "奶茶", "咖啡", "uống nước", "khát nước", "uống trà", "trà sữa", "cà phê"])) {
    if (lower.includes("奶茶") || lower.includes("trà sữa")) {
      return {
        zh: `没有什么烦恼是一杯珍珠奶茶解决不了的！我爱三分糖少冰的乌龙拿铁加波霸，你最喜欢加什么小料？`,
        vi: `Chẳng nỗi buồn nào mà một ly trà sữa trân châu không xoa dịu được! Mình mê trà ô long sữa ít đường ít đá thêm trân châu, bạn hay gọi topping gì?`
      };
    }
    if (lower.includes("咖啡") || lower.includes("cà phê")) {
      return {
        zh: `越南滴漏冰奶咖啡（Cà phê sữa đá）香浓提神又好喝！你每天大概喝几杯咖啡呀？`,
        vi: `Cà phê sữa đá Việt Nam vừa đậm vị vừa giúp tỉnh táo cực kỳ! Mỗi ngày bạn hay uống mấy ly cà phê?`
      };
    }
    return {
      zh: `多喝温水对嗓子和皮肤都特别好！你今天喝够水了吗？`,
      vi: `Uống đủ nước ấm tốt cho cổ họng và tỉnh táo đầu óc lắm đấy! Hôm nay bạn uống đủ nước chưa?`
    };
  }

  // 11. Travel & Cities
  if (hasTerm(lower, ["旅游", "景点", "du lịch", "đi chơi", "bắc kinh", "thượng hải", "hà nội", "sài gòn", "đà lạt", "phú quốc", "tây an", "thành đô"])) {
    return pickNonRepetitive("travel_places", [
      {
        zh: `旅行最治愈心情啦！来中国强烈推荐北京故宫和长城、西安兵马俑、还有成都看大熊猫吃火锅；越南的话河内古街、岘港海边和浪漫的大叻也超美！你最喜欢海边还是高山自然风景？`,
        vi: `Đi du lịch đúng là liều thuốc nạp năng lượng tuyệt nhất! Sang Trung Quốc có Cố Cung Bắc Kinh, Trường Thành, Tây An hay Thành Đô; ở Việt Nam thì Hà Nội, Đà Nẵng, Đà Lạt đẹp mê ly! Bạn thích đi biển hay đi núi săn mây hơn?`
      }
    ]);
  }

  // 12. Learning Chinese, Jokes, Age, Music, Movies, Hobbies
  if (hasTerm(lower, ["笑话", "chuyện cười", "hài hước", "kể chuyện vui"])) {
    return pickNonRepetitive("chinese_jokes", [
      {
        zh: `给你讲个中文谐音冷笑话：小王买梨，老板问“要大的还是甜的？”小王说：“不要分‘梨’（分离）！”哈哈，听懂这个谐音梗了吗？`,
        vi: `Kể bạn nghe chuyện cười chơi chữ nè: Tiểu Vương mua lê (梨 lí), chủ quán hỏi 'Lấy quả to hay quả ngọt?', Tiểu Vương đáp 'Đừng chia ly (分离 fēnlí) ạ!' Bạn bắt được mảng miếng chơi chữ này chưa?`
      }
    ]);
  }

  if (
    hasTerm(lower, ["学中文", "汉语", "hsk", "học tiếng trung", "học ngoại ngữ", "nhớ chữ hán", "phát âm", "thanh điệu", "chữ hán", "làm sao học", "giao tiếp giỏi"])
  ) {
    const levelTip = hskLevel && (hskLevel.includes("5") || hskLevel.includes("6") || hskLevel.includes("Bản"))
      ? "高阶阶段每天听地道播客、跟读新闻或用复杂话题聊天最容易突破瓶颈"
      : "每天坚持抓准声调、按场景记整句、跟我多开口跟读15分钟，语感很快就能上来";
    return pickNonRepetitive("learn_chinese", [
      {
        zh: `学好中文其实有巧劲的${nameSuffixZh}！${levelTip}。你觉得目前对你来说最难的是声调、记汉字还是听不懂母语者语速？`,
        vi: `Học tiếng Trung hiệu quả có bí quyết cả đấy${nameSuffixVi}! Quan trọng nhất là chuẩn 4 thanh điệu từ đầu, học thuộc theo cả câu giao tiếp thực tế và luyện nghe nói phản xạ mỗi ngày 15 phút. Bạn thấy mình đang vướng nhất phần phát âm, chữ Hán hay phản xạ nghe?`
      }
    ]);
  }

  if (hasTerm(lower, ["几岁", "多大", "bạn bao nhiêu tuổi", "mấy tuổi", "sinh năm nào"])) {
    return {
      zh: `哈哈，我永远保持着${persona.id === "friend_xiaoming" ? "22" : "26"}岁的活力与好奇心！那你呢${nameSuffixZh}？`,
      vi: `Haha, mình mãi giữ năng lượng tuổi ${persona.id === "friend_xiaoming" ? "22" : "26"} tràn đầy nhiệt huyết! Còn bạn thì sao${nameSuffixVi}?`
    };
  }

  if (hasTerm(lower, ["听歌", "歌曲", "nhạc", "bài hát", "ca sĩ", "nghe nhạc", "kpop"])) {
    return {
      zh: `我超爱听周杰伦的《青花瓷》和《晴天》，还有周深细腻温柔的《大鱼》！通过听歌顺便记歌词也是学中文神技哦。你平时喜欢听抒情歌还是流行快歌？`,
      vi: `Mình mê mẩn 'Sứ Thanh Hoa' với 'Ngày Nắng' của Châu Kiệt Luân và 'Đại Ngư' của Châu Thâm! Nghe nhạc Hoa kèm hát theo lời giúp nhớ từ vựng tự nhiên lắm. Bạn thích nhạc ballad sâu lắng hay nhạc sôi động?`
    };
  }

  if (hasTerm(lower, ["电影", "看剧", "bộ phim", "xem phim", "phim trung quốc", "phim hay"])) {
    return {
      zh: `看剧练听力超赞！温情推荐《你好，李焕英》，青春推《不能说的秘密》，古装推《甄嬛传》或《长相思》。你最近在追什么好看的剧吗？`,
      vi: `Cày phim luyện nghe cực kỳ hiệu quả luôn! Bạn thử xem 'Xin Chào Lý Hoán Anh', 'Bí Mật Không Thể Nói' hoặc phim cổ trang Trung Quốc xem sao. Gần đây bạn đang xem phim gì cuốn không?`
    };
  }

  if (hasTerm(lower, ["喜欢", "爱好", "sở thích", "cuối tuần", "bóng đá", "cầu lông", "game", "đọc sách"]) && !isQuestionPrompt(raw, lower)) {
    return {
      zh: `有自己喜欢做的事最快乐了${nameSuffixZh}！我闲下来爱看电影、打羽毛球和聊美食。这周末你打算怎么安排呀？`,
      vi: `Có sở thích riêng cuộc sống vui hơn hẳn nhỉ${nameSuffixVi}! Lúc rảnh mình thích xem phim, đánh cầu lông và khám phá món ngon. Cuối tuần này bạn định làm gì chưa?`
    };
  }

  return null;
}

function isQuestionPrompt(raw, lower) {
  return raw.includes("?") || raw.includes("？") || /(là gì|là ai|ở đâu|như thế nào|thế nào|bao nhiêu|nước nào|cái nào|có .* không|吗|呢|什么|怎么|为什么)/i.test(lower);
}

function hasCustomName(cleanLearner) {
  return Boolean(cleanLearner && cleanLearner.toLowerCase() !== "học viên");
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
  if (clean.length < 3 || clean.length > 180) return false;
  if (
    /^(haha|hihi|hehe|ok|oke|okay|ừ|uh|à|ờ|vâng|dạ|cảm ơn|thanks|xin chào|hello|hi|chào|bye|tạm biệt|không có gì)\b/i.test(
      lower
    )
  ) {
    return false;
  }

  const isPracticalSelfHelp =
    /^(?:làm sao để|làm thế nào để|cách để|cách nào để|bí quyết|tập thói quen)/i.test(lower) &&
    !/(nguyên lý|hoạt động|lịch sử|ai sáng lập|khái niệm)/i.test(lower);
  if (isPracticalSelfHelp) return false;

  const hasFactCue =
    /(là ai|là gì|ở đâu|nằm ở|tại sao|vì sao|khi nào|bao nhiêu|nước nào|thủ đô|lịch sử|tiểu sử|kể về|nói về|giải thích|tìm hiểu|biết về|có biết|tra cứu|ai phát minh|ai sáng lập|tác giả của|của nước nào|nguyên lý|hoạt động|khái niệm|định nghĩa|phân biệt|nước lớn nhất|sông dài nhất|đỉnh cao nhất|dân số|who is|what is|谁是|是谁|是什么|在哪|为什么|介绍一下|怎么形成|什么原理)/i.test(
      lower
    );
  if (hasFactCue) return true;

  if (isPersonalConversationalTurn(lower)) return false;

  const startsPronoun = /^(?:bạn|mình|tôi|em|anh|chị|hôm nay|ngày mai|tuần|你|我|今天|明天)\b/i.test(lower);
  if (/[?？]$/.test(clean) && !startsPronoun) return true;

  // Match proper-noun topics in Latin script (never casual spoken Chinese STT)
  return !startsPronoun && !/[\u4e00-\u9fff]/.test(clean) && /^[A-ZÀ-Ỹ][^\s]+(?:\s+[^\s]+){0,5}$/.test(clean);
}

async function corsTranslateText(text, targetLang = "zh-CN") {
  const clean = String(text || "").trim();
  if (!clean) return "";
  const isZhTarget = targetLang.startsWith("zh");
  const sl = /[\u4e00-\u9fff]/.test(clean) && !isZhTarget ? "zh-CN" : "auto";
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(clean)}`,
      { signal: AbortSignal.timeout(2600) }
    );
    if (res.ok) {
      const data = await res.json();
      const joined = Array.isArray(data?.[0]) ? data[0].map((seg) => seg?.[0] || "").join("").trim() : "";
      if (joined) return joined;
    }
  } catch {
    // Fallback to MyMemory CORS endpoint
  }
  try {
    const srcPair = sl === "auto" ? (isZhTarget ? "vi" : "en") : sl;
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0, 420))}&langpair=${encodeURIComponent(srcPair)}|${encodeURIComponent(targetLang)}`,
      { signal: AbortSignal.timeout(2600) }
    );
    if (res.ok) {
      const data = await res.json();
      const txt = String(data?.responseData?.translatedText || "").trim();
      if (txt && !txt.toUpperCase().includes("MYMEMORY WARNING")) return txt;
    }
  } catch {
    return "";
  }
  return "";
}

async function fetchDirectCorsWikiLang(lang, cleanTopic) {
  try {
    const sRes = await fetch(
      `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        cleanTopic
      )}&format=json&srlimit=1&origin=*`,
      { signal: AbortSignal.timeout(2500) }
    );
    const sJson = await sRes.json();
    const topTitle = sJson?.query?.search?.[0]?.title;
    if (!topTitle) return null;

    const pRes = await fetch(
      `https://${lang}.wikipedia.org/w/api.php?action=query&prop=langlinks|extracts&exintro=1&explaintext=1&exsentences=2&lllang=zh&titles=${encodeURIComponent(
        topTitle
      )}&format=json&origin=*`,
      { signal: AbortSignal.timeout(2500) }
    );
    const pJson = await pRes.json();
    const page = Object.values(pJson?.query?.pages || {})[0];
    const rawExtract = String(page?.extract || "").replace(/\([^)]*\)/g, "").trim();
    if (!rawExtract || rawExtract.length < 15) return null;

    let zhExtract = "";
    const zhTitle = page?.langlinks?.[0]?.["*"];
    if (zhTitle || lang === "zh") {
      const targetZhTitle = lang === "zh" ? page.title || topTitle : zhTitle;
      const zRes = await fetch(`https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(targetZhTitle)}`, {
        headers: { "Accept-Language": "zh-cn" },
        signal: AbortSignal.timeout(2400)
      }).catch(() => null);
      if (zRes?.ok) {
        const zJson = await zRes.json();
        zhExtract = String(zJson?.extract || "")
          .replace(/（[^）]*）/g, "")
          .replace(/\([^)]*\)/g, "")
          .split(/(?<=[。！？])/)[0]
          ?.trim() || "";
      }
    }
    if (!zhExtract || !/[\u4e00-\u9fff]/.test(zhExtract)) {
      zhExtract = await corsTranslateText(rawExtract.slice(0, 220), "zh-CN");
    }
    if (!zhExtract || !/[\u4e00-\u9fff]/.test(zhExtract)) return null;

    let viText = lang === "vi" ? rawExtract : "";
    if (!viText || /[\u4e00-\u9fff]/.test(viText)) {
      viText = await corsTranslateText(rawExtract.slice(0, 240), "vi");
    }
    if (!viText || /[\u4e00-\u9fff]/.test(viText)) return null;

    return { status: "ok", source: `wiki-cors-${lang}`, title: page.title || topTitle, zh: zhExtract, vi: viText.slice(0, 200) };
  } catch {
    return null;
  }
}

async function fetchDirectCorsWiki(rawQuery) {
  const cleanTopic = String(rawQuery || "")
    .replace(/^(?:cho hỏi|xin hỏi|bạn biết|bạn có biết|nói về|kể về|giải thích về|giải thích|ai là|cái gì là|tại sao lại|tại sao|vì sao|请问|什么是|谁是|为什么)\s+/i, "")
    .replace(/\s+(?:là ai|là gì|ở đâu|nằm ở đâu|như thế nào|ra sao|是谁|是什么)\s*[?!.]*$/i, "")
    .replace(/[?!？！。.]+$/g, "")
    .trim();
  if (!cleanTopic || cleanTopic.length < 2) return null;

  if (/[\u4e00-\u9fff]/.test(cleanTopic)) {
    return await fetchDirectCorsWikiLang("zh", cleanTopic);
  }
  return (await fetchDirectCorsWikiLang("vi", cleanTopic)) || (await fetchDirectCorsWikiLang("en", cleanTopic));
}

async function fetchDirectCorsTranslate(rawQuery, tl) {
  const cleanPhrase = String(rawQuery || "").replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
  if (!cleanPhrase) return null;
  const inputIsZh = /[\u4e00-\u9fff]/.test(cleanPhrase);
  const targetLang = tl || (inputIsZh ? "vi" : "zh-CN");
  const translated = await corsTranslateText(cleanPhrase, targetLang);
  if (!translated) return null;
  return {
    status: "ok",
    source: "translate-cors",
    zh: inputIsZh && targetLang === "vi" ? cleanPhrase : translated,
    vi: inputIsZh && targetLang === "vi" ? translated : cleanPhrase
  };
}

async function fetchKnowledgeEndpoint(params) {
  const qs = new URLSearchParams(params).toString();
  const isBrowser = typeof window !== "undefined";
  const proto = isBrowser ? window.location?.protocol || "" : "";
  const isNative = proto === "capacitor:" || proto === "ionic:" || proto === "file:" || Boolean(isBrowser && window.Capacitor?.isNativePlatform?.());
  const customBase = isBrowser && typeof localStorage !== "undefined" ? (localStorage.getItem("chinese_ai_server_url") || "").replace(/\/+$/, "") : "";

  const primaryUrl = isNative
    ? `${customBase || "https://chinese-ai-talk.vercel.app"}/api/knowledge?${qs}`
    : isBrowser && window.location?.origin?.startsWith("http")
      ? `/api/knowledge?${qs}`
      : `${(typeof process !== "undefined" && process.env?.CHINESE_AI_SERVER_URL) || "http://localhost:3000"}/api/knowledge?${qs}`;

  try {
    const res = await fetch(primaryUrl, { signal: AbortSignal.timeout(3000) });
    const ct = res.headers?.get?.("content-type") || "";
    if (res.ok && (!ct || ct.includes("json"))) {
      const data = await res.json();
      if (data?.status === "ok" && data.zh) return data;
    }
  } catch {
    // Fall through to CORS direct Wikipedia / Translation below
  }

  // Guaranteed browser / iOS Capacitor CORS fallback when /api/knowledge is unreachable or 404
  return params.type === "translate"
    ? fetchDirectCorsTranslate(params.q, params.tl)
    : fetchDirectCorsWiki(params.q);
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

  // Contextual Live Mirror for non-negative Vietnamese statements (never override empathetic tone)
  const cleanMsg = String(message || "").trim();
  const isViStatement =
    trace.usedOpenFallback &&
    !trace.emotionState?.isNegative &&
    cleanMsg.length >= 10 &&
    cleanMsg.length <= 100 &&
    !/[\u4e00-\u9fff]/.test(cleanMsg) &&
    !isQuestionPrompt(cleanMsg, cleanMsg.toLowerCase()) &&
    !hasTerm(cleanMsg.toLowerCase(), ["ok", "oke", "ừ", "uh", "haha", "hihi", "ngu", "sai"]);

  if (isViStatement) {
    const data = await fetchKnowledgeEndpoint({
      type: "translate",
      q: cleanMsg
    });
    if (data?.zh && /[\u4e00-\u9fff]/.test(data.zh)) {
      const cleanMirrorZh = data.zh.replace(/[。？！.?!]+$/g, "");
      const cleanViSummary = cleanMsg.replace(/[?!.]+$/g, "");
      const zh = `哦，听你说到“${cleanMirrorZh}”${trace.nameSuffixZh}，这句用中文表达出来也太地道了吧！能跟我多聊聊这件事的细节吗？`;
      const vi = `Ồ, chuyện "${cleanViSummary}" của bạn nghe đáng chú ý ghê${trace.nameSuffixVi}! (Nói bằng tiếng Trung là: "${cleanMirrorZh}"). Bạn kể thêm chi tiết cho mình nghe với?`;
      return { ...fallbackReply, zh, pinyin: convertToPinyin(zh), vi };
    }
  }

  return null;
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
export const GEMINI_MODELS = [
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", desc: "Thế hệ mới nhất • Nhanh, tự nhiên & thông minh vượt trội" },
  { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash", desc: "Phiên bản ổn định 3.6 Flash" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", desc: "Tương thích ngược cho API key cũ" }
];

function buildGeminiGenerationConfig(modelId, thinkingLevel = "low") {
  const config = { responseMimeType: "application/json" };
  if (String(modelId || "").startsWith("gemini-3")) {
    // Gemini 3.8 Flash accepts "low" | "medium" | "high" ("minimal" throws 400 Bad Request)
    config.thinkingConfig = { thinkingLevel: thinkingLevel === "medium" ? "medium" : "low" };
  }
  return config;
}

/**
 * Resolve appropriate emotion prosody when cloud LLM returns an emotion tag.
 */
function resolveProsodyForEmotion(emotionTag, fallbackProsody) {
  const map = {
    crisis_support: { rateMultiplier: 0.88, pitchDeltaHz: -3 },
    masked_pain: { rateMultiplier: 0.91, pitchDeltaHz: -2 },
    heartbreak: { rateMultiplier: 0.9, pitchDeltaHz: -3 },
    betrayal_letdown: { rateMultiplier: 0.92, pitchDeltaHz: -2 },
    grief_sad: { rateMultiplier: 0.91, pitchDeltaHz: -3 },
    guilt_regret: { rateMultiplier: 0.92, pitchDeltaHz: -2 },
    shame_embarrassed: { rateMultiplier: 0.96, pitchDeltaHz: 0 },
    jealousy_comparison: { rateMultiplier: 0.93, pitchDeltaHz: -1 },
    fear_panic: { rateMultiplier: 0.9, pitchDeltaHz: -2 },
    burnout_emptiness: { rateMultiplier: 0.91, pitchDeltaHz: -2 },
    sad: { rateMultiplier: 0.91, pitchDeltaHz: -3 },
    anxious_stress: { rateMultiplier: 0.93, pitchDeltaHz: -2 },
    stressed: { rateMultiplier: 0.93, pitchDeltaHz: -2 },
    angry_frustrated: { rateMultiplier: 0.95, pitchDeltaHz: -1 },
    exhausted: { rateMultiplier: 0.91, pitchDeltaHz: -2 },
    self_doubt: { rateMultiplier: 0.94, pitchDeltaHz: -1 },
    relief_calm: { rateMultiplier: 0.97, pitchDeltaHz: 1 },
    hopeful_excited: { rateMultiplier: 1.03, pitchDeltaHz: 2 },
    gratitude_warmth: { rateMultiplier: 0.98, pitchDeltaHz: 1 },
    celebrating_joy: { rateMultiplier: 1.04, pitchDeltaHz: 2 },
    happy: { rateMultiplier: 1.04, pitchDeltaHz: 2 },
    playful_teasing: { rateMultiplier: 1.03, pitchDeltaHz: 2 },
    playful: { rateMultiplier: 1.03, pitchDeltaHz: 2 },
    affection_lonely: { rateMultiplier: 0.92, pitchDeltaHz: -2 },
    gentle: { rateMultiplier: 0.94, pitchDeltaHz: -1 }
  };
  return map[String(emotionTag || "").toLowerCase()] || fallbackProsody || { rateMultiplier: 1.0, pitchDeltaHz: 0 };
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
  apiProvider = "gemini",
  geminiModel = DEFAULT_GEMINI_MODEL,
  errorCorrectionMode = "detailed"
}) {
  const emotionState = analyzeEmotionalState(message, history);
  const memory = extractDeepUserMemory(history, message, userName);
  const grammarCheck = checkCommonMistakes(message);
  const trimmedKey = String(apiKey || "").trim();

  // If user configured a Cloud LLM Key, invoke Gemini 3.8 Flash / OpenAI with full EQ & memory context
  if (trimmedKey.length > 10) {
    const resolvedProvider = trimmedKey.startsWith("sk-") && !trimmedKey.startsWith("AIza")
      ? "openai"
      : apiProvider || "gemini";
    try {
      if (resolvedProvider === "gemini") {
        return await callGeminiAPI({
          message,
          history,
          persona,
          hskLevel,
          userName,
          apiKey: trimmedKey,
          geminiModel: geminiModel || DEFAULT_GEMINI_MODEL,
          errorCorrectionMode,
          grammarCheck,
          emotionState,
          memory
        });
      } else if (resolvedProvider === "openai") {
        return await callOpenAIAPI({
          message,
          history,
          persona,
          hskLevel,
          userName,
          apiKey: trimmedKey,
          grammarCheck,
          emotionState,
          memory
        });
      }
    } catch (err) {
      console.warn("Cloud API error, falling back to intelligent conversational engine:", err);
    }
  }

  const trace = {
    liveTranslateQuery: null,
    usedOpenFallback: false,
    nameSuffixZh: "",
    nameSuffixVi: "",
    emotionState
  };
  const tier1Reply = generateHumanLikeResponse({
    message,
    history,
    persona,
    hskLevel,
    userName,
    grammarCheck,
    emotionState,
    memory,
    trace
  });

  const liveUpgrade = await tryLiveKnowledgeUpgrade({
    message,
    trace,
    fallbackReply: tier1Reply
  });
  return { ...(liveUpgrade || tier1Reply), modelUsed: "offline-ai" };
}

/**
 * Multi-turn Natural Human-to-Human Conversational Engine with EQ & Deep Reasoning
 */
function generateHumanLikeResponse({
  message,
  history = [],
  persona,
  hskLevel,
  userName = "Học Viên",
  grammarCheck,
  emotionState = null,
  memory = null,
  trace = null
}) {
  const raw = message.trim();
  const lower = raw.toLowerCase();
  const personaInfo = getPersonaIdentity(persona);
  const resolvedEmotion = emotionState || analyzeEmotionalState(raw, history);
  const resolvedMemory = memory || extractDeepUserMemory(history, raw, userName);
  const cleanLearner = (resolvedMemory.name || userName || "").trim();
  const custom = hasCustomName(cleanLearner);
  const nameSuffixZh = custom ? `，${cleanLearner}` : "";
  const nameSuffixVi = custom ? ` ${cleanLearner}` : "";

  const prevTopic = inferPreviousTopic(history);

  const phraseMatch = tryPhraseTranslationQuestion(raw, lower);
  const specificMatch =
    tryMetaAndTutorHelp({ lower, history, nameSuffixZh, nameSuffixVi }) ||
    trySmartUtilities(raw, lower) ||
    tryDictionaryExplain(raw, lower) ||
    trySocialChineseCoaching({ lower, nameSuffixZh, nameSuffixVi }) ||
    phraseMatch ||
    tryUserMemoryAndIntro({ raw, lower, memory: resolvedMemory, personaInfo, nameSuffixZh, nameSuffixVi }) ||
    tryIntelligentDecisionAdvisor({ raw, lower, emotionState: resolvedEmotion, nameSuffixZh, nameSuffixVi }) ||
    buildEmpatheticResponse({
      raw,
      lower,
      emotionState: resolvedEmotion,
      memory: resolvedMemory,
      history,
      persona,
      nameSuffixZh,
      nameSuffixVi
    }) ||
    tryConversationDepthExtension({ lower, history, nameSuffixZh, nameSuffixVi }) ||
    tryExplicitChoiceQuestion(raw, lower, nameSuffixZh, nameSuffixVi) ||
    respondToFollowUp({ raw, lower, prevTopic, nameSuffixZh, nameSuffixVi }) ||
    (!isPersonalConversationalTurn(lower) && tryKnowledgeTreasuryResponse(raw, nameSuffixZh, nameSuffixVi)) ||
    matchDomainDialogue({ raw, lower, persona, personaInfo, hskLevel, nameSuffixZh, nameSuffixVi }) ||
    tryDynamicContextFollowUp({ raw, lower, history, nameSuffixZh, nameSuffixVi }) ||
    tryDynamicYesNoQuestion(raw, lower, nameSuffixZh, nameSuffixVi);

  if (trace) {
    trace.liveTranslateQuery = specificMatch?.__liveTranslateQuery || null;
    trace.usedOpenFallback = !specificMatch;
    trace.nameSuffixZh = nameSuffixZh;
    trace.nameSuffixVi = nameSuffixVi;
    trace.emotionState = resolvedEmotion;
  }

  const chosen =
    specificMatch ||
    buildSmartOpenReflection({
      raw,
      lower,
      emotionState: resolvedEmotion,
      memory: resolvedMemory,
      history,
      nameSuffixZh,
      nameSuffixVi
    });

  const zh = chosen.zh;
  const vi = chosen.vi;
  const pinyin = convertToPinyin(zh);

  // Respect emotional priority: during high-intensity distress without explicit study request, avoid cold interrupting popups unless critical
  const suppressNudgeDuringCrisis = resolvedEmotion.empathyFirst && resolvedEmotion.intensity >= 3 && !/[\u4e00-\u9fff]/.test(raw);

  return {
    zh,
    pinyin,
    vi,
    emotion: resolvedEmotion.emotion,
    voiceProsody: resolvedEmotion.voiceProsody,
    errorCorrection: !suppressNudgeDuringCrisis && grammarCheck.hasError ? {
      userSentence: message,
      correctedSentence: grammarCheck.corrected,
      explanation: grammarCheck.explanation,
      pronunciationTip: grammarCheck.pronunciationTip,
      repeatPrompt: `Hãy đọc lại câu chuẩn: "${grammarCheck.corrected}"`
    } : null
  };
}

/**
 * Call Gemini 3.8 Flash API (with graceful fallback & deep EQ/Memory instruction)
 */
async function callGeminiAPI({
  message,
  history,
  persona,
  hskLevel,
  userName = "Học Viên",
  apiKey,
  geminiModel = DEFAULT_GEMINI_MODEL,
  errorCorrectionMode = "detailed",
  grammarCheck,
  emotionState,
  memory
}) {
  const modelsToTry = Array.from(new Set([
    geminiModel || DEFAULT_GEMINI_MODEL,
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-2.5-flash",
    "gemini-2.0-flash"
  ]));

  const personaName = persona?.name || "王老师 (Cô giáo Vương)";
  const personaRole = persona?.role || "Giáo viên tiếng Trung bản xứ";
  const personaStyle = persona?.promptPersona || "Thân thiện, gần gũi, kiên nhẫn.";
  const correctionRule = emotionState?.empathyFirst
    ? "Người học đang chia sẻ tâm trạng/áp lực: ƯU TIÊN THẤU CẢM VÀ XOA DỊU TRƯỚC. Chỉ điền errorCorrection nếu họ thực sự viết câu tiếng Trung bị sai ngữ pháp rõ rệt, nếu là tâm sự tiếng Việt hãy để errorCorrection = null."
    : errorCorrectionMode === "gentle"
    ? "Chỉ sửa nhẹ nếu câu tiếng Trung sai nghĩa nghiêm trọng, còn không hãy để errorCorrection = null."
    : "Kiểm tra tinh tế ngữ pháp, lượng từ, trật tự từ tiếng Trung để sửa nếu người học dùng tiếng Trung có lỗi.";

  const memoryBlock = buildMemorySystemContext(memory);
  const emotionBlock = buildEmotionSystemGuidance(emotionState);
  const trimmedMsg = String(message || "").trim();
  const isSimpleTurn = trimmedMsg.length <= 16 && emotionState?.intensity <= 1 && !isQuestionPrompt(trimmedMsg, trimmedMsg.toLowerCase());
  const thinkingLevel = isSimpleTurn ? "low" : "medium";

  const systemInstruction = `
Bạn là giáo viên / bạn tri kỷ tiếng Trung AI cực kỳ thông minh, sắc sảo và giàu trí tuệ cảm xúc (EQ) trong ứng dụng "CHINESE AI TALK – 智能中文口语".
Nhân vật nhập vai: ${personaName} (${personaRole}).
Tính cách & văn phong: ${personaStyle}.
Tên người học: ${userName}. Trình độ: ${hskLevel}. Hãy dùng từ vựng, thành ngữ/khẩu ngữ phù hợp trình độ và hoàn cảnh thật tự nhiên.

${memoryBlock ? `${memoryBlock}\n` : ""}${emotionBlock ? `${emotionBlock}\n` : ""}
NGUYÊN TẮC CỐT LÕI ĐỂ CỰC KỲ KHÔN VÀ HIỂU LÒNG NGƯỜI:
1. ĐỌC VỊ ẨN Ý & CẢM XÚC: Luôn nắm bắt tâm trạng phía sau câu chữ (mệt mỏi, tủi thân, áp lực, vui mừng, trêu đùa, bế tắc). Đáp lại chân thành như người thật, TUYỆT ĐỐI tránh văn mẫu robot ("Tôi rất tiếc khi nghe điều đó", "Mình nắm được ý bạn rồi").
2. THÔNG MINH & THỰC TẾ: Nếu người học hỏi kiến thức, xin lời khuyên cuộc sống, so sánh A/B hoặc cần giải thích văn hóa/từ vựng — trả lời sâu sắc, có lý lẽ rõ ràng, nhớ ngữ cảnh các lượt trước và không lặp câu kết thúc sáo rỗng.
3. NGÔN NGỮ SẠCH: Trường "vi" PHẢI thuần tiếng Việt 100% (tuyệt đối không lẫn chữ Hán trong trường "vi").
4. Chế độ sửa lỗi: ${correctionRule}
5. Trả về ĐÚNG JSON thuần (không markdown backticks):
{
  "zh": "Câu trả lời tiếng Trung giản thể tự nhiên, có chiều sâu cảm xúc + 1 câu nối tiếp tinh tế",
  "pinyin": "Phiên âm Pinyin đầy đủ có dấu thanh điệu khớp 100% câu zh",
  "vi": "Bản dịch tiếng Việt tự nhiên giàu cảm xúc tương ứng câu zh (không chứa chữ Hán)",
  "emotion": "neutral|grief_sad|heartbreak|anxious_stress|angry_frustrated|exhausted|self_doubt|celebrating_joy|affection_lonely|playful_teasing|curious",
  "errorCorrection": null hoặc {
    "userSentence": "Câu tiếng Trung người học vừa nói",
    "correctedSentence": "Câu tiếng Trung chuẩn bản xứ",
    "explanation": "Giải thích ngắn gọn dễ hiểu bằng tiếng Việt",
    "pronunciationTip": "Mẹo khẩu hình hoặc thanh điệu",
    "repeatPrompt": "Mời người học đọc lại câu chuẩn"
  }
}
`.trim();

  const contents = [];
  (history || []).slice(-16).forEach(h => {
    if (!h) return;
    const contentText = h.role === "user"
      ? String(h.zh || h.text || "").trim()
      : JSON.stringify({ zh: h.zh || "", pinyin: h.pinyin || "", vi: h.vi || "" });
    if (!contentText) return;
    contents.push({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: contentText }]
    });
  });

  contents.push({
    role: "user",
    parts: [{ text: message }]
  });

  let data = null;
  let usedModel = modelsToTry[0];
  let lastStatusText = "No response";
  for (const model of modelsToTry) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        systemInstruction: { parts: [{ text: systemInstruction }] },
        generationConfig: buildGeminiGenerationConfig(model, thinkingLevel)
      })
    });
    if (response.ok) {
      data = await response.json();
      usedModel = model;
      break;
    }
    lastStatusText = `${response.status} ${response.statusText}`;
  }

  if (!data) {
    throw new Error(`Gemini API error: ${lastStatusText}`);
  }

  const parts = data.candidates?.[0]?.content?.parts || [];
  const textPart = parts.find(p => !p.thought && typeof p.text === "string") || parts[0];
  const rawText = String(textPart?.text || "").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(rawText);
  const resolvedEmotionTag = parsed.emotion || emotionState?.emotion || "neutral";

  return {
    zh: parsed.zh,
    pinyin: parsed.pinyin || convertToPinyin(parsed.zh),
    vi: parsed.vi,
    emotion: resolvedEmotionTag,
    voiceProsody: resolveProsodyForEmotion(resolvedEmotionTag, emotionState?.voiceProsody),
    modelUsed: usedModel,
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
 * Call OpenAI API with structured JSON output + EQ/Memory prompt
 */
async function callOpenAIAPI({ message, history, persona, hskLevel, userName = "Học Viên", apiKey, grammarCheck, emotionState, memory }) {
  const endpoint = "https://api.openai.com/v1/chat/completions";
  const memoryBlock = buildMemorySystemContext(memory);
  const emotionBlock = buildEmotionSystemGuidance(emotionState);

  const messages = [
    {
      role: "system",
      content: `Bạn là giáo viên / bạn đồng hành tiếng Trung AI cực kỳ thông minh và thấu cảm "CHINESE AI TALK – 智能中文口语". Nhân vật: ${persona.name} (${persona.promptPersona || ""}). Tên người học: ${userName}. Trình độ: ${hskLevel}.
${memoryBlock ? `${memoryBlock}\n` : ""}${emotionBlock ? `${emotionBlock}\n` : ""}
TRẢ LỜI TRỰC TIẾP, THẤU HIỂU CẢM XÚC, ĐỌC VỊ ẨN Ý, KHÔNG SÁO RỖNG ROBOT, KHÔNG LẶP CÂU. Trường "vi" phải thuần tiếng Việt 100%. Trả về JSON thuần: {"zh": "...", "pinyin": "...", "vi": "...", "emotion": "neutral|grief_sad|anxious_stress|celebrating_joy|...", "errorCorrection": null}`
    }
  ];

  history.slice(-10).forEach(h => {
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
  const resolvedEmotionTag = parsed.emotion || emotionState?.emotion || "neutral";

  return {
    zh: parsed.zh,
    pinyin: parsed.pinyin || convertToPinyin(parsed.zh),
    vi: parsed.vi,
    emotion: resolvedEmotionTag,
    voiceProsody: resolveProsodyForEmotion(resolvedEmotionTag, emotionState?.voiceProsody),
    errorCorrection: parsed.errorCorrection || (grammarCheck?.hasError ? {
      userSentence: message,
      correctedSentence: grammarCheck.corrected,
      explanation: grammarCheck.explanation,
      pronunciationTip: grammarCheck.pronunciationTip,
      repeatPrompt: `Hãy đọc lại câu chuẩn: "${grammarCheck.corrected}"`
    } : null)
  };
}
