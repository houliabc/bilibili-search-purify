// ==UserScript==
// @name         B站搜索结果纯净版（强相关+去擦边）
// @namespace    https://github.com/houliabc/bilibili-search-purify
// @version      3.12
// @description  强制B站搜索结果只显示与关键词相关的视频。彻底屏蔽低俗、擦边、标题党、无关推荐；v3.11 强制屏蔽大型纪录片且保留正常纪录片，并支持拆字空格绕过；v3.12 短英文词只按整词匹配（不再误杀 Fundamentals/interview/demo/Dijkstra 等），修复卡片隐藏后留下空位
// @author       houliabc
// @license      MIT
// @match        *://search.bilibili.com/*
// @match        *://*.bilibili.com/*
// @icon         https://www.bilibili.com/favicon.ico
// @supportURL   https://github.com/houliabc/bilibili-search-purify/issues
// @homepage     https://github.com/houliabc/bilibili-search-purify
// @grant        none
// @downloadURL https://update.greasyfork.org/scripts/587793/B%E7%AB%99%E6%90%9C%E7%B4%A2%E7%BB%93%E6%9E%9C%E7%BA%AF%E5%87%80%E7%89%88%EF%BC%88%E5%BC%BA%E7%9B%B8%E5%85%B3%2B%E5%8E%BB%E6%93%A6%E8%BE%B9%EF%BC%89.user.js
// @updateURL https://update.greasyfork.org/scripts/587793/B%E7%AB%99%E6%90%9C%E7%B4%A2%E7%BB%93%E6%9E%9C%E7%BA%AF%E5%87%80%E7%89%88%EF%BC%88%E5%BC%BA%E7%9B%B8%E5%85%B3%2B%E5%8E%BB%E6%93%A6%E8%BE%B9%EF%BC%89.meta.js
// ==/UserScript==

