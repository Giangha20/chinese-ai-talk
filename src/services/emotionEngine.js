// Emotional Intelligence (EQ) Engine for CHINESE AI TALK
// Detects nuanced emotions, emotional intensity, cross-turn mood trajectory, and persona-authentic empathy + vocal prosody.

export function escapeRegexSafe(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Word-boundary safe phrase matcher (prevents substring traps like "cảm" in "cảm ơn" or "mệt" inside unrelated words).
 */
export function hasTermSafe(lowerText, terms) {
  const haystack = String(lowerText || "").toLowerCase();
  for (const term of terms) {
    const t = String(term || "").toLowerCase();
    if (!t) continue;
    if (/[\u4e00-\u9fff]/.test(t)) {
      if (haystack.includes(t)) return true;
    } else {
      const re = new RegExp(`(?:^|[^a-zA-ZÀ-ỹ0-9_])${escapeRegexSafe(t)}(?=$|[^a-zA-ZÀ-ỹ0-9_])`, "i");
      if (re.test(haystack)) return true;
    }
  }
  return false;
}

const EMOTION_SPECS = [
  {
    emotion: "celebrating_joy",
    intensityBoost: ["đỗ rồi", "đậu rồi", "thăng chức", "tăng lương", "tốt nghiệp", "太棒了", "喜极而泣", "开心到哭", "mừng muốn khóc"],
    terms: [
      "mừng muốn khóc", "vui muốn khóc", "hạnh phúc muốn khóc", "开心到哭", "喜极而泣", "高兴哭了", "笑哭",
      "đậu rồi", "đỗ rồi", "qua môn", "thăng chức", "tăng lương", "được khen", "trúng tuyển",
      "tốt nghiệp", "có người yêu", "lấy vợ", "lấy chồng", "vui quá", "vui ghê", "vui thật", "hạnh phúc quá",
      "sướng quá", "tuyệt vời", "tuyệt cú mèo", "đỉnh quá", "thành công rồi", "nhận offer", "được thưởng",
      "phấn khởi", "yêu đời", "我笑了", "好开心", "太开心了", "开心死了", "好高兴", "太高兴了", "太好了", "太棒了",
      "爽死了", "好激动", "好兴奋", "好幸福", "通过了", "考上了", "及格了", "拿到offer", "升职", "加薪", "脱单了", "成功了"
    ],
    prosody: { rateMultiplier: 1.04, pitchDeltaHz: 2 },
    empathyFirst: false
  },
  {
    emotion: "gratitude_warmth",
    intensityBoost: ["cảm động quá", "xúc động quá", "感动死了", "好感动", "有你真好"],
    terms: [
      "cảm động quá", "cảm động thật", "xúc động quá", "ấm lòng", "may có bạn", "bạn tốt quá",
      "bạn tâm lý quá", "hiểu mình nhất", "cảm ơn bạn nhiều", "感动", "好感动", "感动死了",
      "有你真好", "你真暖", "好温暖", "真贴心", "谢谢你一直陪我"
    ],
    prosody: { rateMultiplier: 0.98, pitchDeltaHz: 1 },
    empathyFirst: false
  },
  {
    emotion: "heartbreak",
    intensityBoost: ["bỏ rơi", "phản bội", "chia tay", "tan vỡ", "分手", "失恋", "心碎"],
    terms: [
      "chia tay", "thất tình", "người yêu cũ", "phản bội", "cắm sừng", "hết yêu", "đá rồi", "bị đá",
      "lạnh nhạt với mình", "bị từ chối tình cảm", "cãi nhau với người yêu", "cãi nhau với chồng",
      "cãi nhau với vợ", "ly hôn", "tan vỡ", "rạn nứt", "分手", "失恋", "不爱我了", "不爱我",
      "被甩了", "冷落我", "背叛", "伤透了心", "心碎", "心痛", "心如刀割", "离婚"
    ],
    prosody: { rateMultiplier: 0.9, pitchDeltaHz: -3 },
    empathyFirst: true
  },
  {
    emotion: "playful_teasing",
    intensityBoost: [],
    terms: [
      "buồn cười", "cười xỉu", "haha", "hahaha", "hihi", "hehe", "xạo quá", "điêu", "chém gió", "lầy quá", "hài hước",
      "đùa đấy", "trêu bạn", "哈哈哈", "哈哈哈哈", "开玩笑", "逗你玩", "搞笑"
    ],
    prosody: { rateMultiplier: 1.03, pitchDeltaHz: 2 },
    empathyFirst: false
  },
  {
    emotion: "grief_sad",
    intensityBoost: ["khóc", "哭", "我哭了", "哭了", "大哭", "流泪", "眼泪", "tuyệt vọng", "chẳng muốn sống", "sụp đổ", "suy sụp", "想哭", "崩溃", "绝望"],
    terms: [
      "khóc", "mình khóc", "tôi khóc", "em khóc", "rơi nước mắt", "nước mắt",
      "buồn quá", "buồn lắm", "buồn thật", "buồn ghê", "vẫn buồn", "còn buồn", "đang buồn",
      "thấy buồn", "hơi buồn", "quá buồn", "thật buồn", "buồn", "tủi thân", "cô đơn", "lạc lõng",
      "hụt hẫng", "thất vọng", "đau lòng", "tổn thương", "suy sụp", "bất lực", "hối hận", "tiếc nuối", "day dứt",
      "nhớ nhà", "nhớ mẹ", "nhớ ba", "nhớ bố", "mẹ ốm", "bố ốm", "ba ốm", "vào viện", "nhập viện",
      "chán đời", "chán nản", "chán ghê", "chán thật", "trống rỗng", "tụt mood", "tệ quá", "tồi tệ",
      "xui xẻo", "thảm quá", "huhu", "hic", "hix", "nặng lòng", "chỉ muốn ở một mình", "tâm trạng tệ", "không ổn",
      "我哭了", "哭了", "想哭", "大哭", "哭", "流泪", "掉眼泪", "眼泪", "难过", "好难过", "难受", "好难受",
      "心里难受", "心里堵", "伤心", "好伤心", "委屈", "好委屈", "孤独", "好孤独", "孤单", "寂寞",
      "失望", "好失望", "后悔", "遗憾", "绝望", "崩溃", "心疼", "倒霉", "好惨", "太惨了",
      "心情不好", "不开心", "不高兴", "没心情", "生无可恋", "想家", "想妈妈"
    ],
    prosody: { rateMultiplier: 0.91, pitchDeltaHz: -3 },
    empathyFirst: true
  },
  {
    emotion: "anxious_stress",
    intensityBoost: ["hoảng", "run quá", "mất ngủ", "chẳng ngủ được", "không ngủ được", "bế tắc", "焦虑", "好怕", "崩溃", "急死了"],
    terms: [
      "lo lắng", "lo quá", "lo ghê", "bồn chồn", "bất an", "hồi hộp", "run quá", "áp lực", "căng thẳng", "hoang mang",
      "rối quá", "rối bời", "bế tắc", "mông lung", "mất ngủ", "khó ngủ", "chẳng ngủ được", "không ngủ được",
      "ngủ không được", "chả ngủ được", "thức trắng", "trằn trọc", "sợ quá", "sợ thật", "hoảng quá", "sợ trượt", "sợ rớt",
      "rớt môn", "thi trượt", "thi kém", "sắp thi", "deadline", "trễ hạn", "thất nghiệp", "mất việc", "sa thải", "bị đuổi",
      "thiếu tiền", "hết tiền", "nợ nần", "sợ phỏng vấn", "stress", "overthinking", "nghĩ nhiều",
      "焦虑", "好焦虑", "紧张", "好紧张", "担心", "好担心", "害怕", "好怕", "怕死了", "吓死了",
      "压力大", "压力好大", "压抑", "睡不着", "失眠", "慌", "好慌", "心慌", "考砸了", "挂科了", "失业了", "没钱",
      "发愁", "愁死了", "好纠结", "迷茫", "好迷茫"
    ],
    prosody: { rateMultiplier: 0.93, pitchDeltaHz: -2 },
    empathyFirst: true
  },
  {
    emotion: "angry_frustrated",
    intensityBoost: ["tức điên", "cay cú", "không chịu nổi", "气死了", "气死我了", "烦死了"],
    terms: [
      "tức quá", "bực mình", "bực quá", "bực thật", "nóng giận", "cáu quá", "cay cú", "ức chế", "khó chịu", "bất công",
      "bị đổ oan", "vô lý", "nói xấu", "chơi xấu", "lừa dối", "bị lừa", "sếp mắng", "bị mắng",
      "bị chửi", "cãi nhau", "ghét thật", "nóng máu", "ức thật", "khùng",
      "生气", "我生气了", "气死了", "气死我了", "好气", "火大", "烦死了", "好烦", "烦透了",
      "讨厌", "受不了", "太气人了", "被骂", "被骂了", "挨骂了", "吵架", "不公平", "无语了", "憋屈", "郁闷"
    ],
    prosody: { rateMultiplier: 0.95, pitchDeltaHz: -1 },
    empathyFirst: true
  },
  {
    emotion: "exhausted",
    intensityBoost: ["kiệt sức", "rã rời", "累死了", "困死了", "撑不住"],
    terms: [
      "buồn ngủ", "mệt quá", "mệt lắm", "mệt mỏi", "mệt rũ", "hơi mệt", "kiệt sức", "kiệt quệ", "đuối quá", "oải quá", "rã rời", "hết pin",
      "tăng ca", "thức khuya", "ngủ muộn", "kẹt xe", "tắc đường", "chạy sấp mặt",
      "chưa được nghỉ", "ngập đầu", "làm cả ngày", "đau đầu", "nhức đầu", "chóng mặt",
      "我累了", "好累", "太累了", "累死了", "累", "好困", "困了", "困死了", "加班", "熬夜", "通宵",
      "疲惫", "堵车", "头疼", "头好痛", "生病了", "发烧了", "不舒服", "撑不住"
    ],
    prosody: { rateMultiplier: 0.91, pitchDeltaHz: -2 },
    empathyFirst: true
  },
  {
    emotion: "self_doubt",
    intensityBoost: ["muốn bỏ cuộc", "vô dụng", "放弃", "我太笨"],
    terms: [
      "mình ngu quá", "tôi ngu quá", "em ngu quá", "mình tệ quá", "tôi tệ quá", "em tệ quá",
      "dốt quá", "kém cỏi", "học mãi không vào", "quên hết rồi", "mất gốc", "ngại nói",
      "sợ sai", "sợ cười", "nản quá", "muốn bỏ cuộc", "chậm tiêu", "không có năng khiếu",
      "khó nhớ quá", "nói chẳng ai hiểu", "tệ thật", "tự ti", "vô dụng", "thất bại quá",
      "太难了", "学不会", "记不住", "好笨", "我太笨了", "忘光了", "想放弃", "没自信", "好失败", "好差劲"
    ],
    prosody: { rateMultiplier: 0.94, pitchDeltaHz: -1 },
    empathyFirst: true
  },
  {
    emotion: "affection_lonely",
    intensityBoost: ["không ai hiểu", "nửa đêm", "cô độc", "没人懂我"],
    terms: [
      "tâm sự", "ngồi một mình", "chán chả biết làm gì", "không có ai nói chuyện",
      "cần người nghe", "ở bên cạnh", "nhớ bạn", "nhớ em", "nhớ anh", "chỉ có bạn hiểu", "nửa đêm rồi",
      "khuya rồi", "làm bạn với mình", "ôm cái đi", "陪陪我", "聊聊天", "没人懂我", "好无聊",
      "好孤单", "抱抱", "我想你", "心里空空的"
    ],
    prosody: { rateMultiplier: 0.92, pitchDeltaHz: -2 },
    empathyFirst: true
  }
];

const NEGATIVE_EMOTIONS = new Set([
  "heartbreak",
  "grief_sad",
  "anxious_stress",
  "angry_frustrated",
  "exhausted",
  "self_doubt",
  "affection_lonely"
]);

/**
 * Analyze current emotional state, intensity, and multi-turn mood arc from recent conversation history.
 */
export function analyzeEmotionalState(message = "", history = []) {
  const raw = String(message || "").trim();
  const lower = raw.toLowerCase();

  // Check negative/sad, happy, and angry emojis cleanly without surrogate-pair regex traps
  const sadEmoji = ["😭", "😢", "😔", "😞", "💔", "😩", "😫", "🥺", "🥀"].some((e) => raw.includes(e));
  const happyEmoji = ["🥳", "🎉", "😁", "😄", "🥰", "❤️", "💖", "🎊", "✨"].some((e) => raw.includes(e));
  const angryEmoji = ["😡", "🤬", "💢", "😤"].some((e) => raw.includes(e));

  // Exclude benign phrases like "mệt nhưng vui" or questions asking vocabulary ("buồn tiếng Trung nói sao?")
  const isPureVocabQuery =
    /(tiếng trung nói|nói thế nào|nói sao|nghĩa là gì|từ\s+.+\s+nghĩa|dịch sang|怎么说|什么意思)/i.test(lower);

  let detected = null;
  if (!isPureVocabQuery) {
    for (const spec of EMOTION_SPECS) {
      if (hasTermSafe(lower, spec.terms)) {
        const hasBoost =
          spec.intensityBoost.some((b) => lower.includes(b)) ||
          (raw.match(/[!！]/g) || []).length >= 2 ||
          sadEmoji ||
          angryEmoji;
        detected = {
          emotion: spec.emotion,
          intensity: hasBoost ? 3 : 2,
          empathyFirst: spec.empathyFirst,
          voiceProsody: spec.prosody
        };
        break;
      }
    }

    if (!detected) {
      if (sadEmoji || (lower.includes("...") && hasTermSafe(lower, ["thôi", "chán", "buồn", "mệt", "ổn không"]))) {
        detected = {
          emotion: "grief_sad",
          intensity: 2,
          empathyFirst: true,
          voiceProsody: { rateMultiplier: 0.92, pitchDeltaHz: -2 }
        };
      } else if (angryEmoji) {
        detected = {
          emotion: "angry_frustrated",
          intensity: 2,
          empathyFirst: true,
          voiceProsody: { rateMultiplier: 0.95, pitchDeltaHz: -1 }
        };
      } else if (happyEmoji) {
        detected = {
          emotion: "celebrating_joy",
          intensity: 2,
          empathyFirst: false,
          voiceProsody: { rateMultiplier: 1.03, pitchDeltaHz: 2 }
        };
      }
    }
  }

  // Fallback check on subtle conversational tone
  if (!detected) {
    const isCurious =
      raw.includes("?") ||
      raw.includes("？") ||
      /(tại sao|vì sao|nguyên lý|cách nào|làm sao|为什么|怎么)/i.test(lower);
    detected = {
      emotion: isCurious ? "curious" : "neutral",
      intensity: 1,
      empathyFirst: false,
      voiceProsody: { rateMultiplier: 1.0, pitchDeltaHz: 0 }
    };
  }

  // Inspect last 2 user turns to track emotional trajectory across turns
  const prevUserMsgs = (history || [])
    .filter((m) => m && m.role === "user" && (m.zh || m.text))
    .slice(-2)
    .map((m) => String(m.zh || m.text).toLowerCase());

  const prevWasNegative = prevUserMsgs.some((prev) =>
    EMOTION_SPECS.some((s) => NEGATIVE_EMOTIONS.has(s.emotion) && hasTermSafe(prev, s.terms))
  );

  let trajectory = "steady";
  if (prevWasNegative && NEGATIVE_EMOTIONS.has(detected.emotion)) {
    trajectory = "escalating";
  } else if (prevWasNegative && !NEGATIVE_EMOTIONS.has(detected.emotion)) {
    trajectory = "improving";
  }

  return {
    ...detected,
    isNegative: NEGATIVE_EMOTIONS.has(detected.emotion),
    trajectory,
    prevUserCount: prevUserMsgs.length
  };
}

function resolvePersonaKinship(persona) {
  const id = persona?.id || "teacher_wang";
  if (id === "neighbor_aunt") return { selfZh: "阿姨", selfVi: "bác", warmStyle: "maternal" };
  if (id === "teacher_wang") return { selfZh: "老师", selfVi: "cô", warmStyle: "mentor" };
  if (id === "colleague_chen" || id === "hotel_receptionist") return { selfZh: "我", selfVi: "mình", warmStyle: "steady" };
  return { selfZh: "我", selfVi: "mình", warmStyle: "peer" };
}

function buildContextBridge(lower, memory) {
  const triggers = [];
  if (hasTermSafe(lower, ["哭", "哭了", "流泪", "眼泪", "khóc", "nước mắt", "rơi nước mắt"])) {
    triggers.push({
      zh: "看到你说哭了，我心一下子揪了起来，想哭就痛快哭一场别硬憋着",
      vi: "nghe bạn nói khóc mà lòng mình thắt lại luôn, cứ khóc cho nhẹ lòng chứ đừng cố nuốt nước mắt vào trong"
    });
  }
  if (hasTermSafe(lower, ["chia tay", "thất tình", "người yêu cũ", "hết yêu", "分手", "失恋", "心碎"])) {
    triggers.push({
      zh: "感情走到分岔路口最让人心痛了",
      vi: "chuyện tình cảm rạn nứt hay chia tay lúc nào cũng làm tim mình thắt lại"
    });
  }
  if (hasTermSafe(lower, ["rớt môn", "thi trượt", "sắp thi", "thi cử", "phỏng vấn", "考试", "面试", "考砸了", "挂科了"])) {
    triggers.push({
      zh: "考试或面试的结果并不代表你的全部价值",
      vi: "một kỳ thi hay buổi phỏng vấn chưa thuận lợi không hề định nghĩa hết năng lực của bạn"
    });
  }
  if (hasTermSafe(lower, ["sếp mắng", "bị mắng", "bị chửi", "đổ oan", "nói xấu", "bất công", "tăng ca", "thất nghiệp", "mất việc", "加班", "被骂", "被骂了", "委屈"])) {
    triggers.push({
      zh: "受了委屈还要强撑着真的不容易",
      vi: "chịu ấm ức hay áp lực mà vẫn phải gồng lên đúng là rút cạn sức lực thật sự"
    });
  }
  if (hasTermSafe(lower, ["kẹt xe", "tắc đường", "堵车"])) {
    triggers.push({
      zh: "高峰期堵在路上又闷又急，真的很消耗精力",
      vi: "đứng chôn chân giữa dòng xe kẹt cứng vừa bí bách vừa mệt rã rời"
    });
  }
  if (hasTermSafe(lower, ["mẹ ốm", "bố ốm", "vào viện", "gia đình", "生病", "住院", "发烧", "头疼", "不舒服"])) {
    triggers.push({
      zh: "身体不舒服或者挂念家人的时候，心里最七上八下、放不下心",
      vi: "khi sức khỏe không ổn hoặc người nhà ốm đau thì lòng mình lúc nào cũng nặng trĩu âu lo"
    });
  }
  if (hasTermSafe(lower, ["mất ngủ", "khó ngủ", "thức khuya", "nửa đêm", "失眠", "睡不着", "熬夜"])) {
    triggers.push({
      zh: "夜深了心事反而更容易翻涌上来",
      vi: "đêm muộn yên tĩnh lại càng dễ làm suy nghĩ quay cuồng khó chợp mắt"
    });
  }
  if (triggers.length === 0 && memory?.latestEvent) {
    return null;
  }
  return triggers;
}

function pickVariantAvoidingRecent(variants, history = []) {
  if (!Array.isArray(variants) || variants.length === 0) return null;
  const recentAiText = (history || [])
    .filter((m) => m && m.role === "assistant")
    .slice(-3)
    .map((m) => `${m.zh || ""} ${m.vi || ""}`)
    .join(" ");

  for (const v of variants) {
    const snippetZh = (v.zh || "").slice(0, 14);
    if (snippetZh && !recentAiText.includes(snippetZh)) {
      return v;
    }
  }
  return variants[variants.length - 1];
}

/**
 * Generate deeply empathetic, situation-specific, non-canned bilingual responses when emotional intent leads.
 */
export function buildEmpatheticResponse({
  raw: _raw,
  lower,
  emotionState,
  memory,
  history = [],
  persona,
  nameSuffixZh,
  nameSuffixVi
}) {
  if (!emotionState || emotionState.intensity < 2) return null;
  const { emotion, trajectory } = emotionState;
  const kinship = resolvePersonaKinship(persona);
  const bridges = buildContextBridge(lower, memory) || [];
  const leadBridge = bridges[0] || null;
  const secondBridge = bridges[1] || null;
  const hour = new Date().getHours();
  const isLateNight = hour >= 23 || hour < 5;

  if (emotion === "heartbreak") {
    const options = [
      {
        zh: `先抱抱你${nameSuffixZh}。${leadBridge ? `${leadBridge.zh}，` : ""}你现在心里又空又难受太正常了，想哭或者想发泄就允许自己发泄出来吧，不用强装坚强。今晚${kinship.selfZh}陪你慢慢说，你愿意多聊聊，还是想先转移一下注意力？`,
        vi: `Ôm bạn một cái thật chặt${nameSuffixVi}. ${leadBridge ? `${leadBridge.vi.charAt(0).toUpperCase()}${leadBridge.vi.slice(1)}, ` : ""}lúc này lòng trống trải và đau thắt là phản ứng rất tự nhiên của con người thôi, đừng gồng mình tỏ ra ổn làm gì cả. Tối nay ${kinship.selfVi} ngồi đây nghe bạn hết lòng — bạn muốn trút ra cho nhẹ hay muốn mình nói chuyện gì đó đánh lạc hướng?`
      },
      {
        zh: `心疼你${nameSuffixZh}…真正投入过感情，突然分开或冷淡下来当然会钻心地疼。别把错全往自己身上揽，先照顾好今晚的这顿饭和睡眠。此刻最让你放不下的，是那个人还是那些习惯了有对方的日常？`,
        vi: `Thương bạn thật sự${nameSuffixVi}... Đã từng đặt hết chân thành vào rồi thì lúc rạn nứt làm sao không xót xa cho được. Đừng tự trách hết lỗi về mình lúc đang yếu lòng nhé. Điều làm bạn day dứt nhất lúc này là người ấy, hay là thói quen từng có nhau?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "grief_sad") {
    const deepContinuation =
      trajectory === "escalating"
        ? {
            zh: `听得出来这股低落一直压在你心头没散去${nameSuffixZh}…不用急着“赶紧开心起来”，有些难过确实需要一点时间消化。要是现在觉得撑不住，把心里最重的那块说给${kinship.selfZh}听吧，哪怕只说几句零碎的话也好。`,
            vi: `Mình cảm nhận được nỗi buồn này vẫn đang đè nặng trong lòng bạn từ nãy giờ${nameSuffixVi}... Đừng tự ép bản thân phải vui ngay lập tức nhé, cảm xúc nào cũng cần thời gian lắng xuống. Nếu thấy ngột ngạt, bạn cứ nói thẳng điều nặng lòng nhất ra cho ${kinship.selfVi} nghe, không cần sắp xếp câu chữ gọn gàng đâu.`
          }
        : null;

    const options = [
      ...(deepContinuation ? [deepContinuation] : []),
      {
        zh: `过来${nameSuffixZh}，${kinship.selfZh}知道你现在心里堵得慌。${leadBridge ? `${leadBridge.zh}，` : ""}${secondBridge ? `而且${secondBridge.zh}，` : ""}遇到这种事谁都会难受委屈的。别一个人硬憋着，具体发生什么让你这么伤心了？`,
        vi: `Lại đây nào${nameSuffixVi}, ${kinship.selfVi} hiểu trong lòng bạn đang nặng trĩu lắm. ${leadBridge ? `${leadBridge.vi.charAt(0).toUpperCase()}${leadBridge.vi.slice(1)}; ` : ""}${secondBridge ? `lại thêm ${secondBridge.vi} nữa, ` : ""}rơi vào hoàn cảnh đó ai mà chẳng tủi thân. Đừng giấu một mình — chuyện gì vừa làm bạn tổn thương đến vậy?`
      },
      {
        zh: `${isLateNight ? "都这么晚了还在难受，一定憋了很久吧" : "能听出你现在的语气真的很低落"}${nameSuffixZh}。不用急着找大道理安慰自己，有时候允许自己脆弱一会儿反而会松快很多。现在喝口温水，愿意跟我讲讲事情的经过吗？`,
        vi: `${isLateNight ? "Muộn thế này rồi mà vẫn nặng lòng chắc bạn dồn nén lâu lắm rồi" : "Nghe cách bạn nhắn là biết tâm trạng đang chùng xuống rõ rệt luôn"}${nameSuffixVi}. Không cần phải gượng cười hay tự giảng đạo lý cho mình lúc này đâu. Bạn nhấp ngụm nước ấm rồi kể mình nghe đầu đuôi xem sao?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "anxious_stress") {
    const options = [
      {
        zh: `先停下来慢呼吸三次好吗${nameSuffixZh}？${leadBridge ? `${leadBridge.zh}。` : ""}当所有事一下子挤到面前，大脑自然会拉响警报。别一次想完十件事，咱们先把最卡手的那一件事拆出来看，目前最让你心慌的是哪一个节点？`,
        vi: `Mình hít thở chậm lại ba nhịp trước đã nhé${nameSuffixVi}? ${leadBridge ? `${leadBridge.vi.charAt(0).toUpperCase()}${leadBridge.vi.slice(1)}. ` : ""}Khi mọi thứ ập đến cùng lúc, đầu óc bị quá tải và rối tung lên là rất bình thường. Đừng ôm hết cả mớ suy nghĩ — bây giờ bạn thấy nút thắt nào đang làm mình lo cuống lên nhất?`
      },
      {
        zh: `我懂那种心里绷得紧紧、怎么都放松不下来的焦虑感${nameSuffixZh}。${secondBridge ? `${secondBridge.zh}，难怪你这么焦虑。` : ""}其实你已经一直在想办法扛着了，只是太久没喘口气。今晚允许自己先只解决最小的一步，可以吗？`,
        vi: `${kinship.selfVi.charAt(0).toUpperCase()}${kinship.selfVi.slice(1)} hiểu rõ cái cảm giác ngực căng tức, đầu cứ chạy loanh quanh không tài nào thả lỏng nổi${nameSuffixVi}. Sự thật là bạn đang cố gồng rất nhiều rồi chứ không hề buông xuôi. Tối nay cho phép bản thân giải quyết đúng một việc nhỏ nhất thôi nhé, chuyện gì đang đè bạn nhiều nhất?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "angry_frustrated") {
    const options = [
      {
        zh: `换作是我遇到这种事也会气炸的${nameSuffixZh}！${leadBridge ? `${leadBridge.zh}，` : ""}明明努力了却被这样对待，换谁心里都咽不下这口气。你现在完全有权利生气，不用讲客气，在这儿尽情吐槽给我听吧，怎么回事？`,
        vi: `Đặt mình vào vị trí của bạn gặp chuyện đó thì mình cũng tức sôi máu thật chứ đùa${nameSuffixVi}! ${leadBridge ? `${leadBridge.vi.charAt(0).toUpperCase()}${leadBridge.vi.slice(1)}, ` : ""}đã bỏ công sức ra còn bị đối xử vô lý vậy ai mà nuốt trôi nổi. Ở đây cứ xả hết bực dọc ra với ${kinship.selfVi} cho nhẹ đầu đi, đầu đuôi sao lại ra nông nỗi đó?`
      },
      {
        zh: `太窝火了吧${nameSuffixZh}！遇到不讲理的人和事真的让人血压飙升。不过别拿别人的错误长期惩罚自己的心情，先狠狠吐吐槽把火气顺出来，然后咱们再看看怎么聪明应对！刚才到底是哪句话最踩你底线？`,
        vi: `Ức chế thật sự luôn á${nameSuffixVi}! Đụng phải chuyện bất công hay người nói năng quá đáng đúng là chỉ muốn bùng nổ. Nhưng xả giận cho đã rồi đừng để sự tệ hại của người khác hủy hoại cả buổi tối của mình nhé. Câu nào hay hành động nào làm bạn điên tiết nhất nãy giờ?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "exhausted") {
    const options = [
      {
        zh: `辛苦到家啦${nameSuffixZh}！${leadBridge ? `${leadBridge.zh}，` : ""}人不是机器，电量见底的时候发出疲惫信号是在提醒你要爱护自己了。先靠在椅子上歇五分钟，喝口温水，${isLateNight ? "别再硬撑着看屏幕了，早点睡个好觉行吗？" : "今天是忙得连口水都顾不上喝吗？"}`,
        vi: `Vất vả cho bạn quá rồi${nameSuffixVi}! ${leadBridge ? `${leadBridge.vi.charAt(0).toUpperCase()}${leadBridge.vi.slice(1)}, ` : ""}con người chứ có phải máy móc chạy 100% pin mãi đâu, mệt rũ ra là lúc cơ thể đang cầu cứu bạn nghỉ ngơi đấy. Tựa lưng nhắm mắt 5 phút đi, ${isLateNight ? "muộn lắm rồi đừng ráng thức nữa nhé?" : "hôm nay công việc hay đi lại quần bạn tơi bời từ sáng giờ luôn hả?"}`
      },
      {
        zh: `听声音都知道你今天快被掏空了${nameSuffixZh}。很多时候不是你抗压能力差，而是连轴转太久没充电。今晚就别给自己再定苛刻任务啦，吃口热乎的、洗个热水澡好好睡一觉，天塌下来明天再说好不好？`,
        vi: `Nghe thôi đã thấy năng lượng của bạn hôm nay tụt về gần 0% rồi${nameSuffixVi}. Không phải bạn yếu đâu, chỉ là chạy liên tục không nghỉ nên kiệt sức thôi. Tối nay dẹp hết áp lực tự đặt ra qua một bên, ăn bát gì ấm bụng rồi ngủ một giấc sâu bù lại đi nhé!`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "self_doubt") {
    const options = [
      {
        zh: `千万别这么贬低自己${nameSuffixZh}！学中文哪怕是中国小孩也是花了十几年每天泡在环境里才会的，你现在能用双语思考并勇敢开口练习，已经超过90%只停在“想学”的人了！现在觉得卡壳，只是方法还没磨合顺手。你目前最觉得吃力的是记词、听力还是声调？`,
        vi: `Ấy đừng bao giờ tự chê mình dở như vậy${nameSuffixVi}! Ngay cả người bản xứ cũng mất hàng chục năm nghe nói mỗi ngày mới thạo tiếng mẹ đẻ, bạn vừa làm việc vừa tự luyện giao tiếp song ngữ thế này đã vượt xa rất nhiều người rồi. Cảm giác chững lại chỉ là não đang sắp xếp lại kiến thức thôi! Bạn đang nản nhất khúc nào: nhớ chữ, nghe nhanh hay phát âm?`
      },
      {
        zh: `懂你的挫败感${nameSuffixZh}，努力了却暂时没看到爆发式进步时最容易怀疑自己。但语言进步不是爬坡，是“阶梯式跃迁”，看似没动其实都在攒量变！从今天起就算每天只说对三句短话也是赢，咱俩一起挑个你最喜欢的轻松小主题聊聊？`,
        vi: `${kinship.selfVi.charAt(0).toUpperCase()}${kinship.selfVi.slice(1)} hiểu cảm giác hụt hơi khi cố gắng mà thấy mình cứ hay quên${nameSuffixVi}. Học ngoại ngữ không đi thẳng lên đâu mà đi theo từng bậc — có những lúc tưởng đứng yên nhưng thật ra não đang ngấm ngầm nạp dữ liệu đấy. Sai thoải mái đi vì ở đây chỉ có mình với bạn thôi, mình thử một câu thật ngắn nhé?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "celebrating_joy") {
    const options = [
      {
        zh: `哇塞，太替你高兴了${nameSuffixZh}！！听到这个好消息我嘴角都要咧到耳根啦！这绝对是你自己一步一个脚印努力换来的高光时刻，快值得好好庆祝一番！快说说，你打算怎么奖励自己这波大胜利？`,
        vi: `Trời ơi đỉnh nóc luôn${nameSuffixVi}!! Nghe tin vui này của bạn mà mình cũng phấn khích rần rần lây luôn nè! Bao nhiêu công sức cố gắng cuối cùng cũng hái quả ngọt rồi, quá xứng đáng tự hào luôn! Tính khao bản thân món gì thật ngon để ăn mừng chưa?`
      },
      {
        zh: `厉害啊${nameSuffixZh}，真是个振奋人心的超级好消息！隔着屏幕都能感受到你的开心和自豪。把这份好运和好心情继续延续下去吧！今天准备跟谁一起分享这个喜讯呀？`,
        vi: `Xuất sắc luôn${nameSuffixVi}, đúng là tin vui nức lòng người hâm mộ! Đọc chữ thôi mà cảm nhận rõ năng lượng tích cực tỏa ra luôn ấy. Bạn đã báo tin mừng này cho người thân hay bạn bè chung vui cùng chưa?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "affection_lonely") {
    const options = [
      {
        zh: `我一直在呢${nameSuffixZh}${isLateNight ? "，不管多晚我都醒着陪你" : ""}。人活在热闹里有时候反而更容易觉得孤单，想找一个不评判、只认真听你说话的地方太正常了。放心吧，在这儿你想聊正经事还是胡思乱想，我都接得住！`,
        vi: `${kinship.selfVi.charAt(0).toUpperCase()}${kinship.selfVi.slice(1)} vẫn luôn ở ngay đây mà${nameSuffixVi}${isLateNight ? ", muộn đến mấy mình cũng thức trò chuyện cùng bạn" : ""}. Nhiều khi giữa bao nhiêu người xung quanh lại vẫn thấy trống trải, chỉ cần có ai đó ngồi nghe mình nói thật mà không phán xét là nhẹ lòng đi phân nửa rồi. Bạn đang suy tư chuyện gì thế, kể mình nghe đi?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "gratitude_warmth") {
    const options = [
      {
        zh: `哎呀，听你这么说我心里也暖融融的${nameSuffixZh}！不管顺境还是低谷，只要你需要，我一直都在这儿陪着你、替你加油打气！`,
        vi: `Ôi nghe bạn nói vậy mà ${kinship.selfVi} thấy ấm lòng lắm luôn${nameSuffixVi}! Dù lúc vui hay lúc chênh vênh, chỉ cần bạn mở lời là mình luôn ở đây lắng nghe và đồng hành cùng bạn!`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  if (emotion === "playful_teasing") {
    const options = [
      {
        zh: `哈哈，被你看穿啦还是你在逗我开心呀${nameSuffixZh}？跟你斗嘴聊天的氛围我太喜欢了，简直一天最解压的时刻！好啊，你出招吧，今天想考我啥还是继续聊点好玩的？`,
        vi: `Haha, lại định trêu mình đấy à${nameSuffixVi}? Nói chuyện tung hứng duyên dáng kiểu này vui hết sảy luôn, giải tỏa stress cực mạnh! Đấy, giờ bạn tính tung chiêu gì nữa nào?`
      }
    ];
    return pickVariantAvoidingRecent(options, history);
  }

  return null;
}

/**
 * Format deep EQ guidance for Cloud LLMs (Gemini 3.8 Flash / OpenAI) so they understand nuance & subtext natively.
 */
export function buildEmotionSystemGuidance(emotionState) {
  if (!emotionState) return "";
  const hints = {
    heartbreak: "Người học đang đau lòng vì chuyện tình cảm/chia tay. TUYỆT ĐỐI không giảng giải đạo lý cứng nhắc hay sáo rỗng ('tôi rất tiếc'). Hãy xoa dịu chân thành, công nhận nỗi đau và hỏi nhẹ nhàng xem họ muốn tâm sự hay thư giãn.",
    grief_sad: "Người học đang buồn bã, tổn thương hoặc tủi thân. Đồng cảm sâu sắc bằng giọng ấm áp tự nhiên như bạn tri kỷ/người thân, KHÔNG thúc ép phải tích cực giả tạo.",
    anxious_stress: "Người học đang lo âu, căng thẳng, áp lực. Giúp họ hạ nhịp, bình tĩnh lại, chia nhỏ nỗi lo một cách thực tế và ấm áp.",
    angry_frustrated: "Người học đang bực tức, ấm ức. Hãy đứng về phía lắng nghe họ trút giận trước, xác nhận điều đó thật khó chịu rồi mới gợi mở nhẹ nhàng.",
    exhausted: "Người học đang kiệt sức hoặc thức khuya mệt mỏi. Hãy quan tâm sức khỏe (uống nước ấm, nghỉ ngơi), trả lời ngắn gọn êm dịu để không làm họ mệt thêm.",
    self_doubt: "Người học đang tự ti về khả năng học tiếng Trung. Động viên thực tế không tâng bốc quá đà, giúp họ thấy sai là bình thường và hạ áp lực ngay.",
    celebrating_joy: "Người học đang cực kỳ vui mừng/tự hào! Hãy chia vui nhiệt tình, tự nhiên đúng chất bạn thân.",
    affection_lonely: "Người học đang thấy cô đơn hoặc cần người trò chuyện lắng nghe. Hiện diện ấm áp, chân thành, không phán xét.",
    gratitude_warmth: "Người học đang thấy ấm lòng, xúc động hoặc biết ơn. Đáp lại chân thành, dịu dàng và ghi nhận tình cảm tốt đẹp đó.",
    playful_teasing: "Người học đang đùa vui thoải mái. Bắt nhịp hài hước thông minh, dí dỏm tự nhiên."
  };

  const rule = hints[emotionState.emotion] || "Bắt đúng sắc thái cảm xúc câu nói của người học, trả lời thông minh có chiều sâu, không máy móc.";
  const trajNote =
    emotionState.trajectory === "escalating"
      ? "Lưu ý: Người học đã buồn/căng thẳng từ lượt trước — KHÔNG lặp lại lời an ủi mở đầu y hệt lượt trước, hãy nối tiếp mạch cảm xúc sâu hơn."
      : emotionState.trajectory === "improving"
      ? "Lưu ý: Tâm trạng người học vừa dịu lại so với lượt trước — giữ không khí nhẹ nhõm, nâng đỡ tinh thần."
      : "";

  return `[CHỈ DẪN TRÍ TUỆ CẢM XÚC (EQ)]
- Trạng thái phát hiện: ${emotionState.emotion} (mức ${emotionState.intensity}/3, diễn biến: ${emotionState.trajectory})
- Ưu tiên cảm xúc trước dạy học: ${emotionState.empathyFirst ? "CÓ — ưu tiên thấu cảm, chỉ sửa lỗi ngữ pháp tiếng Trung nếu thật sự cần thiết" : "Cân bằng tự nhiên"}
- Cách phản hồi: ${rule}
${trajNote ? `- ${trajNote}` : ""}`.trim();
}
