// Comprehensive Bilingual Encyclopedic Knowledge Treasury (Chinese - Pinyin/Vietnamese)
// Covers Science, Astronomy, History, Geography, Chinese Idioms (成语), Tech/AI, Finance, Cuisine, Health & Sports

export const KNOWLEDGE_TREASURY = [
  // ================= 1. ASTRONOMY & UNIVERSE =================
  {
    id: "astro_sun",
    keywords: ["mặt trời", "太阳", "nắng gắt", "thái dương"],
    aliases: ["cách trái đất", "nhiệt độ mặt trời", "恒星"],
    zh: "太阳是太阳系中心的大恒星，距离地球约一亿五千万公里，阳光要走八分钟才到地球呢！你平时喜欢晒早上的温柔太阳吗？",
    vi: "Mặt Trời là ngôi sao trung tâm Hệ Mặt Trời, cách Trái Đất khoảng 150 triệu km, ánh sáng mất tận 8 phút mới chiếu tới nơi đó! Bạn có thích phơi nắng ấm buổi sáng không?"
  },
  {
    id: "astro_moon",
    keywords: ["mặt trăng", "月亮", "月球", "trăng tròn", "chú cuội"],
    aliases: ["thủy triều", "rằm", "赏月"],
    zh: "月亮是地球唯一的天然卫星，距离我们约三十八万公里，而且海水涨潮退潮大多是它的引力带来的哦！你中秋节喜欢赏月吃月饼吗？",
    vi: "Mặt Trăng là vệ tinh tự nhiên duy nhất của Trái Đất, cách chúng ta khoảng 384.000 km, và lực hút của nó còn tạo ra thủy triều nữa đấy! Trung thu bạn có hay ngắm trăng ăn bánh không?"
  },
  {
    id: "astro_mars",
    keywords: ["sao hỏa", "火星"],
    aliases: ["hành tinh đỏ", "spacex", "sự sống ngoài hành tinh"],
    zh: "火星因为表面遍布氧化铁沙尘，看起来红通通的，一天也差不多二十四小时，被科学家当作最有希望移民的星球！如果有机会，你敢去火星旅行吗？",
    vi: "Sao Hỏa có màu đỏ rực do bụi oxit sắt phủ khắp bề mặt, một ngày ở đó cũng dài tầm 24 giờ nên được xem là hành tinh tiềm năng nhất để con người khám phá! Nếu có cơ hội bạn dám đi du lịch Sao Hỏa không?"
  },
  {
    id: "astro_blackhole",
    keywords: ["hố đen", "黑洞", "lỗ đen"],
    aliases: ["trọng lực vũ trụ", "lỗ hổng không gian"],
    zh: "黑洞是宇宙里引力强到连光都逃不出去的神秘天体，它能把周围的时间和空间都狠狠扭曲呢！宇宙是不是既神秘又令人着迷？你喜欢看科幻片吗？",
    vi: "Hố đen là thiên thể có lực hấp dẫn mạnh tới mức ngay cả ánh sáng cũng không thoát nổi, làm uốn cong cả không-thời gian xung quanh! Vũ trụ bí ẩn cuốn hút ghê nhỉ, bạn có thích phim khoa học viễn tưởng không?"
  },
  {
    id: "astro_light_speed",
    keywords: ["tốc độ ánh sáng", "光速", "vận tốc ánh sáng"],
    aliases: ["nhanh nhất", "1 giây đi bao xa"],
    zh: "光在真空里的速度大约每秒三十万公里，一秒钟就能绕地球跑七圈半，是目前已知宇宙最快的速度！如果能瞬间移动，你最想一秒飞去哪里？",
    vi: "Tốc độ ánh sáng trong chân không đạt xấp xỉ 300.000 km/giây, chỉ 1 giây đã bay quanh Trái Đất 7 vòng rưỡi, nhanh nhất vũ trụ luôn! Nếu dịch chuyển tức thời được, bạn muốn bay ngay tới đâu?"
  },

  // ================= 2. NATURAL SCIENCE & EVERYDAY PHENOMENA =================
  {
    id: "sci_blue_sky",
    keywords: ["bầu trời màu xanh", "trời màu xanh", "天空是蓝色的", "vì sao trời xanh", "tại sao trời xanh"],
    aliases: ["tán xạ", "rayleigh"],
    zh: "因为阳光里有七种颜色，其中蓝色波长较短，经过大气层时最容易被空气分子散射开来，所以天空看起来蓝湛湛的！你喜欢看蓝天白云还是晚霞？",
    vi: "Do ánh nắng gồm 7 sắc cầu vồng, trong đó tia màu xanh lam có bước sóng ngắn nên khi đi qua khí quyển bị tán xạ mạnh nhất, khiến bầu trời hiện màu xanh biếc! Bạn thích ngắm trời xanh hay hoàng hôn rực rỡ hơn?"
  },
  {
    id: "sci_salty_sea",
    keywords: ["nước biển mặn", "biển mặn", "海水是咸的", "vì sao biển mặn"],
    aliases: ["muối biển", "đại dương"],
    zh: "雨水长期冲刷陆地岩石，把矿物质和盐分顺着河流带进大海；海水蒸发变成雨水循环，而盐分越积越多，大海就变咸啦！你喜欢去海边听海浪吗？",
    vi: "Nước mưa rửa trôi khoáng chất và muối từ đất đá trên lục địa đổ theo sông suối ra biển; nước biển bốc hơi thành mưa còn muối thì giữ lại tích tụ hàng triệu năm nên mới mặn chát đấy! Bạn thích đi biển ngắm sóng không?"
  },
  {
    id: "sci_rainbow",
    keywords: ["cầu vồng", "彩虹"],
    aliases: ["bảy sắc", "sau cơn mưa"],
    zh: "彩虹是大自然送的小惊喜！太阳光穿过空气里数不清的小水滴，发生折射和反射，就会分成红橙黄绿青蓝紫七道绚丽弧线！你多久没亲眼看到双彩虹了？",
    vi: "Cầu vồng là món quà thiên nhiên khi ánh nắng xuyên qua hàng triệu giọt nước mưa nhỏ li ti, bị khúc xạ và phản xạ tách thành 7 dải màu rực rỡ! Lâu rồi bạn có thấy cầu vồng thật ngoài trời chưa?"
  },
  {
    id: "sci_lightning",
    keywords: ["sấm sét", "sét đánh", "打雷", "闪电"],
    aliases: ["tại sao thấy chớp trước nghe sấm"],
    zh: "云层里的冰晶摩擦产生强大静电形成闪电，同时空气瞬间受热膨胀发出轰隆雷声。光速比音速快得多，所以我们总是先看见闪电再听到雷！雨天打雷你怕不怕？",
    vi: "Các tinh thể băng trong mây cọ xát tạo tĩnh điện thành tia chớp, không khí giãn nở đột ngột gây ra tiếng sấm vang. Vì ánh sáng nhanh hơn âm thanh rất nhiều nên ta luôn thấy chớp trước rồi mới nghe tiếng sấm! Trời sấm sét bạn có giật mình không?"
  },
  {
    id: "sci_ice_floats",
    keywords: ["đá nổi", "băng nổi", "冰浮", "tại sao đá nổi"],
    aliases: ["nước đóng băng"],
    zh: "水很神奇哦！结冰时分子排列变松散，体积反而膨胀大约百分之九，密度比液态水小，所以冰块才能稳稳漂在水面上！这样鱼儿冬天也能在水底活下来，是不是很神奇？",
    vi: "Nước kỳ diệu lắm nha! Khi đóng băng, các phân tử xếp thưa ra làm thể tích nở thêm 9% và nhẹ hơn nước lỏng nên cục đá mới nổi lềnh bềnh, giúp cá vẫn sống được dưới đáy hồ mùa đông đấy! Thú vị ghê đúng không?"
  },
  {
    id: "sci_gravity",
    keywords: ["trọng lực", "lực hấp dẫn", "重力", "引力", "newton", "niutơn"],
    aliases: ["quả táo rơi"],
    zh: "地球引力就像一双无形的大手，把万物稳稳拉向地心，也让月亮乖乖围着地球转。正是牛顿观察到苹果落地才揭开了万有引力定律呢！要是在太空失重漂浮你想体验吗？",
    vi: "Trọng lực như đôi bàn tay vô hình của Trái Đất giữ mọi vật không bay lơ lửng và giữ Mặt Trăng quay quanh ta. Isaac Newton phát hiện định luật vạn vật hấp dẫn chính nhờ nhìn quả táo rơi đấy! Bạn muốn thử cảm giác không trọng lực ngoài vũ trụ không?"
  },
  {
    id: "sci_autumn_leaves",
    keywords: ["lá rụng", "lá vàng", "落叶", "mùa thu lá rơi"],
    aliases: ["diệp lục"],
    zh: "秋天日照变短、气温降低，树木不再合成绿色的叶绿素，于是叶子原本的黄色素和花青素就显露出来，树叶落下来帮大树减少水分消耗过冬！你喜欢踩在秋叶上的沙沙声吗？",
    vi: "Mùa thu ngày ngắn trời lạnh, cây ngừng tạo chất diệp lục xanh nên sắc vàng và đỏ hiện ra rực rỡ, rồi lá rụng xuống để cây giữ nước qua mùa đông! Bạn có thích ngắm con đường ngập lá vàng rơi không?"
  },
  {
    id: "sci_sleep_dream",
    keywords: ["nằm mơ", "giấc mơ", "做梦", "mơ ngủ", "tại sao ngủ mơ"],
    aliases: ["rem", "não bộ"],
    zh: "做梦通常发生在快速眼动睡眠期，那时候大脑正在把白天零散的记忆重新整理归档，有时候脑洞大开就拼出了奇妙的梦境！你最近做过印象最深的好梦是什么？",
    vi: "Mơ ngủ thường xảy ra ở giai đoạn ngủ REM khi não bộ đang sắp xếp lại ký ức ban ngày, thỉnh thoảng ghép nối sáng tạo thành những giấc mơ kỳ lạ! Gần đây bạn có mơ thấy giấc mơ nào đáng nhớ không?"
  },
  {
    id: "sci_why_sleep",
    keywords: ["tại sao cần ngủ", "con người cần ngủ", "tại sao phải ngủ", "为什么睡觉", "为什么要睡觉", "ngủ có tác dụng gì"],
    aliases: ["ngủ đủ giấc", "thiếu ngủ", "phục hồi não"],
    zh: "睡眠就像给身体和大脑“夜间大扫除兼充电”！睡觉时大脑会清理代谢废物、把学过的新词和记忆变成长期记忆，同时修复免疫系统和体力，每天睡足7到8小时记忆力最棒哦！你一般每天几点睡觉？",
    vi: "Ngủ giống như 'dọn dẹp và sạc pin ban đêm' cho não bộ lẫn cơ thể vậy! Khi ngủ, não đào thải chất cặn, củng cố ký ức ngắn hạn thành trí nhớ dài hạn, đồng thời phục hồi miễn dịch và thể lực. Bạn thường mấy giờ đi ngủ?"
  },

  // ================= 3. HISTORY & FAMOUS FIGURES =================
  {
    id: "hist_qinshihuang",
    keywords: ["tần thủy hoàng", "秦始皇", "binh mã dũng", "兵马俑"],
    aliases: ["thống nhất trung quốc", "vạn lý trường thành"],
    zh: "秦始皇嬴政是中国第一位皇帝，公元前221年统一六国，还统一了文字、货币和度量衡，修建万里长城并留下了震撼世界的西安兵马俑！你去过西安看兵马俑吗？",
    vi: "Tần Thủy Hoàng Doanh Chính là vị hoàng đế đầu tiên thống nhất Trung Hoa năm 221 TCN, chuẩn hóa chữ viết, tiền tệ, xây Vạn Lý Trường Thành và để lại đội quân Binh Mã Dũng Tây An chấn động thế giới! Bạn muốn tận mắt đi xem không?"
  },
  {
    id: "hist_confucius",
    keywords: ["khổng tử", "孔子", "nho giáo", "论语"],
    aliases: ["luận ngữ", "học nhi thời tập chi"],
    zh: "孔子是春秋时期的伟大思想家和教育家，“三人行，必有我师焉”就出自他的《论语》，意思是每个人身上都有值得学习的地方！你平时最认同哪句古人的名言？",
    vi: "Khổng Tử là nhà tư tưởng và giáo dục vĩ đại thời Xuân Thu. Câu nói kinh điển 'Tam nhân hành, tất hữu ngã sư yên' trong Luận Ngữ khuyên ta ai xung quanh cũng có điểm hay để học hỏi! Bạn tâm đắc câu châm ngôn nào nhất?"
  },
  {
    id: "hist_sanguo_zhuge",
    keywords: ["tam quốc", "gia cát lượng", "khổng minh", "三国", "诸葛亮", "tào tháo", "lưu bị"],
    aliases: ["thảo thuyền tá tiễn", "mưu trí"],
    zh: "说到三国演义，大家最佩服神机妙算的诸葛亮，比如草船借箭、空城计，用智慧化解危机，简直像古代顶级军师！《三国演义》里你最欣赏哪位英雄人物？",
    vi: "Nhắc tới Tam Quốc Diễn Nghĩa ai cũng nể phục Gia Cát Lượng tài trí hơn người với kế Thuyền Cỏ Mượn Tên hay Không Thành Kế! Trong Tam Quốc bạn ấn tượng với vị tướng hay quân sư nào nhất?"
  },
  {
    id: "hist_libai",
    keywords: ["lý bạch", "李白", "tĩnh dạ tứ", "静夜思", "thi tiên"],
    aliases: ["thơ đường", "床前明月光"],
    zh: "唐代大诗人李白被称为“诗仙”，那首“床前明月光，疑是地上霜。举头望明月，低头思故乡。”几乎每个学中文的人都会背呢！你会背这首诗吗？",
    vi: "Đại thi hào Lý Bạch đời Đường được tôn là 'Thi Tiên', với bài 'Tĩnh Dạ Tứ' ('Đầu giường ánh trăng rọi / Ngỡ mặt đất phủ sương...') mà hầu như ai học tiếng Trung cũng thuộc lòng! Bạn đã từng nghe qua bài thơ này chưa?"
  },
  {
    id: "hist_four_inventions",
    keywords: ["tứ đại phát minh", "四大发明", "la bàn", "thuốc súng", "làm giấy", "in ấn"],
    aliases: ["phát minh trung quốc", "指南针", "造纸术", "印刷术", "火药"],
    zh: "中国古代著名的四大发明是造纸术、印刷术、指南针和火药，它们极大地推动了全人类文明和航海科技的进步呢！你觉得哪一项发明最改变世界？",
    vi: "Tứ đại phát minh vĩ đại của Trung Hoa cổ đại là kỹ thuật làm giấy, nghề in, la bàn và thuốc súng — góp phần thay đổi cả lịch sử văn minh và hàng hải thế giới! Theo bạn phát minh nào vĩ đại nhất?"
  },
  {
    id: "hist_silk_road",
    keywords: ["con đường tơ lụa", "丝绸之路"],
    aliases: ["trương khiên", "giao thương đông tây"],
    zh: "丝绸之路是古代连接中国和中亚、欧洲的贸易大动脉，不仅运送丝绸和茶叶，还促成了葡萄、玻璃和文化的跨国交流，也是今天“一带一路”的灵感来源呢！",
    vi: "Con đường Tơ Lụa là tuyến giao thương huyền thoại nối liền Trung Hoa cổ đại với Trung Á và châu Âu, không chỉ chở lụa là trà đạo mà còn giao lưu văn hóa Đông–Tây rực rỡ!"
  },
  {
    id: "hist_einstein",
    keywords: ["einstein", "anh-xtanh", "爱因斯坦", "thuyết tương đối"],
    aliases: ["e=mc2", "vật lý hiện đại"],
    zh: "爱因斯坦是改变现代物理学的天才科学家，提出了著名的相对论和质能方程 E=mc²。他曾说想象力比知识更重要！你平时也喜欢保持天马行空的想象力吗？",
    vi: "Albert Einstein là thiên tài vật lý thế kỷ 20, cha đẻ Thuyết Tương Đối và công thức E=mc². Ông từng nói trí tưởng tượng còn quan trọng hơn cả kiến thức! Bạn có hay nảy ra những ý tưởng bay bổng không?"
  },
  {
    id: "hist_wuzetian",
    keywords: ["võ tắc thiên", "武则天", "nữ hoàng đế"],
    aliases: ["nhà đường"],
    zh: "武则天是中国历史上唯一正统的女皇帝，在唐朝时期执政，她非常重视选拔有才华的人才，把国家治理得相当繁荣稳定呢！你喜欢看关于唐朝的历史剧吗？",
    vi: "Võ Tắc Thiên là nữ hoàng đế chính thống duy nhất trong lịch sử Trung Quốc thời nhà Đường, nổi tiếng trọng dụng nhân tài và giữ đất nước phồn thịnh! Bạn có hay xem phim cổ trang lịch sử nhà Đường không?"
  },
  {
    id: "hist_vn_pride",
    keywords: ["lịch sử việt nam", "hùng vương", "hai bà trưng", "trần hưng đạo", "quang trung", "hồ chí minh"],
    aliases: ["bác hồ", "việt nam anh hùng", "điện biên phủ"],
    zh: "越南历史非常令人敬佩！从保家卫国的二征夫人、陈兴道，到建立现代独立国家的胡志明主席，越南人民坚韧勇敢的精神让人由衷赞叹！你最敬佩哪位越南历史人物？",
    vi: "Lịch sử Việt Nam hào hùng vô cùng! Từ Hai Bà Trưng, Trần Hưng Đạo đánh giặc giữ nước đến Chủ tịch Hồ Chí Minh kính yêu, tinh thần kiên cường bất khuất ấy thật đáng ngưỡng mộ! Bạn kính phục vị anh hùng dân tộc nào nhất?"
  },

  // ================= 4. WORLD GEOGRAPHY & LANDMARKS =================
  {
    id: "geo_japan",
    keywords: ["nhật bản", "tokyo", "núi phú sĩ", "日本", "东京", "富士山"],
    aliases: ["hoa anh đào", "sushi", "kyoto", "osaka"],
    zh: "日本首都是繁华的东京，代表象征有优雅的富士山、春天飘落的樱花，还有寿司、拉面和精准守时的电车文化！除了学中文，你去过或者想去日本玩吗？",
    vi: "Thủ đô Nhật Bản là Tokyo sầm uất, nổi tiếng với núi Phú Sĩ hùng vĩ, hoa anh đào mùa xuân, ẩm thực sushi/ramen tinh tế và văn hóa tàu điện đúng giờ! Bạn đã từng đi hay muốn du lịch Nhật Bản không?"
  },
  {
    id: "geo_korea",
    keywords: ["hàn quốc", "seoul", "韩国", "首尔"],
    aliases: ["kim chi", "k-pop", "kpop"],
    zh: "韩国首都首尔融合了景福宫等古迹和江南区时尚潮流，韩国烤肉、泡菜、韩剧和K-pop音乐在全球都超受欢迎！你平时追韩剧或者听K-pop吗？",
    vi: "Thủ đô Hàn Quốc là Seoul — nơi giao thoa giữa cung điện cổ Gyeongbokgung và nhịp sống hiện đại, cùng thịt nướng BBQ, kim chi và làn sóng K-pop/K-drama toàn cầu! Bạn có mê phim hay nhạc Hàn không?"
  },
  {
    id: "geo_france",
    keywords: ["pháp", "paris", "tháp eiffel", "法国", "巴黎", "埃菲尔铁塔"],
    aliases: ["louvre", "bánh sừng bò", "croissant"],
    zh: "法国首都巴黎被称为“浪漫之都”，地标有著名的埃菲尔铁塔和藏满世界名画的卢浮宫，法式牛角面包和咖啡馆文化更是迷人！你想和重要的人去巴黎铁塔下打卡吗？",
    vi: "Thủ đô Paris của Pháp được mệnh danh là Kinh đô Ánh sáng lãng mạn với tháp Eiffel biểu tượng, bảo tàng Louvre danh tiếng và tiệm bánh sừng bò thơm nức! Bạn có mơ ước một ngày ghé Paris chụp ảnh không?"
  },
  {
    id: "geo_usa",
    keywords: ["nước mỹ", "hoa kỳ", "new york", "washington", "美国", "纽约", "华盛顿"],
    aliases: ["tượng nữ thần tự do", "silicon valley", "hollywood"],
    zh: "美国的首都是华盛顿特区，而最大最热闹的城市是拥有自由女神像和时代广场的纽约，还有科技云集的硅谷与好莱坞！你向往去美国哪个城市体验一下？",
    vi: "Thủ đô của Mỹ là Washington D.C., còn thành phố nhộn nhịp nhất là New York với tượng Nữ thần Tự do, Quảng trường Thời đại, cùng Thung lũng Silicon và Hollywood! Bạn thích ghé thành phố nào của Mỹ nhất?"
  },
  {
    id: "geo_uk",
    keywords: ["nước anh", "london", "luân đôn", "英国", "伦敦", "big ben"],
    aliases: ["đại học oxford", "người anh", "trà chiều"],
    zh: "英国首都伦敦很有英伦绅士范儿，有经典的大本钟、红色双层巴士、泰晤士河和优雅的英式下午茶，牛津和剑桥大学也闻名天下！你喜欢伦敦的古典风格吗？",
    vi: "Thủ đô London của Anh đậm chất quý tộc cổ điển với tháp đồng hồ Big Ben, xe buýt đỏ hai tầng, sông Thames thơ mộng và tiệc trà chiều thanh lịch! Bạn có thích nét cổ kính của nước Anh không?"
  },
  {
    id: "geo_russia",
    keywords: ["nước nga", "liên bang nga", "moscow", "mát-xcơ-va", "俄罗斯", "莫斯科", "nga rộng bao nhiêu"],
    aliases: ["kremlin", "nước lớn nhất thế giới", "quảng trường đỏ"],
    zh: "俄罗斯横跨欧亚大陆，国土面积约1710万平方公里，是世界上面积最大的国家！首都莫斯科有标志性的红场和克里姆林宫，冬天皑皑白雪非常壮观。你喜欢去冰天雪地的北方旅行吗？",
    vi: "Nước Nga trải dài qua cả hai châu lục Á – Âu với diện tích khoảng 17,1 triệu km², là quốc gia rộng lớn nhất thế giới! Thủ đô Moscow nổi tiếng với Quảng trường Đỏ và điện Kremlin tráng lệ. Bạn có thích ngắm tuyết trắng mùa đông không?"
  },
  {
    id: "geo_germany",
    keywords: ["nước đức", "berlin", "đức nổi tiếng", "德国", "柏林"],
    aliases: ["mercedes", "bmw", "lễ hội bia"],
    zh: "德国以严谨工艺和科技制造闻名全球，首都柏林充满历史与艺术气息，奔驰、宝马、保时捷等汽车品牌和慕尼黑啤酒节享誉世界！你最喜欢哪家汽车品牌？",
    vi: "Nước Đức nổi tiếng thế giới với kỹ thuật chính xác và công nghệ chế tạo, thủ đô Berlin giàu chiều sâu lịch sử, cùng các hãng xe Mercedes, BMW, Porsche và lễ hội bia Munich! Bạn có quan tâm xe hơi hay công nghệ Đức không?"
  },
  {
    id: "geo_thailand_sg",
    keywords: ["thái lan", "bangkok", "singapore", "泰国", "曼谷", "新加坡"],
    aliases: ["đông nam á", "marina bay", "tom yum"],
    zh: "泰国曼谷以金碧辉煌的寺庙、热闹夜市和酸辣冬阴功闻名；而“狮城”新加坡以超级干净的花园城市和鱼尾狮公园著称，中文在新加坡也很通用哦！这两个近邻你去过哪个？",
    vi: "Bangkok Thái Lan rực rỡ chùa vàng, chợ đêm sôi động và súp Tom Yum chua cay; còn Đảo quốc Sư Tử Singapore sạch đẹp nức tiếng với Công viên Merlion (mà người Singapore nói tiếng Trung rất giỏi luôn)! Bạn từng du lịch nước nào chưa?"
  },
  {
    id: "geo_everest",
    keywords: ["everest", "đỉnh núi cao nhất", "châu mô-lăng-ma", "珠穆朗玛峰"],
    aliases: ["himalaya", "8848"],
    zh: "世界最高峰是位于喜马拉雅山脉的珠穆朗玛峰，海拔高达8848.86米！站在地球之巅云海翻涌，真是大自然最壮丽的奇迹！平时你喜欢爬山挑战自己吗？",
    vi: "Đỉnh núi cao nhất Trái Đất là Everest (Châu Mục Lãng Mã) thuộc dãy Himalaya, cao tới 8.848,86 mét! Đứng trên nóc nhà thế giới ngắm biển mây đúng là kỳ quan ngoạn mục! Bạn có thích leo núi thử sức không?"
  },
  {
    id: "geo_vn_landmarks",
    keywords: ["hạ long", "hội an", "đà nẵng", "phú quốc", "sa pa", "sài gòn", "tp.hcm", "hồ chí minh", "huế", "河内", "下龙湾", "胡志明市"],
    aliases: ["du lịch việt nam", "cầu vàng"],
    zh: "越南风景太绝了！世界自然遗产下龙湾像水上桂林，会安古镇夜晚红灯笼美如梦境，岘港大海清澈，还有热闹的河内与胡志明市！作为本地人，你最推荐我去越南哪里玩？",
    vi: "Cảnh đẹp Việt Nam đỉnh thật sự luôn! Vịnh Hạ Long kỳ vĩ, phố cổ Hội An lung linh đèn lồng, biển Đà Nẵng trong xanh, cùng Hà Nội cổ kính và Sài Gòn sôi động! Bạn gợi ý mình nên đi thăm nơi nào đầu tiên?"
  },
  {
    id: "geo_great_wall",
    keywords: ["vạn lý trường thành", "trường thành", "万里长城", "great wall"],
    aliases: ["bát đạt lĩnh", "bất đáo trường thành", "tần thủy hoàng"],
    zh: "万里长城全长超过2万1千公里，是世界七大奇迹之一！它从春秋战国开始修建，经秦始皇和明代不断连接扩建，蜿蜒盘旋在群山之巅。中国有句名言叫“不到长城非好汉”，你以后想去北京爬一次长城吗？",
    vi: "Vạn Lý Trường Thành có tổng chiều dài hơn 21.000 km, là một trong 7 kỳ quan thế giới! Công trình được nối dài qua nhiều triều đại từ thời Xuân Thu – Tần Thủy Hoàng đến thời Minh. Người Trung Quốc hay nói 'Bất đáo Trường Thành phi hảo hán', bạn có muốn đi leo Trường Thành ở Bắc Kinh không?"
  },

  // ================= 5. CHINESE LITERATURE & CLASSIC CHENGYU (成语) =================
  {
    id: "lit_four_classics",
    keywords: ["tứ đại danh tác", "tây du ký", "thủy hử", "hồng lâu mộng", "四大名著", "西游记", "水浒传", "红楼梦"],
    aliases: ["tôn ngộ không", "đường tăng", "孙悟空"],
    zh: "中国四大名著分别是《西游记》、《三国演义》、《水浒传》和《红楼梦》。特别是《西游记》里机智勇敢的孙悟空七十二变，在越南和中国都家喻户晓呢！你小时候看过《西游记》吗？",
    vi: "Tứ đại danh tác kinh điển Trung Hoa gồm Tây Du Ký, Tam Quốc Diễn Nghĩa, Thủy Hử và Hồng Lâu Mộng! Nhất là Tôn Ngộ Không 72 phép thần thông trong Tây Du Ký gắn liền với tuổi thơ cả Việt Nam lẫn Trung Quốc! Hồi nhỏ bạn có hay xem Tây Du Ký không?"
  },
  {
    id: "idiom_huashetianzu",
    keywords: ["画蛇添足", "vẽ rắn thêm chân", "họa xà thiêm túc", "thành ngữ rắn"],
    aliases: ["dư thừa", "làm thừa"],
    zh: "“画蛇添足”讲的是有个人画蛇最快，却多此一举给蛇画上了脚，结果反而输了比赛！这个成语比喻做了多余的事反而弄巧成拙。你生活中遇到过类似“画蛇添足”的事吗？",
    vi: "Thành ngữ 'Họa xà thiêm túc' (Vẽ rắn thêm chân) kể chuyện một người vẽ rắn xong sớm nhất, rảnh tay vẽ thêm chân cho rắn thành ra thua cuộc! Ý chỉ làm chuyện thừa thãi lại hóa hỏng việc. Bạn từng gặp tình huống nào tương tự vậy chưa?"
  },
  {
    id: "idiom_saiwengshima",
    keywords: ["塞翁失马", "tái ông thất mã", "tái ông mất ngựa"],
    aliases: ["trong họa có phúc", "焉知非福"],
    zh: "“塞翁失马，焉知非福”是一个特别治愈的成语！意思是坏事在某种情况下可能变成好事，遇到挫折时保持乐观豁达最珍贵！你遇到困难时通常会怎么安慰自己？",
    vi: "'Tái ông thất mã, yên tri phi phúc' (Tái ông mất ngựa, biết đâu là phúc) mang triết lý cực kỳ lạc quan: chuyện tưởng xui xẻo đôi khi lại mở ra cơ hội tốt đẹp! Khi gặp trắc trở bạn thường tự động viên mình thế nào?"
  },
  {
    id: "idiom_jingdiziwa",
    keywords: ["井底之蛙", "ếch ngồi đáy giếng", "tỉnh để chi oa"],
    aliases: ["tầm nhìn hạn hẹp"],
    zh: "“井底之蛙”比喻眼界狭窄、只看到一小块天地却以为是全部世界的人。所以我们要多学习多旅行，多看看广阔的宇宙！你最想拓展自己哪方面的视野？",
    vi: "'Tỉnh để chi oa' (Ếch ngồi đáy giếng) ví người tầm nhìn hạn hẹp, mới thấy một góc nhỏ đã tưởng cả bầu trời. Học ngoại ngữ và đi đây đi đó chính là cách bước ra khỏi miệng giếng đấy! Bạn thích khám phá thế giới bằng cách nào nhất?"
  },
  {
    id: "idiom_shuidishichuan",
    keywords: ["水滴石穿", "nước chảy đá mòn", "thủy trích thạch xuyên", "bỏ dở", "半途而废", "thành ngữ kiên trì"],
    aliases: ["kiên trì", "có công mài sắt"],
    zh: "在中文里鼓励人坚持有一个好听的成语叫“水滴石穿”，跟越南语“Có công mài sắt, có ngày nên kim”是一个道理，绝不“半途而废”！每天一点点进步就能成就了不起的自己哦！",
    vi: "Thành ngữ 'Thủy trích thạch xuyên' (Nước nhỏ giọt lâu ngày xuyên thủng đá) giống hệt câu 'Có công mài sắt, có ngày nên kim' của Việt Nam, khuyên ta đừng 'Bán đồ nhi phế' (bỏ dở giữa chừng)! Bạn thấy giữ thói quen mỗi ngày có dễ không?"
  },
  {
    id: "idiom_ruxiangsuisu",
    keywords: ["入乡随俗", "nhập gia tùy tục", "nhập hương tùy tục"],
    aliases: ["phong tục địa phương"],
    zh: "“入乡随俗”就是越南语说的“Nhập gia tùy tục”，到了一个新城市或新国家，尊重并适应当地的生活习惯和礼仪，很快就能交到好多本地朋友啦！你去外地旅游会入乡随俗尝试当地菜吗？",
    vi: "'Nhập hương tùy tục' chính là 'Nhập gia tùy tục'! Khi đến một đất nước mới, tôn trọng và hòa nhập văn hóa bản địa sẽ giúp bạn nhanh chóng kết thân với mọi người. Đi du lịch bạn có thích ăn thử đặc sản đường phố không?"
  },

  // ================= 6. TECHNOLOGY, AI & CODING =================
  {
    id: "tech_ai",
    keywords: ["trí tuệ nhân tạo", "công nghệ ai", "chatgpt", "ai là gì", "人工智能", "大模型", "máy học"],
    aliases: ["machine learning", "tương lai ai"],
    zh: "人工智能（AI）就是让计算机模拟人类思考和学习的技术，现在像语音识别、翻译、甚至陪你聊中文都离不开它！AI只是强大助手，人类的创造力和情感才是无可替代的。你平时常用AI帮忙做什么？",
    vi: "Trí tuệ nhân tạo (AI) giúp máy tính học hỏi và suy luận như con người, ứng dụng từ nhận diện giọng nói, dịch thuật tới gia sư trò chuyện cùng bạn nè! Con người vẫn là trung tâm sáng tạo. Thường ngày bạn hay dùng AI vào việc gì?"
  },
  {
    id: "tech_coding",
    keywords: ["lập trình", "python", "javascript", "viết code", "công nghệ thông tin", "it", "编程", "程序员", "软件开发"],
    aliases: ["học code", "phần mềm"],
    zh: "学编程就像学一门跟计算机沟通的外语！Python适合零基础入门和数据分析，JavaScript则是网页和App开发的主力军。现在学编程加上懂中文，跨国IT高薪机会可多啦！你有写代码或者想转行IT吗？",
    vi: "Học lập trình giống như học ngoại ngữ để giao tiếp với máy tính vậy! Python rất hợp người mới & AI/Dữ liệu, còn JavaScript làm trùm Web & App. Biết thêm code và tiếng Trung mở ra rất nhiều cơ hội xịn đấy! Bạn có đang học lập trình không?"
  },
  {
    id: "tech_ev_green",
    keywords: ["xe điện", "ô tô điện", "vinfast", "tesla", "byd", "电动汽车", "新能源"],
    aliases: ["năng lượng xanh", "pin xe điện"],
    zh: "新能源汽车和电动汽车这几年发展超快，比如中国的比亚迪、特斯拉还有越南的VinFast！不仅安静环保、加速快，智能驾驶辅助也很酷。你平时喜欢开电动汽车还是传统油车？",
    vi: "Xe điện phát triển thần tốc mấy năm nay như BYD, Tesla hay VinFast của Việt Nam! Xe điện vừa êm ái bảo vệ môi trường lại nhiều công nghệ thông minh. Bạn thích xe điện hay xe xăng truyền thống hơn?"
  },

  // ================= 7. ECONOMY, FINANCE & WORKPLACE =================
  {
    id: "econ_inflation",
    keywords: ["lạm phát", "通货膨胀", "giá cả tăng", "đồng tiền mất giá"],
    aliases: ["kinh tế", "lãi suất"],
    zh: "用大白话说，通货膨胀就是同样一百块钱今年买得到十杯奶茶，明年物价涨了只能买七八杯，钱的购买力变低啦！所以平时学会合理理财和投资自我才最抗通胀！你平时有记账存钱的习惯吗？",
    vi: "Nói thật dễ hiểu, lạm phát nghĩa là cùng 100 ngàn năm ngoái mua được 3 ly trà sữa, năm nay vật giá leo thang chỉ mua được 2 ly thôi — sức mua của đồng tiền giảm đi! Vì thế quản lý tài chính và đầu tư vào kiến thức bản thân rất quan trọng. Bạn có hay ghi chép chi tiêu tiết kiệm không?"
  },
  {
    id: "econ_investing",
    keywords: ["đầu tư", "chứng khoán", "cổ phiếu", "tiết kiệm", "理财", "投资", "股票", "tài chính cá nhân"],
    aliases: ["vàng", "bất động sản"],
    zh: "理财的第一条铁律是“不要把所有鸡蛋放在同一个篮子里”！先留出应急备用金，再稳健配置或者持续提升自己的核心技能才是最稳赚的投资！你平时倾向稳健储蓄还是研究投资？",
    vi: "Nguyên tắc vàng của đầu tư là 'Đừng bỏ tất cả trứng vào một giỏ'! Trước tiên cần quỹ dự phòng an toàn, đồng thời nâng cấp kỹ năng nghề nghiệp là khoản đầu tư sinh lời chắc chắn nhất! Bạn chuộng gửi tiết kiệm an toàn hay tìm hiểu đầu tư hơn?"
  },
  {
    id: "work_pomodoro",
    keywords: ["quản lý thời gian", "pomodoro", "tập trung học", "lười biếng", "trì hoãn", "时间管理", "拖延症", "专心"],
    aliases: ["hiệu quả công việc"],
    zh: "治拖延症超好用的方法是“番茄工作法”：专注学习或工作二十五分钟，接着彻底放松五分钟！只要迈出最开始的那五分钟，大脑就会自动进入状态！你平时怎么逼自己集中注意力？",
    vi: "Bí kíp trị bệnh trì hoãn siêu đỉnh là phương pháp Pomodoro: tập trung cao độ 25 phút rồi nghỉ hẳn 5 phút! Chỉ cần bắt đầu đúng 5 phút đầu tiên là não sẽ vào guồng ngay! Thường ngày bạn làm sao để giữ tập trung?"
  },
  {
    id: "work_interview",
    keywords: ["phỏng vấn", "xin việc", "cv", "hồ sơ xin việc", "面试", "求职", "找工作"],
    aliases: ["nhà tuyển dụng", "lương"],
    zh: "面试最看重三点：清晰展示解决问题的实际经验、真诚积极的态度，以及用流利语言自信表达！准备一个六十秒的精彩中文自我介绍绝对加分！你最近在准备求职或者换新工作吗？",
    vi: "Phỏng vấn ghi điểm nhất ở 3 yếu tố: minh chứng kinh nghiệm giải quyết vấn đề, thái độ cầu tiến chân thành và giao tiếp tự tin! Chuẩn bị sẵn bài tự giới thiệu bằng tiếng Trung 60 giây là lợi thế cực lớn đấy! Sắp tới bạn có lịch phỏng vấn nào không?"
  },

  // ================= 8. CUISINE & HOW TO COOK =================
  {
    id: "cook_peking_duck",
    keywords: ["vịt quay bắc kinh", "cách làm vịt quay", "北京烤鸭", "烤鸭怎么吃"],
    aliases: ["cuốn bánh tráng vịt quay"],
    zh: "正宗北京烤鸭精髓在打气吹皮、刷上麦芽糖浆风干再用果木炭烤，出炉皮脆得像玻璃纸一样！片好的鸭皮蘸白糖入口即化，鸭肉抹甜面酱配黄瓜葱丝卷春饼吃简直人间美味！你流口水了吗？",
    vi: "Tinh hoa Vịt quay Bắc Kinh nằm ở công đoạn phết mật mạch nha phơi khô rồi quay bằng gỗ cây ăn quả giúp da giòn rụm tan trong miệng! Da chấm đường trắng, thịt cuộn bánh tráng mỏng với dưa leo hành lá và tương ngọt ngon quên lối về! Nghe xong có thèm không?"
  },
  {
    id: "cook_mapo_tofu",
    keywords: ["đậu phụ ma bà", "tứ xuyên", "nấu món trung", "麻婆豆腐", "怎么做菜"],
    aliases: ["món tứ xuyên", "đậu hũ sốt cay"],
    zh: "做麻婆豆腐的灵魂在于郫县豆瓣酱和花椒面！豆腐切块先用淡盐水焯一下就不容易碎，炒香肉末和豆瓣酱，加高汤煮入味勾薄芡，出锅撒一把花椒粉，麻辣滚烫下饭到能吃三大碗！你擅长下厨吗？",
    vi: "Linh hồn món Đậu phụ Ma Bà Tứ Xuyên là tương đậu Bì Huyện và bột hoa tiêu cay tê! Đậu hũ chần sơ nước muối loãng cho khỏi nát, xào thơm thịt băm với tương cay, nấu thấm gia vị rồi rắc hoa tiêu — ăn hết bay 3 bát cơm luôn! Bạn hay tự nấu ăn ở nhà không?"
  },
  {
    id: "cook_dongpo_pork",
    keywords: ["thịt kho tàu", "thịt kho đông pha", "cách kho thịt", "红烧肉", "东坡肉"],
    aliases: ["nước hàng", "thịt ba chỉ"],
    zh: "做入口即化的红烧肉或东坡肉关键是选肥瘦相间的五花肉！先炒出焦香红亮糖色，加生姜、八角、料酒和酱油小火慢炖一个半小时，肥而不腻满屋飘香！越南过年也有类似的美味红烧肉配蛋对吧？",
    vi: "Bí quyết làm món Thịt kho Đông Pha mềm tan trong miệng là chọn ba chỉ nửa nạc nửa mỡ, thắng nước hàng vàng cánh gián, rim nhỏ lửa cùng hoa hồi gừng rượu tầm tiếng rưỡi cho mềm rục thơm nức! Việt Nam ngày Tết cũng có nồi thịt kho trứng đậm đà đúng không?"
  },
  {
    id: "cook_dumplings",
    keywords: ["sủi cảo", "bánh chẻo", "gói sủi cảo", "饺子", "小笼包"],
    aliases: ["há cảo"],
    zh: "北方人过节必吃饺子！用猪瘦肉配大白菜或韭菜虾仁剁馅，薄皮大馅捏出月牙褶子，下水煮熟蘸香醋蒜泥辣油！如果再吃一口会爆汁的上海小笼包更绝！你会包饺子吗？",
    vi: "Người miền Bắc Trung Quốc ngày lễ nhất định phải ăn Sủi cảo! Nhân thịt băm trộn cải thảo hoặc hẹ tôm, gói vỏ mỏng hình bán nguyệt, luộc chín chấm giấm tỏi ớt thơm lừng! Bạn đã từng tự tay gói bánh bao hay sủi cảo bao giờ chưa?"
  },

  // ================= 9. DEEP CHINESE LINGUISTICS & GRAMMAR =================
  {
    id: "lang_de_de_de",
    keywords: ["的", "地", "得", "phân biệt 的", "chữ đích địa đắc"],
    aliases: ["trợ từ kết cấu", "ngữ pháp tiếng trung"],
    zh: "哈哈，这三个读“de”的字最容易混：名词前面用白勺“的”（好看的书），动词前面用土也“地”（开心地笑），动词后面评价程度用双人“得”（跑得很快）！记住口诀一下就懂了，要不要用“得”造个句子试试？",
    vi: "Haha, bộ ba trợ từ 'de' siêu dễ nhớ theo mẹo: trước Danh từ dùng 的 (sách hay: 好看的书), trước Động từ dùng 地 (cười vui vẻ: 开心地笑), sau Động từ bổ sung mức độ dùng 得 (chạy rất nhanh: 跑得很快)! Bạn thử đặt một câu dùng chữ 得 ngay nhé?"
  },
  {
    id: "lang_le_guo",
    keywords: ["phân biệt 了", "phân biệt 过", "dùng 了", "dùng 过", "了和过"],
    aliases: ["hoàn thành", "trải nghiệm"],
    zh: "“了”常表示动作已经发生或状态变化（我吃饭了），而“过”专门强调过去曾经有过的经历（我去过北京）。简单说“吃过烤鸭”代表人生体验过，明白这个区别了吗？",
    vi: "Chữ '了 (le)' diễn tả hành động đã hoàn thành hoặc sự thay đổi trạng thái (tôi ăn rồi), còn '过 (guò)' nhấn mạnh từng có trải nghiệm trong quá khứ (tôi từng đi Bắc Kinh). Hiểu nôm na '吃过烤鸭' là từng trải qua rồi đấy! Bạn phân biệt rõ hai chữ này chưa?"
  },
  {
    id: "lang_er_liang",
    keywords: ["二 và 两", "phân biệt 二", "phân biệt 两", "二和两", "khi nào dùng 二", "khi nào dùng 两"],
    aliases: ["số 2", "lượng từ"],
    zh: "数字2在数数、编号、序数（一二三、第二名、十二点）时用“二”；但在接量词说数量（两个人、两杯奶茶、两点钟）时一定要用“两”！是不是很清楚？用“两”说说你买了什么吧！",
    vi: "Số 2 khi đếm số, số thứ tự hay hàng chục (一二三, 第2, 20) thì dùng '二 (èr)'; còn khi đứng trước lượng từ chỉ số lượng (2 người: 两个人, 2 ly trà sữa: 两杯奶茶, 2 giờ: 两点) bắt buộc dùng '两 (liǎng)'! Rõ ràng rồi đúng không?"
  },
  {
    id: "lang_hui_neng_keyi",
    keywords: ["会 能 可以", "phân biệt 会", "phân biệt 能", "phân biệt 可以", "biết và có thể"],
    aliases: ["động từ năng nguyện"],
    zh: "通过学习才掌握的技能用“会”（我会说中文），本身具备的条件或客观能力用“能”（今天能来吗），得到允许礼貌请求用“可以”（我可以进来吗）！你现在已经“会”用三个词了吧？",
    vi: "Kỹ năng học mới biết dùng '会' (biết nói tiếng Trung: 会说中文); khả năng hoặc điều kiện thực tế dùng '能' (hôm nay đi được không); còn xin phép hay cho phép lịch sự dùng '可以' (tôi vào được không)! Bạn phân biệt được chưa?"
  },
  {
    id: "lang_tone_sandhi",
    keywords: ["biến điệu", "quy tắc thanh 3", "biến điệu 一", "biến điệu 不", "变调"],
    aliases: ["thanh điệu tiếng trung", "đọc 一 và 不"],
    zh: "中文变调有三大口诀：两个第三声连读，前一个变第二声（你好 ní hǎo）；“一”和“不”在第四声前面都要变成第二声（一个 yí gè、不去 bú qù）！掌握好这个，发音瞬间地道八成呢！",
    vi: "Biến điệu tiếng Trung nhớ 3 mẹo vàng: Hai thanh 3 đi liền thì chữ đầu đọc thành thanh 2 (你好 → ní hǎo); chữ '一 (yī)' và '不 (bù)' khi đứng trước chữ thanh 4 tự động đổi lên thanh 2 (yí gè, bú qù)! Nắm chắc quy tắc này là nói chuẩn bản xứ ngay!"
  },
  {
    id: "lang_cantonese_taiwan",
    keywords: ["tiếng phổ thông", "tiếng quảng đông", "chữ phồn thể", "chữ giản thể", "普通话", "广东话", "繁体字"],
    aliases: ["đài loan", "hồng kông"],
    zh: "中国官方通用的是以北京语音为基础的普通话和简体字；香港与广东通行保留较多古音的广东话（粤语），台湾与港澳常用繁体字。我们现在学的就是全中国通用的标准普通话哦！你想以后看懂粤语歌吗？",
    vi: "Tiếng Phổ thông và chữ Giản thể là ngôn ngữ chuẩn toàn Trung Quốc; Hồng Kông/Quảng Đông nói thêm tiếng Quảng Đông (Việt ngữ), còn Đài Loan hay dùng chữ Phồn thể. Hiện tại tụi mình đang luyện tiếng Phổ thông chuẩn phổ biến nhất! Bạn có hay nghe nhạc tiếng Quảng không?"
  },
  {
    id: "lang_ba_bei",
    keywords: ["chữ 把", "câu chữ 把", "cấu trúc 把", "把字句", "chữ 被", "câu chữ 被", "câu bị động"],
    aliases: ["ngữ pháp 把", "xử trí 把"],
    zh: "“把”字句超常用！公式是「主语 + 把 + 宾语 + 动词 + 其他成分」，用来强调把某个确定的东西怎么处理了，比如“请把窗户关上”、“我把作业做完了”；被动表达则常用“被”字句，如“手机被他拿走了”。你能用“把”字造个短句吗？",
    vi: "Câu chữ 把 (bǎ) dùng cực nhiều! Công thức: 'Chủ ngữ + 把 + Tân ngữ + Động từ + Thành phần khác' để nhấn mạnh tác động lên sự vật cụ thể (ví dụ: '请把门关上' - Hãy đóng cửa lại, '我把作业做完了' - Tôi làm xong bài tập rồi); còn câu bị động dùng 被 (bèi). Bạn thử đặt một câu với chữ 把 xem sao?"
  },

  // ================= 10. ANIMALS, HEALTH & SPORTS =================
  {
    id: "bio_panda",
    keywords: ["gấu trúc", "大熊猫", "熊猫"],
    aliases: ["tứ xuyên", "thành đô", "gấu trúc khổng lồ"],
    zh: "大熊猫可是中国的国宝！它们圆滚滚黑白相间，每天差不多花十二小时坐着慢悠悠啃竹子，成都大熊猫基地里有好多萌化人心的小宝宝呢！你想去成都亲眼看看大熊猫爬树吗？",
    vi: "Gấu trúc khổng lồ là quốc bảo Trung Quốc đấy! Mấy em ấy tròn ủm trắng đen, mỗi ngày dành tới 12 tiếng ngồi gặm trúc thong thả, ở cơ sở Thành Đô có cả đàn gấu trúc con dễ thương xỉu luôn! Bạn muốn ghé Thành Đô ngắm gấu trúc leo cây không?"
  },
  {
    id: "bio_dolphin",
    keywords: ["cá heo", "海豚"],
    aliases: ["thông minh nhất đại dương", "định vị bằng sóng âm"],
    zh: "海豚是海洋里智商超高的大聪明，它们靠回声定位找路捕鱼，睡觉时左右半脑还要轮流值班保证呼吸和警惕呢！而且它们对人类也特别友好，你喜欢海洋动物吗？",
    vi: "Cá heo thông minh bậc nhất đại dương luôn, chúng dùng sóng âm định vị đường đi và khi ngủ hai bán cầu não còn thay phiên nhau trực để vẫn ngoi lên thở được! Bạn có thích các loài vật biển không?"
  },
  {
    id: "bio_dinosaur",
    keywords: ["khủng long", "恐龙"],
    aliases: ["tuyệt chủng", "thiên thạch"],
    zh: "六千六百万年前一颗直径约十公里的小行星撞击地球，遮天蔽日导致植物大片枯萎，统治地球一亿多年的恐龙就此灭绝，而鸟类其实是部分恐龙的后代哦！你喜欢霸王龙还是温柔的长颈龙？",
    vi: "Khoảng 66 triệu năm trước một tiểu hành tinh lớn va vào Trái Đất gây biến đổi khí hậu khắc nghiệt làm khủng long tuyệt chủng, và chim hiện đại chính là hậu duệ gần của một nhánh khủng long đấy! Bạn thấy kỷ Jura thú vị chứ?"
  },
  {
    id: "sport_soccer",
    keywords: ["bóng đá", "world cup", "messi", "ronaldo", "足球", "世界杯", "đá bóng"],
    aliases: ["việt nam đá bóng", "cầu thủ"],
    zh: "足球是名副其实的世界第一运动！每逢世界杯或亚洲杯，和朋友熬夜看球赛、为绝杀进球欢呼简直热血沸腾！你们越南球迷热情超级有名，你支持哪支球队或球星呀？",
    vi: "Bóng đá đúng chuẩn môn thể thao vua toàn cầu! Cứ mùa World Cup hay cổ vũ đội tuyển Việt Nam thức đêm reo hò cùng bạn bè là rần rần máu lửa! Bạn hâm mộ câu lạc bộ hay cầu thủ nào nhất?"
  },
  {
    id: "sport_pingpong_badminton",
    keywords: ["bóng bàn", "cầu lông", "thể thao", "乒乓球", "羽毛球", "健身", "chạy bộ", "tập gym", "yoga"],
    aliases: ["quốc cầu", "rèn luyện sức khỏe"],
    zh: "乒乓球是中国的“国球”，速度快旋转强；而羽毛球和慢跑在越南和中国都很普及，出出汗睡眠都会变香！每周抽出两三天动一动超解压，你平时最常做什么运动？",
    vi: "Bóng bàn là 'quốc cầu' của Trung Quốc với những pha phản xạ siêu nhanh; còn cầu lông và chạy bộ thì phổ biến cả ở Việt Nam lẫn Trung Quốc, vận động ra mồ hôi giúp ngủ ngon cực kỳ! Mỗi tuần bạn hay tập môn gì?"
  },
  {
    id: "sport_taichi_kungfu",
    keywords: ["thái cực quyền", "võ thuật", "kungfu", "thiếu lâm", "太极拳", "武术", "功夫"],
    aliases: ["lý tiểu long", "thành long"],
    zh: "说到中国武术，除了少林功夫刚猛有力、李小龙和成龙电影里的潇洒招式，公园里常见以柔克刚、讲究呼吸平静的太极拳也非常适合养生减压！你小时候模仿过功夫电影的招式吗？",
    vi: "Nhắc đến võ thuật Trung Hoa, ngoài Thiếu Lâm cương mãnh và phim hành động Lý Tiểu Long, Thành Long, còn có Thái Cực Quyền lấy nhu thắng cương rèn luyện hơi thở dưỡng sinh cực tốt! Hồi nhỏ bạn có mê phim võ thuật không?"
  },
  {
    id: "learn_hsk_roadmap",
    keywords: ["lộ trình hsk", "thi hsk", "bao nhiêu từ vựng hsk", "học tiếng trung hiệu quả", "học tiếng trung thế nào"],
    aliases: ["giao tiếp trôi chảy", "nhớ chữ hán lâu", "shadowing"],
    zh: "学好中文口语最有效的三招就是“先抓准声调、按场景记高频句子、每天开口跟读十五分钟”！HSK1到3级打好日常交际基础，4级起就能自信聊生活工作啦。你目前给自己定的目标是考过HSK几级呀？",
    vi: "Bí quyết học giao tiếp tiếng Trung hiệu quả nhất gồm 3 bước: chuẩn hóa 4 thanh điệu sớm, học từ theo câu bối cảnh thay vì học vẹt từng chữ rời, và luyện phản xạ nói mỗi ngày 15 phút! Hiện tại mục tiêu của bạn là chinh phục HSK mấy nè?"
  },

  // ================= 11. HUMAN PSYCHOLOGY, PHILOSOPHY & EMOTIONAL WISDOM =================
  {
    id: "phil_why_cry",
    keywords: [
      "tại sao con người khóc", "tại sao con người lại khóc", "tại sao con người lại biết khóc",
      "vì sao con người khóc", "tại sao lại khóc", "khóc có tác dụng gì",
      "tại sao khi vui lại khóc", "人为什么会哭", "为什么会哭", "哭有什么好处"
    ],
    aliases: ["rơi nước mắt", "giải tỏa cảm xúc"],
    zh: "人类是地球上唯一会因为情绪而流泪的生物！眼泪其实像心理的“减压阀”，情绪眼泪里含有皮质醇等压力激素，痛快哭出来能帮大脑释放压力、激活副交感神经让人慢慢平静下来。平时心里憋屈时别忍着哦！",
    vi: "Con người là loài duy nhất trên Trái Đất rơi nước mắt vì cảm xúc! Nước mắt tâm lý đóng vai trò như 'van xả áp' cho não bộ — nó đào thải bớt hormone căng thẳng (như cortisol) và kích hoạt hệ thần kinh thư giãn để lòng dịu xuống. Khi quá tải, cứ khóc một chút thật sự tốt cho tinh thần đấy!"
  },
  {
    id: "sci_why_rain",
    keywords: ["tại sao trời mưa", "tại sao trời lại mưa", "vì sao trời mưa", "mưa từ đâu", "vì sao có mưa", "为什么会下雨", "雨是怎么形成的"],
    aliases: ["ngưng tụ", "bốc hơi", "mây mưa"],
    zh: "太阳晒热海洋和河流让水变成水蒸气升上高空，遇到冷空气就凝结成无数小水滴或冰晶聚成云；当小水滴越撞越大、空气托不住时，就化作雨点落回大地啦！你喜欢听窗外细细的雨声吗？",
    vi: "Nắng mặt trời làm nước từ sông biển bốc hơi bay lên cao; gặp không khí lạnh trên tầng cao, hơi nước ngưng tụ quanh hạt bụi li ti tạo thành mây. Khi các giọt nước trong mây kết tụ đủ nặng đến mức gió nâng không nổi nữa, chúng rơi xuống thành mưa đấy!"
  },
  {
    id: "phil_happiness",
    keywords: ["hạnh phúc là gì", "thế nào là hạnh phúc", "什么是幸福", "幸福是什么"],
    aliases: ["ý nghĩa hạnh phúc", "sống hạnh phúc"],
    zh: "心理学发现，真正的幸福其实由三样简单却珍贵的东西组成：内心的平静（无愧于心）、被理解的关系（有人倾听），还有每天对生活的一点小期待。幸福很少在终点等你，它往往就藏在健康醒来的清晨和今晚这口热饭里！",
    vi: "Trong tâm lý học, hạnh phúc bền vững đến từ 3 điều giản dị: một tâm trí bình an, ít nhất một mối quan hệ chân thành thấu hiểu, và cảm giác mình đang tiến về phía trước dù chậm. Hạnh phúc không nằm mãi ở đích đến xa xôi, mà thường ở ngay những khoảnh khắc bình yên thường ngày! Hiện tại điều gì làm bạn thấy vui nhất?"
  },
  {
    id: "phil_love",
    keywords: ["tình yêu là gì", "yêu là gì", "什么是爱情", "爱是什么"],
    aliases: ["tình yêu thật sự", "yêu đúng người"],
    zh: "心理学家斯滕伯格提出“爱情三元论”：真挚的爱包含激情（心动）、亲密（信任与陪伴）和承诺（共同担当）。心动决定你们怎么开始，而互相理解与温柔包容，才决定你们能走多远！你心目中理想的感情是什么样的？",
    vi: "Theo học thuyết Tam giác Tình yêu (Sternberg), tình yêu trọn vẹn hội tụ 3 yếu tố: rung động say mê, sự gắn kết tin tưởng (có thể nói mọi thứ mà không sợ bị phán xét), và cam kết đồng hành khi giông bão. Rung động giúp bắt đầu, còn sự thấu hiểu mới giữ hai người ở lại lâu dài!"
  },
  {
    id: "phil_success_failure",
    keywords: ["thành công là gì", "thất bại là gì", "ý nghĩa cuộc sống", "sống để làm gì", "成功是什么", "失败是成功之母", "人生的意义"],
    aliases: ["mục đích sống"],
    zh: "成功没有唯一模板：对有人来说是事业有成，对有人来说是家人平安、活出自己喜欢的节奏。而“失败是成功之母”，失败只是帮我们划掉一条走不通的路，而不是给人生盖章定论！你现在最想实现的一个小目标是什么？",
    vi: "Thành công không có chung một khuôn mẫu — có người là sự nghiệp rực rỡ, có người là gia đình bình yên và sống đúng với giá trị của bản thân. Còn thất bại đơn giản là dữ liệu phản hồi chỉ ra cách vừa rồi chưa ổn, không phải dấu chấm hết giá trị của bạn!"
  },
  {
    id: "psy_eq_iq",
    keywords: ["eq là gì", "trí tuệ cảm xúc", "iq là gì", "chỉ số thông minh", "情商", "智商", "高情商"],
    aliases: ["kiểm soát cảm xúc"],
    zh: "IQ衡量逻辑、记忆和推理能力，主要决定学东西快不快；而EQ（情商）是察觉并调节自己情绪、同时共情理解他人的能力，往往决定走得多远、关系稳不稳！高情商不是圆滑讨好，而是心里善良且说话让双方都舒服！",
    vi: "IQ đo tư duy logic, trí nhớ và tốc độ xử lý vấn đề; còn EQ (trí tuệ cảm xúc) là khả năng nhận diện, làm chủ cảm xúc bản thân và thấu cảm tinh tế với người khác! Nghiên cứu cho thấy IQ giúp bạn mở cửa cơ hội, nhưng EQ cao mới giúp đi đường dài và giữ được lòng người."
  },
  {
    id: "psy_introvert_extrovert",
    keywords: ["hướng nội", "hướng ngoại", "mbti", "người hướng nội là gì", "内向", "外向", "社恐"],
    aliases: ["tính cách", "nạp năng lượng"],
    zh: "心理学里内向和外向的本质区别只在于“怎么充电”：外向的人通过热闹社交回血，而内向的人需要独处安静才能恢复能量！内向绝对不是性格缺陷，许多顶级的倾听者、思考者和创作者都是内向型人格哦！你是哪一种？",
    vi: "Trong tâm lý học, người hướng nội và hướng ngoại khác nhau chủ yếu ở cách 'sạc lại pin': người hướng ngoại nạp năng lượng qua giao tiếp náo nhiệt, còn người hướng nội nạp lại bằng sự tĩnh lặng một mình. Hướng nội không phải nhút nhát hay yếu kém — đó chỉ là chiều sâu quan sát khác biệt thôi! Bạn thiên về bên nào hơn?"
  },
  {
    id: "psy_overthinking_yawn",
    keywords: ["tại sao ngáp lây", "ngáp lây", "đánh rắm", "nấc cụt", "打哈欠会传染", "为什么打嗝"],
    aliases: ["phản xạ cơ thể", "gương thần kinh"],
    zh: "打哈欠会传染是因为大脑里的“镜像神经元”在模仿共情哦！研究发现和亲近信任的人在一起时更容易传染哈欠。至于突然打嗝，通常是膈肌受冷或吃太快产生痉挛，小口慢慢喝温水或者屏气10秒往往就停啦！",
    vi: "Ngáp lây xảy ra do hệ thống 'nơ-ron gương' (mirror neurons) giúp não ta vô thức đồng điệu cảm xúc với người xung quanh — càng thân thiết lại càng dễ lây! Còn nấc cụt là do cơ hoành co thắt bất ngờ (ăn nhanh hoặc lạnh đột ngột), nhấp từng ngụm nước ấm hoặc nín thở 10 giây thường sẽ hết!"
  },

  // ================= 12. EVERYDAY PHYSICS, CHEMISTRY, BIOLOGY & EARTH =================
  {
    id: "sci_boiling_freezing",
    keywords: ["nước sôi", "nước đóng băng", "nhiệt độ sôi", "bao nhiêu độ sôi", "水多少度开", "结冰温度"],
    aliases: ["100 độ c", "0 độ c"],
    zh: "在标准大气压下，纯水在摄氏0度（0°C）结冰，在摄氏100度（100°C）沸腾！不过如果去到青藏高原等海拔高的地方因为气压低，水不到八九十度就会烧开，所以当地煮饭常要用高压锅哦！",
    vi: "Ở áp suất khí quyển chuẩn (ngang mực nước biển), nước tinh khiết đóng băng ở 0°C và sôi ở 100°C! Điểm thú vị là lên vùng núi cao áp suất thấp hơn thì nước sôi sớm hơn (khoảng 85–90°C) nên nấu đồ ăn lâu chín hơn bình thường đấy!"
  },
  {
    id: "sci_seasons_rotation",
    keywords: ["tại sao có 4 mùa", "vì sao có bốn mùa", "trái đất quay", "mùa xuân hạ thu đông", "为什么有四季", "地球自转", "公转"],
    aliases: ["trục nghiêng trái đất", "ngày và đêm"],
    zh: "地球自转一圈大约24小时带来白天和黑夜；而地球围绕太阳公转一圈（一年），因为地轴大约倾斜了23.5度，让不同地区照到的阳光角度不同，就形成了春夏秋冬四季变化！你最喜欢哪个季节？",
    vi: "Trái Đất tự quay quanh trục mỗi 24 giờ tạo ra ngày và đêm; đồng thời quay quanh Mặt Trời suốt 1 năm với trục nghiêng khoảng 23,5 độ nên lượng nắng chiếu xuống hai bán cầu thay đổi theo chu kỳ — sinh ra Xuân, Hạ, Thu, Đông! Bạn thích mùa nào nhất trong năm?"
  },
  {
    id: "sci_photosynthesis",
    keywords: ["quang hợp", "tại sao lá cây màu xanh", "cây tạo oxy", "光合作用", "叶绿素"],
    aliases: ["hấp thụ co2", "ánh sáng mặt trời"],
    zh: "植物靠“光合作用”自己做食物：叶片里的叶绿素吸收阳光，把空气中的二氧化碳和根吸上来的水分转化为葡萄糖和生命必需的氧气！多亏绿色植物，地球才有新鲜空气供人类呼吸哦！",
    vi: "Quang hợp là quá trình cây xanh dùng chất diệp lục hấp thụ ánh sáng Mặt Trời để biến khí CO2 và nước thành chất dinh dưỡng (đường glucose) nuôi cây, đồng thời nhả ra khí Oxy cho con người và động vật thở! Chính vì chứa nhiều sắc tố diệp lục mà đa số lá cây có màu xanh."
  },
  {
    id: "sci_human_body",
    keywords: ["cơ thể người", "bao nhiêu % nước", "bao nhiêu xương", "bao nhiêu giác quan", "nhóm máu", "人体有多少骨头", "人体多少水", "几种血型"],
    aliases: ["hệ tuần hoàn", "não bộ"],
    zh: "成年人身体大约由60%到70%的水组成，共有206块骨头；常见血型分为A、B、O、AB四种ABO血型。人类经典五感是视觉、听觉、嗅觉、味觉和触觉，平时记得多喝水保护好身体哦！",
    vi: "Cơ thể người trưởng thành chứa khoảng 60–70% là nước, gồm 206 chiếc xương, 4 nhóm máu chính (A, B, AB, O) và 5 giác quan cơ bản (thị giác, thính giác, khứu giác, vị giác, xúc giác — cùng cảm giác thăng bằng & cảm nhận nội tại). Nhớ uống đủ nước mỗi ngày nhé!"
  },
  {
    id: "sci_air_oxygen",
    keywords: ["không khí", "oxy chiếm bao nhiêu", "thành phần không khí", "空气成分", "氧气"],
    aliases: ["nitơ", "hít thở"],
    zh: "地球大气里其实“氮气”最多（占78%左右），维持生命不可或缺的“氧气”占大约21%，其余约1%是氩气、二氧化碳和水蒸气等。比例非常巧妙，要是氧气太高反而一点火星就容易剧烈燃烧呢！",
    vi: "Trong không khí quanh ta, Nitơ chiếm tới ~78%, khí Oxy duy trì sự sống chiếm ~21%, còn ~1% còn lại là khí hiếm, CO2 và hơi nước. Tỷ lệ này cực kỳ cân bằng — nếu Oxy quá cao thì mọi đám cháy sẽ bùng phát mất kiểm soát ngay!"
  },
  {
    id: "sci_solar_planets",
    keywords: ["hệ mặt trời", "bao nhiêu hành tinh", "8 hành tinh", "sao nào lớn nhất", "太阳系", "几大行星", "最大行星"],
    aliases: ["sao mộc", "sao thổ", "diêm vương"],
    zh: "太阳系共有八大行星，由近及远依次是：水星、金星、地球、火星、木星、土星、天王星和海王星！其中体积最大的是气态巨行星“木星”，最有辨识度带漂亮光环的是“土星”哦！",
    vi: "Hệ Mặt Trời gồm 8 hành tinh tính từ Mặt Trời ra ngoài: Sao Thủy, Sao Kim, Trái Đất, Sao Hỏa, Sao Mộc, Sao Thổ, Sao Thiên Vương và Sao Hải Vương! Trong đó Sao Mộc là hành tinh khổng lồ lớn nhất, còn Sao Thổ nổi bật với hệ thống vành đai băng đá tuyệt đẹp."
  },
  {
    id: "sci_penguin_fish_mosquito",
    keywords: ["chim cánh cụt", "cá có ngủ không", "cá thở dưới nước", "muỗi hút máu", "企鹅不会飞", "鱼睡觉吗", "蚊子"],
    aliases: ["mang cá", "lông vũ"],
    zh: "大自然的冷知识超好玩：企鹅翅膀早演化成强有力的“水下船桨”以便高速捕鱼所以不会飞；鱼也睡觉，只是没有眼皮睁着眼睛休息；而且只有“母蚊子”需要蛋白质产卵才吸血，公蚊子其实只喝植物汁液和花蜜哦！",
    vi: "Thế giới động vật nhiều điều bất ngờ lắm: Chim cánh cụt không bay được vì cánh đã tiến hóa thành mái chèo cực khỏe để lặn săn mồi; Cá vẫn ngủ đều nhưng vì không có mí mắt nên trông cứ mở trừng trừng; Và chỉ có muỗi cái mới hút máu để lấy đạm đẻ trứng, còn muỗi đực chỉ ăn nhựa cây và mật hoa thôi!"
  },
  {
    id: "sci_diamond_carbon",
    keywords: ["kim cương", "than chì", "tại sao kim cương cứng", "điện là gì", "nam châm", "钻石", "磁铁", "电是什么"],
    aliases: ["nguyên tử cacbon", "electron"],
    zh: "你知道吗？璀璨最硬的钻石和普通铅笔芯里的石墨，其实全是由同一种元素“碳（C）”构成的！只是碳原子在地下经受极高温度压力排列成极其稳固的三维结构才变成钻石；而“电”本质上是电子定向移动产生的能量哦！",
    vi: "Điều thú vị là viên kim cương cứng nhất hành tinh và ruột bút chì than chì đều cấu tạo từ cùng một nguyên tố Carbon (C)! Chỉ vì chịu áp suất và nhiệt độ cực lớn trong lòng đất mà nguyên tử Carbon xếp thành mạng tinh thể 3D siêu bền vững thành kim cương. Còn dòng điện chính là dòng chuyển dời có hướng của các hạt điện tích (electron)."
  },

  // ================= 13. WORLD FACTS, MATH, TECH & CHINESE CULTURAL SECRETS =================
  {
    id: "world_continents_oceans_pop",
    keywords: ["mấy châu lục", "đại dương lớn nhất", "dân số thế giới", "dân số việt nam", "dân số trung quốc", "sông dài nhất", "几大洲", "最大的大洋", "世界人口", "最长河流"],
    aliases: ["thái bình dương", "sông nile", "châu á"],
    zh: "地球有七大洲（亚、欧、非、北美、南美、大洋洲和南极洲）和四大洋，面积最大最深的是太平洋！全球目前约81亿人口，中国约14.1亿、越南约1亿；世界最长的两条大河通常公认是尼罗河和水量最大的亚马逊河！",
    vi: "Trái Đất có 7 châu lục (Á, Âu, Phi, Bắc Mỹ, Nam Mỹ, Đại Dương, Nam Cực) và Thái Bình Dương là đại dương lớn sâu nhất! Dân số thế giới hiện vượt 8,1 tỷ người (Việt Nam ~100 triệu, Trung Quốc ~1,41 tỷ). Sông dài nhất là sông Nile (~6.650 km) và lưu lượng nước lớn nhất là sông Amazon!"
  },
  {
    id: "math_pi_pythagoras_sound",
    keywords: ["số pi", "định lý pytago", "pitago", "tốc độ âm thanh", "năm ánh sáng", "圆周率", "勾股定理", "音速", "光年"],
    aliases: ["3.14", "a bình cộng b bình"],
    zh: "数学与物理经典：圆周率π约等于3.14159；直角三角形满足“勾股定理（a²+b²=c²）”；声音在空气中每秒约走340米，而“1光年”其实不是时间而是距离单位——代表光走一年的路程，大约9.46万亿公里！",
    vi: "Kiến thức Toán – Lý cốt lõi: Số Pi (π) xấp xỉ 3,14159 dùng tính chu vi và diện tích hình tròn; Định lý Pytago cho tam giác vuông là a² + b² = c²; Tốc độ âm thanh trong không khí tầm 340 m/s; Còn '1 năm ánh sáng' là đơn vị đo KHOẢNG CÁCH (quãng đường ánh sáng đi được trong 1 năm ≈ 9,46 nghìn tỷ km) chứ không phải đơn vị thời gian!"
  },
  {
    id: "tech_internet_blockchain",
    keywords: ["internet là gì", "wifi", "blockchain là gì", "bitcoin là gì", "máy tính hoạt động", "互联网", "区块链", "比特币", "二进制"],
    aliases: ["mã hóa", "số 0 và 1"],
    zh: "计算机底层只靠0和1两个二进制数字极速开关计算；互联网则是通过海底光缆、基站和IP协议把全球电脑连成一张信息网；而区块链就像一本大家共同记账、一旦写入就极难篡改的分布式电子账本！",
    vi: "Cốt lõi mọi máy tính chỉ xử lý hai trạng thái nhị phân 0 và 1 với tốc độ hàng tỷ phép tính mỗi giây! Internet là mạng lưới toàn cầu nối các máy tính qua cáp quang biển và giao thức chuẩn; còn Blockchain giống một cuốn sổ cái phân tán nhiều máy cùng lưu giữ, cực khó sửa đổi dữ liệu sau khi đã ghi!"
  },
  {
    id: "lang_chinese_timeline_facts",
    keywords: [
      "học tiếng trung mất bao lâu", "tiếng trung có bao nhiêu chữ", "tiếng trung có bảng chữ cái không",
      "pinyin là gì", "pinyin", "bính âm", "bộ thủ", "12 con giáp", "số 8", "số 4",
      "学中文要多久", "多少汉字", "拼音是什么", "十二生肖"
    ],
    aliases: ["giỏi tiếng trung", "chữ tượng hình"],
    zh: "汉字总数虽然上万，但日常交流掌握最常用的1000到2000字就能看懂90%以上的内容！中文没有字母表，而是用“拼音（Pinyin）”标音；如果每天练习20分钟，3到6个月就能自信日常对话啦！另外中国文化里数字8（发财）、6（顺利）最吉利，而4因为谐音通常避讳哦！",
    vi: "Tiếng Trung không có bảng chữ cái ghép vần A-B-C truyền thống mà dùng Pinyin để ghi âm phát âm chữ Hán! Dù kho chữ Hán có hàng chục nghìn chữ nhưng chỉ cần nắm 1.500–2.000 chữ cốt lõi đã đọc hiểu ~90% giao tiếp hàng ngày. Nếu luyện đều 20 phút/ngày, tầm 3–6 tháng bạn đã nói trôi chảy tình huống cơ bản rồi! (Ngoài ra văn hóa Hoa rất thích số 8 'phát', số 6 'thuận lợi' và thường kiêng số 4 vì phát âm gần chữ 'tử')."
  },
  {
    id: "trivia_chicken_egg_mirror",
    keywords: ["con gà có trước", "quả trứng có trước", "gương phản chiếu", "cà phê giúp tỉnh táo", "先有鸡还是先有蛋", "镜子", "咖啡为什么提神"],
    aliases: ["tiến hóa", "caffeine"],
    zh: "现代演化生物学给了“先有鸡还是先有蛋”一个帅气答案：先有“蛋”！因为在鸟类演化过程中，先是一只接近鸡的祖先鸟下出了一颗带着基因突变的蛋，才孵出了世界上第一只真正意义上的鸡！至于咖啡能提神，是因为咖啡因抢占了大脑里让人发困的腺苷受体哦！",
    vi: "Sinh học tiến hóa đã trả lời câu đố kinh điển: 'Quả trứng' có trước con gà! Bởi vì một loài chim tổ tiên gần giống gà đã đẻ ra quả trứng mang đột biến gen để nở thành con gà đầu tiên (chưa kể trứng khủng long còn có trước gà hàng trăm triệu năm!). Còn cà phê giúp tỉnh táo vì Caffeine tạm khóa tín hiệu buồn ngủ (adenosine) trong não bạn!"
  }
];