(function() {
    'use strict';

    const STRICT_MATCH_MODE = true;
    const AUTO_RELIEVE_WHITE_SCREEN = true;

    // v3.12：2~4 个字母的短英文词（nt / sb / fw / emo / jk / qq / vx ...）以前是裸正则，
    // 会当成子串乱杀正常英文标题：nt 命中 Fundamentals、interview、frontend，emo 命中 demo，
    // jk 命中 Dijkstra，sb 命中 USB……这里统一要求「前后不能紧挨英文字母」，只过滤独立出现的词。
    const ASCII_WORD = (w) => new RegExp(`(?<![a-z])${w}(?![a-z])`);

    // 停用词：匹配前统一剔除，避免助词打断匹配
    const STOP_WORDS_REGEX = /的|了|也|都|是|在|与|和|或|并|而|及|以及|怎么|如何|为什么|什么|居然|竟然|原来是|居然是|啊|呀|吧|呢|吗/g;

    const BLACKLIST_WORDS = [
        /姿势/, /坚持\d+分钟/, /好色/, /畜生/, /擦边/, /福利/, /漏/, /丝袜/, /黑丝/, /白丝/,
        /性感/, /走光/, /露底/, /诱惑/, /大长腿/, /腿控/, /足控/, /烧鸡/, /懂的都懂/,
        /老司机/, /车牌/, /福利姬/, /深夜/, /女友/, /绿茶/, /肉丝/, /网袜/, /蕾丝/,
        /深V/, /事业线/, /真空/, /凸点/, /私拍/, /挑逗/, /调情/, /情趣/, /内衣/, /睡衣/,
        /泳装/, /比基尼/, /火辣/, /暴露/, /清凉/, /撩人/, /魅惑/, /玉足/, /软色情/,
        /擦边球/, /打擦边/, /私密/, /私处/, /暧昧/, /技师/,

        /震惊/, /颠覆认知/, /离谱/, /天花板/, /破防/, /绝绝子/, /封神/, /吓尿/, /看呆/,
        /看傻/, /千万不要/, /删前速看/, /全网最/, /史诗级/, /吊打/, /秒杀/, /惊呆/,
        /泪目/, /毁三观/, /避雷/, /这谁顶得住/, /这你受得了吗/, /谁能拒绝/, /谁懂啊/,
        /家人们/, /血压/, /炸了/, /疯了/, /绝了/, ASCII_WORD('yyds'), /救命/, /震碎三观/,
        /大开眼界/, /万万没想到/, /你敢信/, /破大防/, /蚌埠住了/, /无语死了/,
        /杀疯了/, /卷疯了/, /赢麻了/, /输麻了/, /神级/, /顶级/, /碾压/, /史上最强/,
        /全网第一/, /世界顶级/, /刷新认知/, /不敢相信/, /难以置信/, /突发/, /紧急/,
        /重磅/, /炸锅/, /沸腾/, /慌了/, /懵了/, /傻了/, /哭了/, /笑不活了/,
        /笑死人/, /大型社死/, /社会性死亡/, /离谱到家/, /天花板级/, /必看/, /必知/,
        /不看后悔/, /错过后悔/, /出大事了/, /轰动全国/, /99%的人不知道/,

        /少爷梦/, /不要笑/, /人类早期/, /珍贵影像/, /补档/, /防失联/,
        /某音/, /某手/, /纯爱战士/, /牛头人/, /传奇/, /注意看/,
        /这个男人叫小帅/, /这个女人叫小美/, /佛波勒/, /退退退/, /挖呀挖/,
        /听我说谢谢你/, /奥利给/, /双击666/, /老铁/, /集美/, /咱就是说/, /一整个/,
        /尊嘟假嘟/, /泰裤辣/, /耶斯莫拉/, /我太难了/, ASCII_WORD('emo'), /摆烂/, /躺平/,
        /打工人/, /搬砖/, /摸鱼/, /划水/, /没毛病/, /干就完了/,

        /脑残/, /智障/, /废物/, /垃圾/, /人渣/, /败类/, /杂种/, /狗东西/, /王八蛋/,
        /兔崽子/, /贱人/, /去死/, /该死/, /菜鸡/, /辣鸡/, /弱鸡/, ASCII_WORD('fw'), ASCII_WORD('nt'), ASCII_WORD('ntr'), ASCII_WORD('sb'),
        /屌丝/, /网暴/, /人肉搜索/,

        /免费送/, /点赞领/, /关注领/, /评论领/, /私信领/, /加微信/, /加v/, ASCII_WORD('vx'),
        /扣扣/, ASCII_WORD('qq'), /联系方式/, /私下/, /私聊/, /私我/, /加好友/, /扫码/, /二维码/,
        /小黄车/, /橱窗/, /下单/, /带货/, /直播带货/, /赚大钱/, /暴富/, /发财/,
        /兼职/, /日结/, /在家赚钱/, /月入过万/, /轻松赚钱/, /零成本/, /无门槛/,
        /创业/, /加盟/, /招代理/, /代理加盟/, /微商/, /刷单/, /跑分/, /赌博/, /博彩/, /彩票/,
        /赌球/, /下注/, /回本/, /上岸/, /网贷/, /贷款/, /高利贷/, /套路贷/,
        /校园贷/, /私下转账/, /线下交易/, /进群/,

        /算命/, /算卦/, /风水/, /占卜/, /八字/, /招财/, /旺运/, /辟邪/, /镇宅/,
        /转运/, /改运势/, /求姻缘/, /化解小人/, /逢凶化吉/, /根治/, /百分百见效/,
        /无效退款/, /终身保修/, /零风险/, /包治百病/,

        /血腥/, /暴力/, /打人/, /打架/, /自杀/, /自残/, /跳楼/, /割腕/, /上吊/,
        /毒品/, /吸毒/, /贩毒/, /枪支/, /管制刀具/, /炸药/,

        // ===== v3.8 扩充：搬运号 / 合集号模板 =====
        /ins海外/, /海外离大谱/, /海外大谱/, /离大谱/, /不打码/, /刷ins/, /海外译制/, /译制局/, /youtube/,
        /油管/, /每日挼图/, /每日吊图/, /吊图/, /挼图/, /奖励挑战/, /凌驾挑战/, /几倍速/, /每日挑战/,
        /每天挑战/, /歪果仁/, /不奖励自己挑战/, /奖励自己挑战/, /戒冲/, /小玩具/, /圣杯战争/, /杯子测评/, /郊狼/,
        /梦遗/, /正片合集/, /防伪豆/, /视频合集/, /下三路/, /舔耳/, /内搭/, /少妇/, /女陪/,
        /嫂子/, /すぱすぱ/, /セクシー/, /美谷朱音/, /轩子/,

        // ===== v3.8 扩充：短剧 / 爽文 =====
        /短剧/, /微短剧/, /超短剧/, /竖屏剧/, /小短剧/, /短剧解说/, /短剧推荐/, /短剧分享/, /短剧资源/,
        /短剧演员/, /一口气看完/, /\d+集全/, /全\d+集/, /大结局/, /抖音短剧/, /快手短剧/, /赘婿/, /上门女婿/,
        /战神归来/, /兵王/, /龙王/, /神医/, /神豪/, /霸总/, /豪门总裁/, /重生之/, /穿越之/,
        /开局就是/, /扮猪吃虎/, /打脸/, /退婚/, /隐世高手/, /签到/, /甜宠/, /虐恋/, /先婚后爱/,
        /契约婚姻/, /闪婚/, /隐婚/, /追妻火葬场/, /真假千金/, /替嫁/, /娇妻/, /白月光/, /马甲/,
        /离婚后/, /复婚/, /恶婆婆/, /婆媳大战/, /家族联姻/, /嫡女/, /庶女/, /世子/, /王爷/,
        /王妃/, /贵妃/, /宫斗/, /长公主/, /侯府/, /穿越成/,

        // ===== v3.8 扩充：擦边话术 =====
        /防止抑郁/, /看压抑/, /压抑了/, /不是普通观众/, /闺蜜都得散/, /这歌唱的很直白/, /这个赛道还是只有你/, /这赛道/, /只有你一个人/,
        /进来就别走/, /慎入/, /高能预警/, /建议反复观看/, /看到最后有惊喜/, /我不信你能坚持/, /坚持到第几秒/, /全程高能/, /无解说/,
        /纯享/, /谁顶得住/, /太顶了/, /顶不住/, /丝滑/, /炸裂/, /流鼻血/, /绷不住了/, /受不了/,

        // ===== v3.8 扩充：颜值 / 美女 =====
        /美女/, /大美女/, /小姐姐/, /小妹妹/, /妹子/, /萌妹/, /甜妹/, /辣妹/, /御姐/,
        /女神/, /女大学生/, /高校女神/, /校园女神/, /校花/, /班花/, /空姐/, /女主播/, /女网红/,
        /网红脸/, /颜值/, /高颜值/, /神仙颜值/, /清纯/, /初恋脸/, /初恋感/, /氛围感/, /元气少女/,
        /少女感/, ASCII_WORD('jk'), /jk制服/, /cosplay/, /漫展/, /女朋友视角/, /男朋友视角/, /老婆视角/, /第一视角/,

        // ===== v3.8 扩充：身材 / 穿着 =====
        /身材/, /好身材/, /身材管理/, /这身材/, /这腿/, /腿精/, /美腿/, /细腰/, /蚂蚁腰/,
        /小蛮腰/, /a4腰/, /马甲线/, /蜜桃臀/, /翘臀/, /锁骨/, /直角肩/, /天鹅颈/, /穿搭/,
        ASCII_WORD('ootd'), /每日穿搭/, /显身材/, /显腿长/, /紧身/, /包臀/, /短裙/, /超短裙/, /热裤/,
        /吊带/, /小吊带/, /抹胸/, /露肩/, /露背/, /一字肩/, /低胸/, /深v/, /浴巾/,
        /湿身/, /若隐若现/, /微胖/, /纯欲/, /又纯又欲/, /妩媚/, /勾人/,

        // ===== v3.8 扩充：场景诱导 =====
        /健身房日常/, /健身日常/, /瑜伽裤/, /宅舞/, /舞蹈区/, /钢管舞/, /拉丁舞/, /肚皮舞/, /啦啦操/,
        /课桌操/, /泳池/, /游泳池/, /泡温泉/, /澡堂/, /洗浴中心/, /车模/, /showgirl/, /走秀/,
        /时装秀/, /维密/, /写真/, /个人写真/, /旅拍/, /街拍/, /街头采访/, /随机采访/, /街头搭讪/,
        /搭讪/, /相亲/, /恋爱脑/, /前任/, /整容/, /医美/,

        // ===== v3.8 扩充：英文关键词 =====
        /hot girl/, /hotgirl/, ASCII_WORD('sexy'), /bikini/, /lingerie/, /try on haul/, ASCII_WORD('haul'), ASCII_WORD('grwm'), /tiktok/,
        /instagram/, /onlyfans/, /gym girl/, /fit girl/, /dance cover/, /fancam/, /直拍/,

        // ===== v3.8 新增：标题党 / 引流 / 迷信养生 / 低俗辱骂 =====
        /细思极恐/, /恐怖如斯/, /前方高能/, /非战斗人员/, /请勿模仿/, /答应我/, /建议收藏/, /一键三连/, /点赞投币/,
        /看到最后/, /不允许还有人/, /不会还有人/, /听我一句劝/, /血泪教训/, /挑战全网/, /全网呼叫/, /我不允许/, /都给我看/,
        /鸡你太美/, /小黑子/, ASCII_WORD('ikun'), /坤坤/, /恐龙抗狼/, /公主请/, /哈基米/, /曼波/, /已老实/,
        /偷感/, /班味/, /显眼包/, /发疯文学/, /废话文学/, /命运的齿轮/, /卡皮巴拉/, /栓q/, /我勒个豆/,
        /我勒个去/, /逆天/, /典中典/, /依托答辩/, /小卡拉米/, /老六/, /大冤种/, /嘴替/, /电子榨菜/,
        /吃瓜/, /黑料/, /爆料/, /白嫖/, /自取/, /看简介/, /见简介/, /置顶评论/, /评论区见/,
        /扣1/, /扣一/, /弹幕扣/, /不喜勿喷/, /胆小勿入/, /晚上勿看/, /大尺度/, /辣眼睛/, /娇喘/,
        /喘息声/, /足模/, /腿模/, /脚模/, /兔女郎/, /女仆装/, /workout girl/, /kpop dance/, /免费领/,
        /免费看/, /领取资料/, /评论区置顶/, /看我主页/, /戳主页/, /关注不迷路/, /点赞收藏/, /点赞关注/, /互粉/,
        /互赞/, /私信我/, /滴滴我/, /群号/, /评论区扣/, /评论区链接/, /链接在/, /领券/, /优惠券/,
        /内部券/, /隐藏券/, /薅羊毛/, /副业/, /搞钱/, /变现/, /涨粉/, /起号/, /割韭菜/,
        /认知觉醒/, /财商/, /睡后收入/, /被动收入/, /财务自由/, /无货源/, /一件代发/, /看视频赚钱/, /刷视频赚钱/,
        /走路赚钱/, /躺赚/, /精准引流/, /私域流量/, /获客/, /看相/, /手相/, /面相/, /解梦/,
        /周公解梦/, /测姻缘/, /塔罗/, /星盘/, /星座运势/, /开光/, /本命佛/, /犯太岁/, /化太岁/,
        /玄学/, /改命/, /排毒/, /宿便/, /祛湿/, /宫寒/, /肾虚/, /壮阳/, /偏方/,
        /秘方/, /祖传秘方/, /神药/, /三天见效/, /七天见效/, /暴瘦/, /月瘦/, /躺瘦/, /减肥药/,
        /代餐/, /酵素/, /左旋肉碱/, /抽脂/, /丰胸/, /隆胸/, /长高秘诀/, /近视恢复/, /视力恢复/,
        /傻逼/, /煞笔/, /傻b/, ASCII_WORD('cnm'), ASCII_WORD('nmsl'), /草泥马/, /卧槽/, /尼玛/, /特么/,
        ASCII_WORD('tmd'), /死妈/, /杂鱼/, /狗叫/, /滚蛋/,

        // ===== v3.9 扩充：每日大赛 / 不录挑战 / 压抑 TV 等擦边系列 =====
        /每日大赛/, /每日秒懂/, /秒懂大赛/, /不要秒懂/, /荒片/, /不录挑战/, /不录tv/, /压抑tv/, /压抑不录/,
        /忍不住录/, /不要冲挑战/, /不心动挑战/, /心动挑战/, /牛子/, /淫商/, /动停法/, /射精/,

        // ===== v3.9 扩充：成人 / 福利暗语 =====
        /小黄片/, /黄片/, /毛片/, /三级片/, /a片/, /女优/, /无码/, /无修/, /无删/,
        /未删减/, /里番/, /限制级/, /床戏/, /吻戏/, /激情戏/, /galgame/, /18\+/, ASCII_WORD('r18'),
        /18禁/, /成人视频/, /成人网站/, /色情/, /裸体/, /半裸/, /全裸/, /裸聊/, /裸舞/,
        /脱衣舞/, /艳舞/, /约炮/, /一夜情/, /包养/, /援交/, /外围女/, /楼凤/, /招嫖/,
        /卖淫/, /嫖娼/, ASCII_WORD('porn'), /pornhub/, /xvideos/, /hentai/, ASCII_WORD('nsfw'), /电报群/, ASCII_WORD('bdsm'),
        /fetish/, /ai换脸/, /一键脱衣/, /ai脱衣/, /deepfake/,

        // ===== v3.9 扩充：身材 / 穿着 / 姿势补充 =====
        /露腰/, /露脐/, /高开叉/, /开叉裙/, /v领/, /过膝袜/, /连裤袜/, /吊带袜/, /渔网袜/,
        /绝对领域/, /胖次/, /丁字裤/, /底裤/, /内裤/, /胸贴/, /乳贴/, /乳沟/, /乳摇/,
        /一字马/, /柯基臀/, /熟女/, /人妻/, /辣妈/, /学生妹/, /团播/, /热舞/, /舞蹈生/,
        /舞蹈学院/, /舞蹈主播/, /女菩萨/, /电子女友/, /赛博女友/, /ai女友/, /女友视角/, /男友视角/, /死库水/,
        /泳衣/, /coser/, /私房照/, /写真集/, /搔首弄姿/, /勾引/, /偷拍/, /裙底/, /偷窥/,
        /丝足/, /袭胸/, /白幼瘦/, /尤物/, /爆乳/, /巨乳/, /美乳/, /奶子/, /下体/,
        /裸足/, /露胸/, /露臀/, /呻吟/,

        // ===== v3.9 扩充：短剧套路补充 =====
        /爽剧/, /偷听心声/, /带球跑/, /总裁夫人/, /夫人她/, /重生归来/, /闪婚后/, /隐婚后/, /豪门千金/,
        /真假少爷/, /替身新娘/, /契约甜妻/, /先孕后爱/, /一胎双宝/, /马甲掉了/, /追妻/, /虐渣/, /手撕绿茶/,
        /气死反派/,

        // ===== v3.9 扩充：引流 / 搭讪话术 =====
        /看主页/, /简介有/, /评论区有/, /点个关注/, /粉丝群/, /资源群/, /网盘群/, /撩妹/, /泡妞/,
        /把妹/, /情感导师/, /恋爱导师/, /捞女/, /拜金女/, /扶弟魔/,

        // ===== v3.9 扩充：低质憋笑挑战 =====
        /憋笑挑战/, /憋笑/, /不笑挑战/, /忍住不笑/, /看谁先笑/,

        // ===== v3.10 扩充：新番 / 番剧 / 动漫类无关推荐 =====
        /新番/, /番剧/, /番劇/, /追番/, /补番/, /補番/, /看番/, /月番/, /季番/, /完结番/, /本季番/, /当季番/, /泡面番/,
        /动漫/, /動漫/, /国漫/, /日漫/, /二次元/,

    ];

    // v3.11：强制黑名单——即使用户搜索词本身命中也不豁免；
    // 只匹配带「大型」前缀的玩梗纪录片和「纪录片/纪实 + 持续为你播出」播报模板，不匹配普通「纪录片」
    const ALWAYS_BLOCK_WORDS = [
        /大型(?:传奇|傳奇)?[纪紀][录錄]片/,
        /(?:纪录片|纪实).*持续为[你您]播[出报]/,
    ];

    // v3.9：在 v3.8 的 18 个基础上继续补充（每日大赛 / 不录挑战 / 每日秒懂大赛 等系列号，以及修正「我的世界皓偁」）
    // v3.8：清空原 UP 主名单，替换为以下到 B 站历史里实测到的搬运/擦边/营销号
    const BLACKLIST_UP_NAMES = [
        "ins学习资料", "海外译制局", "YouTube_海外译制局", "莎布Shub", "合集侠1412", "六本木の山ツー",
        "一里ouo", "ASMR千秀妍", "卡秃噜皮君", "伊凡的生活", "炮灰自救系统", "炮灰自救系统-", "中华有诺",
        "天下美景分享", "Jack勇向前", "叶烁要加油_Jack切片", "我的世界皓", "我的世界皓偁", "摔哥秀", "摔角秀",
        "一套坊来也", "小小甜妹来啦", "肖橘长", "肖邵碧橘长"
    ];

    // v3.9：UP 主名比较前统一去空白、去尾部符号、转小写，避免空格/全半角/大小写造成漏判
    const BLACKLIST_UP_SET = new Set(
        BLACKLIST_UP_NAMES.map(name => name.replace(/\s+/g, '').replace(/[-_.·]+$/g, '').toLowerCase())
    );

    // 清洗文本：去停用词、去标点空格、转小写
    function cleanText(text) {
        return text
            .toLowerCase()
            .replace(STOP_WORDS_REGEX, '')
            .replace(/[\s,，.。!！?？、；：:;"'“”‘’()（）【】\[\]+\-—_/\\|~`@#$%^&*=]/g, '')
            .trim();
    }

    // 增强版关键词获取
    function getSearchKeyword() {
        const urlParams = new URLSearchParams(window.location.search);
        let keyword = urlParams.get('keyword') || urlParams.get('search') || urlParams.get('q') || urlParams.get('query');
        if (keyword) return keyword.trim().toLowerCase();

        const inputSelectors = [
            'input.search-input-el',
            '.nav-search-input',
            '.search-input',
            'input[type="text"]',
        ];
        for (const sel of inputSelectors) {
            const input = document.querySelector(sel);
            if (input && input.value.trim()) {
                return input.value.trim().toLowerCase();
            }
        }

        const titleMatch = document.title.match(/^(.*?)\s*[-|]\s*搜索结果/);
        if (titleMatch) return titleMatch[1].trim().toLowerCase();

        return '';
    }

    // ========== 核心修改：宽松匹配逻辑 ==========
    // 规则：标题包含搜索词中任意 ≥2 字的连续片段，就算相关
    function isTitleRelevant(titleText, keyword) {
        const cleanKeyword = cleanText(keyword);
        const cleanTitle = cleanText(titleText);

        // 整词直接命中，直接通过
        if (cleanTitle.includes(cleanKeyword)) return true;

        // 提取搜索词中所有连续 2 字片段，任意一个命中即通过
        if (cleanKeyword.length >= 2) {
            for (let i = 0; i <= cleanKeyword.length - 2; i++) {
                const fragment = cleanKeyword.slice(i, i + 2);
                if (cleanTitle.includes(fragment)) {
                    return true;
                }
            }
        }

        // 搜索词只有 1 个字的兜底情况
        if (cleanKeyword.length === 1) {
            return cleanTitle.includes(cleanKeyword);
        }

        return false;
    }

    // v3.12：B站一部分 A/B 版本卡片的外层格子没有 col_3 / col_xs_1_5 / col_md_2 / col_xl_1_7 这些类，
    // 以前 closest 找不到就退到 .bili-video-card__wrap，只把格子里的内容藏掉、格子本身还占着位置，
    // 页面就变成「只剩几张卡片、大片空白」。这里优先找真正占位的格子：
    // 已知格子类 → 直接挂网格容器（.video-list）的子元素 → __wrap 兜底。
    function findCardContainer(card) {
        const byClass = card.closest('.col_3, .col_xs_1_5, .col_md_2, .col_xl_1_7, .video-list-item');
        if (byClass) return byClass;
        const list = card.closest('.video-list');
        if (list) {
            let node = card;
            while (node.parentElement && node.parentElement !== list) node = node.parentElement;
            if (node.parentElement === list) return node;
        }
        return card.closest('.bili-video-card__wrap') || card;
    }

    function filterGarbage() {
        const currentKeyword = getSearchKeyword();
        console.log('%c[B站纯净版] 获取到的搜索词:', 'color: #00bcd4; font-weight: bold', currentKeyword || '(无)');

        const videoCards = document.querySelectorAll('.bili-video-card');
        console.log("[B站纯净版] 视频卡片数量:", videoCards.length);
        if (videoCards.length === 0) return;

        let visibleCount = 0;
        let alwaysBlockedCount = 0;

        videoCards.forEach((card) => {
            const titleEl = card.querySelector('.bili-video-card__info--tit') ||
                            card.querySelector('.bili-video-card__title a') ||
                            card.querySelector('a[title]');
            const authorEl = card.querySelector('.bili-video-card__info--author') ||
                             card.querySelector('.bili-video-card__author');
            if (!titleEl || !authorEl) return;

            const titleText = (titleEl.getAttribute('title') || titleEl.innerText).toLowerCase().trim();
            const authorName = authorEl.innerText.trim();
            // v3.9：把标题里所有非文字/数字字符（空格、全角空格、零宽字符、标点、符号、emoji）全部抹掉，
            // 用来对抗"大 型 纪 录 片" / "每 日 大 赛" / "大🔥型🔥纪🔥录🔥片" 这类拆字绕过
            const titleCompact = titleText.replace(/[^\p{L}\p{N}]+/gu, '');
            const keywordCompact = currentKeyword.replace(/[^\p{L}\p{N}]+/gu, '');
            const authorNorm = authorName.replace(/\s+/g, '').replace(/[-_.·]+$/g, '').toLowerCase();

            let colContainer = findCardContainer(card);

            colContainer.style.display = '';
            card.style.display = '';

            // ========== 相关性判断 ==========
            let isRelevant = false;
            if (STRICT_MATCH_MODE && currentKeyword !== '') {
                isRelevant = isTitleRelevant(titleText, currentKeyword);
            } else {
                isRelevant = true;
            }

            if (!isRelevant) {
                console.log(`[B站纯净版] 隐藏无关: "${titleText}"`);
                colContainer.style.display = 'none';
                return;
            }

            // ========== 黑名单过滤 ==========
            let shouldHide = false;
            let hideReason = '';
            // v3.11：强制规则优先，不受搜索关键词豁免影响
            for (let regex of ALWAYS_BLOCK_WORDS) {
                if (regex.test(titleText) || (titleCompact && regex.test(titleCompact))) {
                    shouldHide = true;
                    hideReason = `强制黑名单: "${regex.source}"`;
                    alwaysBlockedCount++;
                    break;
                }
            }
            if (!shouldHide) {
                for (let regex of BLACKLIST_WORDS) {
                    if (currentKeyword && (regex.test(currentKeyword) || (keywordCompact && regex.test(keywordCompact)))) continue;
                    if (regex.test(titleText) || (titleCompact && regex.test(titleCompact))) {
                        shouldHide = true;
                        hideReason = `黑名单词: "${regex.source}"`;
                        break;
                    }
                }
            }
            if (!shouldHide && BLACKLIST_UP_SET.has(authorNorm)) {
                shouldHide = true;
                hideReason = `UP主黑名单: "${authorName}"`;
            }

            if (shouldHide) {
                console.log(`[B站纯净版] 隐藏垃圾: "${titleText}"，原因: ${hideReason}`);
                colContainer.style.display = 'none';
            } else {
                visibleCount++;
            }
        });

        // 白屏兜底
        // v3.11：若全部被强制黑名单拦下，不再走白屏兜底把垃圾放出来
        if (AUTO_RELIEVE_WHITE_SCREEN && visibleCount === 0 && alwaysBlockedCount === 0 && videoCards.length > 0) {
            console.warn('[B站纯净版] ⚠️ 所有结果均被屏蔽，已自动放宽匹配规则，避免白屏');
            videoCards.forEach(card => {
                const container = findCardContainer(card);
                container.style.display = '';
            });
        }
    }

    // 防抖 + DOM监听
    let isScheduled = false;
    const observer = new MutationObserver(() => {
        if (!isScheduled) {
            isScheduled = true;
            requestAnimationFrame(() => {
                filterGarbage();
                isScheduled = false;
            });
        }
    });

    filterGarbage();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });

    // 监听SPA地址变化
    let lastUrl = location.href;
    new MutationObserver(() => {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            setTimeout(filterGarbage, 150);
        }
    }).observe(document, { subtree: true, childList: true });

})();