function escapeRegexChars(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripDiacritics(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

function matchesTreasuryTerm(queryLower, termLower, strippedQuery = "") {
  if (/[\u4e00-\u9fff]/.test(termLower)) {
    return queryLower.includes(termLower);
  }
  const exactRe = new RegExp(
    `(?:^|[^a-zA-ZÀ-ỹ0-9_])${escapeRegexChars(termLower)}(?=$|[^a-zA-ZÀ-ỹ0-9_])`,
    "i"
  );
  if (exactRe.test(queryLower)) return true;
  if (strippedQuery) {
    const strippedTerm = stripDiacritics(termLower);
    const asciiRe = new RegExp(
      `(?:^|[^a-zA-Z0-9_])${escapeRegexChars(strippedTerm)}(?=$|[^a-zA-Z0-9_])`,
      "i"
    );
    return asciiRe.test(strippedQuery);
  }
  return false;
}

/**
 * Semantic weighted topic lookup against the local Knowledge Treasury (< 3ms latency, diacritic-tolerant).
 */
export function lookupKnowledgeTreasury(rawQuery) {
  if (!rawQuery || typeof rawQuery !== "string") return null;
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) return null;
  const strippedQ = stripDiacritics(q);

  let bestEntry = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_TREASURY) {
    let score = 0;

    for (const kw of entry.keywords) {
      const k = kw.toLowerCase();
      if (q === k || strippedQ === stripDiacritics(k)) {
        score += 12;
      } else if (matchesTreasuryTerm(q, k, strippedQ)) {
        score += 5 + Math.min(4, Math.floor(k.length / 4));
      }
    }

    if (entry.aliases) {
      for (const al of entry.aliases) {
        const a = al.toLowerCase();
        if (matchesTreasuryTerm(q, a, strippedQ)) {
          score += 2.5;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestScore >= 5 ? bestEntry : null;
}
