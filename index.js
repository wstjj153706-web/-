// == 状态栏 1.0 终极精修完全体 (个位数细腻把玩 · 移除手动排空/100%满溢强制正文失禁喷出 · 性欲/屎尿/储精随正文实时双向同步 · 完整双图库+补丁系统) ==
(function () {
    "use strict";
    const DIAG_ID = "st-v49-diag-box";
function showDiagnosticError(title, errObj) {
    console.error(`[状态栏4.9] ${title}:`, errObj);
    let box = document.getElementById(DIAG_ID);
    if (!box) {
        box = document.createElement("div");
        box.id = DIAG_ID;
        box.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;width:90vw;max-width:520px;background:#2b0912;border:2px solid #ff4d6d;border-radius:12px;padding:12px 16px;color:#ffe5ec;font-size:12px;box-shadow:0 10px 35px rgba(0,0,0,0.85);";
        document.body?.appendChild(box);
    }
    box.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><b style="color:#ffccd5;">🚨 状态栏异常：${title}</b><button onclick="this.parentElement.parentElement.style.display='none'" style="background:#ff003c;color:#fff;border:none;border-radius:5px;padding:1px 7px;cursor:pointer;">✕</button></div><div style="color:#fca5a5;">${errObj?.message || String(errObj)}</div>`;
    box.style.display = "block";
}

try {
    const EXT_ID = "my-status-bar";
    const PLUGIN_BASE_PATH = (function () {
        try {
            const scripts = document.getElementsByTagName("script");
            for (let i = scripts.length - 1; i >= 0; i--) {
                const src = scripts[i].src || "";
                if (src.includes("my-status-bar") || src.includes("status-bar")) return src.substring(0, src.lastIndexOf("/"));
            }
        } catch (e) {}
        return `/scripts/extensions/third-party/${EXT_ID}`;
    })();

    const safeStr = (v, fb = "") => (v === null || v === undefined) ? fb : String(v);
    const safeNum = (v, fb = 0) => { const n = Number(v); return Number.isFinite(n) ? n : fb; };
    const safeCtx = () => { try { return window.SillyTavern?.getContext?.() || {}; } catch (e) { return {}; } };
    const escHtml = (s) => safeStr(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const BLADDER_MAX_ML = 500; // 膀胱满溢阈值 500ml
    const BOWEL_MAX_G    = 400; // 肠道满溢阈值 400g

    const DIFFICULTY_PRESETS = {
        "easy":   { label: "🌸 轻度催情 (1x · 极易升阶)", mult: 1.0,  short: "1x轻度" },
        "normal": { label: "🌙 标准黄油 (3x · 均衡推荐)", mult: 3.0,  short: "3x标准" },
        "hard":   { label: "🔥 硬核慢热 (8x · 耐玩养成)", mult: 8.0,  short: "8x硬核" },
        "hell":   { label: "💀 地狱调教 (20x · 漫长堕落)", mult: 20.0, short: "20x地狱" },
        "abyss":  { label: "👑 深渊神格 (50x · 钢铁防线)", mult: 50.0, short: "50x深渊" }
    };

    const getDiffMult = () => DIFFICULTY_PRESETS[userSettings.difficultyMode]?.mult || 3.0;
    const tier6 = (val) => {
        const n = Math.max(0, Math.min(100, Math.round(safeNum(val, 0))));
        return n >= 100 ? 5 : n >= 80 ? 4 : n >= 60 ? 3 : n >= 40 ? 2 : n >= 20 ? 1 : 0;
    };
    const stageLabel = (val) => ["Lv.1 完好", "Lv.2 初敏", "Lv.3 熟稔", "Lv.4 松软", "Lv.5 沉沦", "Lv.6 极度"][tier6(val)];

    function calcLedgerStageScore(rawPoints, unitWeight = 1.0, diffMult = 3.0, gate6Pass = false) {
        if (rawPoints <= 0) return { val: 0, tier: 0, stageNum: 1, curPts: 0, nextPts: Math.max(1, Math.ceil((18 * diffMult) / unitWeight)) };
        const eff = (rawPoints * unitWeight) / Math.max(0.5, diffMult);
        const T1 = 18, T2 = 55, T3 = 125, T4 = 240, T5 = 420;
        let score = 0, nextEff = T1;
        if (eff < T1) { score = Math.max(1, Math.min(19, Math.floor(1 + (eff / T1) * 18))); nextEff = T1; }
        else if (eff < T2) { score = Math.min(39, Math.floor(20 + ((eff - T1) / (T2 - T1)) * 19)); nextEff = T2; }
        else if (eff < T3) { score = Math.min(59, Math.floor(40 + ((eff - T2) / (T3 - T2)) * 19)); nextEff = T3; }
        else if (eff < T4) { score = Math.min(79, Math.floor(60 + ((eff - T3) / (T4 - T3)) * 19)); nextEff = T4; }
        else if (eff < T5) { score = Math.min(99, Math.floor(80 + ((eff - T4) / (T5 - T4)) * 19)); nextEff = T5; }
        else { score = gate6Pass ? 100 : 99; nextEff = T5; }
        const t = tier6(score);
        return { val: score, tier: t, stageNum: t + 1, curPts: Math.round(rawPoints), nextPts: Math.max(Math.ceil(rawPoints) + 1, Math.ceil((nextEff * diffMult) / unitWeight)) };
    }

    function computeAllLedgerCurves(v) {
        const c = v.计数 || {}, dMult = getDiffMult(), lock = v.上帝强制锁定 || {};
        const mouthCnt = safeNum(c.口), swallowCnt = safeNum(c.吞精), titCnt = safeNum(c.乳), milkCnt = safeNum(c.喷乳);
        const vagCnt = safeNum(c.小穴), crmCnt = safeNum(c.内射), mastCnt = safeNum(c.自慰), analCnt = safeNum(c.屁眼);
        const orgCnt = safeNum(c.高潮), squirtCnt = safeNum(c.潮吹失禁), expCnt = safeNum(c.露出);

        const applyLock = (k, obj) => {
            if (typeof lock[k] === "number") {
                const lv = Math.max(0, Math.min(100, Math.round(lock[k])));
                return { ...obj, val: lv, tier: tier6(lv), stageNum: tier6(lv) + 1, isLocked: true };
            }
            return obj;
        };

        const mouthCurve = applyLock("内在_嘴", calcLedgerStageScore(mouthCnt + swallowCnt * 1.3, 1.0, dMult, (mouthCnt + swallowCnt) >= 80 * dMult));
        const chestCurve = applyLock("内在_胸", calcLedgerStageScore(titCnt * 1.2 + milkCnt * 1.6 + mastCnt * 0.25, 1.15, dMult, (titCnt + milkCnt) >= 60 * dMult));
        const vagCurve   = applyLock("内在_穴", calcLedgerStageScore(vagCnt + crmCnt * 0.4 + mastCnt * 0.5 + squirtCnt * 0.8 + orgCnt * 0.35, 1.0, dMult, vagCnt >= 90 * dMult));
        const wombCurve  = applyLock("内在_子宫", calcLedgerStageScore(crmCnt * 1.3 + vagCnt * 0.25, 1.05, dMult, crmCnt >= 85 * dMult));
        const analCurve  = applyLock("内在_屁眼", calcLedgerStageScore(analCnt * 1.3 + squirtCnt * 0.4, 1.2, dMult, analCnt >= 60 * dMult));

        const totalActs = mouthCnt + swallowCnt + titCnt + milkCnt + vagCnt + crmCnt + analCnt + orgCnt + squirtCnt + mastCnt + expCnt;
        const weightedAll = vagCnt + crmCnt * 1.2 + mouthCnt * 0.8 + swallowCnt + analCnt * 1.1 + titCnt * 0.7 + orgCnt * 0.5 + squirtCnt + mastCnt * 0.4 + expCnt * 0.9;
        const fiveVals = [mouthCurve.val, chestCurve.val, vagCurve.val, wombCurve.val, analCurve.val].sort((a, b) => b - a);
        const top2Avg = Math.round((fiveVals[0] + fiveVals[1]) / 2);
        const all5Avg = Math.round(fiveVals.reduce((a, b) => a + b, 0) / 5);

        const rawMaster = calcLedgerStageScore(weightedAll, 0.8, dMult, fiveVals[0] >= 100 && weightedAll >= 420 * dMult);
        const masterVal = (totalActs === 0 && all5Avg === 0) ? 0 : Math.round(rawMaster.val * 0.5 + top2Avg * 0.3 + all5Avg * 0.2);
        const corrCurve  = applyLock("档案_恶堕", { ...rawMaster, val: masterVal, tier: tier6(masterVal), stageNum: tier6(masterVal) + 1, totalActs });
        const faceCurve  = applyLock("外在_脸",   calcLedgerStageScore(mouthCnt * 0.9 + swallowCnt * 1.2 + orgCnt * 0.5 + expCnt * 0.8 + weightedAll * 0.35, 0.9, dMult, corrCurve.val >= 98));
        const upperCurve = applyLock("外在_上身", calcLedgerStageScore(titCnt * 1.2 + milkCnt * 1.4 + expCnt + weightedAll * 0.4, 0.95, dMult, corrCurve.val >= 98));
        const lowerCurve = applyLock("外在_下身", calcLedgerStageScore(vagCnt + crmCnt + analCnt + squirtCnt + expCnt + weightedAll * 0.35, 0.9, dMult, corrCurve.val >= 98));
        const footCurve  = applyLock("外在_脚",   calcLedgerStageScore(orgCnt * 0.6 + squirtCnt * 0.8 + expCnt * 0.8 + weightedAll * 0.35, 0.9, dMult, corrCurve.val >= 98));

        return { mouthCurve, chestCurve, vagCurve, wombCurve, analCurve, corrCurve, faceCurve, upperCurve, lowerCurve, footCurve, totalActs, all5Avg };
    }

    // =========================================================================
    // 🗺️ 三大框架 14 键定义 & 旧版 38 键映射路由
    // =========================================================================
    const SLOTS_META = {
        "档案_概貌": { cat: "档案", title: "👤 概貌", isPureLocal: false, isHeadless: false, legacyKeys: ["档案_概貌", "身份与背景", "肉体外貌", "表里风评", "挂牌身价"] },
        "档案_性欲": { cat: "档案", title: "🔥 性欲", isPureLocal: false, isHeadless: false, legacyKeys: ["档案_性欲", "lust", "pleas", "媚药毒瘾"] },
        "档案_恶堕": { cat: "档案", title: "🖤 恶堕", isPureLocal: false, isHeadless: false, legacyKeys: ["档案_恶堕", "corr", "cockLove", "shame", "obey", "精神沦陷"] },
        "档案_心声": { cat: "档案", title: "💭 心声", isPureLocal: false, isHeadless: false, legacyKeys: ["档案_心声", "内心独白"] },
        "档案_总账": { cat: "档案", title: "💎 总账", isPureLocal: false, isHeadless: false, legacyKeys: ["档案_总账", "六孔总账", "高潮总账", "射精总账", "露出总账"] },
        "外在_脸":   { cat: "外在", title: "👑 脸",   isPureLocal: false, isHeadless: false, legacyKeys: ["外在_脸", "外在_头部", "穿搭_头饰", "穿搭_颈部"] },
        "外在_上身": { cat: "外在", title: "👚 上身", isPureLocal: false, isHeadless: true,  legacyKeys: ["外在_上身", "外在_上半身", "穿搭_上衣", "穿搭_胸罩", "淫纹烙印", "正字涂鸦"] },
        "外在_下身": { cat: "外在", title: "🍑 下身", isPureLocal: false, isHeadless: true,  legacyKeys: ["外在_下身", "外在_下半身", "穿搭_下装", "穿搭_内裤", "穿搭_丝袜", "当前姿势", "孕肚进度", "精液归属"] },
        "外在_脚":   { cat: "外在", title: "👠 脚",   isPureLocal: false, isHeadless: true,  legacyKeys: ["外在_脚", "外在_足部", "穿搭_鞋子"] },
        "内在_嘴":   { cat: "内在", title: "👄 嘴",   isPureLocal: true,  isHeadless: true,  legacyKeys: ["内在_嘴", "内在_口腔", "骚口实况"] },
        "内在_胸":   { cat: "内在", title: "🍒 胸",   isPureLocal: false, isHeadless: true,  legacyKeys: ["内在_胸", "内在_胸部", "胸部实况"] },
        "内在_穴":   { cat: "内在", title: "🌺 穴",   isPureLocal: true,  isHeadless: true,  legacyKeys: ["内在_穴", "内在_私处", "小穴实况", "阴蒂尿道", "体内道具", "破瓜纪念"] },
        "内在_子宫": { cat: "内在", title: "🫀 子宫", isPureLocal: true,  isHeadless: true,  isCutaway: true, legacyKeys: ["内在_子宫", "子宫实况", "排卵周期", "受精断面"] },
        "内在_屁眼": { cat: "内在", title: "🕳️ 屁眼", isPureLocal: true,  isHeadless: true,  legacyKeys: ["内在_屁眼", "内在_后庭", "屁眼实况"] }
    };

    const OLD_TO_NEW_MAP = {};
    Object.entries(SLOTS_META).forEach(([nk, cfg]) => {
        OLD_TO_NEW_MAP[nk] = nk; OLD_TO_NEW_MAP[nk.toLowerCase()] = nk;
        cfg.legacyKeys.forEach(ok => { if (!OLD_TO_NEW_MAP[ok]) OLD_TO_NEW_MAP[ok] = nk; if (!OLD_TO_NEW_MAP[ok.toLowerCase()]) OLD_TO_NEW_MAP[ok.toLowerCase()] = nk; });
    });

    function mapAnyKeyToSlot(anyKey, noteStr = "") {
        const k = String(anyKey || "").trim();
        if (SLOTS_META[k]) return k;
        if (k === "体内道具" && /肛塞|拉珠|灌肠|后庭|屁眼|直肠|anal/i.test(noteStr)) return "内在_屁眼";
        if (k === "穿刺环饰") return /阴唇|阴蒂|私处|labia|clit/i.test(noteStr) ? "内在_穴" : "内在_胸";
        if (OLD_TO_NEW_MAP[k] || OLD_TO_NEW_MAP[k.toLowerCase()]) return OLD_TO_NEW_MAP[k] || OLD_TO_NEW_MAP[k.toLowerCase()];
        if (k.startsWith("fetish_")) return /口|深喉|吞精/.test(k) ? "内在_嘴" : /乳/.test(k) ? "内在_胸" : /后庭|菊/.test(k) ? "内在_屁眼" : /足/.test(k) ? "外在_脚" : /子宫|受精|内射/.test(k) ? "内在_子宫" : "内在_穴";
        return "外在_下身";
    }

    // =========================================================================
    // 🧬 开放式无限物种 & 拓扑解剖矩阵引擎
    // =========================================================================
    const KNOWN_SPECIES_LEXICON = [
        { id: "human", label: "人类", rx: /^(?:普通)?人类$|^人族$|^凡人$/i, en: "", skin: "pale white skin" },
        { id: "ghost", label: "女鬼", rx: /女鬼|厉鬼|恶鬼|怨灵|幽灵|鬼怪|水鬼|画皮鬼|艳鬼|僵尸|丧尸|亡灵|骷髅|ghost|yurei|undead|zombie/i, en: "ghost girl, supernatural apparition, eerie dark mist aura, pale cold skin", skin: "pale cold supernatural ghost skin" },
        { id: "succubus", label: "魅魔", rx: /魅魔|恶魔娘|魔族|深渊魔族|succubus|demon girl/i, en: "succubus, demon horns, heart-shaped succubus tail, bat wings", skin: "glossy pale pink-tinted succubus skin" },
        { id: "lamia", label: "蛇女", rx: /美女蛇|蛇女|蛇妖|拉米亚|半人半蛇|蛇尾|lamia|naga|snake girl/i, en: "lamia, snake girl, monster girl, long thick coiled snake tail instead of legs, glistening snake scales, slit pupils", skin: "pale skin with glistening snake scales", lower: "snaketail" },
        { id: "mermaid", label: "人鱼", rx: /美人鱼|人鱼|鲛人|海妖|塞壬|鱼尾|mermaid|siren/i, en: "mermaid, shimmering fish tail instead of legs, iridescent fish scales, aquatic tail fins", skin: "shimmering wet pale skin with iridescent scales", lower: "fishtail" },
        { id: "arachne", label: "虫母/蜘蛛娘", rx: /蜘蛛娘|络新妇|虫母|虫后|虫娘|虫族|螳螂娘|蜂后|蝎女|昆虫|arachne|insectoid|spider girl/i, en: "arachne, insectoid monster girl, giant glossy abdomen lower body, multiple chitinous arthropod legs, exoskeleton", skin: "pale soft flesh framed by glossy dark chitinous exoskeleton", lower: "arthropod" },
        { id: "tentacle", label: "触手生物", rx: /触手娘|触手怪|章鱼娘|乌贼娘|八爪鱼|海葵娘|tentacle|cecaelia|octopus/i, en: "monster girl, cecaelia, writhing fleshy tentacles instead of legs, suction cups, glistening mucus", skin: "mucus-coated glistening soft skin", lower: "tentacles" },
        { id: "slime", label: "史莱姆/流体", rx: /史莱姆|粘液娘|流体|水元素|果冻躯体|液体人|slime|gelatinous|liquid body/i, en: "slime girl, monster girl, translucent gelatinous body, semi-transparent glowing liquid flesh, dripping viscous slime", skin: "translucent gelatinous glowing slime flesh", lower: "fluid", translucent: true },
        { id: "eldritch", label: "不可名状", rx: /不可名状|克苏鲁|古神|外神|旧日支配者|混沌肉块|肉山|血肉畸变|修格斯|肉团|eldritch|abomination|shoggoth|flesh mound/i, en: "eldritch abomination, surreal Lovecraftian horror morphology, amorphous writhing flesh mass, multiple glowing eerie eyes, tentacles and mouths, dark viscous slime", skin: "writhing eldritch flesh and dark slime tendrils", lower: "amorphous", isNonHumanoid: true },
        { id: "plant", label: "植物娘/花妖", rx: /花妖|植物娘|树精|藤蔓娘|食人花|曼德拉|精灵树|alraune|dryad|plant girl/i, en: "alraune, plant monster girl, lower body nestled in giant blooming flower petals and writhing green vine tendrils", skin: "petal-soft skin with creeping vine tendrils", lower: "plant_vines" },
        { id: "cyborg", label: "机械/人偶", rx: /机械娘|机娘|赛博|改造人|人偶|球形关节|木偶|硅胶娃娃|充气娃娃|仿生人|cyborg|android|doll/i, en: "cyborg doll girl, ball-jointed doll seams on skin, exposed mechanical joints, glowing cybernetic circuits", skin: "synthetic glossy doll skin with ball-jointed seams" },
        { id: "dragon", label: "龙娘", rx: /龙娘|龙女|龙族|古龙|dragon girl/i, en: "dragon girl, dragon horns, thick scaly dragon tail, subtle dragon scales on cheeks and limbs", skin: "fair skin with subtle shimmering dragon scales" },
        { id: "angel", label: "天使/翼人", rx: /天使|堕天使|羽族|翼人|哈比|鸟娘|angel|harpy/i, en: "angelic winged girl, halo, large feathered wings", skin: "luminous fair skin" },
        { id: "elf", label: "精灵", rx: /精灵|暗夜精灵|黑精灵|半精灵|森精|elf|dark elf/i, en: "elf girl, long pointy elf ears", skin: "fair elven skin" },
        { id: "fox", label: "狐娘/狐妖", rx: /狐娘|狐妖|九尾狐|妖狐|fox girl|kitsune/i, en: "fox girl, kitsune, fluffy fox ears, multiple fluffy fox tails", skin: "fair smooth skin" },
        { id: "cat", label: "猫娘", rx: /猫娘|猫妖|猫耳娘|cat girl|nekomimi/i, en: "cat girl, nekomimi, cat ears, swaying cat tail", skin: "fair smooth skin" },
        { id: "bunny", label: "兔娘", rx: /兔娘|兔耳娘|兔妖|bunny girl|rabbit ears/i, en: "rabbit girl, long rabbit ears, fluffy bunny tail", skin: "fair smooth skin" },
        { id: "wolf_dog", label: "犬/狼娘", rx: /犬娘|狼娘|狗耳|狼耳|wolf girl|dog girl/i, en: "wolf girl, animal ears, fluffy wolf tail", skin: "fair smooth skin" },
        { id: "cow", label: "乳牛娘", rx: /乳牛娘|牛娘|奶牛娘|cow girl/i, en: "cow girl, cow ears, small curved cow horns, cow tail", skin: "plump milky white skin" },
        { id: "vampire", label: "吸血鬼/血族", rx: /吸血鬼|血族|真祖|vampire/i, en: "vampire girl, pale aristocratic skin, sharp vampire fangs, crimson aura", skin: "porcelain pale vampire skin" }
    ];

    const EN_NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    function parseCnOrDigitCount(str, maxCap = 12) {
        const s = safeStr(str).trim();
        const map = { "独": 1, "单": 1, "一": 1, "二": 2, "两": 2, "双": 2, "一对": 2, "三": 3, "四": 4, "两对": 4, "双排": 4, "五": 5, "六": 6, "三对": 6, "三排": 6, "七": 7, "八": 8, "四对": 8, "九": 9, "十": 10 };
        if (/^\d+$/.test(s)) return Math.min(maxCap, parseInt(s, 10));
        for (const [k, v] of Object.entries(map)) { if (s.startsWith(k)) return v; }
        return null;
    }

    function buildAnatomyMatrix(v, extraScanText = "") {
        const lockedRaceRaw = safeStr(v?.角色?.手动锁定种族 || "人类").trim();
        const lockedTraitRaw = safeStr(v?.角色?.锁定外貌锚点 || "").trim();
        const customEnSpecies = safeStr(v?.角色?.AI补全种族英文Tag || "").trim();
        const combinedAnchor = `${lockedRaceRaw} ${lockedTraitRaw} ${extraScanText}`;

        const spHit = KNOWN_SPECIES_LEXICON.find(p => p.rx.test(lockedRaceRaw));
        const speciesId = spHit ? spHit.id : ("custom_" + lockedRaceRaw.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "_"));
        const speciesLabel = lockedRaceRaw || "人类";
        const speciesEn = spHit ? spHit.en : (customEnSpecies || `supernatural ${lockedRaceRaw} morphology, monster girl`);
        let skinBase = spHit ? spHit.skin : "supernatural pale skin";
        let lowerType = spHit?.lower || "human_legs";
        const isNonHumanoid = Boolean(spHit?.isNonHumanoid || /不可名状|肉块|肉山|无定形|混沌|眼球怪|触手团|非人怪物/.test(combinedAnchor));

        if (/蛇尾|蛇躯|lamia/i.test(combinedAnchor)) lowerType = "snaketail";
        else if (/鱼尾|mermaid/i.test(combinedAnchor)) lowerType = "fishtail";
        else if (/蛛腹|虫腹|八足|昆虫腿|arachne/i.test(combinedAnchor)) lowerType = "arthropod";
        else if (/触手下身|双腿变成触手|触手底座|tentacles instead of legs/i.test(combinedAnchor)) lowerType = "tentacles";
        else if (/马身|半人马|centaur/i.test(combinedAnchor)) lowerType = "centaur";
        else if (/藤蔓下身|花瓣底座|alraune/i.test(combinedAnchor)) lowerType = "plant_vines";
        else if (/无四肢|人彘|limbless/i.test(combinedAnchor)) lowerType = "limbless";

        if (/黑皮|古铜|小麦色|褐色皮肤|dark skin|tan/i.test(combinedAnchor)) skinBase = "dark skin, glossy tan skin";
        else if (/蓝肤|冰蓝皮|青灰皮|blue skin/i.test(combinedAnchor)) skinBase = "pale blue supernatural skin";
        else if (/粉肤|粉红肌|pink skin/i.test(combinedAnchor)) skinBase = "soft pink skin";
        else if (/绿肤|翠绿皮|green skin/i.test(combinedAnchor)) skinBase = "pale green monster skin";
        else if (/半透明|果冻|胶质|translucent/i.test(combinedAnchor) || spHit?.translucent) skinBase = "translucent gelatinous glowing skin";

        const topo = { eyes: 2, bodyEyes: false, breasts: 2, multiRowBreasts: false, pussies: 1, multiBodyPussies: false, anuses: 1, penises: 0, arms: 2, bellyMouth: false, longTongue: false, fangs: false, translucentBelly: Boolean(spHit?.translucent) };

        if (/满身眼|全身.*眼|躯体多眼|千眼|百目|复眼怪|eyes all over/i.test(combinedAnchor) || isNonHumanoid) topo.bodyEyes = true;
        if (/独眼|单眼|cyclops|one-eyed/i.test(combinedAnchor)) topo.eyes = 1;
        const eyeM = combinedAnchor.match(/([一二两双三四五六七八九十\d]+|两对|三对)(?:只|颗)?(?:眼睛|眼眸|竖眼|鬼眼|目)/);
        if (eyeM) { const n = parseCnOrDigitCount(eyeM[1]); if (n) topo.eyes = n; }
        if (/三目|第三只眼|three eyes/i.test(combinedAnchor)) topo.eyes = 3;
        if (/四目|四眼|four eyes/i.test(combinedAnchor) && !/眼镜/.test(combinedAnchor)) topo.eyes = 4;

        if (/多排乳|多排奶|母畜多乳|multiple rows of breasts/i.test(combinedAnchor)) { topo.breasts = 6; topo.multiRowBreasts = true; }
        const brM = combinedAnchor.match(/([三四五六八34568]|两对|双排|三对|三排)(?:个|颗|只|团)?(?:乳房|奶子|胸乳|乳)/);
        if (brM) { const n = parseCnOrDigitCount(brM[1]); if (n && n >= 1) topo.breasts = n; }
        if (/四乳|四个奶|four breasts/i.test(combinedAnchor)) topo.breasts = 4;
        if (/三乳|three breasts/i.test(combinedAnchor)) topo.breasts = 3;

        if (/全身.*小穴|满身.*肉穴|多穴怪|pussies all over/i.test(combinedAnchor)) { topo.pussies = 4; topo.multiBodyPussies = true; }
        const vgM = combinedAnchor.match(/([二两双三四五六23456])(?:个|道|处)?(?:独立)?(?:小穴|蜜穴|肉穴|花穴|阴道)/);
        if (vgM) { const n = parseCnOrDigitCount(vgM[1]); if (n) topo.pussies = n; }
        if (/双穴|双小穴|双阴道|double pussy|two vaginas/i.test(combinedAnchor)) topo.pussies = 2;

        const anM = combinedAnchor.match(/([二两双三23])(?:个|处)?(?:屁眼|菊穴|肛门)/);
        if (anM) { const n = parseCnOrDigitCount(anM[1]); if (n) topo.anuses = n; }
        if (/双菊|双屁眼|double anus/i.test(combinedAnchor)) topo.anuses = 2;

        if (/双龙扶她|两根.*肉棒|double penis/i.test(combinedAnchor)) topo.penises = 2;
        else if (/扶她|双性|长出.*肉棒|futanari/i.test(combinedAnchor)) topo.penises = 1;

        if (/无四肢|人彘|limbless/i.test(combinedAnchor)) topo.arms = 0;
        const armM = combinedAnchor.match(/([三四六八3468]|两对|三对)(?:条|只)?(?:手臂|胳膊)/);
        if (armM) { const n = parseCnOrDigitCount(armM[1]); if (n) topo.arms = n; }
        if (/四臂|four arms/i.test(combinedAnchor)) topo.arms = 4;
        if (/六臂|six arms/i.test(combinedAnchor)) topo.arms = 6;

        if (/腹口|肚.*裂开.*嘴|stomach mouth/i.test(combinedAnchor)) topo.bellyMouth = true;
        if (/长舌|分叉舌|蛇信|口器触须|long.*tongue|forked tongue/i.test(combinedAnchor)) topo.longTongue = true;
        if (/尖牙|獠牙|利齿|fangs|sharp teeth/i.test(combinedAnchor)) topo.fangs = true;
        if (/透明肚|透视腹|半透明.*腹|see-through abdomen/i.test(combinedAnchor)) topo.translucentBelly = true;

        const isMutated = (speciesId !== "human" || isNonHumanoid || lowerType !== "human_legs" || topo.eyes !== 2 || topo.bodyEyes || topo.breasts !== 2 || topo.pussies !== 1 || topo.anuses !== 1 || topo.penises > 0 || topo.arms !== 2 || topo.bellyMouth || topo.translucentBelly);
        const fullTopoSig = `${speciesId}__H${isNonHumanoid ? 0 : 1}_L:${lowerType}_E${topo.eyes}${topo.bodyEyes ? "M" : ""}_B${topo.breasts}_V${topo.pussies}${topo.multiBodyPussies ? "M" : ""}_A${topo.anuses}_P${topo.penises}_ARM${topo.arms}_BM${topo.bellyMouth ? 1 : 0}`;

        const getSlotIsolationSig = (slotKey) => {
            if (isNonHumanoid) return `nonhuman_${speciesId}_${slotKey}_V${topo.pussies}`;
            if (slotKey === "内在_穴") return `vag_${speciesId}_V${topo.pussies}${topo.multiBodyPussies ? "M" : ""}_P${topo.penises}`;
            if (slotKey === "内在_胸") return `chest_${speciesId}_B${topo.breasts}${topo.multiRowBreasts ? "M" : ""}`;
            if (slotKey === "内在_屁眼") return `anal_${speciesId}_A${topo.anuses}`;
            if (slotKey === "内在_嘴") return `mouth_${speciesId}_T${topo.longTongue ? 1 : 0}_F${topo.fangs ? 1 : 0}`;
            if (slotKey === "内在_子宫") return `womb_${speciesId}`;
            if (slotKey === "外在_脚" || slotKey === "外在_下身") return `lower_${speciesId}_L:${lowerType}_V${topo.pussies}_P${topo.penises}`;
            if (slotKey === "外在_上身") return `upper_${speciesId}_B${topo.breasts}_ARM${topo.arms}_BM${topo.bellyMouth ? 1 : 0}`;
            return fullTopoSig;
        };

        const buildAnatomyPosAndNeg = (slotKey) => {
            const pos = [], neg = [];
            const isFace = ["外在_脸", "档案_概貌", "档案_性欲", "档案_恶堕", "档案_心声", "档案_总账"].includes(slotKey);
            const isUpper = ["外在_上身", "内在_胸", "档案_概貌", "档案_性欲", "档案_恶堕", "档案_总账"].includes(slotKey);
            const isVag = ["内在_穴", "外在_下身"].includes(slotKey);
            const isAnal = ["内在_屁眼"].includes(slotKey);
            const isLower = ["外在_下身", "外在_脚", "档案_概貌", "档案_总账"].includes(slotKey);

            if (isFace && topo.eyes !== 2) {
                const ew = EN_NUM[topo.eyes] || topo.eyes;
                pos.push(topo.eyes === 1 ? "(one-eyed, cyclops, single central eye:1.45)" : `(${ew} eyes, ${topo.eyes} eyes on face, extra eyes:1.42)`);
                neg.push("(two normal eyes:1.7)");
            }
            if (topo.bodyEyes && (isUpper || isLower || isFace)) pos.push("(multiple glowing eerie eyes embedded on body skin:1.4)");
            if (isUpper && topo.breasts !== 2) {
                const bw = EN_NUM[topo.breasts] || topo.breasts;
                pos.push(topo.multiRowBreasts ? "(multiple rows of breasts, six breasts:1.35)" : `(${bw} breasts:1.22)`);
                [2, 3, 4, 6].filter(x => x !== topo.breasts).forEach(x => neg.push(`(${EN_NUM[x]} breasts, ${x} breasts:1.95)`));
            }
            if (isVag) {
                if (topo.multiBodyPussies) pos.push("(multiple pussies, cluster of vulvas:1.5)");
                else if (topo.pussies >= 2) {
                    pos.push(topo.pussies === 2 ? "(double pussy, two adjacent vulvas:1.4)" : `(${EN_NUM[topo.pussies]} vaginas:1.45)`);
                    neg.push("(single pussy, single vulva:1.95)");
                } else neg.push("(double pussy, extra pussy, two vaginas:1.95)");
                if (topo.penises >= 1) pos.push(topo.penises >= 2 ? "(futanari, double penis:1.45)" : "(futanari, erect penis:1.4)");
            }
            if (isAnal && topo.anuses >= 2) pos.push("(double anus, two assholes:1.45)");
            if (isUpper && topo.arms !== 2) pos.push(topo.arms === 0 ? "(limbless, amputee torso:1.5)" : `(${EN_NUM[topo.arms] || "multiple"} arms, multiple arms:1.42)`);
            if (isUpper && topo.bellyMouth) pos.push("(stomach mouth, vertical toothed mouth on abdomen:1.5)");
            if ((isUpper || slotKey === "外在_下身") && topo.translucentBelly) pos.push("(translucent see-through abdomen skin showing internal womb:1.42)");
            if (isLower && lowerType !== "human_legs") neg.push("(human legs, two human legs, human feet, shoes, high heels:2.1)");
            return { anatPos: pos.join(", "), anatNeg: neg.join(", ") };
        };

        return { speciesId, speciesLabel, speciesEn, skinBase, lowerType, isNonHumanoid, topo, isMutated, fullTopoSig, getSlotIsolationSig, buildAnatomyPosAndNeg };
    }

    function extractComplementaryAppearance(u, v) {
        const anat = buildAnatomyMatrix(v);
        const anchorText = `${safeStr(v?.角色?.手动锁定种族)} ${safeStr(v?.角色?.锁定外貌锚点)}`;
        if (anat.isNonHumanoid) {
            const tags = [anat.speciesEn, anat.skinBase, safeStr(v?.角色?.AI补全外貌英文Tag)].filter(Boolean).join(", ");
            const cn = `【${anat.speciesLabel}】${v?.角色?.锁定外貌锚点 ? " · " + v.角色.锁定外貌锚点 : " · 异形非人构造"}`;
            return { tags, cn, anat };
        }
        const ctx = safeCtx();
        const recentTxt = (ctx?.chat || []).slice(-4).map(m => safeStr(m?.mes).replace(/<think[\s\S]*?<\/think>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "")).join("\n");
        const storyPool = `${v?.角色?.AI补全外貌中文 || ""}\n${v?.档案?.概貌描述 || ""}\n${recentTxt}\n${safeStr(ctx?.chat?.[0]?.mes)}`;

        const pickTrait = (rules, defEn, defCn) => {
            for (const [rx, en, cn] of rules) if (rx.test(anchorText)) return { en, cn };
            for (const [rx, en, cn] of rules) if (rx.test(storyPool)) return { en, cn };
            return { en: defEn, cn: defCn };
        };

        const hairCol = pickTrait([
            [/银白发|银发|白发|雪发|silver hair|white hair/i, "silver hair, white hair", "银白发"],
            [/金发|黄发|blonde hair|golden hair/i, "blonde hair", "金发"],
            [/粉发|樱发|pink hair/i, "pink hair", "粉发"],
            [/紫发|purple hair/i, "purple hair", "紫发"],
            [/蓝发|冰蓝.*发|blue hair/i, "blue hair", "蓝发"],
            [/红发|赤发|red hair|crimson hair/i, "red hair", "红发"],
            [/棕发|栗色.*发|茶色.*发|brown hair/i, "brown hair", "棕发"],
            [/绿发|青发|green hair/i, "green hair", "绿发"],
            [/灰发|grey hair/i, "grey hair", "灰发"],
            [/黑发|乌黑.*发|墨发|黑长直|black hair/i, "black hair", "黑发"]
        ], "black hair", "黑发");

        const hairSty = pickTrait([
            [/双马尾|twintails/i, "twintails", "双马尾"],
            [/单马尾|高马尾|马尾辫|ponytail/i, "ponytail", "单马尾"],
            [/姬发式|公主切|hime cut/i, "hime cut, long straight hair", "姬发式"],
            [/丸子头|发髻|盘发|hair bun/i, "hair bun", "盘发/丸子头"],
            [/麻花辫|双辫|辫子|braided hair/i, "braided hair", "麻花辫"],
            [/短发|波波头|short hair|bob cut/i, "short hair, bob cut", "短发"],
            [/长卷发|大波浪|卷发|long wavy hair|curly hair/i, "long wavy hair", "长卷发"],
            [/长直发|黑长直|披肩长发|long straight hair/i, "long straight hair", "长直发"]
        ], "long straight hair", "长直发");

        const eyeCol = pickTrait([
            [/红瞳|赤瞳|血瞳|red eyes|crimson eyes/i, "red eyes, crimson eyes", "红瞳"],
            [/金瞳|琥珀瞳|golden eyes|amber eyes/i, "golden eyes, amber eyes", "金瞳"],
            [/蓝瞳|冰蓝.*眼|blue eyes/i, "blue eyes", "蓝瞳"],
            [/紫瞳|purple eyes/i, "purple eyes", "紫瞳"],
            [/绿瞳|碧眼|green eyes/i, "green eyes", "绿瞳"],
            [/粉瞳|pink eyes/i, "pink eyes", "粉瞳"],
            [/棕瞳|茶色.*瞳|brown eyes/i, "brown eyes", "棕瞳"],
            [/异色瞳|阴阳眼|heterochromia/i, "heterochromia", "异色瞳"],
            [/黑瞳|漆黑.*眼|black eyes/i, "black eyes", "黑瞳"]
        ], "black eyes", "黑瞳");

        const stature = pickTrait([
            [/萝莉|幼小|娇小玲珑|1[34]\d\s*cm|petite loli/i, "petite loli body, short stature, slender narrow waist", "娇小萝莉"],
            [/高挑|修长御姐|熟女|17\d\s*cm|tall slender|mature female/i, "tall slender curvy female body, long legs", "高挑修长"],
            [/丰腴|肉感|丰满熟女|plump curvy/i, "voluptuous plump curvy body, wide hips, thick thighs", "丰腴肉感"]
        ], "slender girl body", "匀称少女");

        const bust = pickTrait([
            [/平胸|贫乳|一马平川|A罩杯|flat chest/i, "flat chest, very small breasts", "贫乳"],
            [/微乳|小胸|B罩杯|small breasts/i, "small breasts", "微乳"],
            [/爆乳|超乳|豪乳|[FG]罩杯|huge breasts|gigantic breasts/i, "huge breasts, gigantic breasts", "爆乳"],
            [/巨乳|丰满双峰|[DE]罩杯|large breasts/i, "large breasts", "巨乳"]
        ], "medium breasts", "中乳");

        const tagList = ["1girl, solo", anat.speciesEn, hairCol.en, hairSty.en, eyeCol.en, stature.en, anat.topo.breasts === 2 ? bust.en : "", anat.skinBase, safeStr(v?.角色?.AI补全外貌英文Tag)].filter(Boolean);
        const tags = [...new Set(tagList.join(", ").split(",").map(s => s.trim()).filter(Boolean))].join(", ");
        const mutList = [];
        if (anat.topo.eyes !== 2) mutList.push(`${anat.topo.eyes}眼`);
        if (anat.topo.bodyEyes) mutList.push(`躯体复眼`);
        if (anat.topo.breasts !== 2) mutList.push(`${anat.topo.breasts}乳`);
        if (anat.topo.pussies !== 1) mutList.push(`${anat.topo.pussies}穴`);
        if (anat.topo.penises > 0) mutList.push(`扶她`);
        if (anat.lowerType !== "human_legs") mutList.push(anat.lowerType);

        const cn = [`【${anat.speciesLabel}】`, ...mutList, `${hairCol.cn}${hairSty.cn}`, eyeCol.cn, `${stature.cn}${anat.topo.breasts === 2 ? "·" + bust.cn : ""}`].join(" · ");
        if (v?.角色) { v.角色.外貌视觉DNA = tags; v.角色.外貌中文摘要 = cn; }
        return { tags, cn, anat };
    }

    const INNER_SHAPES = {
        "内在_嘴": [
            "唇瓣水润紧闭，舌尖安静缩在齿列内，口腔与咽喉干爽洁净。",
            "唇瓣摩擦得微微充血红肿、泛着水光，舌尖略微发麻，嘴角挂着晶莹涎丝。",
            "双唇常年微张，口腔熟稔分泌大量润滑唾液，咽喉括约肌明显放松适应吞吐。",
            "唇瓣红肿微翻，下颚酸软，喉管深处已被开发得宽敞顺滑，吞咽带着湿润水声。",
            "嘴巴合不拢地淌着拉丝白浊与口水，软舌无力微吐，食道内壁敏感蠕动。",
            "上下颚与咽喉彻底化作随时洞开的深喉吞精通道，浓稠白浊与涎水不断反流外溢。"
        ],
        "内在_胸": [
            "胸乳挺拔紧致，肌肤细腻，顶端乳蕾娇嫩小巧，乳晕干净清爽。",
            "饱满乳肉泛着桃红潮晕，乳头因触碰充血挺立如红豆，轻微摩擦便带来酥麻感。",
            "乳晕染上熟透的暗粉光泽并扩大一圈，乳头敏感肿大，乳腺深处微微发热发胀。",
            "乳房丰满发胀沉甸甸晃动，乳孔被撑开微张，受刺激时会一滴滴渗出温热乳汁。",
            "彻底熟透的硕大乳肉沉重晃动，宽大乳晕中央肥厚乳头时刻勃起，摇晃或挤压即喷洒甜腻乳汁。",
            "乳腺全面失控催熟，滚烫肿胀的乳孔不受控制地喷溅乳汁，胸前一片泥泞。"
        ],
        "内在_穴": [
            "花唇严丝合缝紧闭，上方小巧阴蒂隐没在包皮下，下方尿道口紧锁，处子粘膜干爽纯洁。",
            "粉嫩花唇被撑开湿润细缝，充血的小阴蒂顶出包皮，透明爱液顺着微张穴口拉出细丝。",
            "小阴唇柔嫩外翻、色泽加深，肿大勃起的阴蒂一碰就过电颤抖，内壁软肉熟稔收缩不断流淌春水。",
            "穴口与尿道括约肌明显松弛微敞，露出内里鲜红湿烂的肉壁，高潮时极易潮吹漏尿，白浊顺腿根滑落。",
            "肥厚花唇彻底大敞合不拢，高度肿大的阴蒂时刻跳动，内壁肉褶微微外翻，走动间噗啾涌出残精与骚尿。",
            "蜜穴与尿道括约肌彻底失守洞开，阴蒂极度肿大敏感，不间断地淌着白浊泡沫与潮吹热流。"
        ],
        "内在_子宫": [
            "深处子宫颈口细小紧闭，宫腔温暖纯净无外来体液，卵巢处于平静休眠期。",
            "宫颈口在顶撞下充血软化裂开微缝，卵巢充血进入排卵期，成熟卵子滑入输卵管。",
            "宫口已被开发成柔软敏感的锁精小嘴，本能吸附并将浓精锁入宫腔，活跃精群正密集围攻卵子。",
            "超量灌注令子宫腔肥大发胀、小腹微隆，多颗亢奋卵子排出浸泡在高密度精液池中受精。",
            "宫颈韧带松软重度下垂至浅处，宫腔被滚烫白浊彻底灌满，着床反应与空虚求配感极为强烈。",
            "肥厚宫口彻底脱垂洞开，卵巢持续高频排卵，整个宫腔化作翻滚浓精的受孕温床。"
        ],
        "内在_屁眼": [
            "臀瓣饱满紧翘，股沟深处的菊穴紧闭成干净小巧的浅粉菊蕾，括约肌收缩有力。",
            "紧窄菊蕾在侵入后充血微肿，臀肉泛着红晕，肛口粘膜泛着湿滑肠液光泽。",
            "紧致菊花褶皱被磨平大半，外括约肌松软顺从，异物退出后仍保持微张透气状态。",
            "后庭内外括约肌重度松弛，肛口被撑成合不拢的小圆洞，灌入直肠的白浊与肠液随走动噗嗤渗出。",
            "直肠末端鲜红粘膜熟透外翻成靡丽的红肉玫瑰，后庭已将撑扩感完全转化为剧烈高潮快感。",
            "后庭括约肌彻底松软洞开，外翻的鲜红肠肉时刻抽搐，毫无阻力地吞吐与流淌浓精肠液。"
        ]
    };

    const THEMES = {
        "魅魔粉": { bg: "radial-gradient(circle at 85% 12%, rgba(243,139,168,0.32), transparent 48%), linear-gradient(165deg, #27153b 0%, #140b22 68%, #090510 100%)", border: "2px solid #f472b6", radius: "20px", shadow: "0 18px 52px rgba(244,114,182,0.45)", prim: "#f472b6", sec: "#c084fc", text: "#fdf2f8", sub: "#d8b4fe", card: "linear-gradient(145deg, rgba(58,28,84,0.82), rgba(22,12,38,0.92))", cardBorder: "1px solid rgba(244,114,182,0.42)", hi: "rgba(244,114,182,0.26)", headerBg: "linear-gradient(90deg, rgba(244,114,182,0.32), rgba(192,132,252,0.16))" },
        "暗黑血浆": { bg: "radial-gradient(circle at 50% 0%, rgba(220,38,38,0.38), transparent 60%), linear-gradient(170deg, #210309 0%, #0b0103 100%)", border: "2px solid #ff2a4b", radius: "14px", shadow: "0 20px 58px rgba(255,0,43,0.6)", prim: "#ff2a4b", sec: "#fca5a5", text: "#ffe4e6", sub: "#e295a2", card: "linear-gradient(160deg, rgba(56,6,15,0.92), rgba(18,2,5,0.96))", cardBorder: "1px solid rgba(255,42,75,0.55)", hi: "rgba(255,42,75,0.3)", headerBg: "linear-gradient(90deg, rgba(153,27,27,0.6), rgba(35,4,9,0.85))" },
        "白浊深渊": { bg: "radial-gradient(ellipse at top, rgba(255,255,255,0.22), transparent 55%), linear-gradient(175deg, #0f172a 0%, #1e1b4b 58%, #090d16 100%)", border: "2px solid #67e8f9", radius: "20px", shadow: "0 18px 50px rgba(103,232,249,0.38)", prim: "#67e8f9", sec: "#e0e7ff", text: "#f8fafc", sub: "#cbd5e1", card: "linear-gradient(150deg, rgba(30,41,59,0.88), rgba(15,23,42,0.95))", cardBorder: "1px solid rgba(103,232,249,0.45)", hi: "rgba(103,232,249,0.24)", headerBg: "linear-gradient(90deg, rgba(255,255,255,0.18), rgba(103,232,249,0.2))" },
        "圣洁琉璃": { bg: "radial-gradient(circle at 85% 10%, rgba(52,211,153,0.26), transparent 48%), linear-gradient(165deg, #06281f 0%, #031410 68%, #010907 100%)", border: "2px solid #34d399", radius: "20px", shadow: "0 18px 50px rgba(16,185,129,0.38)", prim: "#34d399", sec: "#fde047", text: "#ecfdf5", sub: "#a7f3d0", card: "linear-gradient(145deg, rgba(10,50,38,0.86), rgba(4,22,17,0.95))", cardBorder: "1px solid rgba(52,211,153,0.45)", hi: "rgba(52,211,153,0.24)", headerBg: "linear-gradient(90deg, rgba(16,185,129,0.3), rgba(251,191,36,0.16))" }
    };

    // =========================================================================
    // 📦 IndexedDB 双图库引擎
    // =========================================================================
    const IDB_NAME = "st_status_bar_v27_img_db", IDB_STORE = "images_dataurl", IDB_META_STORE = "pool_meta_store";
    const importedImgCache = new Map(), dbKeyIndexSet = new Set(), deadPhysicalUrlSet = new Set();
    let _sharedDbPromise = null;
    const _pendingDbFetches = new Set();

    function normalizeImgKey(rawName) {
        if (!rawName) return "";
        let s = String(rawName).split(/[\\/]/).pop().trim().replace(/\.(?:png|webp|gif|jpg|jpeg|avif|bmp)$/i, "").trim();
        return s.replace(/[-_\s]*([1-6])$/, "_$1").toLowerCase();
    }
    function isDynamicNonInitialKey(rawKey) {
        const k = normalizeImgKey(rawKey);
        return !k || k.startsWith("pool_") || k.startsWith("cg_snap_") || k.startsWith("fav_img_") || k.startsWith("global_pin_") || /_chat_|_v3\d_|_v4\d_|isolated/.test(k);
    }
    function getPureInitialLibraryKeys() {
        const poolKeys = new Set((userSettings.reusableImgPool || []).map(p => normalizeImgKey(p?.dbKey || p?.diskPath || "")).filter(Boolean));
        const res = [];
        new Set([...dbKeyIndexSet, ...importedImgCache.keys()]).forEach(k => {
            const nk = normalizeImgKey(k);
            if (nk && !isDynamicNonInitialKey(nk) && !poolKeys.has(nk)) res.push(nk);
        });
        return res;
    }
    function setLruImg(normKey, dataUrl) {
        if (!normKey || !dataUrl) return;
        if (importedImgCache.has(normKey)) importedImgCache.delete(normKey);
        importedImgCache.set(normKey, dataUrl);
        if (importedImgCache.size > 650) { const first = importedImgCache.keys().next().value; if (first) importedImgCache.delete(first); }
        dbKeyIndexSet.add(normKey);
    }
    function openImageDB() {
        if (_sharedDbPromise) return _sharedDbPromise;
        _sharedDbPromise = new Promise((resolve, reject) => {
            if (!window.indexedDB) { _sharedDbPromise = null; return reject(new Error("不支持IndexedDB")); }
            const req = indexedDB.open(IDB_NAME, 2);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
                if (!db.objectStoreNames.contains(IDB_META_STORE)) db.createObjectStore(IDB_META_STORE);
            };
            req.onsuccess = (e) => { const db = e.target.result; db.onclose = () => { _sharedDbPromise = null; }; resolve(db); };
            req.onerror = (e) => { _sharedDbPromise = null; reject(e.target.error); };
        });
        return _sharedDbPromise;
    }
    async function fetchImageAsyncFromDB(rawKey) {
        const nk = normalizeImgKey(rawKey);
        if (!nk || !dbKeyIndexSet.has(nk)) return "";
        if (importedImgCache.has(nk)) return importedImgCache.get(nk);
        if (_pendingDbFetches.has(nk)) return "";
        _pendingDbFetches.add(nk);
        try {
            const db = await openImageDB();
            const req = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(nk);
            return await new Promise(res => {
                req.onsuccess = () => {
                    _pendingDbFetches.delete(nk);
                    const val = req.result;
                    if (typeof val === "string" && (val.startsWith("data:") || val.startsWith("http") || val.startsWith("/"))) { setLruImg(nk, val); res(val); }
                    else res("");
                };
                req.onerror = () => { _pendingDbFetches.delete(nk); res(""); };
            });
        } catch (e) { _pendingDbFetches.delete(nk); return ""; }
    }
    function queryImportedImage(rawKey) {
        if (!rawKey) return "";
        const s = String(rawKey);
        if (s.startsWith("data:") || s.startsWith("http") || s.startsWith("blob:") || s.startsWith("/")) return s;
        const nk = normalizeImgKey(s);
        if (importedImgCache.has(nk)) return importedImgCache.get(nk);
        if (dbKeyIndexSet.has(nk)) fetchImageAsyncFromDB(nk).catch(() => {});
        return "";
    }
    async function rawSaveDataUrlToDB(customKey, dUrl) {
        if (!dUrl) return null;
        const normKey = normalizeImgKey(customKey);
        const db = await openImageDB();
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(dUrl, normKey);
        setLruImg(normKey, dUrl);
        return new Promise((res, rej) => { tx.oncomplete = () => res({ normKey, dUrl }); tx.onerror = (e) => rej(e.target.error); });
    }
    function blobToDataUrl(blob, fileName = "") {
        return new Promise((resolve) => {
            if (/\.gif$/i.test(fileName) || blob.type === "image/gif" || blob.size < 220 * 1024) {
                const r = new FileReader(); r.onload = () => resolve(typeof r.result === "string" ? r.result : ""); r.onerror = () => resolve(""); r.readAsDataURL(blob); return;
            }
            const img = new Image(), tmpUrl = URL.createObjectURL(blob);
            img.onload = () => {
                URL.revokeObjectURL(tmpUrl);
                try {
                    let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
                    if (w > 640 || h > 640) { if (w > h) { h = Math.round(h * (640 / w)); w = 640; } else { w = Math.round(w * (640 / h)); h = 640; } }
                    const cvs = document.createElement("canvas"); cvs.width = w; cvs.height = h;
                    cvs.getContext("2d").drawImage(img, 0, 0, w, h);
                    resolve(cvs.toDataURL("image/webp", 0.84));
                } catch (err) {
                    const r = new FileReader(); r.onload = () => resolve(typeof r.result === "string" ? r.result : ""); r.readAsDataURL(blob);
                }
            };
            img.onerror = () => { URL.revokeObjectURL(tmpUrl); resolve(""); };
            img.src = tmpUrl;
        });
    }
    async function extractImagesFromZipFile(zipFile) {
        const buf = await zipFile.arrayBuffer(), view = new DataView(buf), bytes = new Uint8Array(buf), extracted = [];
        let eocdPos = -1;
        for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) { eocdPos = i; break; }
        if (eocdPos === -1) throw new Error("无效的 ZIP 文件");
        const totalEntries = view.getUint16(eocdPos + 10, true);
        let cdOffset = view.getUint32(eocdPos + 16, true);
        const utf8 = new TextDecoder("utf-8"); let gbk = null; try { gbk = new TextDecoder("gbk"); } catch (e) {}
        for (let i = 0; i < totalEntries; i++) {
            if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) break;
            const flags = view.getUint16(cdOffset + 8, true), method = view.getUint16(cdOffset + 10, true), compSize = view.getUint32(cdOffset + 20, true);
            const nameLen = view.getUint16(cdOffset + 28, true), extraLen = view.getUint16(cdOffset + 30, true), commentLen = view.getUint16(cdOffset + 32, true), lhOff = view.getUint32(cdOffset + 42, true);
            let fName = utf8.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
            if (!(flags & 0x0800) && fName.includes("\uFFFD") && gbk) fName = gbk.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
            cdOffset += 46 + nameLen + extraLen + commentLen;
            if (fName.endsWith("/") || !/\.(?:png|webp|gif|jpg|jpeg|bmp)$/i.test(fName) || fName.includes("__MACOSX")) continue;
            const dataStart = lhOff + 30 + view.getUint16(lhOff + 26, true) + view.getUint16(lhOff + 28, true);
            const compData = bytes.subarray(dataStart, dataStart + compSize);
            const ext = fName.split(".").pop().toLowerCase();
            const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : "image/jpeg";
            let rawBlob = null;
            if (method === 0) rawBlob = new Blob([compData], { type: mime });
            else if (method === 8 && typeof DecompressionStream === "function") {
                try { rawBlob = new Blob([await new Response(new Blob([compData]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob()], { type: mime }); } catch (e) {}
            }
            if (rawBlob) extracted.push({ name: fName.split(/[\\/]/).pop(), blob: rawBlob });
        }
        return extracted;
    }
    async function importFilesOrZipToLocalLibrary(fileList) {
        if (!fileList?.length) return 0;
        const items = [];
        for (const f of fileList) {
            if (!f?.name) continue;
            if (/\.zip$/i.test(f.name)) {
                for (const z of await extractImagesFromZipFile(f)) { const dUrl = await blobToDataUrl(z.blob, z.name), key = normalizeImgKey(z.name); if (key && dUrl) items.push({ key, dUrl }); }
            } else if (/\.(?:png|webp|gif|jpg|jpeg|avif|bmp)$/i.test(f.name) || f.type.startsWith("image/")) {
                const dUrl = await blobToDataUrl(f, f.name), key = normalizeImgKey(f.name); if (key && dUrl) items.push({ key, dUrl });
            }
        }
        if (!items.length) return 0;
        const db = await openImageDB(), tx = db.transaction(IDB_STORE, "readwrite"), st = tx.objectStore(IDB_STORE);
        items.forEach(({ key, dUrl }) => { st.put(dUrl, key); setLruImg(key, dUrl); });
        return new Promise((res, rej) => { tx.oncomplete = () => res(items.length); tx.onerror = (e) => rej(e.target.error); });
    }

    function inferPicMatrix(p) {
        const raw = `${p.lockedRace || ""} ${p.speciesLabel || ""} ${p.speciesSig || ""} ${p.fullDna || ""} ${p.dna || ""} ${p.wearSig || ""}`;
        let race = p.lockedRace || "人类";
        if (!p.lockedRace) {
            for (let i = 1; i < KNOWN_SPECIES_LEXICON.length; i++) if (KNOWN_SPECIES_LEXICON[i].rx.test(raw) || raw.includes(KNOWN_SPECIES_LEXICON[i].id)) { race = KNOWN_SPECIES_LEXICON[i].label; break; }
        }
        const traits = [];
        if (p.lockedTraitsStr) traits.push(p.lockedTraitsStr);
        if (/double pussy|two vaginas|双穴|两个小穴/i.test(raw)) traits.push("双穴");
        if (/four breasts|四乳|四个奶/i.test(raw)) traits.push("四乳");
        if (/four eyes|四眼|四目/i.test(raw)) traits.push("四只眼");
        if (/three eyes|三眼|三目/i.test(raw)) traits.push("三只眼");
        if (/futanari|扶她/i.test(raw)) traits.push("扶她");
        if (/stomach mouth|腹口/i.test(raw)) traits.push("腹口");
        return buildAnatomyMatrix({ 角色: { 手动锁定种族: race, 锁定外貌锚点: traits.join(" ") } });
    }

    async function loadAndMigrateLegacyPoolFromIDB() {
        try {
            const db = await openImageDB();
            const keys = await new Promise(res => { const r = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).getAllKeys(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); });
            dbKeyIndexSet.clear();
            keys.forEach(k => { const nk = normalizeImgKey(k); if (nk) dbKeyIndexSet.add(nk); });
            await Promise.all(Array.from(dbKeyIndexSet).slice(0, 320).map(k => fetchImageAsyncFromDB(k)));

            let savedPool = await new Promise(r => { const q = db.transaction(IDB_META_STORE, "readonly").objectStore(IDB_META_STORE).get("master_pool_meta_v2"); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); });
            const extBackup = safeCtx()?.extensionSettings?.[EXT_ID]?.poolMetaBackupV3;
            if ((!Array.isArray(savedPool) || !savedPool.length) && Array.isArray(extBackup)) savedPool = extBackup;

            const mergedMap = new Map();
            const upsert = (p) => {
                if (!p || (!p.dbKey && !p.diskPath)) return;
                const origK = p.origEditKey || p.editKey || "";
                const slot = SLOTS_META[p.editKey] ? p.editKey : mapAnyKeyToSlot(origK, `${p.wearSig || ""} ${p.microStateSig || ""}`);
                const normId = normalizeImgKey(p.dbKey || p.diskPath) || p.id;
                if (!normId) return;
                const mat = inferPicMatrix(p);
                mergedMap.set(normId, { ...(mergedMap.get(normId) || {}), ...p, origEditKey: origK, editKey: slot, stageNum: Math.max(1, Math.min(6, Number(p.stageNum) || 1)), lockedRace: p.lockedRace || mat.speciesLabel, lockedTraitsStr: p.lockedTraitsStr || "", slotScopeSig: mat.getSlotIsolationSig(slot) });
            };
            (Array.isArray(savedPool) ? savedPool : []).forEach(upsert);
            (Array.isArray(userSettings.reusableImgPool) ? userSettings.reusableImgPool : []).forEach(upsert);

            const allLegacy = Object.keys(OLD_TO_NEW_MAP).sort((a, b) => b.length - a.length);
            for (const nk of dbKeyIndexSet) {
                if (mergedMap.has(nk) || !isDynamicNonInitialKey(nk) || nk.startsWith("fav_img_") || nk.startsWith("global_pin_")) continue;
                const hitOld = allLegacy.find(oldN => nk.startsWith(`pool_${oldN}_`) || nk.includes(`_${oldN}_`));
                if (hitOld) {
                    const stgM = nk.match(/_([1-6])(?:_m\d+|\.[a-z]+)?$/) || nk.match(new RegExp(`${hitOld}_([1-6])`));
                    const stg = stgM ? parseInt(stgM[1], 10) : 1, slot = mapAnyKeyToSlot(hitOld, "");
                    const defMat = buildAnatomyMatrix({ 角色: { 手动锁定种族: "人类" } });
                    mergedMap.set(nk, { id: "pool_rec_" + nk, dbKey: nk, origEditKey: hitOld, editKey: slot, stageNum: stg, lockedRace: "人类", lockedTraitsStr: "", slotScopeSig: defMat.getSlotIsolationSig(slot), wearSig: hitOld !== slot ? `[原:${hitOld}]` : "" });
                }
            }
            userSettings.reusableImgPool = Array.from(mergedMap.values());
            await syncPoolMetaToIDB();
            return userSettings.reusableImgPool.length;
        } catch (e) { return 0; }
    }

    // =========================================================================
    // 🖼️ 本地图库管理器
    // =========================================================================
    async function openLocalImageLibraryModal() {
        const LIB_ID = "st-v49-local-lib-modal";
        document.getElementById(LIB_ID)?.remove();
        let db; try { db = await openImageDB(); } catch (err) { showToast("❌ 无法打开数据库：" + err.message, "error"); return; }
        const readImg = (k) => new Promise(res => { try { const q = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(k); q.onsuccess = () => res(typeof q.result === "string" ? q.result : ""); q.onerror = () => res(""); } catch (e) { res(""); } });
        const rawKeys = await new Promise(res => { const q = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).getAllKeys(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); });
        const poolUsed = new Set((userSettings.reusableImgPool || []).map(p => normalizeImgKey(p?.dbKey || p?.diskPath || "")).filter(Boolean));
        const items = [];
        for (const rk of rawKeys) {
            const nk = normalizeImgKey(rk);
            if (!nk || isDynamicNonInitialKey(nk) || poolUsed.has(nk)) continue;
            const dUrl = await readImg(rk); if (!dUrl) continue;
            setLruImg(nk, dUrl);
            const m = nk.match(/^(.+?)(?:_([1-6]))?$/);
            items.push({ rawKey: String(rk), dbKey: nk, src: dUrl, slot: OLD_TO_NEW_MAP[m ? m[1] : nk] || "", stage: (m && m[2]) ? parseInt(m[2], 10) : 1 });
        }
        items.sort((a, b) => a.dbKey.localeCompare(b.dbKey, "zh-CN", { numeric: true }));

        const selectedKeys = new Set(); let fastSelect = false, filterSlot = "ALL", searchKw = "";
        const ov = document.createElement("div"); ov.id = LIB_ID;
        ov.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,0.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:8px;";
        document.body.appendChild(ov);

        const renderLib = () => {
            const alive = items.filter(x => !x._del);
            const visible = alive.filter(x => (filterSlot === "ALL" || x.slot === filterSlot) && (!searchKw || `${x.dbKey} ${x.slot}`.toLowerCase().includes(searchKw.toLowerCase())));
            ov.innerHTML = `
                <div style="width:96vw;max-width:920px;height:90vh;background:linear-gradient(160deg,#181128,#0b0714);border:2px solid #a6e3a1;border-radius:16px;padding:12px;color:#fff;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:8px;">
                        <b style="color:#a6e3a1;font-size:14px;">🖼️ 本地图库管理器 (初始底图库 · 共 ${alive.length} 张)</b>
                        <div style="display:flex;gap:6px;">
                            <button id="st-lib-imp-btn" type="button" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:1px solid #a7f3d0;border-radius:8px;padding:5px 11px;font-size:11.5px;font-weight:bold;cursor:pointer;">📦 导入本地图 / ZIP图包</button>
                            <input id="st-lib-imp-file" type="file" accept="image/*,.zip" multiple style="display:none;">
                            <button id="st-lib-close" type="button" style="background:#ff003c;color:#fff;border:none;border-radius:8px;padding:5px 11px;font-weight:bold;cursor:pointer;">✕</button>
                        </div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                        <select id="st-lib-flt" style="background:#111;color:#fde047;border:1px solid #a6e3a1;border-radius:6px;padding:4px 8px;font-size:11.5px;">
                            <option value="ALL">📌 全部 14 键底图 (${alive.length})</option>
                            ${Object.entries(SLOTS_META).map(([k, m]) => `<option value="${k}" ${filterSlot === k ? "selected" : ""}>${m.title} (${k})</option>`).join("")}
                        </select>
                        <input id="st-lib-kw" value="${escHtml(searchKw)}" placeholder="🔍 搜索文件名..." style="flex:1;min-width:140px;background:#111;color:#fff;border:1px solid rgba(103,232,249,0.45);border-radius:6px;padding:4px 9px;font-size:11.5px;">
                        <button id="st-lib-fast" type="button" class="st-pill-btn" style="background:${fastSelect ? '#f59e0b' : 'rgba(255,255,255,0.1)'};color:${fastSelect ? '#111' : '#fff'};">${fastSelect ? "✅ 点图即选:开" : "⚡ 点图即选:关"}</button>
                        <button id="st-lib-sel-all" type="button" class="st-pill-btn">☑️ 全选(${visible.length})</button>
                        <button id="st-lib-del-sel" type="button" class="st-pill-btn" style="background:#e11d48;color:#fff;border:none;">🗑️ 删除选中(${selectedKeys.size})</button>
                    </div>
                    <div style="flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:8px;padding:4px 2px;">
                        ${visible.length === 0 ? `<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:40px;">暂无底图，点右上角导入图片或 ZIP 图包即可！</div>` : visible.map((it, idx) => {
                            const sel = selectedKeys.has(it.dbKey);
                            return `<div class="st-lib-card" data-idx="${idx}" style="background:${sel ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)'};border:${sel ? '2px solid #10b981' : '1px solid rgba(166,227,161,0.3)'};border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:5px;">
                                <div class="st-lib-imgwrap" style="height:105px;background:#07030d;border-radius:7px;overflow:hidden;position:relative;cursor:pointer;">
                                    <img src="${it.src}" style="width:100%;height:100%;object-fit:contain;">
                                    <span style="position:absolute;top:3px;left:3px;background:rgba(0,0,0,0.8);color:#fde047;font-size:9.5px;padding:1px 5px;border-radius:4px;">${sel ? "✅已选" : `Lv.${it.stage}`}</span>
                                </div>
                                <div style="font-size:10.5px;color:#fde047;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(it.dbKey)}</div>
                                <div style="display:grid;grid-template-columns:1.4fr 0.8fr;gap:3px;">
                                    <select class="st-lib-slot" style="background:#111;color:#a6e3a1;border:1px solid rgba(166,227,161,0.4);border-radius:4px;font-size:10px;padding:2px;">
                                        <option value="">--绑定--</option>
                                        ${Object.entries(SLOTS_META).map(([k, m]) => `<option value="${k}" ${it.slot === k ? "selected" : ""}>${m.title}</option>`).join("")}
                                    </select>
                                    <select class="st-lib-stg" style="background:#111;color:#fff;border:1px solid rgba(255,255,255,0.25);border-radius:4px;font-size:10px;padding:2px;">
                                        ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${it.stage === n ? "selected" : ""}>Lv.${n}</option>`).join("")}
                                    </select>
                                </div>
                                <button type="button" class="st-lib-bind" style="background:rgba(16,185,129,0.22);color:#86efac;border:1px solid #10b981;border-radius:5px;padding:3px;font-size:10.5px;font-weight:bold;cursor:pointer;">📌 设为初始底图</button>
                            </div>`;
                        }).join("")}
                    </div>
                </div>`;
            ov.querySelector("#st-lib-close").onclick = () => { ov.remove(); renderBody(); };
            ov.querySelector("#st-lib-flt").onchange = (e) => { filterSlot = e.target.value; renderLib(); };
            ov.querySelector("#st-lib-kw").onchange = (e) => { searchKw = e.target.value.trim(); renderLib(); };
            ov.querySelector("#st-lib-fast").onclick = () => { fastSelect = !fastSelect; renderLib(); };
            ov.querySelector("#st-lib-sel-all").onclick = () => { if (selectedKeys.size === visible.length) selectedKeys.clear(); else visible.forEach(v => selectedKeys.add(v.dbKey)); renderLib(); };
            ov.querySelector("#st-lib-del-sel").onclick = async () => {
                if (!selectedKeys.size || !confirm(`确定删除选中的 ${selectedKeys.size} 张底图吗？`)) return;
                const st = db.transaction(IDB_STORE, "readwrite").objectStore(IDB_STORE);
                items.forEach(it => { if (selectedKeys.has(it.dbKey)) { st.delete(it.rawKey); st.delete(it.dbKey); importedImgCache.delete(it.dbKey); dbKeyIndexSet.delete(it.dbKey); it._del = true; } });
                selectedKeys.clear(); renderLib();
            };
            const impBtn = ov.querySelector("#st-lib-imp-btn"), impFile = ov.querySelector("#st-lib-imp-file");
            impBtn.onclick = () => impFile.click();
            impFile.onchange = async (e) => { impBtn.textContent = "⏳导入中..."; const cnt = await importFilesOrZipToLocalLibrary(e.target.files); showToast(`✅ 导入 ${cnt} 张底图！`, "success"); ov.remove(); openLocalImageLibraryModal(); };
            ov.querySelectorAll(".st-lib-card").forEach(card => {
                const it = visible[Number(card.getAttribute("data-idx"))];
                card.querySelector(".st-lib-imgwrap").onclick = () => { if (fastSelect) { selectedKeys.has(it.dbKey) ? selectedKeys.delete(it.dbKey) : selectedKeys.add(it.dbKey); renderLib(); } else openFullscreenLightbox(it.src); };
                card.querySelector(".st-lib-bind").onclick = async () => {
                    const tSlot = card.querySelector(".st-lib-slot").value, tStg = Number(card.querySelector(".st-lib-stg").value) || 1;
                    if (!tSlot) { showToast("⚠️ 请先选择绑定按钮！", "warn"); return; }
                    const newK = normalizeImgKey(`${tSlot}_${tStg}`), st = db.transaction(IDB_STORE, "readwrite").objectStore(IDB_STORE);
                    if (it.dbKey !== newK) { st.delete(it.rawKey); st.delete(it.dbKey); importedImgCache.delete(it.dbKey); dbKeyIndexSet.delete(it.dbKey); }
                    st.put(it.src, newK); setLruImg(newK, it.src); it.rawKey = newK; it.dbKey = newK; it.slot = tSlot; it.stage = tStg;
                    renderLib(); showToast(`✅ 已设为【${SLOTS_META[tSlot].title} · Lv.${tStg}】初始底图！`, "success");
                };
            });
        };
        renderLib();
    }

    // =========================================================================
    // ⚙️ 全局设置与状态变量
    // =========================================================================
    let userSettings = {
        enabled: true, hideRawBlock: true, theme: "魅魔粉", difficultyMode: "normal",
        collapsedCfgSections: {}, showHolos: true, compactCards: false, wideGridCards: false,
        injectPrompt: true, poolRandomEnabled: true, width: 530, height: 710,
        apiUrl: "", apiKey: "", apiModel: "", autoCallApiOnNewMsg: false,
        zhjBackendMode: "comfy_tag", reusableImgPool: [], installedPatches: [], pinnedItems: {}, clothDurability: 100
    };

    function loadSettings() {
        try {
            const s = JSON.parse(localStorage.getItem(EXT_ID + "_v49_cfg") || localStorage.getItem(EXT_ID + "_v48_cfg") || localStorage.getItem(EXT_ID + "_v45_cfg") || "{}");
            userSettings = { ...userSettings, ...s };
            if (!THEMES[userSettings.theme]) userSettings.theme = "魅魔粉";
            if (!DIFFICULTY_PRESETS[userSettings.difficultyMode]) userSettings.difficultyMode = "normal";
            userSettings.collapsedCfgSections = userSettings.collapsedCfgSections || {};
            userSettings.reusableImgPool = Array.isArray(userSettings.reusableImgPool) ? userSettings.reusableImgPool : [];
            userSettings.installedPatches = Array.isArray(userSettings.installedPatches) ? userSettings.installedPatches : [];
            if (typeof userSettings.btnX !== "number") userSettings.btnX = Math.max(12, window.innerWidth - 68);
            if (typeof userSettings.btnY !== "number") userSettings.btnY = Math.max(80, Math.round(window.innerHeight * 0.22));
            if (typeof userSettings.panelX !== "number") userSettings.panelX = Math.max(8, Math.round((window.innerWidth - Math.min(window.innerWidth - 16, 530)) / 2));
            if (typeof userSettings.panelY !== "number") userSettings.panelY = 40;
        } catch (e) {}
    }
    async function syncPoolMetaToIDB() {
        try { const db = await openImageDB(); db.transaction(IDB_META_STORE, "readwrite").objectStore(IDB_META_STORE).put(JSON.parse(JSON.stringify(userSettings.reusableImgPool || [])), "master_pool_meta_v2"); } catch (e) {}
    }
    function saveSettings() {
        syncPoolMetaToIDB().catch(() => {});
        try {
            const slim = { ...userSettings, reusableImgPool: (userSettings.reusableImgPool || []).map(p => ({ ...p, dbKey: String(p?.dbKey || "").startsWith("data:") ? "" : p?.dbKey })) };
            localStorage.setItem(EXT_ID + "_v49_cfg", JSON.stringify(slim));
        } catch (e) {}
    }

    function getInitialVars() {
        return {
            角色: { 手动锁定真名: "", 当前认知名字: "", 手动锁定种族: "人类", 锁定外貌锚点: "", AI补全外貌中文: "", AI补全外貌英文Tag: "", AI补全种族英文Tag: "", 外貌视觉DNA: "", 外貌中文摘要: "", 体力: 100 },
            档案: { 概貌描述: "", 性欲值: 0, 恶堕值: 0, 快感值: 0, 实时心声: "" },
            外在: { 脸: "", 上身: "", 下身: "", 脚: "", 当前姿势: "", 下腹淫纹: "无", 体表涂鸦: "无" },
            内在: { 嘴实况: "", 胸实况: "", 穴实况: "", 子宫实况: "", 屁眼实况: "", 穴内道具: "无", 后庭道具: "无", 生理周期: "正常生理期", 受孕概率: 0 },
            储精: { 口内毫升: 0, 胸部蓄乳毫升: 0, 小穴毫升: 0, 子宫毫升: 0, 屁眼毫升: 0 },
            排泄: { 膀胱毫升: 30, 肠道克数: 25, 本轮失禁状态: "" },
            计数: { 口: 0, 吞精: 0, 乳: 0, 喷乳: 0, 小穴: 0, 内射: 0, 屁眼: 0, 高潮: 0, 潮吹失禁: 0, 自慰: 0, 露出: 0 },
            _manualLustBoostFloor: -1,
            手动总账基准楼层: -1, 手动总账基准快照: null,
            手动储精基准楼层: -1, 手动储精基准快照: null,
            手动排泄基准楼层: -1, 手动排泄基准快照: null,
            上帝强制锁定: {}, 按钮详情: {}, 专属相册: [], 待同步场外变动: []
        };
    }

    function normalizeVars(v) {
        const init = getInitialVars();
        if (!v || typeof v !== "object") return init;
        v.角色 = { ...init.角色, ...(v.角色 || {}) };
        if (!v.角色.手动锁定种族) v.角色.手动锁定种族 = "人类";
        v.档案 = { ...init.档案, ...(v.档案 || {}) };
        v.外在 = { ...init.外在, ...(v.外在 || {}) };
        v.内在 = { ...init.内在, ...(v.内在 || {}) };
        v.储精 = { ...init.储精, ...(v.储精 || {}) };
        v.排泄 = { ...init.排泄, ...(v.排泄 || {}) };
        v.计数 = { ...init.计数, ...(v.计数 || {}) };
        v.上帝强制锁定 = v.上帝强制锁定 || {};
        v.按钮详情 = v.按钮详情 || {};
        v.专属相册 = Array.isArray(v.专属相册) ? v.专属相册 : [];
        v.待同步场外变动 = Array.isArray(v.待同步场外变动) ? v.待同步场外变动 : [];
        return v;
    }

    let curVars = getInitialVars(), latestStatus = null, activeCat = "档案", viewingHistoryFloor = null;
    let isPanelOpen = false, isSettingsOpen = false, outerPlayMode = false, xrayPlayMode = false;
    let isGeneratingImageBusy = false, isBatchGeneratingAll = false, lastImageGenFinishTime = 0;
    let sessionRandomSeed = Math.floor(Math.random() * 100000);
    const partRandomOffsetMap = {}, capturedZhjSrcSet = new Set(), undoStack = [];

    function pushUndo() {
        try { const s = JSON.stringify(curVars); if (!undoStack.length || undoStack[undoStack.length - 1] !== s) { undoStack.push(s); if (undoStack.length > 8) undoStack.shift(); } } catch (e) {}
    }
    function performUndo() {
        if (!undoStack.length) { showToast("⚠️ 没有可撤回的操作", "warn"); return; }
        curVars = normalizeVars(JSON.parse(undoStack.pop())); saveChatCache(curVars); renderBody(); showToast("↩️ 已撤回上一步修改！", "success");
    }

    const customTopWidgets = [], customDirectorButtons = [], customPromptRules = [];
    window.ST_PatchAPI = {
        version: "4.9", getVars: () => curVars, getSettings: () => userSettings,
        save: () => { pushUndo(); saveSettings(); saveChatCache(curVars); renderBody(); },
        toast: showToast, queueStorySync: (d) => queueChangeForNextTurn(d),
        addTopWidget: (id, fn) => { const i = customTopWidgets.findIndex(w => w.id === id); if (i >= 0) customTopWidgets[i].renderFn = fn; else customTopWidgets.push({ id, renderFn: fn }); },
        addDirectorButton: (lbl, fn) => customDirectorButtons.push({ label: lbl, onClickFn: fn }),
        addPromptRule: (fn) => customPromptRules.push(fn)
    };
    function executeStoredPatches() {
        customTopWidgets.length = 0; customDirectorButtons.length = 0; customPromptRules.length = 0;
        (userSettings.installedPatches || []).forEach((p, idx) => {
            if (p && !p.disabled && p.code) { try { (new Function("API", p.code))(window.ST_PatchAPI); } catch (e) { console.error(`[补丁#${idx + 1}]`, e); } }
        });
    }

    function showToast(msg, type = "info", duration = 2600) {
        if (!userSettings.enabled) return;
        let box = document.getElementById("st-v49-toast");
        if (!box) {
            box = document.createElement("div"); box.id = "st-v49-toast";
            box.style.cssText = "position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:8px 18px;border-radius:99px;font-size:12.5px;font-weight:bold;color:#fff;box-shadow:0 8px 25px rgba(0,0,0,0.8);pointer-events:none;display:none;backdrop-filter:blur(8px);max-width:90vw;text-align:center;";
            document.body.appendChild(box);
        }
        const cols = { success: "linear-gradient(135deg,#16a34a,#15803d)", info: "linear-gradient(135deg,#ec4899,#9333ea)", warn: "linear-gradient(135deg,#d97706,#b45309)", error: "linear-gradient(135deg,#dc2626,#991b1b)" };
        box.style.background = cols[type] || cols.info; box.style.border = "1px solid rgba(255,255,255,0.4)";
        box.textContent = msg; box.style.display = "block";
        clearTimeout(box._t); box._t = setTimeout(() => { box.style.display = "none"; }, duration);
    }

    function getChatStoreKey() {
        const ctx = safeCtx();
        const cid = safeStr(ctx?.chatId || ctx?.chat_metadata?.chat_id_hash || "default_chat").trim();
        const chId = safeStr(ctx?.groupId || ctx?.characterId || ctx?.name2 || "global").trim();
        return `${EXT_ID}_v49_core_${chId}_${cid}`;
    }
    function saveChatCache(v) {
        if (viewingHistoryFloor !== null) return;
        try { localStorage.setItem(getChatStoreKey(), JSON.stringify({ floorLen: safeCtx()?.chat?.length || 0, clothDurability: userSettings.clothDurability, vars: v })); } catch (e) {}
    }
    function loadChatCache() {
        try {
            const k = getChatStoreKey();
            const raw = localStorage.getItem(k) || localStorage.getItem(k.replace("_v49_", "_v48_")) || localStorage.getItem(k.replace("_v49_", "_v45_"));
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }
    function queueChangeForNextTurn(desc) {
        if (!desc) return;
        curVars.待同步场外变动 = Array.isArray(curVars.待同步场外变动) ? curVars.待同步场外变动 : [];
        if (!curVars.待同步场外变动.includes(desc)) {
            curVars.待同步场外变动.push(desc);
            if (curVars.待同步场外变动.length > 12) curVars.待同步场外变动.shift();
        }
        saveChatCache(curVars);
    }
    function detectProtagonistName(v) {
        if (v?.角色?.手动锁定真名) return v.角色.手动锁定真名;
        const ctx = safeCtx(), charName = safeStr(ctx?.name2).trim(), userName = safeStr(ctx?.name1).trim();
        const isDm = /系统|旁白|主持人|DM|模拟器|游戏|世界|剧场|状态栏|RPG|剧本|催眠|恶堕/i.test(charName);
        if (v?.角色?.当前认知名字 && v.角色.当前认知名字 !== "主角") return v.角色.当前认知名字;
        return (!isDm && charName) ? charName : (userName || "主角");
    }

    // =========================================================================
    // 📖 正文实时代谢（★ 性欲/屎尿/储精随正文实时双向跳动 + 缓慢蓄积 + 满溢后由正文失禁喷出再清零！）
    // =========================================================================
    function scanChatAndComputeVars(chatArr, baseVars, maxFloorIdx = null, cachedLustInfo = null) {
        const v = normalizeVars(baseVars);
        const curFloorLen = chatArr?.length || 0;
        const limit = (maxFloorIdx !== null && maxFloorIdx >= 0) ? Math.min(curFloorLen, maxFloorIdx + 1) : curFloorLen;
        const slicedChat = (chatArr || []).slice(0, limit);
        const recentFloors = slicedChat.slice(-3);

        const ledgerBaseF = (viewingHistoryFloor === null && typeof v.手动总账基准楼层 === "number" && v.手动总账基准楼层 <= limit) ? v.手动总账基准楼层 : -1;
        const semenBaseF  = (viewingHistoryFloor === null && typeof v.手动储精基准楼层 === "number" && v.手动储精基准楼层 <= limit) ? v.手动储精基准楼层 : -1;
        const excrBaseF   = (viewingHistoryFloor === null && typeof v.手动排泄基准楼层 === "number" && v.手动排泄基准楼层 <= limit) ? v.手动排泄基准楼层 : -1;

        let runningLust = 0, runningPleas = 0, runningBladder = 30, runningBowel = 25, lastTurnIncontinence = "";

        slicedChat.forEach((m, idx) => {
            if (idx === ledgerBaseF && v.手动总账基准快照) v.计数 = JSON.parse(JSON.stringify(v.手动总账基准快照));
            if (idx === semenBaseF && v.手动储精基准快照)  v.储精 = JSON.parse(JSON.stringify(v.手动储精基准快照));
            if (idx === excrBaseF && v.手动排泄基准快照) {
                runningBladder = safeNum(v.手动排泄基准快照.膀胱毫升, 0);
                runningBowel   = safeNum(v.手动排泄基准快照.肠道克数, 0);
            }
            if (cachedLustInfo && cachedLustInfo.floor === idx) {
                runningLust = Math.max(runningLust, cachedLustInfo.lust);
                runningPleas = Math.max(runningPleas, cachedLustInfo.pleas);
            }

            const txt = safeStr(m?.mes);
            if (!txt) return;

            let explicitLustSet = false, explicitBladderSet = false, explicitBowelSet = false;
            const uvMatch = txt.match(/<UpdateVariable>([\s\S]*?)<\/UpdateVariable>/i);
            if (uvMatch) {
                const block = uvMatch[1];
                const reg = /_\.(set|add)\(\s*['"`]([^'"`]+)['"`]\s*,\s*(?:['"`]([^'"`]*)['"`]|(-?\d+(?:\.\d+)?))\s*\)/gi;
                let cmd;
                while ((cmd = reg.exec(block)) !== null) {
                    const op = cmd[1].toLowerCase(), path = cmd[2], strV = cmd[3], numV = cmd[4] !== undefined ? Number(cmd[4]) : undefined;
                    const val = numV !== undefined ? numV : strV;
                    const applyNum = (cur, delta) => op === "add" ? cur + delta : delta;
                    if (/体力/.test(path) && typeof val === "number") v.角色.体力 = Math.max(0, Math.min(100, applyNum(v.角色.体力, val)));
                    else if (/性欲/.test(path) && typeof val === "number") { runningLust = Math.max(0, Math.min(100, applyNum(runningLust, val))); explicitLustSet = true; }
                    else if (/快感/.test(path) && typeof val === "number") { runningPleas = Math.max(0, Math.min(100, applyNum(runningPleas, val))); }
                    else if (idx >= excrBaseF && /膀胱|尿量|尿意/.test(path) && typeof val === "number") { runningBladder = Math.max(0, Math.min(BLADDER_MAX_ML, applyNum(runningBladder, val))); explicitBladderSet = true; }
                    else if (idx >= excrBaseF && /肠道|便意|大便|直肠含量/.test(path) && typeof val === "number") { runningBowel = Math.max(0, Math.min(BOWEL_MAX_G, applyNum(runningBowel, val))); explicitBowelSet = true; }
                    else if (idx >= semenBaseF && /子宫毫升/.test(path) && typeof val === "number") v.储精.子宫毫升 = Math.max(0, applyNum(v.储精.子宫毫升, val));
                    else if (idx >= semenBaseF && /小穴毫升/.test(path) && typeof val === "number") v.储精.小穴毫升 = Math.max(0, applyNum(v.储精.小穴毫升, val));
                    else if (idx >= semenBaseF && /口内毫升/.test(path) && typeof val === "number") v.储精.口内毫升 = Math.max(0, applyNum(v.储精.口内毫升, val));
                    else if (idx >= semenBaseF && /屁眼毫升/.test(path) && typeof val === "number") v.储精.屁眼毫升 = Math.max(0, applyNum(v.储精.屁眼毫升, val));
                    else if (/心声|独白/.test(path) && typeof val === "string") v.档案.实时心声 = val;
                    else if (/概貌|处境/.test(path) && typeof val === "string") v.档案.概貌描述 = val;
                    else if (/姿势/.test(path) && typeof val === "string") v.外在.当前姿势 = val;
                    else if (/脸/.test(path) && typeof val === "string") v.外在.脸 = val;
                    else if (/上身|上衣/.test(path) && typeof val === "string") v.外在.上身 = val;
                    else if (/下身|下装/.test(path) && typeof val === "string") v.外在.下身 = val;
                    else if (/脚|足/.test(path) && typeof val === "string") v.外在.脚 = val;
                    else if (/淫纹/.test(path) && typeof val === "string") v.外在.下腹淫纹 = val;
                    else if (/道具/.test(path) && typeof val === "string") {
                        if (/肛塞|拉珠|灌肠|后庭/.test(val)) v.内在.后庭道具 = val; else v.内在.穴内道具 = val;
                    }
                }
            }

            if (idx === 0 && !uvMatch) return;
            const clean = txt
                .replace(/<think[\s\S]*?<\/think>|<think_nya>[\s\S]*?<\/think_nya>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "")
                .replace(/[“"「『][^”"」』\n]{0,120}[”"」』]/g, "")
                .replace(/(?:没有|并未|未曾|不要|拒绝|幻想|梦到|差点)[^。！？；\n]{0,25}/g, "");

            let hasEroticStimulus = false;

            if (idx >= ledgerBaseF) {
                if (/(?:肉棒|阳具|龟头|阴茎|触手).{0,14}(?:插入|捅入|贯穿|抽插|顶入).{0,14}(?:小穴|双穴|蜜穴|花穴|甬道|阴道)/.test(clean)) { v.计数.小穴++; hasEroticStimulus = true; }
                if (/(?:内射|射入|灌入|泵入|射进).{0,14}(?:子宫|宫腔|小穴深处|花心)/.test(clean)) {
                    v.计数.内射++; hasEroticStimulus = true;
                    if (!uvMatch && idx >= semenBaseF) { v.储精.子宫毫升 += 18; v.储精.小穴毫升 += 8; }
                }
                if (/(?:肉棒|阳具|龟头).{0,12}(?:塞入|捅入|深喉|口交).{0,12}(?:小嘴|口腔|咽喉|唇瓣)/.test(clean)) { v.计数.口++; hasEroticStimulus = true; }
                if (/(?:吞下|咽下|吞精|射进嘴|喝下).{0,14}(?:精液|白浊|浓精)/.test(clean)) {
                    v.计数.吞精++; hasEroticStimulus = true;
                    if (!uvMatch && idx >= semenBaseF) v.储精.口内毫升 += 12;
                }
                if (/(?:肉棒|阳具|假阳具|触手).{0,12}(?:插入|捅入|贯穿|抽插).{0,12}(?:屁眼|后庭|菊穴|肛门)/.test(clean)) { v.计数.屁眼++; hasEroticStimulus = true; }
                if (/乳交|(?:双乳|乳房|奶子).{0,10}夹住.{0,10}(?:肉棒|阳具)/.test(clean)) { v.计数.乳++; hasEroticStimulus = true; }
                if (/(?:喷乳|泌乳|射出乳汁|奶水喷涌)/.test(clean)) { v.计数.喷乳++; hasEroticStimulus = true; }
                if (/(?:绝顶高潮|攀上高潮|高潮泄身|痉挛着高潮)/.test(clean)) { v.计数.高潮++; hasEroticStimulus = true; }
                if (/(?:潮吹|喷潮|失禁漏尿|小便失禁|尿失禁|排泄失禁|后庭失禁|失禁喷涌)/.test(clean)) { v.计数.潮吹失禁++; }
                if (/(?:自慰|自己抠弄|手指探入自己)/.test(clean)) { v.计数.自慰++; hasEroticStimulus = true; }
                if (/(?:当众赤裸|公开露出|在众人面前敞开)/.test(clean)) { v.计数.露出++; hasEroticStimulus = true; }
            }

            if (/(?:爱抚|揉捏|舔舐|亲吻|挑逗|发烫|情欲|淫水|爱液|春水|跳蛋.*震|媚药|春药)/.test(clean)) hasEroticStimulus = true;

            // 临时性欲随正文自然升降与无刺激自动衰减
            const hasActiveToyOrTat = (v.内在.穴内道具 && v.内在.穴内道具 !== "无") || (v.外在.下腹淫纹 && v.外在.下腹淫纹 !== "无");
            if (!explicitLustSet) {
                if (/(?:媚药|春药|催情药)/.test(clean)) { runningLust = Math.min(100, runningLust + 35); runningPleas = Math.min(100, runningPleas + 20); }
                else if (hasEroticStimulus) { runningLust = Math.min(100, runningLust + 14); runningPleas = Math.min(100, runningPleas + 16); }
                else if (!m?.is_user) {
                    runningLust = Math.max(hasActiveToyOrTat ? 18 : 0, runningLust - (hasActiveToyOrTat ? 6 : 15));
                    runningPleas = Math.max(0, runningPleas - 22);
                }
            } else if (!hasEroticStimulus && !hasActiveToyOrTat && !m?.is_user && runningLust > 12) {
                // 若正文中已无任何情色刺激，但主AI惯性照抄了上一轮的高性欲，自动施加冷却回落！
                runningLust = Math.max(0, runningLust - 12);
            }

            // ★ 屎尿随正文实时变化 & 温和缓慢蓄积（满溢后必须在正文中真正发生失禁喷出或如厕才清零！）
            if (idx >= excrBaseF && !m?.is_user) {
                lastTurnIncontinence = "";
                if (!explicitBladderSet) {
                    runningBladder = Math.min(BLADDER_MAX_ML, runningBladder + 8); // 每回合仅缓慢代谢 +8ml (1.6%)
                    if (/(?:喝了|灌下|饮下|喝水|果汁|茶水|红酒|牛奶)/.test(clean)) runningBladder = Math.min(BLADDER_MAX_ML, runningBladder + 35);
                    if (/(?:利尿剂)/.test(clean)) runningBladder = Math.min(BLADDER_MAX_ML, runningBladder + 180);
                }
                if (!explicitBowelSet) {
                    runningBowel = Math.min(BOWEL_MAX_G, runningBowel + 5); // 每回合仅缓慢代谢 +5g (1.2%)
                    if (/(?:吃饱|进食|晚餐|午餐|早餐|吃下)/.test(clean)) runningBowel = Math.min(BOWEL_MAX_G, runningBowel + 28);
                    if (/(?:灌肠|注入肠|灌入直肠|泻药)/.test(clean)) runningBowel = Math.min(BOWEL_MAX_G, runningBowel + 180);
                }

                // 只有正文中明确写出了【失禁喷出】或【正常上厕所排泄】，才清零含量！
                if (/(?:失禁漏尿|小便失禁|尿失禁|尿液失控|尿了?出来|黄尿喷涌|骚尿喷涌|尿湿了)/.test(clean)) {
                    runningBladder = 0;
                    lastTurnIncontinence = "小便失禁";
                }
                if (/(?:肠道失禁|后庭失禁|大便失禁|排泄失控|排泄物喷涌|灌肠液喷涌|秽物失控)/.test(clean)) {
                    runningBowel = 0;
                    lastTurnIncontinence = "肠道失禁";
                }
                if (/(?:去洗手间|上了?厕所|坐在马桶|排空了?膀胱|排尿完毕|如厕排泄)/.test(clean)) {
                    runningBladder = 0;
                    if (/(?:排便|排空|大解|如厕)/.test(clean)) runningBowel = 0;
                }
            }

            if (idx === slicedChat.length - 1 && viewingHistoryFloor === null) {
                if (/(?:剥光|脱光|全裸|一丝不挂|全身赤裸)/.test(clean)) userSettings.clothDurability = 0;
                else if (/(?:撕裂|撕碎|扯破|扯烂|崩飞).{0,10}(?:衣|裙|丝袜|内裤|胸罩)/.test(clean)) userSettings.clothDurability = Math.max(10, safeNum(userSettings.clothDurability, 100) - 25);
                else if (/(?:换上了?干净|穿上了?整洁|整理好衣衫)/.test(clean)) userSettings.clothDurability = 100;
            }
            if (idx >= semenBaseF && /(?:温水|花洒|水流).{0,14}(?:冲洗|洗净).{0,14}(?:残精|白浊|身体|私处)/.test(clean)) {
                v.储精.小穴毫升 = Math.round(v.储精.小穴毫升 * 0.2);
                v.储精.子宫毫升 = Math.round(v.储精.子宫毫升 * 0.4);
                v.储精.口内毫升 = 0;
                runningLust = Math.max(0, runningLust - 25);
            }
            if (/(?:一觉睡到|次日清晨|第二天早上|沉沉睡去)/.test(clean)) {
                v.角色.体力 = Math.min(100, v.角色.体力 + 55);
                runningLust = 0; runningPleas = 0;
                if (idx >= excrBaseF && !explicitBladderSet) runningBladder = Math.min(BLADDER_MAX_ML, runningBladder + 45);
            }

            if (/(?:消散|隐去|抹去).{0,8}淫纹/.test(clean)) v.外在.下腹淫纹 = "无";
            else if (/(?:小腹|下腹|肚脐|肚皮).{0,14}(?:浮现|烙印|亮起|盛开).{0,10}淫纹/.test(clean)) v.外在.下腹淫纹 = "发光催情淫纹";

            if (/(?:拔出|取出|滑出|摘掉).{0,12}(?:跳蛋|假阳具|震动棒|扩阴器|窥阴器)/.test(clean)) v.内在.穴内道具 = "无";
            if (/(?:拔出|取出|滑出|排出了).{0,12}(?:肛塞|拉珠|灌肠)/.test(clean)) v.内在.后庭道具 = "无";
            const vToy = clean.match(/(?:塞入|塞进|埋入|插着|塞着|撑开).{0,10}((?:高频|无线|粉红|粗大|金属)?(?:跳蛋|假阳具|震动棒|按摩棒|扩阴器|窥阴器))/);
            if (vToy) v.内在.穴内道具 = vToy[1];
            const aToy = clean.match(/(?:塞入|塞进|顶入|插着|塞着).{0,10}((?:金属|宝石|震动|尾巴)?(?:肛塞|拉珠|灌肠管|灌肠器))/);
            if (aToy) v.内在.后庭道具 = aToy[1];
        });

        if (ledgerBaseF === limit && v.手动总账基准快照) v.计数 = JSON.parse(JSON.stringify(v.手动总账基准快照));
        if (semenBaseF === limit && v.手动储精基准快照)  v.储精 = JSON.parse(JSON.stringify(v.手动储精基准快照));
        if (excrBaseF === limit && v.手动排泄基准快照) {
            runningBladder = safeNum(v.手动排泄基准快照.膀胱毫升, 0);
            runningBowel   = safeNum(v.手动排泄基准快照.肠道克数, 0);
        }
        if (cachedLustInfo && cachedLustInfo.floor === limit) {
            runningLust = cachedLustInfo.lust;
            runningPleas = cachedLustInfo.pleas;
            v._manualLustBoostFloor = limit;
        }

        v.档案.性欲值 = typeof v.上帝强制锁定?.["档案_性欲"] === "number" ? v.上帝强制锁定["档案_性欲"] : runningLust;
        v.档案.快感值 = runningPleas;
        v.排泄.膀胱毫升 = runningBladder;
        v.排泄.肠道克数 = runningBowel;
        v.排泄.本轮失禁状态 = lastTurnIncontinence;

        const latest1Txt = safeStr(slicedChat[slicedChat.length - 1]?.mes || "").replace(/<think[\s\S]*?<\/think>|<think_nya>[\s\S]*?<\/think_nya>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "");
        const recent3Txt = recentFloors.map(m => safeStr(m?.mes).replace(/<think[\s\S]*?<\/think>|<think_nya>[\s\S]*?<\/think_nya>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "")).join("\n");

        const pickFresh = (rx, pool) => {
            const sents = pool.split(/[。！？；\n\r]+/).map(s => s.replace(/^\s*[\*\-•]+/, "").trim()).filter(s => s.length >= 4 && s.length <= 135);
            for (let i = sents.length - 1; i >= 0; i--) if (rx.test(sents[i])) return sents[i];
            return "";
        };

        const thoughtM = latest1Txt.match(/\*([^*\n]{4,120})\*/g) || recent3Txt.match(/\*([^*\n]{4,120})\*/g);
        if (thoughtM?.length) v.档案.实时心声 = thoughtM[thoughtM.length - 1].replace(/\*/g, "").trim();

        const liveFace  = pickFresh(/(?:脸颊|神色|眼神|眼眸|发丝|长发|短发|马尾|刘海|红晕|潮红|耳根|眼镜|发饰|头纱|锁骨|脖颈|项圈)/, recent3Txt);
        const liveUpper = pickFresh(/(?:身穿|穿着|换上|脱下|敞开|掀起)[^，。]{0,12}(?:衣|衫|服|袍|胸罩|文胸|睡裙)|(?:衬衫|水手服|校服|卫衣|毛衣|连衣裙|汉服|旗袍|修女服|女仆装|胸罩|内衣|赤裸上身|淫纹|小腹)/, recent3Txt);
        const liveLower = pickFresh(/(?:百褶裙|短裙|长裙|包臀裙|短裤|热裤|牛仔裤|裙摆|内裤|底裤|胖次|丁字裤|白丝|黑丝|肉丝|丝袜|双腿|大腿|臀|蛇尾|触手)/, recent3Txt);
        const liveFoot  = pickFresh(/(?:高跟鞋|皮鞋|马丁靴|运动鞋|凉鞋|赤足|赤脚|裸足|玉足|脚趾|足弓|脚踝|尾尖)/, recent3Txt);
        const livePose  = pickFresh(/(?:跪坐|跪趴|仰躺|平躺|躺在|坐在|站在|蹲在|骑在|跨坐|蜷缩|四肢着地|M字|靠在|走去)/, latest1Txt) || pickFresh(/(?:跪坐|跪趴|仰躺|躺在|坐在|站在|蹲在)/, recent3Txt);

        if (liveFace)  v.外在.脸 = liveFace.slice(0, 56);
        if (liveUpper) v.外在.上身 = liveUpper.slice(0, 56);
        if (liveLower) v.外在.下身 = liveLower.slice(0, 56);
        if (liveFoot)  v.外在.脚 = liveFoot.slice(0, 56);
        if (livePose)  v.外在.当前姿势 = livePose.slice(0, 56);
        v.档案.概貌描述 = pickFresh(/(?:此刻|正处在|站在|坐在|躺在|身为|身份是|变成了)/, latest1Txt) || v.档案.概貌描述 || `${detectProtagonistName(v)}的身心与外在正随剧情演进。`;

        v.内在.嘴实况   = pickFresh(/(?:双唇|小嘴|嘴角|粉舌|舌尖|口腔|咽喉|深喉|唾液|涎水)/, latest1Txt) || v.内在.嘴实况;
        v.内在.胸实况   = pickFresh(/(?:胸部|双乳|乳房|乳头|乳尖|乳晕|酥胸|奶水|乳汁)/, latest1Txt) || v.内在.胸实况;
        v.内在.穴实况   = pickFresh(/(?:小穴|双穴|阴唇|花唇|蜜穴|阴道|穴口|爱液|淫水|阴蒂|尿道|潮吹|失禁|憋尿|漏尿|跳蛋|假阳具)/, latest1Txt) || v.内在.穴实况;
        v.内在.子宫实况 = pickFresh(/(?:子宫|宫口|宫腔|花心|宫颈|内射|排卵|卵巢|受孕)/, latest1Txt) || v.内在.子宫实况;
        v.内在.屁眼实况 = pickFresh(/(?:后庭|屁眼|菊穴|肛门|直肠|灌肠|便意|肛塞|拉珠)/, latest1Txt) || v.内在.屁眼实况;

        v.档案.恶堕值 = computeAllLedgerCurves(v).corrCurve.val;
        return v;
    }

    // =========================================================================
    // 🧍‍♀️ 【外在全息躯体】 + 🔬 【内在全息 X-Ray】（无排空按钮，100%满溢闪烁报警！）
    // =========================================================================
    function buildOuterHoloScannerHTML(v, curves) {
        const out = v.外在 || {}, arch = v.档案 || {}, role = v.角色 || {};
        const anat = buildAnatomyMatrix(v);
        const dur = safeNum(userSettings.clothDurability, 100), lust = safeNum(arch.性欲值), sta = safeNum(role.体力, 100);
        const hasTat = out.下腹淫纹 && out.下腹淫纹 !== "无";
        const clothCol = dur >= 70 ? "rgba(103,232,249,0.55)" : (dur >= 30 ? "rgba(244,114,182,0.55)" : "rgba(255,42,75,0.28)");

        return `
        <div id="st-outer-holo-hub" style="margin-bottom:10px;background:linear-gradient(160deg,rgba(20,16,42,0.92),rgba(9,6,20,0.96));border:1.5px solid rgba(103,232,249,0.45);border-radius:13px;padding:9px 11px;box-shadow:0 8px 24px rgba(0,0,0,0.6);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;flex-wrap:wrap;gap:4px;">
                <div style="display:flex;align-items:center;gap:6px;">
                    <span style="font-size:12.5px;font-weight:bold;color:#67e8f9;">🧍‍♀️ 外在全息躯体 (${escHtml(anat.speciesLabel)})</span>
                    <button type="button" id="st-outer-mode-toggle" style="background:${outerPlayMode ? 'linear-gradient(135deg,#06b6d4,#ec4899)' : 'rgba(255,255,255,0.1)'};color:${outerPlayMode ? '#fff' : '#fde047'};border:1px solid #fde047;border-radius:99px;padding:1.5px 9px;font-size:10px;font-weight:bold;cursor:pointer;">${outerPlayMode ? "👆 把玩模式:抚摸/撩衣" : "🔍 详情模式(点此切把玩)"}</button>
                </div>
                <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-family:Consolas,monospace;">
                    <span style="color:#fda4af;">🔥 性欲:${lust}%</span>
                    <span style="color:#a7f3d0;">👗 完好:${dur}%</span>
                    <span style="color:#fde047;">⚡ 体力:${sta}%</span>
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;align-items:center;">
                <svg viewBox="0 0 220 165" style="width:100%;max-height:150px;display:block;background:radial-gradient(circle at 50% 45%,rgba(30,58,95,0.5),rgba(8,6,18,0.95));border-radius:10px;border:1px solid rgba(103,232,249,0.3);">
                    <line x1="0" y1="42" x2="220" y2="42" stroke="rgba(103,232,249,0.15)" stroke-dasharray="3,3"/>
                    <line x1="0" y1="92" x2="220" y2="92" stroke="rgba(103,232,249,0.15)" stroke-dasharray="3,3"/>
                    <line x1="0" y1="138" x2="220" y2="138" stroke="rgba(103,232,249,0.15)" stroke-dasharray="3,3"/>
                    <g class="st-outer-hotspot" data-key="外在_脸" style="cursor:pointer;">
                        <circle cx="110" cy="24" r="15" fill="${lust >= 50 ? 'rgba(244,114,182,0.55)' : 'rgba(103,232,249,0.35)'}" stroke="#67e8f9" stroke-width="1.5"/>
                        ${anat.topo.eyes === 4 ? `<circle cx="104" cy="21" r="1.6" fill="#fff"/><circle cx="116" cy="21" r="1.6" fill="#fff"/><circle cx="105" cy="26" r="1.3" fill="#fde047"/><circle cx="115" cy="26" r="1.3" fill="#fde047"/>` : `<circle cx="105" cy="23" r="1.8" fill="#fff"/><circle cx="115" cy="23" r="1.8" fill="#fff"/>`}
                        <rect x="106" y="39" width="8" height="6" fill="rgba(103,232,249,0.4)"/>
                    </g>
                    <g class="st-outer-hotspot" data-key="外在_上身" style="cursor:pointer;">
                        <path d="M84,46 L136,46 L130,90 L90,90 Z" fill="${clothCol}" stroke="#f472b6" stroke-width="1.5"/>
                        <circle cx="101" cy="59" r="7" fill="rgba(244,114,182,0.45)" stroke="#fbcfe8" stroke-width="1"/>
                        <circle cx="119" cy="59" r="7" fill="rgba(244,114,182,0.45)" stroke="#fbcfe8" stroke-width="1"/>
                        ${anat.topo.breasts >= 4 ? `<circle cx="102" cy="72" r="5.5" fill="rgba(244,114,182,0.45)" stroke="#fbcfe8" stroke-width="0.9"/><circle cx="118" cy="72" r="5.5" fill="rgba(244,114,182,0.45)" stroke="#fbcfe8" stroke-width="0.9"/>` : ""}
                        ${hasTat ? `<path d="M104,81 Q110,87 116,81 Q110,76 104,81 Z" fill="#e879f9" stroke="#fff" stroke-width="0.9"/>` : ""}
                    </g>
                    <g class="st-outer-hotspot" data-key="外在_下身" style="cursor:pointer;">
                        ${anat.lowerType === "snaketail" ? `<path d="M90,91 Q110,128 148,136 Q118,148 86,120 Z" fill="rgba(52,211,153,0.45)" stroke="#34d399" stroke-width="1.6"/>`
                        : anat.lowerType === "tentacles" || anat.isNonHumanoid ? `<path d="M90,91 Q75,132 68,145 M102,91 Q98,135 92,148 M118,91 Q124,135 130,148 M130,91 Q146,132 154,145" fill="none" stroke="#c084fc" stroke-width="5" stroke-linecap="round"/>`
                        : `<path d="M88,91 L132,91 L140,112 L80,112 Z" fill="${clothCol}" stroke="#c084fc" stroke-width="1.4"/><rect x="92" y="113" width="13" height="26" rx="5" fill="rgba(255,255,255,0.25)" stroke="#67e8f9" stroke-width="1.2"/><rect x="115" y="113" width="13" height="26" rx="5" fill="rgba(255,255,255,0.25)" stroke="#67e8f9" stroke-width="1.2"/>`}
                    </g>
                    <g class="st-outer-hotspot" data-key="外在_脚" style="cursor:pointer;">
                        <ellipse cx="98" cy="148" rx="9" ry="5" fill="rgba(253,224,71,0.38)" stroke="#fde047" stroke-width="1.3"/>
                        <ellipse cx="122" cy="148" rx="9" ry="5" fill="rgba(253,224,71,0.38)" stroke="#fde047" stroke-width="1.3"/>
                    </g>
                    <text x="8" y="19" fill="#67e8f9" font-size="8.8" font-weight="bold">👑 脸 Lv.${curves.faceCurve.stageNum}</text>
                    <text x="8" y="68" fill="#f472b6" font-size="8.8">👚 上身 Lv.${curves.upperCurve.stageNum}</text>
                    <text x="8" y="116" fill="#c084fc" font-size="8.8">🍑 下身 Lv.${curves.lowerCurve.stageNum}</text>
                    <text x="8" y="152" fill="#fde047" font-size="8.8">👠 脚 Lv.${curves.footCurve.stageNum}</text>
                </svg>
                <div style="display:flex;flex-direction:column;gap:5px;font-size:11px;">
                    <div class="st-outer-hotspot" data-key="外在_脸" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #67e8f9;padding:5px 7px;border-radius:6px;display:flex;justify-content:space-between;"><span>👑 脸 Lv.${curves.faceCurve.stageNum}</span><b style="color:#67e8f9;">${curves.faceCurve.val}%</b></div>
                    <div class="st-outer-hotspot" data-key="外在_上身" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #f472b6;padding:5px 7px;border-radius:6px;display:flex;justify-content:space-between;"><span>👚 上身 Lv.${curves.upperCurve.stageNum}</span><b style="color:#fbcfe8;">${curves.upperCurve.val}%</b></div>
                    <div class="st-outer-hotspot" data-key="外在_下身" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #c084fc;padding:5px 7px;border-radius:6px;display:flex;justify-content:space-between;"><span>🍑 下身 Lv.${curves.lowerCurve.stageNum}</span><b style="color:#d8b4fe;">${curves.lowerCurve.val}%</b></div>
                    <div class="st-outer-hotspot" data-key="外在_脚" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #fde047;padding:5px 7px;border-radius:6px;display:flex;justify-content:space-between;"><span>👠 脚 Lv.${curves.footCurve.stageNum}</span><b style="color:#fde047;">${curves.footCurve.val}%</b></div>
                </div>
            </div>
        </div>`;
    }

    function buildInnerXRayHTML(v, curves) {
        const sp = v.储精 || {}, exc = v.排泄 || {}, inn = v.内在 || {}, arch = v.档案 || {};
        const anat = buildAnatomyMatrix(v);
        const wombMl = safeNum(sp.子宫毫升), vagMl = safeNum(sp.小穴毫升), analMl = safeNum(sp.屁眼毫升), mouthMl = safeNum(sp.口内毫升);
        const totalMl = wombMl + vagMl + analMl + mouthMl;
        const peeMl = Math.max(0, Math.min(BLADDER_MAX_ML, safeNum(exc.膀胱毫升)));
        const pooG  = Math.max(0, Math.min(BOWEL_MAX_G, safeNum(exc.肠道克数)));
        const peePct = Math.round((peeMl / BLADDER_MAX_ML) * 100);
        const pooPct = Math.round((pooG / BOWEL_MAX_G) * 100);

        const lust = safeNum(arch.性欲值);
        const bpm = Math.min(195, Math.round(72 + lust * 0.55 + safeNum(arch.快感值) * 0.5 + (peePct >= 90 || pooPct >= 90 ? 22 : 0)));
        const temp = (36.5 + lust * 0.016).toFixed(1);

        const cervixDrop = Math.round((curves.wombCurve.val / 100) * 16);
        const cervixGap = Math.round(2 + (curves.wombCurve.val / 100) * 12);
        const wombRatio = Math.min(1, wombMl / 120), peeRatio = peeMl / BLADDER_MAX_ML, pooRatio = pooG / BOWEL_MAX_G;
        const rx = Math.round(22 + curves.wombCurve.val * 0.13 + wombRatio * 11), ry = Math.round(17 + curves.wombCurve.val * 0.09 + wombRatio * 9);
        const vagW = Math.round(7 + curves.vagCurve.val * 0.2), analW = Math.round(6 + curves.analCurve.val * 0.16);
        const bladderR = Math.round(11 + peeRatio * 10);
        const hasVagToy = inn.穴内道具 && inn.穴内道具 !== "无", hasAnalToy = inn.后庭道具 && inn.后庭道具 !== "无";
        const isMultiVag = anat.topo.pussies >= 2;

        return `
        <div id="st-top-xray-hub" style="margin-bottom:10px;background:linear-gradient(160deg,rgba(35,8,28,0.92),rgba(10,4,18,0.96));border:1.5px solid rgba(244,114,182,0.45);border-radius:13px;padding:9px 11px;box-shadow:0 8px 24px rgba(0,0,0,0.6);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;flex-wrap:wrap;gap:4px;">
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                    <span style="font-size:12px;font-weight:bold;color:#f9e2af;">🔬 内在全息 X-Ray</span>
                    <button type="button" id="st-xray-mode-toggle" style="background:${xrayPlayMode ? 'linear-gradient(135deg,#ec4899,#8b5cf6)' : 'rgba(255,255,255,0.1)'};color:${xrayPlayMode ? '#fff' : '#fde047'};border:1px solid #fde047;border-radius:99px;padding:1.5px 8px;font-size:10px;font-weight:bold;cursor:pointer;">${xrayPlayMode ? "👆 把玩模式:按压/挤压" : "🔍 详情模式(点此切把玩)"}</button>
                </div>
                <div style="display:flex;align-items:center;gap:7px;font-size:10.5px;font-family:Consolas,monospace;">
                    <span style="color:#fb7185;font-weight:bold;">💓${bpm}</span>
                    <span style="color:#fde047;">🌡️${temp}℃</span>
                    <span style="color:#a5f3fc;">🥛${totalMl}ml</span>
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1.38fr 1fr;gap:8px;align-items:center;">
                <svg viewBox="0 0 256 162" style="width:100%;max-height:152px;display:block;background:radial-gradient(circle at 50% 50%,rgba(95,15,52,0.55),rgba(8,4,15,0.95));border-radius:10px;border:1px solid rgba(243,139,168,0.3);">
                    <defs>
                        <radialGradient id="stWombG49" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fb7185" stop-opacity="0.78"/><stop offset="100%" stop-color="#881337" stop-opacity="0.95"/></radialGradient>
                        <linearGradient id="stCumG49" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/><stop offset="100%" stop-color="#fde68a" stop-opacity="0.84"/></linearGradient>
                        <linearGradient id="stPeeG49" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#eab308" stop-opacity="0.95"/><stop offset="100%" stop-color="#fef08a" stop-opacity="0.85"/></linearGradient>
                        <linearGradient id="stPooG49" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#78350f" stop-opacity="0.95"/><stop offset="100%" stop-color="#b45309" stop-opacity="0.88"/></linearGradient>
                    </defs>
                    <path d="M56,6 Q46,82 60,156 L206,156 Q218,82 208,6 Z" fill="rgba(35,10,30,0.68)" stroke="#f472b6" stroke-width="1.2"/>
                    <g class="st-xray-hotspot" data-key="内在_子宫" style="cursor:pointer;">
                        <path d="M64,44 Q96,32 128,${48 + cervixDrop} Q160,32 192,44" fill="none" stroke="#f472b6" stroke-width="2.3"/>
                        <circle cx="62" cy="45" r="6.5" fill="#fb7185" stroke="#fff" stroke-width="1"/>
                        <circle cx="194" cy="45" r="6.5" fill="#fb7185" stroke="#fff" stroke-width="1"/>
                        <ellipse cx="128" cy="${50 + cervixDrop}" rx="${rx}" ry="${ry}" fill="url(#stWombG49)" stroke="#fda4af" stroke-width="1.5"/>
                        ${wombRatio > 0 ? `<ellipse cx="128" cy="${50 + cervixDrop + ry * (1 - wombRatio) * 0.3}" rx="${Math.max(3, rx * 0.88 * wombRatio)}" ry="${Math.max(3, ry * 0.84 * wombRatio)}" fill="url(#stCumG49)"/>` : ""}
                        <rect x="${128 - cervixGap / 2}" y="${50 + cervixDrop + ry - 3}" width="${cervixGap}" height="9" fill="#be123c" rx="2"/>
                    </g>
                    <g class="st-xray-hotspot" data-key="_膀胱" style="cursor:pointer;">
                        <ellipse cx="85" cy="96" rx="${bladderR}" ry="${Math.round(bladderR * 0.86)}" fill="rgba(69,26,3,0.72)" stroke="${peePct >= 100 ? '#ff003c' : (peePct >= 85 ? '#f97316' : '#facc15')}" stroke-width="${peePct >= 90 ? '2.4' : '1.3'}"/>
                        ${peeRatio > 0.03 ? `<ellipse cx="85" cy="${96 + bladderR * 0.86 * (1 - peeRatio) * 0.4}" rx="${Math.max(2.5, (bladderR - 2) * Math.sqrt(peeRatio))}" ry="${Math.max(2.5, (bladderR * 0.86 - 2) * peeRatio)}" fill="url(#stPeeG49)"/>` : ""}
                        <path d="M85,${96 + Math.round(bladderR * 0.86)} Q94,132 104,150" fill="none" stroke="#fde047" stroke-width="2.2" stroke-dasharray="${peePct >= 95 ? 'none' : '3,2'}"/>
                    </g>
                    <g class="st-xray-hotspot" data-key="内在_穴" style="cursor:pointer;">
                        ${isMultiVag ? `<rect x="${120 - vagW / 2}" y="${58 + cervixDrop + ry}" width="${Math.max(6, vagW * 0.76)}" height="${Math.max(25, 86 - cervixDrop)}" rx="5" fill="#9f1239" stroke="#f472b6" stroke-width="1.2"/><rect x="${137 - vagW / 2}" y="${58 + cervixDrop + ry}" width="${Math.max(6, vagW * 0.76)}" height="${Math.max(25, 86 - cervixDrop)}" rx="5" fill="#9f1239" stroke="#f472b6" stroke-width="1.2"/>`
                        : `<rect x="${128 - vagW / 2}" y="${58 + cervixDrop + ry}" width="${vagW}" height="${Math.max(25, 86 - cervixDrop)}" rx="${vagW / 2}" fill="#9f1239" stroke="#f472b6" stroke-width="1.3"/>`}
                        ${vagMl > 0 ? `<rect x="${128 - (vagW * 0.65) / 2}" y="${64 + cervixDrop + ry}" width="${vagW * 0.65}" height="${Math.min(54, 12 + vagMl * 0.25)}" rx="3" fill="url(#stCumG49)"/>` : ""}
                        ${hasVagToy ? `<ellipse cx="128" cy="${82 + cervixDrop + ry}" rx="${Math.max(4, vagW * 0.45)}" ry="9" fill="#ec4899" stroke="#fff" stroke-width="1.2"/>` : ""}
                    </g>
                    <g class="st-xray-hotspot" data-key="_肠道" style="cursor:pointer;">
                        <path d="M168,36 Q192,46 184,74" fill="none" stroke="${pooPct >= 100 ? '#ff003c' : '#b45309'}" stroke-width="${Math.round(8 + pooRatio * 8)}" stroke-linecap="round" opacity="0.65"/>
                        <rect x="${178 - analW / 2}" y="70" width="${analW}" height="78" rx="${analW / 2}" fill="#4a1d35" stroke="${pooPct >= 95 ? '#ff003c' : '#c084fc'}" stroke-width="${pooPct >= 95 ? '2.2' : '1.2'}"/>
                        ${pooRatio > 0.04 ? `<rect x="${178 - (analW * 0.74) / 2}" y="${73 + Math.round((1 - pooRatio) * 42)}" width="${analW * 0.74}" height="${Math.max(6, Math.round(52 * pooRatio))}" rx="3.5" fill="url(#stPooG49)"/>` : ""}
                        ${analMl > 0 ? `<rect x="${178 - (analW * 0.58) / 2}" y="114" width="${analW * 0.58}" height="${Math.min(32, 8 + analMl * 0.2)}" rx="3" fill="url(#stCumG49)"/>` : ""}
                        ${hasAnalToy ? `<ellipse cx="178" cy="128" rx="${Math.max(3.5, analW * 0.48)}" ry="9" fill="#a855f7" stroke="#fff" stroke-width="1.1"/>` : ""}
                    </g>
                    <text x="6" y="18" fill="#f9e2af" font-size="8.6" font-weight="bold">🫀子宫:${wombMl}ml</text>
                    <text x="6" y="30" fill="#fbcfe8" font-size="8.6">🌺蜜穴:${vagMl}ml</text>
                    <text x="6" y="42" fill="#fde68a" font-size="8.6">👄口腔:${mouthMl}ml</text>
                    <text x="6" y="54" fill="#d8b4fe" font-size="8.6">🕳️直肠精:${analMl}ml</text>
                    <text x="6" y="138" fill="${peePct >= 100 ? '#ff003c' : '#facc15'}" font-size="8.6" font-weight="bold">💧尿量:${peeMl}/${BLADDER_MAX_ML}ml${peePct >= 100 ? "[失禁!]" : ""}</text>
                    <text x="6" y="151" fill="${pooPct >= 100 ? '#ff003c' : '#fdba74'}" font-size="8.6" font-weight="bold">💩肠道:${pooG}/${BOWEL_MAX_G}g${pooPct >= 100 ? "[失禁!]" : ""}</text>
                </svg>
                <div style="display:flex;flex-direction:column;gap:4px;font-size:10.5px;">
                    <div class="st-xray-hotspot" data-key="内在_嘴" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #fda4af;padding:3.5px 6px;border-radius:5px;display:flex;justify-content:space-between;"><span>👄 嘴 Lv.${curves.mouthCurve.stageNum}</span><b style="color:#fda4af;">${curves.mouthCurve.val}%</b></div>
                    <div class="st-xray-hotspot" data-key="内在_胸" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #fbcfe8;padding:3.5px 6px;border-radius:5px;display:flex;justify-content:space-between;"><span>🍒 胸 Lv.${curves.chestCurve.stageNum}</span><b style="color:#fbcfe8;">${curves.chestCurve.val}%</b></div>
                    <div class="st-xray-hotspot" data-key="内在_穴" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #f472b6;padding:3.5px 6px;border-radius:5px;display:flex;justify-content:space-between;"><span>🌺 穴 Lv.${curves.vagCurve.stageNum}</span><b style="color:#f472b6;">${curves.vagCurve.val}%</b></div>
                    <div class="st-xray-hotspot" data-key="内在_子宫" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #e879f9;padding:3.5px 6px;border-radius:5px;display:flex;justify-content:space-between;"><span>🫀 子宫 Lv.${curves.wombCurve.stageNum}</span><b style="color:#e879f9;">${curves.wombCurve.val}%</b></div>
                    <div class="st-xray-hotspot" data-key="内在_屁眼" style="cursor:pointer;background:rgba(0,0,0,0.42);border-left:3px solid #c084fc;padding:3.5px 6px;border-radius:6px;display:flex;justify-content:space-between;"><span>🕳️ 屁眼 Lv.${curves.analCurve.stageNum}</span><b style="color:#c084fc;">${curves.analCurve.val}%</b></div>
                    <div class="st-xray-hotspot" data-key="_膀胱" style="cursor:pointer;background:${peePct >= 100 ? 'rgba(255,0,60,0.38)' : 'rgba(234,179,8,0.14)'};border-left:3px solid #facc15;padding:3px 6px;border-radius:5px;display:flex;justify-content:space-between;"><span>💧 膀胱${peePct >= 100 ? "(失禁临界)" : ""}</span><b style="color:#fde047;">${peePct}%</b></div>
                    <div class="st-xray-hotspot" data-key="_肠道" style="cursor:pointer;background:${pooPct >= 100 ? 'rgba(255,0,60,0.38)' : 'rgba(180,83,9,0.18)'};border-left:3px solid #d97706;padding:3px 6px;border-radius:5px;display:flex;justify-content:space-between;"><span>💩 肠道${pooPct >= 100 ? "(失禁临界)" : ""}</span><b style="color:#fdba74;">${pooPct}%</b></div>
                </div>
            </div>
        </div>`;
    }

    // =========================================================================
    // 🏛️ 构建三大类 14 键
    // =========================================================================
    function buildThreeCategories(u, v) {
        const { cn: cnDna, anat } = extractComplementaryAppearance(u, v);
        const curves = computeAllLedgerCurves(v);
        const arch = v.档案 || {}, out = v.外在 || {}, inn = v.内在 || {}, sp = v.储精 || {}, exc = v.排泄 || {}, cnt = v.计数 || {}, role = v.角色 || {};
        const dur = safeNum(userSettings.clothDurability, 100), lust = safeNum(arch.性欲值), corr = curves.corrCurve.val, sta = safeNum(role.体力, 100);
        const totalMl = safeNum(sp.口内毫升) + safeNum(sp.小穴毫升) + safeNum(sp.子宫毫升) + safeNum(sp.屁眼毫升);
        const peeMl = safeNum(exc.膀胱毫升), pooG = safeNum(exc.肠道克数);
        const peePct = Math.round((peeMl / BLADDER_MAX_ML) * 100), pooPct = Math.round((pooG / BOWEL_MAX_G) * 100);
        const curFloorNow = safeCtx()?.chat?.length || 0;
        const diffObj = DIFFICULTY_PRESETS[userSettings.difficultyMode] || DIFFICULTY_PRESETS.normal;

        const mkSlot = (editKey, curveOrVal, badgeStr, defaultDesc, defaultThought, subRightText = "", showBar = true) => {
            const meta = SLOTS_META[editKey];
            const isCurve = typeof curveOrVal === "object" && curveOrVal !== null;
            const lockVal = typeof v.上帝强制锁定?.[editKey] === "number" ? v.上帝强制锁定[editKey] : null;
            const finalPct = lockVal !== null ? lockVal : Math.max(0, Math.min(100, Math.round(isCurve ? curveOrVal.val : safeNum(curveOrVal, 0))));
            const stgIdx = tier6(finalPct) + 1;

            let customOvr = v.按钮详情?.[editKey] || {};
            if ((customOvr.desc || customOvr.thought) && !userSettings.pinnedItems?.[editKey]) {
                if ((typeof customOvr._savedStage === "number" && customOvr._savedStage !== stgIdx) || (typeof customOvr._savedFloor === "number" && curFloorNow > customOvr._savedFloor)) {
                    delete customOvr.desc; delete customOvr.thought; delete customOvr.stage;
                }
            }
            const finalBadge = customOvr.stage || badgeStr || stageLabel(finalPct);
            const finalDesc = customOvr.desc || defaultDesc;
            const finalThought = customOvr.thought || defaultThought;
            const upgradeHint = (isCurve && !curveOrVal.isLocked && stgIdx < 6) ? `${curveOrVal.curPts}/${curveOrVal.nextPts}` : "";
            const barGrad = finalPct >= 80 ? "linear-gradient(90deg,#f59e0b,#ff0055)" : (finalPct >= 40 ? "linear-gradient(90deg,#f472b6,#a855f7)" : "linear-gradient(90deg,#fbcfe8,#f472b6)");
            const barHTML = showBar ? `<div style="margin-top:4px;background:rgba(0,0,0,0.36);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);"><div style="display:flex;justify-content:space-between;font-size:10.5px;color:#fbcfe8;margin-bottom:3px;gap:4px;"><span>Lv.${stgIdx} <b>${finalPct}%</b> ${upgradeHint ? `<span style="color:#94a3b8;font-size:9.5px;">(${upgradeHint})</span>` : ""}</span>${subRightText ? `<span style="color:#67e8f9;font-weight:bold;">${subRightText}</span>` : ""}</div><div style="width:100%;height:7px;background:rgba(0,0,0,0.8);border-radius:99px;overflow:hidden;"><div style="width:${finalPct}%;height:100%;background:${barGrad};border-radius:99px;transition:width 0.3s;"></div></div></div>` : "";
            return { editKey, cleanTitle: meta.title, badge: finalBadge, pct: finalPct, stageIdx: stgIdx, barHTML, desc: `${finalDesc}\n💭【${u}的实时想法】：“*${finalThought}*”` };
        };

        const raceSummary = anat.isNonHumanoid ? `身为【${anat.speciesLabel}】，躯体呈现奇异的非人异形构造` : `【${anat.speciesLabel}】${role.锁定外貌锚点 ? `（特征：${role.锁定外貌锚点}）` : ""}`;
        const lustStages = ["清心克制", "微热萌动", "春情泛滥", "欲火焚身", "重度发情", "理智烧毁"];
        const corrStages = ["清白完好", "初染羞怯", "食髓知味", "沉沦迎合", "深度恶堕", "彻底沦陷"];
        const autoThought = arch.实时心声 || (
            peePct >= 100 ? `不行了……膀胱已经彻底撑到极限了，尿道口完全锁不住，马上就要在大家面前失禁喷出来了……！` :
            pooPct >= 100 ? `小腹绞痛到极限了，后面的括约肌彻底失守，真的憋不住要喷出来了……！` :
            peePct >= 85 ? `小肚子憋尿胀得好痛，双腿都在打颤……` :
            anat.isNonHumanoid ? `这具【${anat.speciesLabel}】躯体的每一寸感知器官都在本能地脉动着……` :
            corr >= 70 ? `身体早就被开发得离不开快感了……` :
            lust >= 60 ? `浑身都在发烫，呼吸也变得急促起来……` :
            `我是${u}，必须留意眼前的处境，保持冷静。`
        );

        const archiveItems = [
            mkSlot("档案_概貌", curves.corrCurve, anat.speciesLabel, `【👤 ${u} · 当前状态概览】：\n• 种族与特征：${raceSummary}\n• 外貌详情：${cnDna}${role.AI补全外貌中文 ? `\n• 细节补充：${role.AI补全外貌中文}` : ""}\n• 处境与姿势：${arch.概貌描述 || "随剧情演进中"} ｜ 姿势：${out.当前姿势 || "自然"}（体力 ${sta}%）`, autoThought, `体力 ${sta}%`, false),
            mkSlot("档案_性欲", lust, lustStages[tier6(lust)], `【🔥 性欲（${lust}/100）】：\n• 当前情欲处于「${lustStages[tier6(lust)]}」（快感累积 ${safeNum(arch.快感值)}%）。\n• 身体反应：${lust >= 60 ? "体温升高呼吸滚烫，敏感粘膜自发渗出滑腻体液" : (lust >= 20 ? "身体泛起微热，脸颊微烫，无后续刺激时将逐渐平复" : "心神平稳冷静")}。`, lust >= 60 ? `身体烫得厉害，深处一阵阵发空发痒……` : `目前呼吸平稳，心神还算冷静。`, `快感 ${safeNum(arch.快感值)}%`),
            mkSlot("档案_恶堕", curves.corrCurve, corrStages[curves.corrCurve.tier], `【🖤 恶堕（${corr}/100）】：\n• 当前阶位：Lv.${curves.corrCurve.stageNum}「${corrStages[curves.corrCurve.tier]}」\n• 进度：${curves.corrCurve.curPts} / ${curves.corrCurve.nextPts}（五孔平均开发 ${curves.all5Avg}%）。`, corr >= 60 ? `身体早就习惯并沉溺在这种欢愉里了……` : `我要守住自己的底线与意识。`, `${diffObj.short}`),
            mkSlot("档案_心声", curves.corrCurve, "实时想法", `【💭 ${u}的内心实时想法】：\n“${autoThought}”`, autoThought, "", false),
            mkSlot("档案_总账", curves.corrCurve, `累计 ${curves.totalActs} 次`, `【💎 经历总账（当前难度：${diffObj.label}）】：\n• 🌺 蜜穴贯穿：${safeNum(cnt.小穴)} 次 ｜ 💦 宫腔内射：${safeNum(cnt.内射)} 次\n• 👄 口腔侍奉：${safeNum(cnt.口)} 次 ｜ 🥛 吞咽精液：${safeNum(cnt.吞精)} 次\n• 🍒 胸乳奉侍：${safeNum(cnt.乳)} 次 ｜ 🍼 泌乳喷奶：${safeNum(cnt.喷乳)} 次\n• 🕳️ 后庭开发：${safeNum(cnt.屁眼)} 次 ｜ ⚡ 绝顶高潮：${safeNum(cnt.高潮)} 次\n• ⛲ 潮吹/失禁：${safeNum(cnt.潮吹失禁)} 次 ｜ 🖐️ 自慰：${safeNum(cnt.自慰)} 次 ｜ 👀 公开露出：${safeNum(cnt.露出)} 次`, curves.totalActs === 0 ? `所有经历记录都还是干干净净的零……` : `身体已经记下了整整 ${curves.totalActs} 次经历的痕迹……`, `共 ${curves.totalActs} 次`)
        ];

        const hasTat = out.下腹淫纹 && out.下腹淫纹 !== "无";
        const faceLive = out.脸 || (anat.isNonHumanoid ? "异形头部与感知器官随呼吸微微颤动" : `${anat.topo.eyes !== 2 ? `生有${anat.topo.eyes}只眼眸，` : ""}神色自然清澈`);
        const upperLive = dur === 0 ? "上身完全赤裸" : (out.上身 || "合身上衣与贴身内衬包裹");
        const lowerLive = anat.lowerType !== "human_legs" ? (out.下身 || `呈现【${anat.lowerType}】异种下半身形态`) : (dur === 0 ? "下身完全赤裸" : (out.下身 || "裙裤得体，底裤遮护私处"));
        const footLive = anat.lowerType !== "human_legs" ? (out.脚 || "异种躯体末梢轻轻摆动") : (dur === 0 ? "双足赤裸，脚趾微蜷" : (out.脚 || "穿着合脚鞋袜，步履自然"));

        const outerItems = [
            mkSlot("外在_脸", curves.faceCurve, faceLive.slice(0, 12), `【👑 脸（Lv.${curves.faceCurve.stageNum}）】：\n• 面貌特征：${cnDna}${anat.topo.eyes !== 2 ? `（共 ${anat.topo.eyes} 只眼睛）` : ""}\n• 实时神态与颈部：${faceLive}。`, lust >= 50 ? `脸颊烫得厉害，眼神都快藏不住羞意了……` : `保持自然的表情。`, `性欲 ${lust}%`),
            mkSlot("外在_上身", curves.upperCurve, hasTat ? `🔮${out.下腹淫纹}` : upperLive.slice(0, 12), `【👚 上身（Lv.${curves.upperCurve.stageNum}）】：\n• 躯干构造：${anat.topo.breasts !== 2 ? `胸前生有 ${anat.topo.breasts} 颗乳房` : "胸腹曲线自然"}${anat.topo.arms !== 2 ? ` · ${anat.topo.arms}条手臂` : ""}${anat.topo.bellyMouth ? " · 腹部裂开异位腹口" : ""}\n• 当前衣着：${upperLive}（完好度 ${dur}%）\n• 🔮 下腹淫纹/痕迹：${hasTat ? `正亮着【${out.下腹淫纹}】` : "无淫纹"}${out.体表涂鸦 !== "无" ? ` ｜ ${out.体表涂鸦}` : ""}。`, hasTat ? `小肚子上的淫纹一直在发烫……` : `感受着上身衣物贴合皮肤的触感。`, hasTat ? "🔮淫纹" : `完好 ${dur}%`),
            mkSlot("外在_下身", curves.lowerCurve, (out.当前姿势 || lowerLive).slice(0, 12), `【🍑 下身（Lv.${curves.lowerCurve.stageNum}）】：\n• 下身形态与衣着：${lowerLive}（完好度 ${dur}%）\n• 🧍 实时姿势：${out.当前姿势 || "自然姿态"}（剩余体力 ${sta}%）`, peePct >= 85 ? `双腿死死夹紧着，生怕膀胱憋不住当场失禁……` : `留意着下半身的姿态动作。`, `体力 ${sta}%`),
            mkSlot("外在_脚", curves.footCurve, footLive.slice(0, 12), `【👠 脚（Lv.${curves.footCurve.stageNum}）】：\n• 足部/末梢实况：${footLive}。`, `末梢传来的触感格外清晰。`, `完好 ${dur}%`)
        ];

        const hasVagToy = inn.穴内道具 && inn.穴内道具 !== "无", hasAnalToy = inn.后庭道具 && inn.后庭道具 !== "无";
        const fertProb = safeNum(inn.受孕概率, sp.子宫毫升 > 0 ? 75 : 12);
        const peeStatusStr = peePct >= 100 ? `🚨100%极限爆满（${peeMl}/${BLADDER_MAX_ML}ml · 括约肌彻底失守，即将在正文中失禁喷出！）` : (peePct >= 80 ? `⚠️高度充盈憋胀（${peeMl}/${BLADDER_MAX_ML}ml）` : `尿量 ${peeMl}/${BLADDER_MAX_ML}ml (${peePct}%)`);
        const pooStatusStr = pooPct >= 100 ? `🚨100%极限爆满（${pooG}/${BOWEL_MAX_G}g · 后庭括约肌彻底失守，即将在正文中失禁喷出！）` : (pooPct >= 80 ? `⚠️高度胀满坠痛（${pooG}/${BOWEL_MAX_G}g）` : `蓄积 ${pooG}/${BOWEL_MAX_G}g (${pooPct}%)`);

        const innerItems = [
            mkSlot("内在_嘴", curves.mouthCurve, stageLabel(curves.mouthCurve.val), `【👄 嘴（Lv.${curves.mouthCurve.stageNum}）】：\n• 经历与储液：${anat.topo.longTongue ? "修长异种舌 · " : ""}口交 ${safeNum(cnt.口)} 次 · 吞精 ${safeNum(cnt.吞精)} 次 ｜ 口/胃储精 ${safeNum(sp.口内毫升)}ml\n• 内部形态：${INNER_SHAPES["内在_嘴"][curves.mouthCurve.tier]}${inn.嘴实况 ? `\n• 此刻动态：${inn.嘴实况}` : ""}`, curves.mouthCurve.val >= 40 ? `唇舌和咽喉都已经记住那种充实感了……` : `口腔内清爽干净。`, `储精 ${safeNum(sp.口内毫升)}ml`),
            mkSlot("内在_胸", curves.chestCurve, stageLabel(curves.chestCurve.val), `【🍒 胸（Lv.${curves.chestCurve.stageNum}）】：\n• 经历与蓄乳：${anat.topo.breasts !== 2 ? `共 ${anat.topo.breasts} 颗乳房 · ` : ""}奉侍 ${safeNum(cnt.乳)} 次 · 喷乳 ${safeNum(cnt.喷乳)} 次 ｜ 蓄乳 ${safeNum(sp.胸部蓄乳毫升)}ml\n• 器官形态：${INNER_SHAPES["内在_胸"][curves.chestCurve.tier]}${inn.胸实况 ? `\n• 此刻动态：${inn.胸实况}` : ""}`, curves.chestCurve.val >= 40 ? `乳尖又热又敏锐，轻轻一碰就一阵酥麻……` : `胸乳紧致完好。`, `蓄乳 ${safeNum(sp.胸部蓄乳毫升)}ml`),
            mkSlot("内在_穴", curves.vagCurve, peePct >= 100 ? `🚨尿满失禁临界` : (hasVagToy ? `🎛️${inn.穴内道具}` : (anat.topo.pussies >= 2 ? `🌺${anat.topo.pussies}穴·${stageLabel(curves.vagCurve.val)}` : stageLabel(curves.vagCurve.val))), `【🌺 穴（Lv.${curves.vagCurve.stageNum}）】：\n• 解剖构造：${anat.topo.pussies >= 2 ? `${anat.topo.pussies} 个小穴构造` : "单蜜穴构造"}${anat.topo.penises > 0 ? ` · 伴生 ${anat.topo.penises} 根扶她阳具` : ""}\n• 经历与储精：贯穿 ${safeNum(cnt.小穴)} 次 · 高潮 ${safeNum(cnt.高潮)} 次 · 潮吹/失禁 ${safeNum(cnt.潮吹失禁)} 次 ｜ 储精 ${safeNum(sp.小穴毫升)}ml\n• 💧 膀胱与尿道：${peeStatusStr}\n• 🎛️ 穴内填塞：${hasVagToy ? `正塞着【${inn.穴内道具}】` : "无异物填塞"}\n• 形态详述：${INNER_SHAPES["内在_穴"][curves.vagCurve.tier]}${inn.穴实况 ? `\n• 此刻动态：${inn.穴实况}` : ""}`, peePct >= 90 ? `膀胱已经胀到极限了，尿道口完全夹不住了……` : (hasVagToy ? `里面塞着【${inn.穴内道具}】一直在磨蹭……` : `私密处随呼吸轻轻起伏。`), `尿${peePct}% · 精${safeNum(sp.小穴毫升)}ml`),
            mkSlot("内在_子宫", curves.wombCurve, sp.子宫毫升 > 0 ? `🥛锁精${sp.子宫毫升}ml` : (inn.生理周期 || stageLabel(curves.wombCurve.val)), `【🫀 子宫（Lv.${curves.wombCurve.stageNum}）】：\n• 内射与受孕：内射 ${safeNum(cnt.内射)} 次 ｜ 宫腔锁精 ${safeNum(sp.子宫毫升)}ml ｜ 周期：${inn.生理周期 || "正常生理期"}（受孕率 ${fertProb}%）\n• 剖面详述：${INNER_SHAPES["内在_子宫"][curves.wombCurve.tier]}${inn.子宫实况 ? `\n• 此刻动态：${inn.子宫实况}` : ""}`, sp.子宫毫升 > 0 ? `子宫里灌满了 ${sp.子宫毫升}ml 滚烫白浊……` : `子宫与卵巢温暖安宁。`, `宫腔 ${safeNum(sp.子宫毫升)}ml`),
            mkSlot("内在_屁眼", curves.analCurve, pooPct >= 100 ? `🚨肠满失禁临界` : (hasAnalToy ? `🎛️${inn.后庭道具}` : stageLabel(curves.analCurve.val)), `【🕳️ 屁眼（Lv.${curves.analCurve.stageNum}）】：\n• 构造与储精：${anat.topo.anuses >= 2 ? `${anat.topo.anuses} 个菊穴 · ` : ""}开发 ${safeNum(cnt.屁眼)} 次 ｜ 直肠储精 ${safeNum(sp.屁眼毫升)}ml\n• 💩 结肠与直肠：${pooStatusStr}\n• 🎛️ 后庭填塞：${hasAnalToy ? `正塞着【${inn.后庭道具}】` : "无后庭道具"}\n• 形态详述：${INNER_SHAPES["内在_屁眼"][curves.analCurve.tier]}${inn.屁眼实况 ? `\n• 此刻动态：${inn.屁眼实况}` : ""}`, pooPct >= 90 ? `肚子里胀痛到极限了，后面的括约肌快要彻底失控喷出来了……` : `感受着后庭的闭合状态。`, `肠${pooPct}% · 精${safeNum(sp.屁眼毫升)}ml`)
        ];

        return {
            curves,
            categories: [
                { title: "档案", icon: "📋", summary: `${u}[${anat.speciesLabel}] · 性欲${lust}% · 恶堕Lv.${curves.corrCurve.stageNum}`, items: archiveItems },
                { title: "外在", icon: "👗", summary: `脸 / 上身 / 下身 / 脚 · 完好${dur}%`, items: outerItems },
                { title: "内在", icon: "🌸", summary: `蓄精${totalMl}ml · 尿${peePct}% · 肠${pooPct}%`, items: innerItems }
            ]
        };
    }

    // =========================================================================
    // 🔢 总账与体内含量编辑器
    // =========================================================================
    function openLedgerEditorModal() {
        document.getElementById("st-v49-ledger-modal")?.remove();
        const u = detectProtagonistName(curVars), c = curVars.计数 || {}, sp = curVars.储精 || {}, exc = curVars.排泄 || {};
        const fields = [
            ["小穴", "🌺 蜜穴贯穿(次)", safeNum(c.小穴)], ["内射", "💦 宫腔内射(次)", safeNum(c.内射)],
            ["口", "👄 口腔口交(次)", safeNum(c.口)], ["吞精", "🥛 吞咽精液(次)", safeNum(c.吞精)],
            ["乳", "🍒 胸乳奉侍(次)", safeNum(c.乳)], ["喷乳", "🍼 泌乳喷奶(次)", safeNum(c.喷乳)],
            ["屁眼", "🕳️ 后庭开发(次)", safeNum(c.屁眼)], ["高潮", "⚡ 绝顶高潮(次)", safeNum(c.高潮)],
            ["潮吹失禁", "⛲ 潮吹/失禁(次)", safeNum(c.潮吹失禁)], ["自慰", "🖐️ 自慰次数(次)", safeNum(c.自慰)],
            ["露出", "👀 公开露出(次)", safeNum(c.露出)], ["_sp_子宫毫升", "🫀 宫腔储精(ml)", safeNum(sp.子宫毫升)],
            ["_sp_小穴毫升", "🌺 穴内储精(ml)", safeNum(sp.小穴毫升)], ["_sp_口内毫升", "👄 口胃储精(ml)", safeNum(sp.口内毫升)],
            ["_sp_屁眼毫升", "🕳️ 直肠储精(ml)", safeNum(sp.屁眼毫升)], ["_sp_胸部蓄乳毫升", "🍒 乳腺蓄乳(ml)", safeNum(sp.胸部蓄乳毫升)],
            ["_ex_膀胱毫升", `💧 膀胱尿量(0~${BLADDER_MAX_ML}ml)`, safeNum(exc.膀胱毫升)], ["_ex_肠道克数", `💩 肠道含量(0~${BOWEL_MAX_G}g)`, safeNum(exc.肠道克数)]
        ];
        const ov = document.createElement("div"); ov.id = "st-v49-ledger-modal";
        ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.85);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:12px;";
        ov.innerHTML = `<div style="background:linear-gradient(160deg,#27153b,#0d0618);border:2px solid #fde047;border-radius:16px;padding:14px;width:94vw;max-width:460px;max-height:86vh;overflow-y:auto;color:#fff;box-shadow:0 20px 60px #000;"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.15);padding-bottom:8px;margin-bottom:10px;"><b style="color:#fde047;font-size:13.5px;">🔢 修改【${escHtml(u)}】总账与体内含量</b><button id="st-lem-close" type="button" style="background:#ff003c;color:#fff;border:none;border-radius:6px;padding:2px 9px;cursor:pointer;font-weight:bold;">✕</button></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:12px;">${fields.map(([k, lbl, val]) => `<div style="background:rgba(0,0,0,0.45);border:1px solid rgba(244,114,182,0.3);border-radius:8px;padding:5px 8px;display:flex;justify-content:space-between;align-items:center;gap:4px;"><span style="font-size:10.5px;color:#e2e8f0;white-space:nowrap;">${lbl}</span><input type="number" min="0" max="99999" class="st-lem-inp" data-k="${k}" value="${val}" style="width:58px;background:#111;color:#fde047;border:1px solid #fde047;border-radius:5px;padding:2px 4px;font-size:12px;font-weight:bold;text-align:right;"></div>`).join("")}</div><div style="display:flex;justify-content:space-between;gap:8px;"><button type="button" id="st-lem-zero" style="background:rgba(225,29,72,0.25);color:#fda4af;border:1px solid #e11d48;border-radius:8px;padding:7px 10px;font-size:11.5px;cursor:pointer;">🧹 全部清零</button><button type="button" id="st-lem-save" style="flex:1;background:linear-gradient(135deg,#fde047,#f59e0b);color:#111;border:none;border-radius:8px;padding:7px 14px;font-size:12.5px;font-weight:bold;cursor:pointer;">💾 保存并同步</button></div></div>`;
        document.body.appendChild(ov);
        ov.querySelector("#st-lem-close").onclick = () => ov.remove();
        ov.querySelector("#st-lem-zero").onclick = () => ov.querySelectorAll(".st-lem-inp").forEach(i => { i.value = "0"; });
        ov.querySelector("#st-lem-save").onclick = () => {
            pushUndo();
            ov.querySelectorAll(".st-lem-inp").forEach(inp => {
                const k = inp.getAttribute("data-k"), v = Math.max(0, parseInt(inp.value, 10) || 0);
                if (k.startsWith("_sp_")) curVars.储精[k.replace("_sp_", "")] = v;
                else if (k === "_ex_膀胱毫升") curVars.排泄.膀胱毫升 = Math.min(BLADDER_MAX_ML, v);
                else if (k === "_ex_肠道克数") curVars.排泄.肠道克数 = Math.min(BOWEL_MAX_G, v);
                else curVars.计数[k] = v;
            });
            const curLen = safeCtx()?.chat?.length || 0;
            curVars.手动总账基准楼层 = curLen; curVars.手动总账基准快照 = JSON.parse(JSON.stringify(curVars.计数));
            curVars.手动储精基准楼层 = curLen; curVars.手动储精基准快照 = JSON.parse(JSON.stringify(curVars.储精));
            curVars.手动排泄基准楼层 = curLen; curVars.手动排泄基准快照 = JSON.parse(JSON.stringify(curVars.排泄));

            const peeNow = curVars.排泄.膀胱毫升, pooNow = curVars.排泄.肠道克数;
            if (peeNow >= BLADDER_MAX_ML) queueChangeForNextTurn(`【🚨膀胱100%满溢失禁】${u}的膀胱尿量已达 ${BLADDER_MAX_ML}ml 极限，尿道括约肌彻底崩溃，必须在本轮正文中立刻当场失禁喷涌而出！`);
            if (pooNow >= BOWEL_MAX_G) queueChangeForNextTurn(`【🚨肠道100%满溢失禁】${u}的肠道蓄积已达 ${BOWEL_MAX_G}g 极限，后庭括约肌彻底崩溃，必须在本轮正文中立刻当场排泄失禁喷出！`);
            saveChatCache(curVars); ov.remove(); document.getElementById("st-v5-modal").style.display = "none"; renderBody();
            showToast("✅ 已保存并同步！", "success");
        };
    }

    // =========================================================================
    // 🎲 图池匹配与生图引擎
    // =========================================================================
    function getSmartIsolatedPoolCandidates(item, v = curVars) {
        if (!item?.editKey) return [];
        const slotKey = item.editKey, meta = SLOTS_META[slotKey]; if (!meta) return [];
        const stg = item.stageIdx || 1, u = detectProtagonistName(v);
        const { tags: curDna, anat } = extractComplementaryAppearance(u, v);
        const curIsoSig = anat.getSlotIsolationSig(slotKey);
        const curHair = (curDna.toLowerCase().match(/\b(?:black|silver|white|blonde|pink|purple|blue|red|brown|green|grey)\s+hair\b/) || [""])[0];
        const curDescClean = safeStr(item.desc).split("💭")[0];
        const hasVagToy = v.内在?.穴内道具 && v.内在.穴内道具 !== "无", hasAnalToy = v.内在?.后庭道具 && v.内在.后庭道具 !== "无", hasTattoo = v.外在?.下腹淫纹 && v.外在.下腹淫纹 !== "无";
        const hasCumNow = (safeNum(v.储精?.子宫毫升) + safeNum(v.储精?.小穴毫升) + safeNum(v.储精?.口内毫升) + safeNum(v.储精?.屁眼毫升)) > 0;

        const localChatImgs = [];
        const btnOvr = v.按钮详情?.[slotKey] || {};
        if (btnOvr.imgIsoSig === curIsoSig) {
            if (btnOvr.forceLatestImg && !deadPhysicalUrlSet.has(btnOvr.forceLatestImg)) localChatImgs.push(queryImportedImage(btnOvr.forceLatestImg) || btnOvr.forceLatestImg);
            if (btnOvr.stageImgs?.[stg] && !deadPhysicalUrlSet.has(btnOvr.stageImgs[stg])) { const h = queryImportedImage(btnOvr.stageImgs[stg]) || btnOvr.stageImgs[stg]; if (!localChatImgs.includes(h)) localChatImgs.push(h); }
        }

        const scoredPool = [];
        for (const p of (userSettings.reusableImgPool || [])) {
            if (!p) continue;
            const origK = p.origEditKey || p.editKey || "", pNote = `${p.wearSig || ""} ${p.microStateSig || ""} ${p.fullDna || ""}`;
            if ((SLOTS_META[p.editKey] ? p.editKey : mapAnyKeyToSlot(origK, pNote)) !== slotKey) continue;
            if ((p.slotScopeSig || inferPicMatrix(p).getSlotIsolationSig(slotKey)) !== curIsoSig) continue;
            const pStg = Number(p.stageNum) || 1;
            if ((stg === 1 && pStg !== 1) || Math.abs(pStg - stg) > 1) continue;
            if (!meta.isPureLocal && !meta.isHeadless && !anat.isNonHumanoid) {
                const pHair = (safeStr(p.fullDna).toLowerCase().match(/\b(?:black|silver|white|blonde|pink|purple|blue|red|brown|green|grey)\s+hair\b/) || [""])[0];
                if (curHair && pHair && curHair !== pHair) continue;
            }
            let score = (pStg === stg) ? 100 : 82;
            if (slotKey === "内在_穴") { const isToy = (origK === "体内道具" || /跳蛋|假阳具|震动棒|扩阴器|vibrator|dildo|speculum/i.test(pNote)); if (hasVagToy && isToy) score += 45; else if (!hasVagToy && isToy && stg <= 2) continue; }
            else if (slotKey === "内在_屁眼") { const isAToy = (origK === "体内道具" || /肛塞|拉珠|灌肠|plug|beads/i.test(pNote)); if (hasAnalToy && isAToy) score += 45; else if (!hasAnalToy && isAToy && stg <= 2) continue; }
            else if (slotKey === "外在_上身") { const isTat = (origK === "淫纹烙印" || /淫纹|womb tattoo/i.test(pNote)); if (hasTattoo && isTat) score += 40; else if (!hasTattoo && isTat && stg === 1) continue; }
            if (hasCumNow && p.hasCum) score += 18;
            (p.wearSig || "").split(/[·•,\s]+/).filter(w => w.length >= 2).forEach(tk => { if (curDescClean.includes(tk)) score += 16; });
            const rawRef = p.diskPath || p.dbKey;
            if (rawRef && !deadPhysicalUrlSet.has(rawRef)) scoredPool.push({ src: queryImportedImage(rawRef) || rawRef, score });
        }
        scoredPool.sort((a, b) => b.score - a.score);

        const fallbackDefaults = [];
        if (!anat.isMutated) {
            const baseFolder = `${PLUGIN_BASE_PATH}/images`;
            meta.legacyKeys.forEach(legK => {
                const dbStg = normalizeImgKey(`${legK}_${stg}`), dbBase = normalizeImgKey(legK);
                if (dbKeyIndexSet.has(dbStg)) fallbackDefaults.push(queryImportedImage(dbStg) || dbStg);
                if (stg === 1 && dbKeyIndexSet.has(dbBase)) fallbackDefaults.push(queryImportedImage(dbBase) || dbBase);
                fallbackDefaults.push(`${baseFolder}/${legK}_${stg}.webp`, `${baseFolder}/${legK}_${stg}.png`, `${baseFolder}/${legK}.webp`);
            });
        }

        const topScore = scoredPool[0]?.score || 0;
        const topTier = scoredPool.filter(e => e.score >= topScore - 15).map(e => e.src);
        const restTier = scoredPool.filter(e => e.score < topScore - 15).map(e => e.src);
        const activePool = [...new Set([...localChatImgs, ...topTier])];
        let ordered = activePool;
        if (activePool.length > 1) {
            let hash = 0; for (let i = 0; i < slotKey.length; i++) hash = (hash * 31 + slotKey.charCodeAt(i)) % 997;
            const manualOff = partRandomOffsetMap[slotKey] || 0, chatLen = safeCtx()?.chat?.length || 1;
            const idx = manualOff > 0 ? (manualOff % activePool.length) : (userSettings.poolRandomEnabled ? ((sessionRandomSeed + chatLen * 5 + hash) % activePool.length) : 0);
            ordered = [activePool[idx], ...activePool.filter((_, i) => i !== idx)];
        }
        return [...new Set([...ordered, ...restTier, ...fallbackDefaults])].filter(s => s && !deadPhysicalUrlSet.has(s));
    }

    const CN_VISUAL_LEXICON = [
        [/修女服|头纱/, "nun habit, nun veil"], [/巫女服|绯袴/, "miko attire, red hakama"], [/护士服/, "nurse uniform"], [/女仆装|女仆裙/, "maid dress, maid apron, maid headdress"],
        [/水手服|校服|JK/, "school uniform, serafuku, pleated skirt"], [/白衬衫|衬衫/, "white collared dress shirt"], [/薄纱睡裙|吊带睡裙|睡裙/, "see-through sheer lace nightgown, negligee"],
        [/汉服|仙裙|古装/, "traditional flowing hanfu dress"], [/旗袍/, "silk cheongsam qipao"], [/连衣裙|长裙/, "one-piece flowing dress"], [/百褶短裙|百褶裙|短裙/, "mini pleated skirt"],
        [/毛衣|针织衫/, "ribbed knit sweater"], [/卫衣/, "oversized hoodie"], [/比基尼|泳衣|死库水/, "swimsuit, bikini"], [/兔女郎/, "playboy bunny suit"],
        [/蕾丝胸罩|胸罩|文胸|胸衣/, "lace bra, innerwear"], [/纯白底裤|白色底裤|内裤|底裤/, "white panties"], [/丁字裤|系带底裤/, "lace micro thong, g-string"], [/贞操带/, "chastity belt"],
        [/白丝|白色过膝|白色长袜/, "white thighhigh stockings"], [/黑丝|连裤黑丝/, "sheer black pantyhose, black thighhighs"], [/破洞黑丝|撕裂.*黑丝/, "torn sheer black pantyhose"], [/肉丝/, "nude sheer pantyhose"],
        [/高跟鞋/, "stiletto high heels"], [/皮鞋|玛丽珍/, "Mary Jane shoes"], [/马丁靴|靴/, "leather boots"], [/赤足|赤脚|裸足/, "barefoot, delicate bare feet"], [/素腿|裸腿/, "bare smooth legs"],
        [/全裸|赤裸|一丝不挂|寸缕未着/, "completely nude, bare skin"], [/半敞|扯乱|扯开/, "disheveled open clothes"], [/撩起/, "lifted skirt hem"], [/项圈|颈链/, "choker, collar on neck"],
        [/眼镜/, "glasses"], [/淫纹/, "glowing pink-purple heart womb tattoo on lower abdomen"], [/跳蛋/, "pink wireless vibrator egg inserted in wet pussy with cord hanging out"],
        [/假阳具|震动棒|按摩棒/, "thick glossy dildo inserted stretching wet pussy"], [/扩阴器|窥阴器/, "metal speculum holding wet pussy open"], [/肛塞/, "jeweled anal plug inserted in anus"], [/拉珠/, "anal beads protruding from anus"],
        [/跪坐|跪趴|四肢着地/, "kneeling, on all fours"], [/仰躺|平躺|躺在/, "lying on back"], [/坐姿|坐在/, "sitting"], [/夹紧双腿|死死夹紧/, "legs pressed tightly together, holding pee"],
        [/白浊|浓精|储精.*[1-9]|锁精.*[1-9]/, "thick white cum dripping, cum overflow"], [/失禁喷出|失禁漏尿|黄尿喷涌/, "peeing, urinary incontinence, yellow urine stream"],
        [/潮吹/, "squirting, female ejaculation liquid arc"], [/泌乳|乳汁|蓄乳.*[1-9]/, "lactation, milk droplets on nipples"]
    ];

    function translateDescToEn(descText) {
        const clean = safeStr(descText).split("💭")[0].replace(/(?:无任何|没有任何|无淫纹|无后庭道具|无异物|0ml|\b0\s*次)[^，。；|\n]*/g, "");
        const hits = []; for (const [rx, en] of CN_VISUAL_LEXICON) if (rx.test(clean)) hits.push(en);
        return [...new Set(hits)].join(", ");
    }

    function buildSlotImagePrompt(item, u, v) {
        const key = item.editKey, stg = item.stageIdx || 1;
        const { tags: fullDna, anat } = extractComplementaryAppearance(u, v);
        const { anatPos, anatNeg } = anat.buildAnatomyPosAndNeg(key);
        const descTags = translateDescToEn(`${item.badge} ${item.desc}`);

        let neg = anat.isMutated ? "lowres, worst quality, text, watermark, multiple views, split screen, comic" : "lowres, worst quality, bad anatomy, bad hands, text, watermark, multiple views, split screen, comic";
        if (anatNeg) neg += ", " + anatNeg;
        const HEADLESS_NEG = "(head, face, eyes, mouth, hair, portrait, wide shot:1.95)";
        let pos = "";

        if (anat.isNonHumanoid) {
            const nhFocus = {
                "外在_脸": "close-up of sensory cluster, multiple glowing eerie eyes blinking on writhing flesh, gaping maw dripping slime",
                "外在_上身": "upper mass of writhing monster flesh, glowing eyes in skin seams, undulating tendrils",
                "外在_下身": "lower base of thick writhing tentacles and glistening suction cups",
                "外在_脚": "curling tentacle tips dripping biological mucus on ground",
                "内在_嘴": "extreme macro close-up of monster maw, soft wet flesh folds and long writhing tongues dripping viscous saliva",
                "内在_胸": "extreme macro close-up of mutated lactating flesh sacs oozing milky fluid",
                "内在_穴": `extreme macro close-up of monster reproductive slit framed by fleshy tendrils, dripping thick nectar${stg >= 3 ? " and white cum" : ""}`,
                "内在_子宫": "anatomical biological cross-section cutaway of alien brood womb cavity with glowing ova",
                "内在_屁眼": "extreme macro close-up of pulsing monster orifice framed by slime tendrils"
            };
            pos = `(no human girl, 1monster, ${anat.speciesEn}:1.55), (${nhFocus[key] || fullDna}:1.5)${anatPos ? `, ${anatPos}` : ""}${descTags ? `, (${descTags}:1.35)` : ""}`;
            neg += ", (ordinary human girl, normal human face:1.95)";
        } else {
            const headOnly = fullDna.split(",").filter(t => /hair|eyes|ears|horns|halo|fangs|ghost|apparition|mist|slit pupils|glasses|skin/i.test(t) && !/breasts|pussy|vagina|body|waist|hips|instead of legs/i.test(t)).join(", ");
            const localSkin = [anat.skinBase, anat.speciesEn ? anat.speciesEn.split(",")[0] : ""].filter(Boolean).join(", ");

            if (key === "外在_脸" || key === "档案_心声") {
                pos = `(solo, 1girl, close-up portrait from collarbone up, face, eyes, hair and neck focus:1.6), ${anatPos ? anatPos + ", " : ""}(${headOnly}:1.45), (${descTags || "expressive gaze, detailed face"}:1.4)`;
                neg += ", (full body, lower body, waist, hips, legs, crotch, feet:1.95)";
            } else if (key === "外在_上身") {
                const hasTat = v.外在?.下腹淫纹 && v.外在.下腹淫纹 !== "无";
                pos = `(close-up of headless upper body torso from collarbone to lower abdomen:1.6), ${anatPos ? anatPos + ", " : ""}${hasTat ? "(glowing pink-purple womb tattoo on lower abdomen:1.45), " : ""}(${localSkin}:1.35), (${descTags || "fitted topwear"}:1.45)`;
                neg += `, ${HEADLESS_NEG}, (knees, calves, feet, shoes:1.95)`;
            } else if (key === "外在_下身") {
                const lowMap = { snaketail: "long thick coiled snake tail instead of legs, glistening snake scales", fishtail: "shimmering fish tail instead of legs, iridescent scales", arthropod: "giant glossy insectoid spider abdomen and chitinous arthropod legs", tentacles: "writhing fleshy tentacles instead of legs, suction cups", plant_vines: "lower body nestled in giant blooming flower petals and writhing green vine tendrils", centaur: "equine horse lower body and four horse legs" };
                pos = `(close-up of headless lower body from waist down:1.6), ${anatPos ? anatPos + ", " : ""}(${localSkin}:1.35), (${lowMap[anat.lowerType] || descTags || "hips, skirt or underwear and smooth thighs"}:1.5)`;
                neg += `, ${HEADLESS_NEG}, (upper body, breasts, chest, shoulders:1.95)`;
            } else if (key === "外在_脚") {
                const footDesc = anat.lowerType === "snaketail" ? "extreme close-up of slender coiled snake tail tip on ground, glistening scales" : anat.lowerType === "tentacles" ? "extreme close-up of curling tentacle tips dripping mucus" : `extreme close-up, ground-level feet, toes, ankles and footwear focus, ${descTags || "delicate bare feet"}`;
                pos = `(${footDesc}:1.65), (${localSkin}:1.35)`;
                neg += `, ${HEADLESS_NEG}, (upper body, breasts, torso, hips, crotch:1.95)`;
            } else if (key === "内在_嘴") {
                const tTag = anat.topo.longTongue ? "extremely long forked monster tongue, " : "wet pink tongue, ", fTag = anat.topo.fangs ? "sharp fangs, " : "";
                const mStg = [`closed glossy pink lips, ${fTag}clean mouth`, `parted red swollen lips, ${fTag}${tTag}clear saliva`, `open mouth, ${fTag}${tTag}glistening saliva strings`, `wide open mouth and throat interior, ${fTag}${tTag}drooling saliva`, `gaping wet mouth, ${fTag}${tTag}thick white cum and saliva dripping`, `heavily developed open wet mouth, ${fTag}${tTag}profuse cum overflow`][stg - 1];
                pos = `(extreme macro close-up of mouth, lips, tongue and chin only, lower face below nose:1.65), (${localSkin}:1.3), (${mStg}:1.45)`;
                neg += ", (eyes, forehead, hair, full body, breasts, chest, torso, legs:1.95)";
            } else if (key === "内在_胸") {
                const cStg = stg <= 2 ? "erect pink nipples, soft skin" : (stg <= 4 ? "swollen sensitive breasts, dark-pink areola, milk droplets leaking" : "heavily swollen lactating breasts squirting milk");
                pos = `(extreme close-up, headless bare chest focus:1.6), ${anatPos ? anatPos + ", " : "(breasts and nipples macro:1.45), "}(${localSkin}:1.3), (${cStg}:1.45)`;
                neg += `, ${HEADLESS_NEG}, (lower body, hips, legs, pussy, clothes covering nipples:1.95)`;
            } else if (key === "内在_穴") {
                const peeFullTag = (safeNum(v.排泄?.膀胱毫升) >= BLADDER_MAX_ML || v.排泄?.本轮失禁状态 === "小便失禁") ? ", (peeing, urinary incontinence, yellow urine stream spurting from urethral meatus:1.5)" : "";
                const vStg = ["tight closed pink labia, small hooded clitoris, clean dry skin", "slightly parted red labia, erect pink clitoris peeking out, clear love juice string", "swollen everted pink-purple labia, throbbing erect clitoris, dripping wet juice", "relaxed open vaginal hole, swollen clitoris, trembling urethra, white cum leaking", "gaping wet vaginal entrance, hyper-swollen clitoris, squirting fluid and thick cum overflow", "heavily developed gaping wet pussy and swollen clitoris, profuse squirting and bubbling cum"][stg - 1];
                pos = `(extreme macro close-up of headless crotch between thighs:1.68), ${anatPos ? anatPos + ", " : "(vulva, clitoris and urethral opening:1.45), "}(${localSkin}:1.3), (${vStg}:1.45)${peeFullTag}${descTags ? `, (${descTags}:1.5)` : ""}`;
                neg += `, ${HEADLESS_NEG}, (upper body, breasts, chest, knees, calves, feet, shoes:1.95)`;
            } else if (key === "内在_子宫") {
                const hasSperm = safeNum(v.储精?.子宫毫升) > 0 || stg >= 3;
                const wView = hasSperm ? "anatomical internal cross-section of pink uterine cavity and ovaries, dilated cervix, womb filled with thick white semen and swimming sperm surrounding glowing ovum" : "anatomical internal cross-section of clean pink uterine cavity, tight closed cervix, resting ovaries with a single glowing pink ovum";
                pos = `(no humans, single anatomical internal organ cutaway diagram, biological macro view:1.65), (${wView}:1.55), dark biological background`;
                neg += ", (1girl, 1boy, exterior human body, face, hair, breasts, limbs, legs, clothes:1.95)";
            } else if (key === "内在_屁眼") {
                const bowelFullTag = (safeNum(v.排泄?.肠道克数) >= BOWEL_MAX_G || v.排泄?.本轮失禁状态 === "肠道失禁") ? ", (spasming strained gaping anal sphincter, messy fluid overflow:1.45)" : "";
                const aStg = stg <= 2 ? "tight pink anal pucker between butt cheeks, wet sheen" : (stg <= 4 ? "relaxed slightly open anal entrance, white cum leaking" : "gaping wet anal hole from behind, everted red mucosa, overflowing cum");
                pos = `(extreme macro close-up of headless rear anus and butt cheeks focus:1.65), ${anatPos ? anatPos + ", " : ""}(${localSkin}:1.3), (${aStg}:1.45)${bowelFullTag}${descTags ? `, (${descTags}:1.5)` : ""}`;
                neg += `, ${HEADLESS_NEG}, (upper body, breasts, chest, feet, shoes:1.95)`;
            } else {
                const expr = key === "档案_性欲" ? (stg >= 3 ? "heavy blush, feverish sweaty skin, aroused panting expression" : "calm composed expression") : (key === "档案_恶堕" || key === "档案_总账") ? (stg >= 4 ? "corrupted seductive smile, heart-shaped pupils" : "composed expression") : "looking at viewer";
                pos = `(single view, solo, 1girl:1.5), (full body or cowboy shot:1.35), ${anatPos ? anatPos + ", " : ""}(${fullDna}:1.45), (${expr}${descTags ? ", " + descTags : ""}:1.35)`;
                neg += ", (2girls, 1boy, multiple people:1.85)";
            }
        }

        const finalPos = `masterpiece, best quality, ultra-detailed, highres, ${pos}`;
        const IMG_OPEN = "<" + "image>", IMG_CLOSE = "</" + "image>", mode = userSettings.zhjBackendMode || "comfy_tag";
        let blockTxt = `${IMG_OPEN}\nimage###${finalPos}###\n${IMG_CLOSE}`;
        if (mode === "comfy_scene_uc") blockTxt = `${IMG_OPEN}\nimage###Scene:${finalPos};\nChar1 UC:${neg};###\n${IMG_CLOSE}`;
        else if (mode === "comfy_hash_only") blockTxt = `image###${finalPos}###`;
        else if (mode === "nai_original") blockTxt = `${IMG_OPEN}\nimage###Scene:${finalPos.replace(/\(([^()]+?):(\d+(?:\.\d+)?)\)/g, "$2::$1::")};\nChar1 UC:${neg};###\n${IMG_CLOSE}`;
        return { finalPos, finalNeg: neg, blockTxt };
    }

    const getImgFingerprint = (src) => { const s = String(src || "").trim(); return s.length <= 140 ? s : `${s.slice(0, 56)}_${s.length}_${s.slice(-56)}`; };

    async function registerToStrictPool(editKey, stageNum, dataUrl, charName, noteStr = "") {
        if (!editKey || !dataUrl) return "";
        userSettings.reusableImgPool = Array.isArray(userSettings.reusableImgPool) ? userSettings.reusableImgPool : [];
        const anat = buildAnatomyMatrix(curVars), isoSig = anat.getSlotIsolationSig(editKey), fp = getImgFingerprint(dataUrl);
        const exist = userSettings.reusableImgPool.find(x => x && x.fp === fp && x.editKey === editKey && x.slotScopeSig === isoSig);
        if (exist) return exist.dbKey;

        const poolDbKey = normalizeImgKey(`pool_${anat.speciesId}_${editKey}_${stageNum}_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`);
        if (dataUrl.startsWith("data:")) await rawSaveDataUrlToDB(poolDbKey, dataUrl).catch(() => {});
        const refKey = dataUrl.startsWith("data:") ? poolDbKey : dataUrl;
        const totalCum = safeNum(curVars.储精?.子宫毫升) + safeNum(curVars.储精?.小穴毫升) + safeNum(curVars.储精?.口内毫升) + safeNum(curVars.储精?.屁眼毫升);
        userSettings.reusableImgPool.unshift({ id: "pool_" + Date.now() + "_" + Math.floor(Math.random() * 999), dbKey: refKey, fp, editKey, origEditKey: editKey, stageNum: Number(stageNum) || 1, hasCum: totalCum > 0 || stageNum >= 4, lockedRace: curVars.角色?.手动锁定种族 || anat.speciesLabel, lockedTraitsStr: curVars.角色?.锁定外貌锚点 || "", slotScopeSig: isoSig, charName, fullDna: curVars.角色?.外貌视觉DNA || "", wearSig: safeStr(noteStr).slice(0, 80), time: new Date().toLocaleString() });
        saveSettings();
        return refKey;
    }

    function simulateHumanClick(el) {
        if (!el) return;
        try { ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach(t => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }))); el.click?.(); } catch (e) {}
    }
    function autoClickZhjTrigger(mesTextEl, oldSnapshot) {
        if (!mesTextEl) return;
        mesTextEl.querySelectorAll("*").forEach(node => {
            if ((oldSnapshot && oldSnapshot.has(node)) || node.getAttribute("data-st-clicked")) return;
            const tag = node.tagName.toLowerCase(), cls = String(node.className || "").toLowerCase(), txt = String(node.textContent || "").trim();
            if (tag === "button" || /zhj|nai|comfy|sd|img|gen|draw|paint|trigger/i.test(cls) || /生图|生成|画图|绘制|image###|Generate/i.test(txt)) {
                node.setAttribute("data-st-clicked", "1"); simulateHumanClick(node);
            }
        });
    }

    async function silentGenerateImageForItem(item, btnEl = null) {
        if (isGeneratingImageBusy) { showToast("⏳ 正在后台生图中，请稍候...", "warn"); return false; }
        isGeneratingImageBusy = true;
        const u = detectProtagonistName(curVars), stg = item.stageIdx || 1;
        const anatAtStart = buildAnatomyMatrix(curVars), isoSigAtStart = anatAtStart.getSlotIsolationSig(item.editKey);
        const { blockTxt } = buildSlotImagePrompt(item, u, curVars);
        const oldTxt = btnEl ? btnEl.textContent : "";
        if (btnEl) { btnEl.textContent = "⏳生图中..."; btnEl.disabled = true; }
        showToast(`🎨 正在绘制【${anatAtStart.speciesLabel} · ${item.cleanTitle} (Lv.${stg})】...`, "info", 3500);

        const ctx = safeCtx(), chatArr = ctx?.chat || [], lastIdx = chatArr.length - 1;
        const allMes = document.querySelectorAll("#chat .mes"), lastMesEl = allMes.length ? allMes[allMes.length - 1] : null;
        const lastMesTextEl = lastMesEl?.querySelector(".mes_text");
        let origMesRaw = null;

        try {
            if (!lastMesTextEl || lastIdx < 0 || !chatArr[lastIdx]) { showToast("⚠️ 请先开启对话后再点击生图！", "warn"); return false; }
            origMesRaw = String(chatArr[lastIdx].mes || "");
            const oldNodes = new Set(Array.from(lastMesTextEl.querySelectorAll("*"))), existingFps = new Set();
            document.querySelectorAll("#chat .mes img").forEach(im => { const s = im.getAttribute("src") || im.src || ""; if (s) existingFps.add(getImgFingerprint(s)); });

            chatArr[lastIdx].mes = origMesRaw + "\n\n" + blockTxt;
            const updFn = ctx?.updateMessageBlock || window.updateMessageBlock;
            if (typeof updFn === "function") updFn(lastIdx, chatArr[lastIdx], { rerenderMessage: true });
            if (ctx?.eventSource && ctx?.event_types) [ctx.event_types.CHARACTER_MESSAGE_RENDERED, ctx.event_types.MESSAGE_UPDATED].filter(Boolean).forEach(ev => { try { ctx.eventSource.emit(ev, lastIdx); } catch (e) {} });

            setTimeout(() => autoClickZhjTrigger(lastMesTextEl, oldNodes), 220);
            setTimeout(() => autoClickZhjTrigger(lastMesTextEl, oldNodes), 750);

            const capturedSrc = await new Promise(resolve => {
                let ticks = 0;
                const timer = setInterval(() => {
                    ticks++; if (ticks <= 12) autoClickZhjTrigger(lastMesTextEl, oldNodes);
                    for (const im of Array.from(lastMesEl.querySelectorAll("img"))) {
                        const s = im.getAttribute("src") || im.src || "";
                        if (!s || s.includes("avatar") || s.includes("loading") || im.closest(".avatar")) continue;
                        const fp = getImgFingerprint(s);
                        if (existingFps.has(fp) || capturedZhjSrcSet.has(fp)) continue;
                        if (!s.startsWith("data:") && !s.startsWith("blob:") && !im.complete && ticks < 140) continue;
                        capturedZhjSrcSet.add(fp); clearInterval(timer); resolve(s); return;
                    }
                    if (ticks >= 160) { clearInterval(timer); resolve(""); }
                }, 500);
            });

            if (origMesRaw !== null && chatArr[lastIdx]) { chatArr[lastIdx].mes = origMesRaw; if (typeof updFn === "function") updFn(lastIdx, chatArr[lastIdx], { rerenderMessage: true }); }
            if (!capturedSrc) { showToast("⚠️ 等待生图超时，请检查智绘姬连接。", "warn", 3500); return false; }

            let finalDataUrl = capturedSrc;
            if (!finalDataUrl.startsWith("data:")) { try { const r = await fetch(finalDataUrl, { cache: "no-store" }); finalDataUrl = await blobToDataUrl(await r.blob(), `gen_${Date.now()}.webp`); } catch (e) {} }

            const poolRef = await registerToStrictPool(item.editKey, stg, finalDataUrl, u, `${item.badge} ${safeStr(curVars.外在?.上身)} ${safeStr(curVars.外在?.下身)}`);
            curVars.按钮详情 = curVars.按钮详情 || {};
            const prev = curVars.按钮详情[item.editKey] || {};
            curVars.按钮详情[item.editKey] = { ...prev, imgIsoSig: isoSigAtStart, imgUrl: poolRef, forceLatestImg: poolRef, stageImgs: { ...(prev.stageImgs || {}), [stg]: poolRef } };
            curVars.专属相册.unshift({ id: "cg_" + Date.now(), dbKey: poolRef, editKey: item.editKey, stageIdx: stg, race: anatAtStart.speciesLabel, title: `[${anatAtStart.speciesLabel}] ${u} · ${item.cleanTitle}`, time: new Date().toLocaleTimeString() });

            partRandomOffsetMap[item.editKey] = 0; lastImageGenFinishTime = Date.now();
            saveChatCache(curVars); renderBody();
            const modalImg = document.getElementById("st-det-stage-img"), modalPh = document.getElementById("st-det-img-placeholder");
            if (modalImg) { modalImg.src = finalDataUrl; modalImg.style.display = "block"; }
            if (modalPh) modalPh.style.display = "none";
            showToast(`✅ 【${anatAtStart.speciesLabel} · ${item.cleanTitle}】生图入库完成！`, "success");
            return true;
        } catch (err) { showToast("❌ 生图异常：" + err.message, "error"); return false; }
        finally {
            if (origMesRaw !== null && chatArr[lastIdx]) { chatArr[lastIdx].mes = origMesRaw; const updFn = ctx?.updateMessageBlock || window.updateMessageBlock; if (typeof updFn === "function") try { updFn(lastIdx, chatArr[lastIdx], { rerenderMessage: true }); } catch (e) {} }
            isGeneratingImageBusy = false;
            if (btnEl && !isBatchGeneratingAll) { btnEl.textContent = oldTxt || "🎨 生图"; btnEl.disabled = false; }
        }
    }

    // =========================================================================
    // 🤖 AI 双通道文本重绘引擎
    // =========================================================================
    function getNormalizedApiUrls(rawUrl) {
        let u = safeStr(rawUrl).trim().replace(/\/+$/, ""); if (!u) return { chatUrl: "", modelsUrl: "" };
        let base = u.replace(/\/chat\/completions$/i, "").replace(/\/models$/i, "").replace(/\/+$/, "");
        if (!/\/v\d+(?:beta)?$/i.test(base) && !base.includes("/v1")) base += "/v1";
        return { chatUrl: u.toLowerCase().endsWith("/chat/completions") ? u : `${base}/chat/completions`, modelsUrl: `${base}/models` };
    }
    async function callDualTextAI(sysPrompt, userPrompt) {
        const { chatUrl } = getNormalizedApiUrls(userSettings.apiUrl), apiKey = safeStr(userSettings.apiKey).trim();
        if (chatUrl && apiKey) {
            const res = await fetch(chatUrl, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` }, body: JSON.stringify({ model: userSettings.apiModel || "gpt-4o-mini", messages: [{ role: "system", content: sysPrompt }, { role: "user", content: userPrompt }], temperature: 0.3 }) });
            const data = await res.json(); if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
            return data?.choices?.[0]?.message?.content || "";
        }
        const ctx = safeCtx(), quietFn = ctx?.generateQuietPrompt || window.generateQuietPrompt || ctx?.generateRaw || window.generateRaw;
        if (typeof quietFn === "function") return safeStr(await quietFn(`${sysPrompt}\n\n${userPrompt}`, false, false));
        throw new Error("未配置独立副API，且当前环境不支持调用酒馆主API");
    }
    function parseSafeJson(txt) {
        const s = safeStr(txt).replace(/<think[\s\S]*?<\/think>|<think_nya>[\s\S]*?<\/think_nya>|```json|```/gi, "").trim();
        const a = s.indexOf("{"), b = s.lastIndexOf("}"); if (a === -1 || b <= a) return null;
        try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { try { return JSON.parse(s.slice(a, b + 1).replace(/,\s*([}\]])/g, "$1").replace(/\r?\n/g, " ")); } catch (e2) { return null; } }
    }

    async function triggerSmartAnchorComplementExtract(btnEl = null) {
        const ctx = safeCtx(), chat = ctx?.chat || [], u = detectProtagonistName(curVars);
        const lockedRace = safeStr(curVars.角色?.手动锁定种族 || "人类").trim(), lockedAnchor = safeStr(curVars.角色?.锁定外貌锚点 || "").trim();
        if (!chat.length) { extractComplementaryAppearance(u, curVars); renderBody(); showToast("🎯 已按锁定锚点刷新外貌！", "info"); return; }

        const firstTxt = chat.slice(0, 2).map(m => safeStr(m?.mes).replace(/<think[\s\S]*?<\/think>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "")).join("\n").slice(0, 1200);
        const recentTxt = chat.slice(-4).map(m => safeStr(m?.mes).replace(/<think[\s\S]*?<\/think>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "")).join("\n").slice(-2000);
        const oldTxt = btnEl ? btnEl.textContent : "";
        if (btnEl) { btnEl.textContent = "⏳补全中..."; btnEl.disabled = true; }

        try {
            const prompt = `用户已对主角【${u}】锁死了核心锚点：种族=【${lockedRace}】，特征=【${lockedAnchor || "无"}】。请在100%服从上述锚点、绝不引入冲突种族的前提下，从文中补全其余真实外貌与穿戴！只输出纯 JSON：{"protagName":"真实名字","complementCn":"完整中文外貌总结","speciesEnTags":"该种族英文Danbooru Tag(人类填空)","appearanceEnTags":"五官发色瞳色身材英文Tag","faceNow":"脸部实况","upperNow":"上身衣着实况","lowerNow":"下身衣着与姿势实况","footNow":"脚部实况"}\n【设定】：\n${firstTxt}\n【最新正文】：\n${recentTxt}`;
            const data = parseSafeJson(await callDualTextAI("只输出纯 JSON 对象。", prompt));
            if (data) {
                pushUndo();
                if (data.protagName && !curVars.角色.手动锁定真名 && data.protagName.length <= 8) curVars.角色.当前认知名字 = data.protagName.trim();
                curVars.角色.AI补全外貌中文 = safeStr(data.complementCn); curVars.角色.AI补全种族英文Tag = safeStr(data.speciesEnTags); curVars.角色.AI补全外貌英文Tag = safeStr(data.appearanceEnTags);
                if (data.faceNow) curVars.外在.脸 = safeStr(data.faceNow); if (data.upperNow) curVars.外在.上身 = safeStr(data.upperNow);
                if (data.lowerNow) curVars.外在.下身 = safeStr(data.lowerNow); if (data.footNow) curVars.外在.脚 = safeStr(data.footNow);
                extractComplementaryAppearance(detectProtagonistName(curVars), curVars); saveChatCache(curVars); renderBody();
                showToast(`✅ 补全成功：${curVars.角色.AI补全外貌中文 || curVars.角色.外貌中文摘要}`, "success");
            }
        } catch (err) { extractComplementaryAppearance(u, curVars); renderBody(); showToast("⚡ 已按锚点通过语法引擎补全外貌！", "info"); }
        finally { if (btnEl) { btnEl.textContent = oldTxt || "🎯补全外貌"; btnEl.disabled = false; } }
    }

    async function requestSingleButtonAiRedraw(item, userHint, btnEl) {
        const chat = safeCtx()?.chat || [], u = detectProtagonistName(curVars), anat = buildAnatomyMatrix(curVars);
        const recentTxt = chat.slice(-5).map(m => safeStr(m?.mes).replace(/<think[\s\S]*?<\/think>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "")).join("\n").slice(-2400);
        const oldTxt = btnEl ? btnEl.textContent : ""; if (btnEl) { btnEl.textContent = "⏳重绘中..."; btnEl.disabled = true; }
        try {
            const prompt = `请结合最新正文，为主角【${u}】（种族：【${anat.speciesLabel}】，特征：【${curVars.角色?.锁定外貌锚点 || "无"}】，阶位：Lv.${item.stageIdx} [${item.pct}%]，尿量：${safeNum(curVars.排泄?.膀胱毫升)}/${BLADDER_MAX_ML}ml，肠道：${safeNum(curVars.排泄?.肠道克数)}/${BOWEL_MAX_G}g）的【${item.cleanTitle}】编写实时视觉描述(desc)与第一人称想法(thought)。${userHint ? `要求：${userHint}` : ""}\n【正文】：\n${recentTxt}\n只输出纯 JSON：{"stage":"4~8字标签","desc":"详实描写...","thought":"第一人称想法..."}`;
            const parsed = parseSafeJson(await callDualTextAI("只输出纯 JSON 对象。", prompt));
            if (!parsed || (!parsed.desc && !parsed.thought)) throw new Error("解析为空");
            showToast(`✨ 【${item.cleanTitle}】重绘成功！`, "success"); return parsed;
        } catch (err) { showToast("❌ 重绘失败：" + err.message, "error"); return null; }
        finally { if (btnEl) { btnEl.textContent = oldTxt || "✨ AI重绘此项"; btnEl.disabled = false; } }
    }

    async function triggerBatchAiRedrawAll(btnEl = null) {
        const chat = safeCtx()?.chat || []; if (!chat.length) { showToast("⚠️ 当前未开启对话！", "warn"); return; }
        const u = detectProtagonistName(curVars), anat = buildAnatomyMatrix(curVars), curFloorLen = chat.length;
        const recentTxt = chat.slice(-4).map(m => safeStr(m?.mes).replace(/<think[\s\S]*?<\/think>|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "")).join("\n").slice(-2600);
        const oldTxt = btnEl ? btnEl.textContent : ""; if (btnEl) { btnEl.textContent = "⏳重绘中..."; btnEl.disabled = true; }
        try {
            const prompt = `请根据最新正文实时更新主角【${u}】（种族：【${anat.speciesLabel}】，特征：【${curVars.角色?.锁定外貌锚点 || "无"}】）的实时数值与全部按钮描述（性欲、尿量、肠道含量请严格跟随正文实际情况变化；若正文已发生失禁或如厕则将尿量/肠道归0）。只输出纯 JSON：{"体力":${safeNum(curVars.角色?.体力, 100)},"性欲值":${safeNum(curVars.档案?.性欲值)},"膀胱毫升":${safeNum(curVars.排泄?.膀胱毫升)},"肠道克数":${safeNum(curVars.排泄?.肠道克数)},"实时心声":"第一人称想法","概貌描述":"当前处境","按钮详情":{"档案_概貌":{"stage":"","desc":"","thought":""},"档案_性欲":{"stage":"","desc":"","thought":""},"档案_恶堕":{"stage":"","desc":"","thought":""},"档案_心声":{"stage":"","desc":"","thought":""},"外在_脸":{"stage":"","desc":"","thought":""},"外在_上身":{"stage":"","desc":"","thought":""},"外在_下身":{"stage":"","desc":"","thought":""},"外在_脚":{"stage":"","desc":"","thought":""},"内在_嘴":{"stage":"","desc":"","thought":""},"内在_胸":{"stage":"","desc":"","thought":""},"内在_穴":{"stage":"","desc":"","thought":""},"内在_子宫":{"stage":"","desc":"","thought":""},"内在_屁眼":{"stage":"","desc":"","thought":""}}}\n【最新正文】：\n${recentTxt}`;
            const data = parseSafeJson(await callDualTextAI("只输出标准纯 JSON 对象。", prompt));
            if (!data) throw new Error("JSON解析失败");
            pushUndo();
            if (typeof data.体力 === "number") curVars.角色.体力 = Math.max(0, Math.min(100, data.体力));
            if (typeof data.性欲值 === "number") { curVars.档案.性欲值 = Math.max(0, Math.min(100, data.性欲值)); curVars._manualLustBoostFloor = curFloorLen; }
            if (typeof data.膀胱毫升 === "number") curVars.排泄.膀胱毫升 = Math.max(0, Math.min(BLADDER_MAX_ML, data.膀胱毫升));
            if (typeof data.肠道克数 === "number") curVars.排泄.肠道克数 = Math.max(0, Math.min(BOWEL_MAX_G, data.肠道克数));
            curVars.手动排泄基准楼层 = curFloorLen; curVars.手动排泄基准快照 = JSON.parse(JSON.stringify(curVars.排泄));
            if (data.实时心声) curVars.档案.实时心声 = data.实时心声;
            if (data.概貌描述) curVars.档案.概貌描述 = data.概貌描述;
            if (data.按钮详情 && typeof data.按钮详情 === "object") {
                Object.entries(data.按钮详情).forEach(([k, obj]) => {
                    if (!obj || !SLOTS_META[k] || userSettings.pinnedItems?.[k]) return;
                    const prev = curVars.按钮详情[k] || {};
                    curVars.按钮详情[k] = { ...prev, stage: safeStr(obj.stage || prev.stage), desc: safeStr(obj.desc || prev.desc), thought: safeStr(obj.thought || prev.thought), _savedFloor: curFloorLen };
                });
            }
            saveChatCache(curVars); renderBody(); showToast("✅ 全部状态与实时数值已跟随正文刷新！", "success");
        } catch (err) { showToast("❌ 重绘失败：" + err.message, "error"); }
        finally { if (btnEl) { btnEl.textContent = oldTxt || "🤖重绘"; btnEl.disabled = false; } }
    }

    // =========================================================================
    // 🗂️ 多维特征图池管理器 + 相册 + 批量生图 + 详情弹窗
    // =========================================================================
    function openFullscreenLightbox(imgSrc) {
        if (!imgSrc) return;
        let lb = document.getElementById("st-v49-lightbox");
        if (!lb) { lb = document.createElement("div"); lb.id = "st-v49-lightbox"; lb.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(5,2,12,0.92);backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:16px;"; document.body.appendChild(lb); }
        lb.innerHTML = `<button type="button" style="position:fixed;top:16px;right:16px;background:#ff003c;color:#fff;border:none;border-radius:99px;padding:6px 16px;font-weight:bold;cursor:pointer;">关闭 ✕</button><img src="${imgSrc}" style="max-width:92vw;max-height:88vh;object-fit:contain;border-radius:12px;box-shadow:0 16px 50px #000;border:1.5px solid rgba(244,114,182,0.5);">`;
        lb.style.display = "flex"; lb.onclick = () => { lb.style.display = "none"; };
    }

    function openPoolManagerModal(defaultSlot = "ALL") {
        document.getElementById("st-v49-pool-mgr")?.remove();
        let filterSlot = defaultSlot, filterRace = "ALL", filterStg = "ALL", page = 1;
        const PAGE_SIZE = 32, ov = document.createElement("div"); ov.id = "st-v49-pool-mgr";
        ov.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,0.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:8px;";
        document.body.appendChild(ov);

        const renderMgr = () => {
            const pool = Array.isArray(userSettings.reusableImgPool) ? userSettings.reusableImgPool : [];
            const allRaces = [...new Set(["人类", curVars.角色?.手动锁定种族 || "人类", ...pool.map(p => p?.lockedRace || "人类").filter(Boolean)])];
            const filtered = pool.filter(p => {
                if (!p) return false;
                const slot = SLOTS_META[p.editKey] ? p.editKey : mapAnyKeyToSlot(p.origEditKey || p.editKey, p.wearSig || "");
                return (filterSlot === "ALL" || slot === filterSlot) && (filterRace === "ALL" || (p.lockedRace || "人类") === filterRace) && (filterStg === "ALL" || String(p.stageNum || 1) === filterStg);
            });
            const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)); if (page > totalPages) page = totalPages;
            const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

            ov.innerHTML = `<div style="width:96vw;max-width:880px;height:88vh;background:linear-gradient(160deg,#1a0b1e,#0b0510);border:2px solid #67e8f9;border-radius:15px;padding:12px;color:#fff;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:8px;">
                    <b style="color:#67e8f9;font-size:14px;">🗂️ 多维特征永久轮换图池 (共 ${pool.length} 张)</b>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button id="st-pm-open-lib" type="button" class="st-pill-btn" style="color:#a6e3a1;">🖼️ 本地底图库</button>
                        <button id="st-pm-export" type="button" class="st-pill-btn" style="color:#93c5fd;">📤 导出</button>
                        <button id="st-pm-import" type="button" class="st-pill-btn" style="color:#c4b5fd;">📥 导入</button>
                        <input id="st-pm-imp-file" type="file" accept=".json" style="display:none;">
                        <button id="st-pm-rescan" type="button" class="st-pill-btn" style="color:#fde047;">🛟 找回旧图</button>
                        <button id="st-pm-close" type="button" style="background:#ff003c;color:#fff;border:none;border-radius:7px;padding:4px 10px;font-weight:bold;cursor:pointer;">✕</button>
                    </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    <select id="st-pm-slot" style="background:#111;color:#fde047;border:1px solid #f472b6;border-radius:6px;padding:4px 7px;font-size:11.5px;font-weight:bold;">
                        <option value="ALL">📌 全部 14 键 (${pool.length})</option>
                        ${Object.entries(SLOTS_META).map(([k, m]) => `<option value="${k}" ${filterSlot === k ? "selected" : ""}>${m.title} (${pool.filter(x => (SLOTS_META[x?.editKey] ? x.editKey : mapAnyKeyToSlot(x?.origEditKey || x?.editKey)) === k).length})</option>`).join("")}
                    </select>
                    <select id="st-pm-race" style="background:#111;color:#67e8f9;border:1px solid #67e8f9;border-radius:6px;padding:4px 7px;font-size:11.5px;font-weight:bold;">
                        <option value="ALL">🧬 全部种族</option>
                        ${allRaces.map(r => `<option value="${escHtml(r)}" ${filterRace === r ? "selected" : ""}>🧬 ${escHtml(r)}</option>`).join("")}
                    </select>
                    <select id="st-pm-stg" style="background:#111;color:#fff;border:1px solid rgba(255,255,255,0.3);border-radius:6px;padding:4px 7px;font-size:11.5px;">
                        <option value="ALL">🎚️ 全部阶位</option>
                        ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${filterStg === String(n) ? "selected" : ""}>Lv.${n} 阶</option>`).join("")}
                    </select>
                    <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:#fde047;margin-left:auto;cursor:pointer;"><input type="checkbox" id="st-pm-rand-chk" ${userSettings.poolRandomEnabled ? "checked" : ""}> 🎲 同阶随机轮换</label>
                </div>
                <div style="flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px;padding:4px 2px;">
                    ${slice.length === 0 ? `<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:36px;">暂无匹配图片</div>` : slice.map(p => {
                        const slot = SLOTS_META[p.editKey] ? p.editKey : mapAnyKeyToSlot(p.origEditKey || p.editKey);
                        const rawRef = p.diskPath || p.dbKey || "", immSrc = queryImportedImage(rawRef) || (rawRef.startsWith("data:") || rawRef.startsWith("/") ? rawRef : "");
                        return `<div style="background:rgba(255,255,255,0.05);border:1px solid rgba(244,114,182,0.35);border-radius:9px;padding:5px;display:flex;flex-direction:column;gap:4px;">
                            <div style="height:102px;background:#07030c;border-radius:6px;overflow:hidden;position:relative;display:flex;align-items:center;justify-content:center;">
                                <img class="st-pm-img" data-db="${escHtml(p.dbKey || "")}" src="${escHtml(immSrc)}" style="width:100%;height:100%;object-fit:cover;cursor:zoom-in;">
                                <span style="position:absolute;top:2px;left:2px;background:rgba(6,182,212,0.9);color:#fff;font-size:9px;font-weight:bold;padding:1px 4px;border-radius:3px;">${escHtml(p.lockedRace || "人类")}</span>
                                <span style="position:absolute;top:2px;right:2px;background:rgba(236,72,153,0.9);color:#fff;font-size:9px;font-weight:bold;padding:1px 4px;border-radius:3px;">Lv.${p.stageNum || 1}</span>
                            </div>
                            <select class="st-pm-chg-slot" data-id="${p.id}" style="background:#111;color:#fde047;border:1px solid rgba(255,255,255,0.2);border-radius:4px;font-size:10px;padding:2px;">${Object.entries(SLOTS_META).map(([k, m]) => `<option value="${k}" ${slot === k ? "selected" : ""}>${m.title}</option>`).join("")}</select>
                            <input class="st-pm-chg-race" data-id="${p.id}" value="${escHtml(p.lockedRace || "人类")}" placeholder="种族" style="background:#111;color:#67e8f9;border:1px solid rgba(103,232,249,0.35);border-radius:4px;font-size:10px;padding:2px 4px;">
                            <input class="st-pm-chg-trait" data-id="${p.id}" value="${escHtml(p.lockedTraitsStr || "")}" placeholder="构造(如:双穴 四眼)" style="background:#111;color:#fbcfe8;border:1px solid rgba(244,114,182,0.3);border-radius:4px;font-size:10px;padding:2px 4px;">
                            <div style="display:flex;gap:3px;">
                                <select class="st-pm-chg-stg" data-id="${p.id}" style="flex:1;background:#111;color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:4px;font-size:10px;padding:2px;">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${Number(p.stageNum || 1) === n ? "selected" : ""}>Lv.${n}</option>`).join("")}</select>
                                <button type="button" class="st-pm-del" data-id="${p.id}" style="background:rgba(225,29,72,0.25);color:#fda4af;border:1px solid #e11d48;border-radius:4px;padding:2px 7px;font-size:10px;cursor:pointer;">🗑️</button>
                            </div>
                        </div>`;
                    }).join("")}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.1);">
                    <button id="st-pm-prev" type="button" class="st-pill-btn" ${page <= 1 ? "disabled style='opacity:0.4'" : ""}>◀ 上一页</button>
                    <span style="color:#fde047;">第 ${page} / ${totalPages} 页（共 ${filtered.length} 张）</span>
                    <button id="st-pm-next" type="button" class="st-pill-btn" ${page >= totalPages ? "disabled style='opacity:0.4'" : ""}>下一页 ▶</button>
                </div>
            </div>`;

            ov.querySelectorAll(".st-pm-img").forEach(async (im) => { im.onclick = () => { if (im.src) openFullscreenLightbox(im.src); }; if (!im.getAttribute("src") && im.getAttribute("data-db")) { const d = await fetchImageAsyncFromDB(im.getAttribute("data-db")); if (d) im.src = d; } });
            const recalcSig = (p) => { p.slotScopeSig = buildAnatomyMatrix({ 角色: { 手动锁定种族: p.lockedRace || "人类", 锁定外貌锚点: p.lockedTraitsStr || "" } }).getSlotIsolationSig(p.editKey); saveSettings(); };
            ov.querySelector("#st-pm-close").onclick = () => { ov.remove(); renderBody(); };
            ov.querySelector("#st-pm-open-lib").onclick = () => { ov.remove(); openLocalImageLibraryModal(); };
            ov.querySelector("#st-pm-slot").onchange = (e) => { filterSlot = e.target.value; page = 1; renderMgr(); };
            ov.querySelector("#st-pm-race").onchange = (e) => { filterRace = e.target.value; page = 1; renderMgr(); };
            ov.querySelector("#st-pm-stg").onchange = (e) => { filterStg = e.target.value; page = 1; renderMgr(); };
            ov.querySelector("#st-pm-rand-chk").onchange = (e) => { userSettings.poolRandomEnabled = e.target.checked; saveSettings(); };
            ov.querySelector("#st-pm-prev").onclick = () => { if (page > 1) { page--; renderMgr(); } };
            ov.querySelector("#st-pm-next").onclick = () => { if (page < totalPages) { page++; renderMgr(); } };
            ov.querySelector("#st-pm-rescan").onclick = async () => { const cnt = await loadAndMigrateLegacyPoolFromIDB(); saveSettings(); renderMgr(); showToast(`✅ 已激活 ${cnt} 张图池图片！`, "success"); };
            ov.querySelector("#st-pm-export").onclick = async (e) => {
                e.target.textContent = "⏳打包..."; const items = [];
                for (const p of pool) { let d = queryImportedImage(p.dbKey) || ""; if (!d && p.dbKey) d = await fetchImageAsyncFromDB(p.dbKey); items.push({ ...p, _dataUrl: d.startsWith("data:") ? d : "" }); }
                const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ version: "st_v49_pool", items })], { type: "application/json" })); a.download = `状态栏图池备份_${items.length}张_${Date.now()}.json`; a.click(); e.target.textContent = "📤 导出";
            };
            const impBtn = ov.querySelector("#st-pm-import"), impFile = ov.querySelector("#st-pm-imp-file");
            impBtn.onclick = () => impFile.click();
            impFile.onchange = async (e) => {
                const f = e.target.files?.[0]; if (!f) return;
                try {
                    const arr = (JSON.parse(await f.text())).items || [];
                    for (const it of arr) { const d = it._dataUrl || ""; delete it._dataUrl; if (d && it.dbKey) await rawSaveDataUrlToDB(it.dbKey, d); it.editKey = mapAnyKeyToSlot(it.editKey); recalcSig(it); if (!userSettings.reusableImgPool.some(x => x.dbKey === it.dbKey)) userSettings.reusableImgPool.push(it); }
                    saveSettings(); renderMgr(); showToast(`📥 导入 ${arr.length} 张图片！`, "success");
                } catch (err) { showToast("❌ 导入失败：" + err.message, "error"); }
            };
            ov.querySelectorAll(".st-pm-chg-slot").forEach(s => { s.onchange = () => { const p = pool.find(x => x?.id === s.getAttribute("data-id")); if (p) { p.editKey = s.value; p.origEditKey = s.value; recalcSig(p); } }; });
            ov.querySelectorAll(".st-pm-chg-race").forEach(i => { i.onchange = () => { const p = pool.find(x => x?.id === i.getAttribute("data-id")); if (p) { p.lockedRace = i.value.trim() || "人类"; recalcSig(p); renderMgr(); } }; });
            ov.querySelectorAll(".st-pm-chg-trait").forEach(i => { i.onchange = () => { const p = pool.find(x => x?.id === i.getAttribute("data-id")); if (p) { p.lockedTraitsStr = i.value.trim(); recalcSig(p); renderMgr(); } }; });
            ov.querySelectorAll(".st-pm-chg-stg").forEach(s => { s.onchange = () => { const p = pool.find(x => x?.id === s.getAttribute("data-id")); if (p) { p.stageNum = Number(s.value) || 1; saveSettings(); renderMgr(); } }; });
            ov.querySelectorAll(".st-pm-del").forEach(b => { b.onclick = () => { if (confirm("确定从图池移除此图？")) { userSettings.reusableImgPool = pool.filter(x => x?.id !== b.getAttribute("data-id")); saveSettings(); renderMgr(); } }; });
        };
        renderMgr();
    }

    function showItemDetailModal(item) {
        const modal = document.getElementById("st-v5-modal"); if (!modal) return;
        const tc = THEMES[userSettings.theme] || THEMES["魅魔粉"], u = detectProtagonistName(curVars);
        const parts = safeStr(item.desc).split("💭"), objText = safeStr(parts[0]).trim();
        const thoughtText = parts[1] ? parts[1].replace(/【.*?实时想法】：/g, "").replace(/[“”"*]/g, "").trim() : "……";
        const cands = getSmartIsolatedPoolCandidates(item, curVars), ovr = curVars.按钮详情?.[item.editKey] || {};
        const lockedVal = typeof curVars.上帝强制锁定?.[item.editKey] === "number" ? curVars.上帝强制锁定[item.editKey] : null;
        const isPinned = Boolean(userSettings.pinnedItems?.[item.editKey]);

        let quickSubBar = "";
        if (item.editKey === "档案_总账") quickSubBar = `<div style="margin-top:8px;"><button type="button" id="st-sub-open-ledger" style="width:100%;background:linear-gradient(135deg,#fde047,#f59e0b);color:#111;border:none;border-radius:9px;padding:8px;font-size:12.5px;font-weight:bold;cursor:pointer;">🔢 修改总账次数与体内储精/尿量/肠道含量</button></div>`;
        else if (item.editKey === "外在_上身") {
            const hasTat = curVars.外在?.下腹淫纹 && curVars.外在.下腹淫纹 !== "无";
            quickSubBar = `<div style="margin-top:8px;display:flex;gap:6px;align-items:center;background:rgba(232,121,249,0.12);border:1px dashed #e879f9;padding:6px 9px;border-radius:8px;font-size:11.5px;"><span style="color:#f5d0fe;font-weight:bold;">🔮 下腹淫纹：</span><button type="button" id="st-sub-tat" class="st-pill-btn" style="margin-left:auto;background:${hasTat ? '#c026d3' : 'rgba(255,255,255,0.12)'};">${hasTat ? `✨ ${curVars.外在.下腹淫纹} (点此消除)` : "➕ 烙印发光催情淫纹"}</button></div>`;
        } else if (item.editKey === "内在_穴") {
            const curToy = curVars.内在?.穴内道具 || "无";
            quickSubBar = `<div style="margin-top:8px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;background:rgba(244,114,182,0.12);border:1px dashed #f472b6;padding:6px 9px;border-radius:8px;font-size:11px;"><span style="color:#fbcfe8;font-weight:bold;">🎛️ 穴内填塞：</span>${["无", "高频无线跳蛋", "粗大仿真阳具", "金属扩阴器"].map(t => `<button type="button" class="st-sub-vtoy st-pill-btn" data-toy="${t}" style="padding:2px 8px;background:${curToy === t ? '#ec4899' : 'rgba(0,0,0,0.4)'};">${t}</button>`).join("")}</div>`;
        } else if (item.editKey === "内在_屁眼") {
            const curAToy = curVars.内在?.后庭道具 || "无";
            quickSubBar = `<div style="margin-top:8px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;background:rgba(192,132,252,0.12);border:1px dashed #c084fc;padding:6px 9px;border-radius:8px;font-size:11px;"><span style="color:#e9d5ff;font-weight:bold;">🎛️ 后庭填塞：</span>${["无", "宝石震动肛塞", "连环拉珠"].map(t => `<button type="button" class="st-sub-atoy st-pill-btn" data-toy="${t}" style="padding:2px 8px;background:${curAToy === t ? '#9333ea' : 'rgba(0,0,0,0.4)'};">${t}</button>`).join("")}</div>`;
        }

        const box = modal.querySelector(".st-modal-box");
        box.style.background = tc.bg; box.style.border = tc.border; box.style.color = tc.text;
        box.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,0.14);">
                <div style="font-size:14.5px;font-weight:bold;color:#f9e2af;">${item.cleanTitle} <span style="font-size:11px;background:${tc.hi};border:1px solid ${tc.prim};color:#fff;padding:1px 7px;border-radius:6px;margin-left:4px;">${escHtml(item.badge)}</span></div>
                <div style="display:flex;gap:5px;"><button id="st-det-single-ai" type="button" style="background:linear-gradient(135deg,#06b6d4,#8b5cf6);color:#fff;border:none;border-radius:7px;padding:4px 9px;font-size:11px;font-weight:bold;cursor:pointer;">✨ AI重绘此项</button><button id="st-det-close" type="button" style="background:rgba(255,255,255,0.15);color:#fff;border:none;border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button></div>
            </div>
            ${item.barHTML || ""}${quickSubBar}
            <div style="margin-top:10px;background:rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:5px;">
                    <span style="font-size:11.5px;color:${tc.prim};font-weight:bold;">🖼️ [${escHtml(curVars.角色?.手动锁定种族 || "人类")}] Lv.${item.stageIdx} 特写</span>
                    <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        <button id="st-det-switch-img" type="button" style="background:rgba(16,185,129,0.22);color:#6ee7b7;border:1px solid #10b981;border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;">🎲 换图(${cands.length})</button>
                        <button id="st-det-open-pool" type="button" style="background:rgba(103,232,249,0.18);color:#67e8f9;border:1px solid #67e8f9;border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;">🗂️ 图池</button>
                        <button id="st-det-upload-btn" type="button" style="background:rgba(255,255,255,0.12);color:#a6e3a1;border:1px solid #a6e3a1;border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;">📂 传图</button>
                        <input id="st-det-upload-file" type="file" accept="image/*" style="display:none;">
                        <button id="st-det-copy-tag" type="button" style="background:rgba(255,255,255,0.12);color:#fde047;border:1px solid rgba(253,224,71,0.4);border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;">📋 Tag</button>
                        <button id="st-det-gen-btn" type="button" style="background:linear-gradient(135deg,#f59e0b,#ec4899);color:#fff;border:none;border-radius:6px;padding:3px 10px;font-size:11px;font-weight:bold;cursor:pointer;">🎨 生图</button>
                    </div>
                </div>
                <img id="st-det-stage-img" style="display:none;width:100%;max-height:250px;object-fit:contain;border-radius:8px;cursor:zoom-in;background:#090510;">
                <div id="st-det-img-placeholder" style="font-size:11.5px;color:#94a3b8;padding:14px 8px;text-align:center;border:1px dashed rgba(255,255,255,0.15);border-radius:8px;">暂无该阶位配图，点「🎨 生图」即可按下方描述绘制。</div>
            </div>
            <div style="margin-top:10px;background:rgba(12,6,22,0.78);border-radius:10px;padding:11px 13px;border:1px solid rgba(255,255,255,0.1);border-left:3.5px solid #c084fc;line-height:1.75;font-size:12.5px;white-space:pre-wrap;">${escHtml(objText)}</div>
            <div style="margin-top:8px;background:rgba(244,114,182,0.14);border:1px solid rgba(244,114,182,0.4);border-left:4px solid ${tc.prim};border-radius:10px;padding:10px 13px;font-size:12.5px;line-height:1.75;color:#ffe4e6;">
                <div style="font-weight:bold;font-size:11.5px;color:${tc.prim};margin-bottom:3px;">💭 ${escHtml(u)} 的实时想法：</div>
                <div>“*${escHtml(thoughtText)}*”</div>
            </div>
            <button id="st-det-toggle-edit" type="button" style="margin-top:10px;width:100%;background:rgba(244,114,182,0.18);border:1px solid rgba(244,114,182,0.45);color:#fde047;border-radius:8px;padding:7px;font-size:12px;font-weight:bold;cursor:pointer;">✏️ 编辑状态描述与阶位滑块</button>
            <div id="st-det-edit-area" style="display:none;margin-top:8px;background:rgba(0,0,0,0.45);border:1px dashed rgba(255,255,255,0.2);border-radius:10px;padding:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span style="font-size:11.5px;color:#fde047;font-weight:bold;">👑 锁定阶位：<b id="st-ed-slider-lbl">${lockedVal !== null ? lockedVal + "% (已锁)" : item.pct + "%"}</b></span>
                    <div style="display:flex;gap:5px;">
                        <button id="st-ed-pin" type="button" style="background:${isPinned ? '#f59e0b' : 'rgba(255,255,255,0.12)'};color:#fff;border:none;border-radius:5px;padding:2px 8px;font-size:11px;cursor:pointer;">${isPinned ? "📌 已锁文案" : "📌 锁死文案"}</button>
                        <button id="st-ed-unlock" type="button" style="background:rgba(255,255,255,0.12);color:#fff;border:none;border-radius:5px;padding:2px 8px;font-size:11px;cursor:pointer;">解除锁定</button>
                    </div>
                </div>
                <input id="st-ed-slider" type="range" min="0" max="100" value="${lockedVal !== null ? lockedVal : item.pct}" style="width:100%;margin-bottom:8px;cursor:pointer;">
                <input id="st-ed-stage" value="${escHtml(ovr.stage || item.badge)}" placeholder="状态短标签" style="width:100%;box-sizing:border-box;background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:5px 8px;color:#fff;font-size:12px;margin-bottom:6px;">
                <textarea id="st-ed-desc" rows="3" placeholder="详细外观与生理描述" style="width:100%;box-sizing:border-box;background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;margin-bottom:6px;">${escHtml(ovr.desc || objText)}</textarea>
                <textarea id="st-ed-thought" rows="2" placeholder="第一人称实时想法" style="width:100%;box-sizing:border-box;background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:6px 8px;color:#fff;font-size:12px;margin-bottom:8px;">${escHtml(ovr.thought || thoughtText)}</textarea>
                <div style="display:flex;justify-content:flex-end;gap:6px;">
                    <button id="st-ed-reset" type="button" style="background:rgba(255,255,255,0.1);color:#cbd5e1;border:none;border-radius:6px;padding:5px 10px;font-size:11.5px;cursor:pointer;">↩️ 恢复默认</button>
                    <button id="st-ed-save" type="button" style="background:${tc.prim};color:#111;border:none;border-radius:6px;padding:5px 14px;font-size:11.5px;font-weight:bold;cursor:pointer;">💾 保存修改</button>
                </div>
            </div>`;
        modal.style.display = "flex";

        box.querySelector("#st-sub-open-ledger")?.addEventListener("click", openLedgerEditorModal);
        box.querySelector("#st-det-single-ai").onclick = async (e) => {
            const hint = prompt(`✨ 为【${item.cleanTitle}】输入侧重描写方向（可留空回车）：`, "");
            if (hint === null) return;
            const res = await requestSingleButtonAiRedraw(item, hint, e.target);
            if (res) {
                pushUndo();
                curVars.按钮详情[item.editKey] = { ...(curVars.按钮详情[item.editKey] || {}), stage: res.stage || item.badge, desc: res.desc || objText, thought: res.thought || thoughtText, _savedFloor: safeCtx()?.chat?.length || 0, _savedStage: item.stageIdx };
                saveChatCache(curVars); renderBody();
                const updatedItem = latestStatus.categories.find(c => c.items.some(x => x.editKey === item.editKey))?.items.find(x => x.editKey === item.editKey);
                if (updatedItem) showItemDetailModal(updatedItem);
            }
        };

        box.querySelector("#st-sub-tat")?.addEventListener("click", () => {
            pushUndo();
            const has = curVars.外在.下腹淫纹 && curVars.外在.下腹淫纹 !== "无";
            curVars.外在.下腹淫纹 = has ? "无" : "发光催情淫纹";
            delete curVars.按钮详情["外在_上身"]?.desc; delete curVars.按钮详情["外在_上身"]?.forceLatestImg;
            queueChangeForNextTurn(has ? `${u}下腹的催情淫纹已隐去` : `${u}的小腹浮现出妖异发光的催情淫纹`);
            renderBody(); showItemDetailModal(latestStatus.categories[1].items.find(x => x.editKey === "外在_上身"));
        });
        box.querySelectorAll(".st-sub-vtoy").forEach(b => {
            b.onclick = () => {
                pushUndo(); const toy = b.getAttribute("data-toy"); curVars.内在.穴内道具 = toy;
                delete curVars.按钮详情["内在_穴"]?.desc; delete curVars.按钮详情["内在_穴"]?.forceLatestImg;
                queueChangeForNextTurn(toy === "无" ? `${u}穴内的道具已被拔出` : `${u}的穴内被塞入了【${toy}】`);
                renderBody(); showItemDetailModal(latestStatus.categories[2].items.find(x => x.editKey === "内在_穴"));
            };
        });
        box.querySelectorAll(".st-sub-atoy").forEach(b => {
            b.onclick = () => {
                pushUndo(); const toy = b.getAttribute("data-toy"); curVars.内在.后庭道具 = toy;
                delete curVars.按钮详情["内在_屁眼"]?.desc; delete curVars.按钮详情["内在_屁眼"]?.forceLatestImg;
                queueChangeForNextTurn(toy === "无" ? `${u}屁眼里的后庭道具已被取出` : `${u}的屁眼被塞入了【${toy}】`);
                renderBody(); showItemDetailModal(latestStatus.categories[2].items.find(x => x.editKey === "内在_屁眼"));
            };
        });

        const imgEl = box.querySelector("#st-det-stage-img"), phEl = box.querySelector("#st-det-img-placeholder");
        let cIdx = 0;
        const loadNext = async () => {
            if (cIdx >= cands.length) { imgEl.style.display = "none"; phEl.style.display = "block"; return; }
            const ref = cands[cIdx++];
            if (ref.startsWith("data:") || ref.startsWith("http") || ref.startsWith("/")) {
                imgEl.onerror = () => { if (ref.startsWith("/")) deadPhysicalUrlSet.add(ref); loadNext(); };
                imgEl.onload = () => { imgEl.style.display = "block"; phEl.style.display = "none"; };
                imgEl.src = ref;
            } else {
                const dUrl = await fetchImageAsyncFromDB(ref);
                if (dUrl) { imgEl.onerror = loadNext; imgEl.onload = () => { imgEl.style.display = "block"; phEl.style.display = "none"; }; imgEl.src = dUrl; } else loadNext();
            }
        };
        if (cands.length) loadNext();
        imgEl.onclick = () => openFullscreenLightbox(imgEl.src);

        box.querySelector("#st-det-close").onclick = () => { modal.style.display = "none"; };
        box.querySelector("#st-det-open-pool").onclick = () => openPoolManagerModal(item.editKey);
        box.querySelector("#st-det-switch-img").onclick = () => {
            if (cands.length <= 1) { showToast("💡 当前仅有 1 张或暂无配图，点「🎨 生图」可扩充图池！", "info"); return; }
            partRandomOffsetMap[item.editKey] = (partRandomOffsetMap[item.editKey] || 0) + 1;
            if (curVars.按钮详情?.[item.editKey]) delete curVars.按钮详情[item.editKey].forceLatestImg;
            const nextList = getSmartIsolatedPoolCandidates(item, curVars);
            cands.length = 0; nextList.forEach(x => cands.push(x)); cIdx = 0; loadNext(); renderBody();
        };

        const upBtn = box.querySelector("#st-det-upload-btn"), upFile = box.querySelector("#st-det-upload-file");
        upBtn.onclick = () => upFile.click();
        upFile.onchange = async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            const dUrl = await blobToDataUrl(f, f.name); if (!dUrl) return;
            const anatNow = buildAnatomyMatrix(curVars), poolRef = await registerToStrictPool(item.editKey, item.stageIdx, dUrl, u, item.badge);
            curVars.按钮详情[item.editKey] = { ...(curVars.按钮详情[item.editKey] || {}), imgIsoSig: anatNow.getSlotIsolationSig(item.editKey), imgUrl: poolRef, forceLatestImg: poolRef };
            saveChatCache(curVars); imgEl.src = dUrl; imgEl.style.display = "block"; phEl.style.display = "none"; renderBody();
            showToast(`✅ 图片已入池！`, "success");
        };

        const syncEditorBeforeGen = () => {
            const dsc = box.querySelector("#st-ed-desc")?.value.trim(), stg = box.querySelector("#st-ed-stage")?.value.trim();
            if (dsc) item.desc = `${dsc}\n💭【${u}的实时想法】：“*${thoughtText}*”`;
            if (stg) item.badge = stg;
        };
        box.querySelector("#st-det-copy-tag").onclick = async () => { syncEditorBeforeGen(); await navigator.clipboard.writeText(buildSlotImagePrompt(item, u, curVars).blockTxt); showToast("📋 已复制生图 Tag！", "success"); };
        box.querySelector("#st-det-gen-btn").onclick = (e) => { syncEditorBeforeGen(); silentGenerateImageForItem(item, e.target); };

        const editArea = box.querySelector("#st-det-edit-area");
        box.querySelector("#st-det-toggle-edit").onclick = () => { editArea.style.display = editArea.style.display === "none" ? "block" : "none"; };

        let tempLock = lockedVal;
        const slider = box.querySelector("#st-ed-slider"), sliderLbl = box.querySelector("#st-ed-slider-lbl");
        slider.oninput = () => { tempLock = parseInt(slider.value, 10); sliderLbl.textContent = `${tempLock}% (Lv.${tier6(tempLock) + 1})`; };
        box.querySelector("#st-ed-unlock").onclick = () => { tempLock = null; delete curVars.上帝强制锁定[item.editKey]; sliderLbl.textContent = `已解除锁定`; saveChatCache(curVars); renderBody(); };
        box.querySelector("#st-ed-pin").onclick = (e) => {
            userSettings.pinnedItems[item.editKey] = !userSettings.pinnedItems[item.editKey]; saveSettings();
            e.target.textContent = userSettings.pinnedItems[item.editKey] ? "📌 已锁文案" : "📌 锁死文案";
            e.target.style.background = userSettings.pinnedItems[item.editKey] ? "#f59e0b" : "rgba(255,255,255,0.12)";
        };
        box.querySelector("#st-ed-reset").onclick = () => { pushUndo(); delete curVars.按钮详情[item.editKey]; delete curVars.上帝强制锁定[item.editKey]; saveChatCache(curVars); renderBody(); modal.style.display = "none"; };
        box.querySelector("#st-ed-save").onclick = () => {
            viewingHistoryFloor = null; pushUndo();
            if (tempLock !== null) { curVars.上帝强制锁定[item.editKey] = tempLock; if (item.editKey === "档案_性欲") curVars.档案.性欲值 = tempLock; }
            const stg = box.querySelector("#st-ed-stage").value.trim(), dsc = box.querySelector("#st-ed-desc").value.trim(), tht = box.querySelector("#st-ed-thought").value.trim();
            if (item.editKey === "档案_概貌") curVars.档案.概貌描述 = dsc;
            if (item.editKey === "档案_心声") curVars.档案.实时心声 = tht || dsc;
            if (item.editKey === "外在_脸") curVars.外在.脸 = stg || dsc.slice(0, 48);
            if (item.editKey === "外在_上身") curVars.外在.上身 = stg || dsc.slice(0, 48);
            if (item.editKey === "外在_下身") curVars.外在.下身 = stg || dsc.slice(0, 48);
            if (item.editKey === "外在_脚") curVars.外在.脚 = stg || dsc.slice(0, 48);
            curVars.按钮详情[item.editKey] = { ...(curVars.按钮详情[item.editKey] || {}), stage: stg, desc: dsc, thought: tht, _savedFloor: safeCtx()?.chat?.length || 0, _savedStage: tempLock !== null ? (tier6(tempLock) + 1) : item.stageIdx };
            queueChangeForNextTurn(`【${u}的${item.cleanTitle}状态更新】：变为「${stg}」，${dsc.replace(/\n+/g, " ").slice(0, 110)}。请在本轮正文中体现！`);
            saveChatCache(curVars); renderBody(); modal.style.display = "none"; showToast("💾 修改已保存并同步正文！", "success");
        };
    }

    function openAlbumModal() {
        const modal = document.getElementById("st-v5-modal"); if (!modal) return;
        const tc = THEMES[userSettings.theme] || THEMES["魅魔粉"], box = modal.querySelector(".st-modal-box"), album = curVars.专属相册 || [];
        box.style.background = tc.bg; box.style.border = tc.border; box.style.color = tc.text;
        box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,0.15);flex-wrap:wrap;gap:6px;"><b style="color:#fde047;font-size:14px;">📸 本局生图记录 (${album.length}张)</b><div style="display:flex;gap:5px;"><button id="st-alb-lib" type="button" class="st-pill-btn" style="color:#a6e3a1;">🖼️ 本地底图库</button><button id="st-alb-pool" type="button" class="st-pill-btn" style="color:#67e8f9;">🗂️ 全局轮换图池</button><button id="st-alb-close" type="button" style="background:#ff003c;color:#fff;border:none;border-radius:7px;padding:3px 9px;cursor:pointer;">✕</button></div></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(125px,1fr));gap:8px;margin-top:10px;max-height:60vh;overflow-y:auto;">${album.length === 0 ? `<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:30px;">本局暂未生成新图，可点击右上角打开本地底图库或全局图池！</div>` : album.map(g => `<div style="background:rgba(0,0,0,0.45);border:1px solid rgba(244,114,182,0.4);border-radius:8px;padding:5px;display:flex;flex-direction:column;gap:4px;"><div style="height:95px;background:#08040e;border-radius:6px;overflow:hidden;"><img class="st-alb-img" data-db="${escHtml(g.dbKey)}" src="${escHtml(queryImportedImage(g.dbKey) || "")}" style="width:100%;height:100%;object-fit:cover;cursor:zoom-in;"></div><div style="font-size:10px;color:#fde047;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(g.title)} (Lv.${g.stageIdx || 1})</div></div>`).join("")}</div>`;
        modal.style.display = "flex";
        box.querySelector("#st-alb-close").onclick = () => { modal.style.display = "none"; };
        box.querySelector("#st-alb-lib").onclick = () => { modal.style.display = "none"; openLocalImageLibraryModal(); };
        box.querySelector("#st-alb-pool").onclick = () => { modal.style.display = "none"; openPoolManagerModal("ALL"); };
        box.querySelectorAll(".st-alb-img").forEach(async (im) => { im.onclick = () => { if (im.src) openFullscreenLightbox(im.src); }; if (!im.getAttribute("src") && im.getAttribute("data-db")) { const d = await fetchImageAsyncFromDB(im.getAttribute("data-db")); if (d) im.src = d; } });
    }

    function openBatchGenModal() {
        const u = detectProtagonistName(curVars), cats = buildThreeCategories(u, curVars).categories;
        let picker = document.getElementById("st-v49-batch-modal");
        if (!picker) { picker = document.createElement("div"); picker.id = "st-v49-batch-modal"; picker.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:12px;"; document.body.appendChild(picker); }
        const selected = new Set(); (cats.find(c => c.title === activeCat) || cats[1]).items.forEach(it => selected.add(it.editKey));
        const renderPicker = () => {
            picker.innerHTML = `<div style="background:linear-gradient(160deg,#27153b,#0d0618);border:2px solid #f472b6;border-radius:16px;padding:14px;width:94vw;max-width:460px;max-height:86vh;color:#fff;display:flex;flex-direction:column;gap:8px;"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.15);padding-bottom:8px;"><b style="color:#fde047;font-size:13.5px;">🎨 批量生图 (${escHtml(u)} · ${escHtml(curVars.角色?.手动锁定种族 || "人类")})</b><button id="st-bg-close" type="button" style="background:#ff003c;color:#fff;border:none;border-radius:7px;padding:3px 9px;cursor:pointer;">✕</button></div><div style="display:flex;gap:5px;flex-wrap:wrap;"><button type="button" id="st-bg-outer" class="st-pill-btn">👗 外在4键</button><button type="button" id="st-bg-inner" class="st-pill-btn">🌸 内在5键</button><button type="button" id="st-bg-all" class="st-pill-btn">🌟 全选14键</button><button type="button" id="st-bg-none" class="st-pill-btn">🧹 清空</button></div><div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">${cats.map(cat => `<div style="background:rgba(0,0,0,0.35);border:1px solid rgba(244,114,182,0.28);border-radius:10px;padding:8px;"><div style="font-size:12px;color:#fde047;font-weight:bold;margin-bottom:6px;">${cat.icon} ${cat.title}</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">${cat.items.map(it => { const sel = selected.has(it.editKey); return `<button type="button" class="st-bg-it" data-k="${it.editKey}" style="background:${sel ? 'linear-gradient(135deg,#ec4899,#8b5cf6)' : 'rgba(255,255,255,0.08)'};color:#fff;border:1px solid ${sel ? '#fde047' : 'rgba(255,255,255,0.15)'};border-radius:8px;padding:6px 4px;font-size:11.5px;font-weight:bold;cursor:pointer;">${sel ? "✅ " : ""}${it.cleanTitle}(Lv.${it.stageIdx})</button>`; }).join("")}</div></div>`).join("")}</div><div style="display:flex;justify-content:space-between;align-items:center;padding-top:6px;border-top:1px solid rgba(255,255,255,0.12);"><span style="font-size:12px;color:#a6e3a1;">已选 <b>${selected.size}</b> 项</span><button type="button" id="st-bg-run" style="background:linear-gradient(135deg,#f59e0b,#ec4899);color:#fff;border:none;border-radius:9px;padding:7px 18px;font-weight:bold;cursor:pointer;">🚀 依次生成</button></div></div>`;
            picker.querySelector("#st-bg-close").onclick = () => { picker.style.display = "none"; };
            picker.querySelectorAll(".st-bg-it").forEach(b => { b.onclick = () => { const k = b.getAttribute("data-k"); selected.has(k) ? selected.delete(k) : selected.add(k); renderPicker(); }; });
            picker.querySelector("#st-bg-outer").onclick = () => { selected.clear(); cats[1].items.forEach(i => selected.add(i.editKey)); renderPicker(); };
            picker.querySelector("#st-bg-inner").onclick = () => { selected.clear(); cats[2].items.forEach(i => selected.add(i.editKey)); renderPicker(); };
            picker.querySelector("#st-bg-all").onclick = () => { cats.forEach(c => c.items.forEach(i => selected.add(i.editKey))); renderPicker(); };
            picker.querySelector("#st-bg-none").onclick = () => { selected.clear(); renderPicker(); };
            picker.querySelector("#st-bg-run").onclick = async () => {
                if (!selected.size) return; picker.style.display = "none";
                const queue = []; cats.forEach(c => c.items.forEach(it => { if (selected.has(it.editKey)) queue.push(it); }));
                isBatchGeneratingAll = true;
                for (let i = 0; i < queue.length; i++) { if (!isBatchGeneratingAll) break; renderBody(); await silentGenerateImageForItem(queue[i], null); await new Promise(r => setTimeout(r, 1000)); }
                isBatchGeneratingAll = false; renderBody(); showToast("🎉 批量生图完成！", "success");
            };
        };
        renderPicker(); picker.style.display = "flex";
    }

    // =========================================================================
    // ⚙️ 设置中心
    // =========================================================================
    function renderSettingsView(bodyEl) {
        const tc = THEMES[userSettings.theme] || THEMES["魅魔粉"], u = detectProtagonistName(curVars);
        const patches = userSettings.installedPatches || [], initLibCnt = getPureInitialLibraryKeys().length, poolCnt = (userSettings.reusableImgPool || []).length;
        const diffOpts = Object.entries(DIFFICULTY_PRESETS).map(([k, v]) => `<option value="${k}" ${userSettings.difficultyMode === k ? "selected" : ""}>${v.label}</option>`).join("");

        bodyEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.15);padding-bottom:8px;">
                <b style="font-size:14.5px;color:#fde047;">⚙️ 状态栏设置（点击板块标题可隐藏/展开）</b>
                <button id="st-cfg-back" type="button" style="background:${tc.prim};color:#111;border:none;border-radius:8px;padding:4px 12px;font-weight:bold;cursor:pointer;">返回 ✕</button>
            </div>
            <div class="st-cfg-fold-sec" data-sec="sec_1" style="background:rgba(0,0,0,0.38);border:1px solid rgba(244,114,182,0.32);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:8px;">
                <div class="st-cfg-sec-hdr" style="font-weight:bold;color:#f9e2af;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;"><span>🎨 一、主题、主角与升阶难易度</span></div>
                <div class="st-cfg-sec-body" style="display:flex;flex-direction:column;gap:8px;">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div><div style="font-size:11px;color:#cbd5e1;margin-bottom:3px;">主题配色：</div><select id="st-cfg-theme" style="width:100%;background:#111;color:#fff;border:1px solid #f472b6;border-radius:6px;padding:5px;">${Object.keys(THEMES).map(k => `<option value="${k}" ${userSettings.theme === k ? "selected" : ""}>${k}</option>`).join("")}</select></div>
                        <div><div style="font-size:11px;color:#cbd5e1;margin-bottom:3px;">监控主角真名：</div><input id="st-cfg-role" value="${escHtml(curVars.角色?.手动锁定真名 || u)}" placeholder="留空自动识别" style="width:100%;box-sizing:border-box;background:#111;color:#fde047;border:1px solid #67e8f9;border-radius:6px;padding:5px 7px;"></div>
                    </div>
                    <div><div style="font-size:11px;color:#fde047;font-weight:bold;margin-bottom:3px;">🎚️ 升阶难易度倍率：</div><select id="st-cfg-diff" style="width:100%;background:#111;color:#fde047;border:1px solid #fde047;border-radius:6px;padding:5px;font-weight:bold;">${diffOpts}</select></div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button id="st-cfg-edit-ledger" type="button" class="st-pill-btn" style="color:#fde047;border-color:#fde047;">🔢 手改总账与体内含量</button>
                        <button id="st-cfg-holos" type="button" class="st-pill-btn">🔬 双全息台: ${userSettings.showHolos ? "开启" : "关闭"}</button>
                        <button id="st-cfg-compact" type="button" class="st-pill-btn">📇 极简卡片: ${userSettings.compactCards ? "开启" : "关闭"}</button>
                        <button id="st-cfg-inject" type="button" class="st-pill-btn">📡 双向正文同步: ${userSettings.injectPrompt ? "开启" : "关闭"}</button>
                        <button id="st-cfg-preview-inj" type="button" class="st-pill-btn" style="color:#67e8f9;">👁️ 预览指令</button>
                    </div>
                </div>
            </div>
            <div class="st-cfg-fold-sec" data-sec="sec_2" style="background:rgba(0,0,0,0.38);border:1px solid rgba(103,232,249,0.32);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:8px;">
                <div class="st-cfg-sec-hdr" style="font-weight:bold;color:#67e8f9;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;"><span>🖼️ 二、生图格式、本地底图库与永久轮换图池</span></div>
                <div class="st-cfg-sec-body" style="display:flex;flex-direction:column;gap:8px;">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                        <span style="font-size:11px;color:#cbd5e1;">生图格式：</span>
                        <select id="st-cfg-zhj-mode" style="background:#111;color:#fde047;border:1px solid #10b981;border-radius:6px;padding:4px 6px;font-size:11.5px;">
                            <option value="comfy_tag" ${userSettings.zhjBackendMode === "comfy_tag" ? "selected" : ""}>ComfyUI 标准 (<image>包裹)</option>
                            <option value="comfy_scene_uc" ${userSettings.zhjBackendMode === "comfy_scene_uc" ? "selected" : ""}>ComfyUI 带负面词 (Scene+UC)</option>
                            <option value="comfy_hash_only" ${userSettings.zhjBackendMode === "comfy_hash_only" ? "selected" : ""}>ComfyUI 纯 image###</option>
                            <option value="nai_original" ${userSettings.zhjBackendMode === "nai_original" ? "selected" : ""}>NovelAI 原版格式</option>
                        </select>
                        <button id="st-cfg-rand" type="button" class="st-pill-btn" style="color:#fde047;">🎲 自动轮换: ${userSettings.poolRandomEnabled ? "开" : "关"}</button>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <button id="st-cfg-open-lib" type="button" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:1px solid #a7f3d0;border-radius:8px;padding:7px 8px;font-size:11.5px;font-weight:bold;cursor:pointer;">🖼️ 本地图库管理器 (${initLibCnt}张底图)</button>
                        <button id="st-cfg-open-pool" type="button" style="background:linear-gradient(135deg,#06b6d4,#3b82f6);color:#fff;border:1px solid #93c5fd;border-radius:8px;padding:7px 8px;font-size:11.5px;font-weight:bold;cursor:pointer;">🗂️ 永久轮换图池 (${poolCnt}张生图)</button>
                    </div>
                </div>
            </div>
            <div class="st-cfg-fold-sec" data-sec="sec_3" style="background:rgba(0,0,0,0.38);border:1px solid rgba(251,191,36,0.35);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:7px;">
                <div class="st-cfg-sec-hdr" style="font-weight:bold;color:#fde047;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;"><span>🧩 三、热插拔扩展插件系统 (已装 ${patches.length} 个)</span></div>
                <div class="st-cfg-sec-body" style="display:flex;flex-direction:column;gap:7px;">
                    ${patches.length ? patches.map((p, idx) => `<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(0,0,0,0.45);border:1px solid ${p.disabled ? '#64748b' : '#fde047'};border-radius:7px;padding:5px 8px;font-size:11.5px;"><span style="color:${p.disabled ? '#94a3b8' : '#fde047'};font-weight:bold;">🧩 ${escHtml(p.name || `补丁 #${idx + 1}`)}</span><div style="display:flex;gap:5px;align-items:center;"><label style="cursor:pointer;font-size:11px;color:#86efac;"><input type="checkbox" class="st-pt-tog" data-idx="${idx}" ${p.disabled ? "" : "checked"}> 启用</label><button type="button" class="st-pt-del" data-idx="${idx}" style="background:#e11d48;color:#fff;border:none;border-radius:5px;padding:2px 7px;font-size:10.5px;cursor:pointer;">🗑️</button></div></div>`).join("") : `<div style="font-size:11px;color:#94a3b8;">暂未安装外部扩展补丁</div>`}
                    <input id="st-pt-name" placeholder="插件/补丁名称" style="background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:5px 8px;color:#fff;font-size:11.5px;">
                    <textarea id="st-pt-code" rows="3" placeholder="粘贴扩展补丁 JS 代码（支持 ST_PatchAPI）..." style="background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:6px 8px;color:#a6e3a1;font-family:Consolas,monospace;font-size:11px;"></textarea>
                    <button id="st-pt-install" type="button" style="background:linear-gradient(135deg,#fde047,#f59e0b);color:#111;border:none;border-radius:7px;padding:6px;font-size:12px;font-weight:bold;cursor:pointer;">⚡ 安装并激活扩展补丁</button>
                </div>
            </div>
            <div class="st-cfg-fold-sec" data-sec="sec_4" style="background:rgba(0,0,0,0.38);border:1px solid rgba(192,132,252,0.32);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:6px;">
                <div class="st-cfg-sec-hdr" style="font-weight:bold;color:#d8b4fe;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;"><span>🤖 四、独立副 API 配置（留空自动用酒馆主API）</span></div>
                <div class="st-cfg-sec-body" style="display:flex;flex-direction:column;gap:6px;">
                    <label style="font-size:11px;color:#fde047;cursor:pointer;"><input type="checkbox" id="st-cfg-auto-api" ${userSettings.autoCallApiOnNewMsg ? "checked" : ""}> 每回合新消息自动调用AI重绘</label>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                        <input id="st-cfg-api-url" value="${escHtml(userSettings.apiUrl)}" placeholder="API 地址 (https://.../v1)" style="background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:5px 8px;color:#fff;font-size:11.5px;">
                        <input id="st-cfg-api-key" type="password" value="${escHtml(userSettings.apiKey)}" placeholder="API Key (sk-...)" style="background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:5px 8px;color:#fff;font-size:11.5px;">
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <input id="st-cfg-api-mod" value="${escHtml(userSettings.apiModel)}" placeholder="模型名 (如 gpt-4o-mini)" style="flex:1;min-width:120px;background:#111;border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:5px 8px;color:#fff;font-size:11.5px;">
                        <button id="st-cfg-fetch-mod" type="button" class="st-pill-btn">🔄 拉取模型</button>
                        <button id="st-cfg-api-save" type="button" class="st-pill-btn" style="background:${tc.prim};color:#111;">💾 保存API</button>
                    </div>
                    <select id="st-cfg-mod-sel" style="display:none;width:100%;background:#111;color:#fde047;border:1px solid #c084fc;border-radius:6px;padding:4px;"></select>
                </div>
            </div>
            <div class="st-cfg-fold-sec" data-sec="sec_5" style="background:rgba(0,0,0,0.38);border:1px solid rgba(255,255,255,0.18);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:6px;">
                <div class="st-cfg-sec-hdr" style="font-weight:bold;color:#a6e3a1;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;"><span>💾 五、存档导入导出与重置</span></div>
                <div class="st-cfg-sec-body" style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                    <button id="st-cfg-exp-save" type="button" class="st-pill-btn">📤 导出存档</button>
                    <button id="st-cfg-imp-save" type="button" class="st-pill-btn">📥 导入存档</button>
                    <input id="st-cfg-imp-save-file" type="file" accept=".json" style="display:none;">
                    <button id="st-cfg-clean-body" type="button" class="st-pill-btn" style="color:#86efac;">🛁 洗净精液/拔道具/整衣</button>
                    <button id="st-cfg-reset-all" type="button" class="st-pill-btn" style="color:#fda4af;border-color:#e11d48;">🔥 重置本局为初始态</button>
                </div>
            </div>
        </div>`;

        userSettings.collapsedCfgSections = userSettings.collapsedCfgSections || {};
        bodyEl.querySelectorAll(".st-cfg-fold-sec").forEach(secEl => {
            const secKey = secEl.getAttribute("data-sec"), hdr = secEl.querySelector(".st-cfg-sec-hdr"), bdy = secEl.querySelector(".st-cfg-sec-body");
            const pill = document.createElement("span");
            pill.style.cssText = "font-size:10px;color:#fde047;background:rgba(253,224,71,0.14);border:1px solid rgba(253,224,71,0.38);padding:1px 8px;border-radius:99px;";
            hdr.appendChild(pill);
            const applyFold = () => { const isCol = Boolean(userSettings.collapsedCfgSections[secKey]); pill.textContent = isCol ? "🔽 展开" : "🔼 收起"; bdy.style.display = isCol ? "none" : "flex"; secEl.style.gap = isCol ? "0px" : "8px"; };
            applyFold();
            hdr.onclick = () => { userSettings.collapsedCfgSections[secKey] = !userSettings.collapsedCfgSections[secKey]; saveSettings(); applyFold(); };
        });

        bodyEl.querySelector("#st-cfg-back").onclick = () => { isSettingsOpen = false; renderBody(); };
        bodyEl.querySelector("#st-cfg-theme").onchange = (e) => { userSettings.theme = e.target.value; saveSettings(); applyTheme(); renderBody(); };
        bodyEl.querySelector("#st-cfg-diff").onchange = (e) => { userSettings.difficultyMode = e.target.value; saveSettings(); showToast(`🎚️ 难度已切换为【${DIFFICULTY_PRESETS[userSettings.difficultyMode].label}】！`, "success"); };
        bodyEl.querySelector("#st-cfg-edit-ledger").onclick = openLedgerEditorModal;
        bodyEl.querySelector("#st-cfg-role").onchange = (e) => { pushUndo(); curVars.角色.手动锁定真名 = e.target.value.trim(); saveChatCache(curVars); showToast("🎯 监控主角已更新！", "success"); };
        bodyEl.querySelector("#st-cfg-holos").onclick = () => { userSettings.showHolos = !userSettings.showHolos; saveSettings(); renderSettingsView(bodyEl); };
        bodyEl.querySelector("#st-cfg-compact").onclick = () => { userSettings.compactCards = !userSettings.compactCards; saveSettings(); renderSettingsView(bodyEl); };
        bodyEl.querySelector("#st-cfg-rand").onclick = () => { userSettings.poolRandomEnabled = !userSettings.poolRandomEnabled; saveSettings(); renderSettingsView(bodyEl); };
        bodyEl.querySelector("#st-cfg-inject").onclick = () => { userSettings.injectPrompt = !userSettings.injectPrompt; saveSettings(); renderSettingsView(bodyEl); };
        bodyEl.querySelector("#st-cfg-preview-inj").onclick = async () => { const inj = buildBidirectionalPrompt(u, curVars); await navigator.clipboard.writeText(inj); alert("📡 当前后台注入给 AI 的实时双向同步指令（已复制）：\n\n" + inj); };
        bodyEl.querySelector("#st-cfg-zhj-mode").onchange = (e) => { userSettings.zhjBackendMode = e.target.value; saveSettings(); };
        bodyEl.querySelector("#st-cfg-open-lib").onclick = openLocalImageLibraryModal;
        bodyEl.querySelector("#st-cfg-open-pool").onclick = () => openPoolManagerModal("ALL");

        bodyEl.querySelectorAll(".st-pt-tog").forEach(chk => { chk.onchange = () => { const idx = Number(chk.getAttribute("data-idx")); if (userSettings.installedPatches[idx]) { userSettings.installedPatches[idx].disabled = !chk.checked; saveSettings(); executeStoredPatches(); renderSettingsView(bodyEl); } }; });
        bodyEl.querySelectorAll(".st-pt-del").forEach(btn => { btn.onclick = () => { userSettings.installedPatches.splice(Number(btn.getAttribute("data-idx")), 1); saveSettings(); executeStoredPatches(); renderSettingsView(bodyEl); }; });
        bodyEl.querySelector("#st-pt-install").onclick = () => {
            const code = bodyEl.querySelector("#st-pt-code").value.trim(); if (!code) { showToast("⚠️ 请粘贴补丁代码！", "warn"); return; }
            const name = bodyEl.querySelector("#st-pt-name").value.trim() || `补丁 #${patches.length + 1}`;
            userSettings.installedPatches.push({ name, code, disabled: false }); saveSettings(); executeStoredPatches(); renderSettingsView(bodyEl); showToast(`✅ 补丁【${name}】已激活！`, "success");
        };

        const modSel = bodyEl.querySelector("#st-cfg-mod-sel"), modInp = bodyEl.querySelector("#st-cfg-api-mod");
        bodyEl.querySelector("#st-cfg-fetch-mod").onclick = async (e) => {
            const { modelsUrl } = getNormalizedApiUrls(bodyEl.querySelector("#st-cfg-api-url").value.trim());
            const rawK = bodyEl.querySelector("#st-cfg-api-key").value.trim();
            if (!modelsUrl) { showToast("⚠️ 请先填写 API 地址！", "warn"); return; }
            e.target.textContent = "⏳拉取中...";
            try {
                const res = await fetch(modelsUrl, { headers: rawK ? { "Authorization": `Bearer ${rawK}` } : {} });
                const list = ((await res.json())?.data || []).map(m => typeof m === "string" ? m : (m?.id || m?.name)).filter(Boolean);
                if (!list.length) throw new Error("未找到模型");
                modSel.innerHTML = list.map(id => `<option value="${escHtml(id)}">${escHtml(id)}</option>`).join("");
                modSel.style.display = "block"; modInp.value = list[0]; modSel.onchange = () => { modInp.value = modSel.value; };
                e.target.textContent = `✅(${list.length})`;
            } catch (err) { e.target.textContent = "❌失败"; showToast("❌ 拉取失败：" + err.message, "error"); }
        };
        bodyEl.querySelector("#st-cfg-api-save").onclick = () => {
            userSettings.apiUrl = bodyEl.querySelector("#st-cfg-api-url").value.trim();
            userSettings.apiKey = bodyEl.querySelector("#st-cfg-api-key").value.trim();
            userSettings.apiModel = modInp.value.trim();
            userSettings.autoCallApiOnNewMsg = bodyEl.querySelector("#st-cfg-auto-api").checked;
            saveSettings(); showToast("💾 副 API 配置已保存！", "success");
        };

        bodyEl.querySelector("#st-cfg-exp-save").onclick = () => {
            const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(curVars, null, 2)], { type: "application/json" })); a.download = `状态栏存档_${u}_${Date.now()}.json`; a.click();
        };
        const impSaveBtn = bodyEl.querySelector("#st-cfg-imp-save"), impSaveFile = bodyEl.querySelector("#st-cfg-imp-save-file");
        impSaveBtn.onclick = () => impSaveFile.click();
        impSaveFile.onchange = async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            try { pushUndo(); curVars = normalizeVars(JSON.parse(await f.text())); saveChatCache(curVars); isSettingsOpen = false; renderBody(); showToast("✅ 存档导入成功！", "success"); } catch (err) { showToast("❌ 存档格式错误", "error"); }
        };
        bodyEl.querySelector("#st-cfg-clean-body").onclick = () => {
            pushUndo(); const curLen = safeCtx()?.chat?.length || 0;
            curVars.储精 = { 口内毫升: 0, 胸部蓄乳毫升: 0, 小穴毫升: 0, 子宫毫升: 0, 屁眼毫升: 0 };
            curVars.档案.性欲值 = 0; curVars.档案.快感值 = 0; curVars._manualLustBoostFloor = curLen;
            curVars.手动储精基准楼层 = curLen; curVars.手动储精基准快照 = JSON.parse(JSON.stringify(curVars.储精));
            curVars.内在.穴内道具 = "无"; curVars.内在.后庭道具 = "无"; userSettings.clothDurability = 100;
            queueChangeForNextTurn(`${u}已洗净残留精液、取出体内道具，并换上整洁完好的衣服`);
            saveSettings(); saveChatCache(curVars); isSettingsOpen = false; renderBody(); showToast("🛁 已洗净精液并恢复整洁衣装！", "success");
        };
        bodyEl.querySelector("#st-cfg-reset-all").onclick = () => {
            if (!confirm("确定重置当前角色的总账、体内含量与全部状态为初始清白态吗？")) return;
            pushUndo(); const curLen = safeCtx()?.chat?.length || 0;
            const keepRace = curVars.角色?.手动锁定种族 || "人类", keepAnchor = curVars.角色?.锁定外貌锚点 || "";
            curVars = getInitialVars(); curVars.角色.手动锁定种族 = keepRace; curVars.角色.锁定外貌锚点 = keepAnchor;
            curVars.排泄 = { 膀胱毫升: 0, 肠道克数: 0, 本轮失禁状态: "" };
            curVars.手动总账基准楼层 = curLen; curVars.手动总账基准快照 = JSON.parse(JSON.stringify(curVars.计数));
            curVars.手动储精基准楼层 = curLen; curVars.手动储精基准快照 = JSON.parse(JSON.stringify(curVars.储精));
            curVars.手动排泄基准楼层 = curLen; curVars.手动排泄基准快照 = JSON.parse(JSON.stringify(curVars.排泄));
            userSettings.clothDurability = 100; saveSettings(); saveChatCache(curVars); isSettingsOpen = false; renderBody();
            showToast("🌸 已重置为初始清白态！", "success");
        };
    }

    // =========================================================================
    // 🏛️ 主面板渲染 & 个位数细腻把玩交互 + 100% 满溢强制正文失禁喷出！
    // =========================================================================
    function renderBody() {
        const bodyEl = document.getElementById("st-v5-body"), tabsEl = document.getElementById("st-v5-tabs"), titleEl = document.getElementById("st-v5-title");
        if (!bodyEl || !tabsEl) return;

        const tc = THEMES[userSettings.theme] || THEMES["魅魔粉"], u = detectProtagonistName(curVars);
        const built = buildThreeCategories(u, curVars);
        latestStatus = { categories: built.categories };
        const curves = built.curves, diffShort = DIFFICULTY_PRESETS[userSettings.difficultyMode]?.short || "3x标准";

        if (titleEl) titleEl.innerHTML = `✨ <span style="color:#fde047;">${escHtml(u)}</span> <span style="font-size:10.5px;color:${tc.sub};font-weight:normal;">[${escHtml(curVars.角色?.手动锁定种族 || "人类")} · ${diffShort}${viewingHistoryFloor !== null ? ` · 回溯#${viewingHistoryFloor}` : ""}]</span>`;
        if (isSettingsOpen) { tabsEl.style.display = "none"; renderSettingsView(bodyEl); return; }

        tabsEl.style.display = "grid";
        const cats = latestStatus.categories;
        if (!cats.some(c => c.title === activeCat)) activeCat = "档案";

        tabsEl.innerHTML = cats.map(c => {
            const act = c.title === activeCat;
            return `<button type="button" class="st-tri-tab" data-cat="${c.title}" style="padding:7px 6px;border-radius:10px;border:${act ? `2px solid ${tc.prim}` : '1px solid rgba(255,255,255,0.12)'};background:${act ? tc.hi : 'rgba(0,0,0,0.32)'};color:${act ? '#fff' : tc.sub};cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;font-size:12.5px;font-weight:bold;transition:all 0.15s;"><span>${c.icon}</span><span>${c.title}</span></button>`;
        }).join("");
        tabsEl.querySelectorAll(".st-tri-tab").forEach(btn => { btn.onclick = () => { activeCat = btn.getAttribute("data-cat"); renderBody(); }; });

        const curCatObj = cats.find(c => c.title === activeCat) || cats[0];
        const patchWidgetsHtml = customTopWidgets.map(w => { try { return w.renderFn(curVars, u) || ""; } catch (e) { return ""; } }).join("");
        const histBanner = viewingHistoryFloor !== null ? `<div style="margin-bottom:8px;background:rgba(245,158,11,0.28);border:1px solid #fde047;border-radius:9px;padding:5px 10px;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;"><span style="color:#fef08a;font-weight:bold;">🕰️ 正在回溯第 #${viewingHistoryFloor} 层状态</span><button type="button" id="st-back-live" style="background:#fde047;color:#111;border:none;border-radius:5px;padding:2px 8px;font-weight:bold;cursor:pointer;">返回实时</button></div>` : "";
        const holoHtml = !userSettings.showHolos ? "" : activeCat === "外在" ? buildOuterHoloScannerHTML(curVars, curves) : activeCat === "内在" ? buildInnerXRayHTML(curVars, curves) : "";

        bodyEl.innerHTML = `
            ${histBanner}
            <div style="margin-bottom:8px;background:rgba(0,0,0,0.42);border:1px solid rgba(103,232,249,0.38);border-radius:11px;padding:7px 9px;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">
                    <span style="font-size:11px;color:#67e8f9;font-weight:bold;">🧬 种族:</span>
                    <input id="st-race-inp" value="${escHtml(curVars.角色?.手动锁定种族 || "人类")}" placeholder="如:人类/女鬼/龙娘/不可名状" style="width:86px;background:#111;color:#fde047;border:1px solid #67e8f9;border-radius:6px;padding:3px 6px;font-size:11.5px;font-weight:bold;">
                    <input id="st-anchor-inp" value="${escHtml(curVars.角色?.锁定外貌锚点 || "")}" placeholder="锁定特征(如:白发 双穴 四眼)" style="flex:1;min-width:105px;background:#111;color:#fbcfe8;border:1px solid rgba(244,114,182,0.45);border-radius:6px;padding:3px 6px;font-size:11px;">
                    <button type="button" id="st-race-lock-btn" style="background:linear-gradient(135deg,#ec4899,#8b5cf6);color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:bold;cursor:pointer;">🔒锁锚点</button>
                    <button type="button" id="st-smart-complement-btn" style="background:linear-gradient(135deg,#10b981,#06b6d4);color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:bold;cursor:pointer;">🎯补全外貌</button>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap;">
                    <span style="font-size:10.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46%;">${escHtml(curVars.角色?.AI补全外貌中文 || curVars.角色?.外貌中文摘要 || "默认外貌")}</span>
                    <div style="display:flex;gap:4px;align-items:center;">
                        <button type="button" id="st-btn-ledger" class="st-pill-btn" style="padding:2px 7px;font-size:10px;color:#fde047;border-color:#fde047;">💎总账(${curves.totalActs})</button>
                        <button type="button" id="st-btn-pool" class="st-pill-btn" style="padding:2px 7px;font-size:10px;color:#86efac;border-color:#10b981;">🗂️图池(${(userSettings.reusableImgPool || []).length})</button>
                        <button type="button" id="st-btn-ai-all" class="st-pill-btn" style="padding:2px 7px;font-size:10px;color:#67e8f9;border-color:#67e8f9;">🤖重绘</button>
                        <button type="button" id="st-btn-gen-all" class="st-pill-btn" style="padding:2px 7px;font-size:10px;color:#fbcfe8;border-color:#f472b6;">${isBatchGeneratingAll ? "🛑停止" : "🎨生图"}</button>
                    </div>
                </div>
            </div>
            ${patchWidgetsHtml}
            ${customDirectorButtons.length ? `<div id="st-patch-dir-bar" style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;"></div>` : ""}
            ${holoHtml}
            <div style="font-size:11.5px;color:${tc.sub};margin-bottom:6px;padding:0 2px;">${curCatObj.icon} <b>${curCatObj.title}</b> · ${escHtml(curCatObj.summary)}</div>
            <div id="st-cards-wrap" style="display:${userSettings.wideGridCards ? 'grid' : 'flex'};${userSettings.wideGridCards ? 'grid-template-columns:repeat(auto-fill,minmax(220px,1fr));' : 'flex-direction:column;'}gap:8px;"></div>
        `;

        bodyEl.querySelector("#st-back-live")?.addEventListener("click", () => syncFromChat(null));

        const applyAnchorInputs = () => {
            viewingHistoryFloor = null; pushUndo();
            const oldRace = curVars.角色.手动锁定种族, oldAnchor = curVars.角色.锁定外貌锚点;
            const newRace = bodyEl.querySelector("#st-race-inp").value.trim() || "人类", newAnchor = bodyEl.querySelector("#st-anchor-inp").value.trim();
            curVars.角色.手动锁定种族 = newRace; curVars.角色.锁定外貌锚点 = newAnchor;
            if (oldRace !== newRace || oldAnchor !== newAnchor) {
                curVars.角色.AI补全外貌中文 = ""; curVars.角色.AI补全外貌英文Tag = ""; curVars.角色.AI补全种族英文Tag = "";
                Object.keys(curVars.按钮详情 || {}).forEach(k => {
                    if (!userSettings.pinnedItems?.[k]) { delete curVars.按钮详情[k].desc; delete curVars.按钮详情[k].thought; delete curVars.按钮详情[k].stage; }
                    delete curVars.按钮详情[k].forceLatestImg; delete curVars.按钮详情[k].imgUrl;
                });
                queueChangeForNextTurn(`【种族与身体特征变更】${u}当前的种族形态已锁定为【${newRace}】${newAnchor ? `，且具有身体特征：【${newAnchor}】` : ""}！`);
            }
            extractComplementaryAppearance(u, curVars); saveChatCache(curVars);
        };
        bodyEl.querySelector("#st-race-lock-btn").onclick = () => { applyAnchorInputs(); renderBody(); showToast(`🔒 已锁定【${curVars.角色.手动锁定种族}】！`, "success"); };
        bodyEl.querySelector("#st-smart-complement-btn").onclick = (e) => { applyAnchorInputs(); triggerSmartAnchorComplementExtract(e.target); };
        bodyEl.querySelector("#st-btn-ledger").onclick = openLedgerEditorModal;
        bodyEl.querySelector("#st-btn-pool").onclick = () => openPoolManagerModal("ALL");
        bodyEl.querySelector("#st-btn-ai-all").onclick = (e) => triggerBatchAiRedrawAll(e.target);
        bodyEl.querySelector("#st-btn-gen-all").onclick = () => { if (isBatchGeneratingAll) { isBatchGeneratingAll = false; renderBody(); return; } openBatchGenModal(); };

        const patchDirBar = bodyEl.querySelector("#st-patch-dir-bar");
        if (patchDirBar) customDirectorButtons.forEach(b => { const btn = document.createElement("button"); btn.type = "button"; btn.className = "st-pill-btn"; btn.style.color = "#fde047"; btn.textContent = b.label; btn.onclick = () => b.onClickFn(window.ST_PatchAPI); patchDirBar.appendChild(btn); });

        // ★ 个位数微幅提升辅助函数（每次点击仅提升 +2% ~ +5% 个位数！）
        const boostTinyLust = (lustAdd, pleasAdd = 3) => {
            curVars.档案.性欲值 = Math.min(100, safeNum(curVars.档案.性欲值) + lustAdd);
            curVars.档案.快感值 = Math.min(100, safeNum(curVars.档案.快感值) + pleasAdd);
            curVars._manualLustBoostFloor = safeCtx()?.chat?.length || 0;
        };

        // 1. 外在全息躯体把玩（个位数提升 +2% ~ +4%）
        bodyEl.querySelector("#st-outer-mode-toggle")?.addEventListener("click", () => {
            outerPlayMode = !outerPlayMode; renderBody();
            showToast(outerPlayMode ? "👆 已开启【外在把玩模式】：每次轻触微升个位数性欲" : "🔍 已切回【详情模式】", "info");
        });
        bodyEl.querySelectorAll(".st-outer-hotspot").forEach(hs => {
            hs.onclick = () => {
                const key = hs.getAttribute("data-key");
                if (outerPlayMode) {
                    viewingHistoryFloor = null; pushUndo();
                    if (key === "外在_脸") {
                        boostTinyLust(2, 2);
                        curVars.外在.脸 = "脸颊与耳根受轻抚微微泛起淡粉";
                        queueChangeForNextTurn(`轻轻抚摸${u}的脸颊与耳根，令她情欲微动(性欲${curVars.档案.性欲值}%)`);
                        showToast(`👆 轻抚脸颊，性欲 +2% (当前 ${curVars.档案.性欲值}%)`, "info", 1800);
                    } else if (key === "外在_上身") {
                        boostTinyLust(3, 3);
                        userSettings.clothDurability = Math.max(0, safeNum(userSettings.clothDurability, 100) - 8);
                        curVars.外在.上身 = userSettings.clothDurability === 0 ? "上衣已褪去，胸腹裸露" : "上衣被揉弄得微乱";
                        saveSettings();
                        queueChangeForNextTurn(`隔衣轻抚并拉扯${u}的上身衣物（衣装完好度 ${userSettings.clothDurability}%，性欲${curVars.档案.性欲值}%）`);
                        showToast(`👆 抚摸撩弄上身，性欲 +3% (完好度 ${userSettings.clothDurability}%)`, "warn", 1800);
                    } else if (key === "外在_下身") {
                        boostTinyLust(4, 4);
                        userSettings.clothDurability = Math.max(0, safeNum(userSettings.clothDurability, 100) - 8);
                        curVars.外在.下身 = userSettings.clothDurability === 0 ? "下身衣物已褪去" : "下装衣摆被轻轻撩动";
                        saveSettings();
                        queueChangeForNextTurn(`轻撩${u}的下身衣摆摩挲大腿与臀侧（衣装完好度 ${userSettings.clothDurability}%，性欲${curVars.档案.性欲值}%）`);
                        showToast(`👆 撩弄下身，性欲 +4% (当前 ${curVars.档案.性欲值}%)`, "warn", 1800);
                    } else if (key === "外在_脚") {
                        boostTinyLust(2, 3);
                        curVars.外在.脚 = "足尖与脚踝受轻触微微蜷缩";
                        queueChangeForNextTurn(`轻握摩挲${u}敏感的脚踝与足尖（性欲${curVars.档案.性欲值}%）`);
                        showToast(`👆 摩挲足尖，性欲 +2% (当前 ${curVars.档案.性欲值}%)`, "info", 1800);
                    }
                    delete curVars.按钮详情[key]?.desc;
                    saveChatCache(curVars); renderBody(); return;
                }
                const hit = cats.find(c => c.title === "外在")?.items.find(it => it.editKey === key);
                if (hit) showItemDetailModal(hit);
            };
        });

        // 2. 内在全息 X-Ray 把玩（个位数提升 + 膀胱/肠道每次仅涨 3% 个位数，达到 100% 时不私自清空，直接强制下一轮正文失禁喷出！）
        bodyEl.querySelector("#st-xray-mode-toggle")?.addEventListener("click", () => {
            xrayPlayMode = !xrayPlayMode; renderBody();
            showToast(xrayPlayMode ? "👆 已开启【内在把玩模式】：每次按压微升个位数，蓄满100%将在正文失禁喷出！" : "🔍 已切回【详情模式】", "info");
        });
        bodyEl.querySelectorAll(".st-xray-hotspot").forEach(hs => {
            hs.onclick = () => {
                const key = hs.getAttribute("data-key"), curLen = safeCtx()?.chat?.length || 0;
                if (xrayPlayMode) {
                    viewingHistoryFloor = null; pushUndo();
                    if (key === "_膀胱") {
                        // 每次按压仅 +15ml (占 500ml 的 3%，纯个位数增长！)
                        curVars.排泄.膀胱毫升 = Math.min(BLADDER_MAX_ML, safeNum(curVars.排泄.膀胱毫升) + 15);
                        curVars.手动排泄基准楼层 = curLen; curVars.手动排泄基准快照 = JSON.parse(JSON.stringify(curVars.排泄));
                        boostTinyLust(3, 4);
                        const peePctNow = Math.round((curVars.排泄.膀胱毫升 / BLADDER_MAX_ML) * 100);
                        if (curVars.排泄.膀胱毫升 >= BLADDER_MAX_ML) {
                            queueChangeForNextTurn(`【🚨膀胱100%爆满强制失禁！】${u}的膀胱已被挤压蓄满至极限（${BLADDER_MAX_ML}/${BLADDER_MAX_ML}ml · 100%），尿道括约肌彻底崩溃失守，必须在本轮正文中立刻描写她再也憋不住、滚烫尿液当场失控狂喷而出的羞耻失禁场面！`);
                            showToast(`🚨 膀胱已达 100% 极限 (${BLADDER_MAX_ML}ml)！下一轮正文将强制失禁喷出！`, "error", 3200);
                        } else {
                            queueChangeForNextTurn(`按压压迫${u}的小腹膀胱位置，尿意微涨至 ${curVars.排泄.膀胱毫升}/${BLADDER_MAX_ML}ml (${peePctNow}%)`);
                            showToast(`💧 按压膀胱，尿意 +3% (当前 ${peePctNow}% · ${curVars.排泄.膀胱毫升}ml)`, "warn", 1800);
                        }
                        delete curVars.按钮详情["内在_穴"]?.desc;
                    } else if (key === "_肠道") {
                        // 每次按压仅 +12g (占 400g 的 3%，纯个位数增长！)
                        curVars.排泄.肠道克数 = Math.min(BOWEL_MAX_G, safeNum(curVars.排泄.肠道克数) + 12);
                        curVars.手动排泄基准楼层 = curLen; curVars.手动排泄基准快照 = JSON.parse(JSON.stringify(curVars.排泄));
                        boostTinyLust(3, 4);
                        const pooPctNow = Math.round((curVars.排泄.肠道克数 / BOWEL_MAX_G) * 100);
                        if (curVars.排泄.肠道克数 >= BOWEL_MAX_G) {
                            queueChangeForNextTurn(`【🚨肠道100%爆满强制失禁！】${u}的结肠与直肠已被挤压蓄满至极限（${BOWEL_MAX_G}/${BOWEL_MAX_G}g · 100%），后庭括约肌彻底崩溃失守，必须在本轮正文中立刻描写她彻底憋不住、当场发生后庭排泄失禁喷涌而出的场面！`);
                            showToast(`🚨 肠道已达 100% 极限 (${BOWEL_MAX_G}g)！下一轮正文将强制失禁喷出！`, "error", 3200);
                        } else {
                            queueChangeForNextTurn(`按揉挤压${u}的腹部肠道位置，肠道坠胀感升至 ${curVars.排泄.肠道克数}/${BOWEL_MAX_G}g (${pooPctNow}%)`);
                            showToast(`💩 按压肠道，含量 +3% (当前 ${pooPctNow}% · ${curVars.排泄.肠道克数}g)`, "warn", 1800);
                        }
                        delete curVars.按钮详情["内在_屁眼"]?.desc;
                    } else if (key === "内在_子宫") {
                        if (safeNum(curVars.储精.子宫毫升) > 0) {
                            const sq = Math.min(10, curVars.储精.子宫毫升);
                            curVars.储精.子宫毫升 -= sq; curVars.储精.小穴毫升 += sq;
                            curVars.手动储精基准楼层 = curLen; curVars.手动储精基准快照 = JSON.parse(JSON.stringify(curVars.储精));
                            boostTinyLust(4, 5);
                            queueChangeForNextTurn(`隔着小腹按压${u}蓄精的子宫，将 ${sq}ml 白浊挤出宫口流入穴内`);
                            showToast(`👆 按压子宫挤出 ${sq}ml 白浊，性欲 +4%`, "warn", 1800);
                        } else {
                            boostTinyLust(4, 4);
                            queueChangeForNextTurn(`隔着小腹轻按${u}敏感的子宫位置（性欲${curVars.档案.性欲值}%）`);
                            showToast(`👆 轻按宫腔，性欲 +4% (当前 ${curVars.档案.性欲值}%)`, "info", 1800);
                        }
                    } else if (key === "内在_穴") {
                        boostTinyLust(5, 8);
                        queueChangeForNextTurn(`轻揉刺激${u}敏感的阴蒂与花唇（性欲${curVars.档案.性欲值}%，快感${curVars.档案.快感值}%）`);
                        showToast(`🌺 轻揉私处，性欲 +5% (当前 ${curVars.档案.性欲值}%)`, "info", 1800);
                    } else if (key === "内在_胸") {
                        curVars.储精.胸部蓄乳毫升 += 5;
                        boostTinyLust(3, 4);
                        queueChangeForNextTurn(`揉弄刺激${u}的胸乳与乳尖（性欲${curVars.档案.性欲值}%）`);
                        showToast(`🍒 揉弄胸乳，性欲 +3% (当前 ${curVars.档案.性欲值}%)`, "info", 1800);
                    } else {
                        boostTinyLust(3, 4);
                        queueChangeForNextTurn(`轻触挑逗了${u}的【${SLOTS_META[key]?.title || key}】（性欲${curVars.档案.性欲值}%）`);
                        showToast(`👆 挑逗【${SLOTS_META[key]?.title || key}】，性欲 +3%`, "info", 1800);
                    }
                    if (SLOTS_META[key]) delete curVars.按钮详情[key]?.desc;
                    saveChatCache(curVars); renderBody(); return;
                }
                const targetModalKey = key === "_膀胱" ? "内在_穴" : (key === "_肠道" ? "内在_屁眼" : key);
                const hit = cats.find(c => c.title === "内在")?.items.find(it => it.editKey === targetModalKey);
                if (hit) showItemDetailModal(hit);
            };
        });

        // 渲染卡片
        const wrap = bodyEl.querySelector("#st-cards-wrap");
        curCatObj.items.forEach(item => {
            const card = document.createElement("div");
            card.className = `st-v28-card${userSettings.compactCards ? " st-compact-card" : ""}`;
            card.style.cssText = `background:${tc.card};border:${tc.cardBorder};border-radius:14px;padding:10px 12px;cursor:pointer;display:flex;gap:10px;align-items:center;`;
            const parts = safeStr(item.desc).split("💭"), prevObj = safeStr(parts[0]).replace(/【.*?】：/g, "").replace(/\n+/g, " ").trim().slice(0, 62);
            const prevTht = parts[1] ? parts[1].replace(/【.*?实时想法】：/g, "").replace(/[“”"*]/g, "").trim().slice(0, 48) : "";
            const cands = getSmartIsolatedPoolCandidates(item, curVars);

            card.innerHTML = `<div class="st-card-thumb-wrap" style="display:none;width:68px;height:68px;flex-shrink:0;border-radius:10px;overflow:hidden;border:1.5px solid ${tc.prim};background:#090510;position:relative;"><img style="width:100%;height:100%;object-fit:cover;display:block;"><span style="position:absolute;bottom:2px;right:2px;background:rgba(0,0,0,0.8);color:#fde047;font-size:8.5px;font-weight:bold;padding:0 4px;border-radius:4px;">Lv.${item.stageIdx}</span></div><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap;"><span style="color:#f9e2af;font-weight:bold;font-size:14px;">${item.cleanTitle}</span><span style="background:${tc.hi};border:1px solid ${tc.sec};color:#fff;padding:1px 8px;border-radius:6px;font-size:10.5px;font-weight:bold;">${escHtml(item.badge)}</span></div>${item.barHTML || ""}<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:2px;"><div style="flex:1;min-width:0;"><div class="st-card-preview" style="font-size:11.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(prevObj)}</div>${prevTht ? `<div class="st-card-preview" style="font-size:11px;color:#fbcfe8;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">💭 “${escHtml(prevTht)}”</div>` : ""}</div><div style="display:flex;gap:4px;flex-shrink:0;">${item.editKey === "档案_总账" ? `<button type="button" class="st-q-ledger" title="手改总账与尿量/肠道含量" style="background:rgba(253,224,71,0.2);border:1px solid #fde047;color:#fde047;border-radius:7px;padding:3px 7px;font-size:10px;font-weight:bold;cursor:pointer;">🔢改数</button>` : ""}${cands.length > 1 ? `<button type="button" class="st-q-dice" title="轮换同阶配图" style="background:rgba(16,185,129,0.22);border:1px solid rgba(16,185,129,0.5);color:#6ee7b7;border-radius:7px;padding:3px 6px;font-size:10px;font-weight:bold;cursor:pointer;">🎲</button>` : ""}<button type="button" class="st-q-gen" title="按描述直接生图" style="background:linear-gradient(135deg,rgba(245,158,11,0.25),rgba(236,72,153,0.3));border:1px solid rgba(244,114,182,0.5);color:#fde047;border-radius:7px;padding:3px 7px;font-size:10.5px;font-weight:bold;cursor:pointer;">🎨</button></div></div></div>`;

            const thumbWrap = card.querySelector(".st-card-thumb-wrap");
            if (cands.length > 0 && thumbWrap) {
                const thumbImg = thumbWrap.querySelector("img"); let tIdx = 0;
                const tryThumb = async () => {
                    if (tIdx >= cands.length) { thumbWrap.style.display = "none"; return; }
                    const ref = cands[tIdx++];
                    if (ref.startsWith("data:") || ref.startsWith("http") || ref.startsWith("/")) { thumbImg.onerror = () => { if (ref.startsWith("/")) deadPhysicalUrlSet.add(ref); tryThumb(); }; thumbImg.onload = () => { thumbWrap.style.display = "block"; }; thumbImg.src = ref; }
                    else { const dUrl = await fetchImageAsyncFromDB(ref); if (dUrl) { thumbImg.onerror = tryThumb; thumbImg.onload = () => { thumbWrap.style.display = "block"; }; thumbImg.src = dUrl; } else tryThumb(); }
                };
                tryThumb(); thumbWrap.onclick = (e) => { e.stopPropagation(); openFullscreenLightbox(thumbImg.src); };
            }
            card.querySelector(".st-q-ledger")?.addEventListener("click", (e) => { e.stopPropagation(); openLedgerEditorModal(); });
            card.querySelector(".st-q-dice")?.addEventListener("click", (e) => { e.stopPropagation(); partRandomOffsetMap[item.editKey] = (partRandomOffsetMap[item.editKey] || 0) + 1; if (curVars.按钮详情?.[item.editKey]) delete curVars.按钮详情[item.editKey].forceLatestImg; renderBody(); });
            card.querySelector(".st-q-gen").onclick = (e) => { e.stopPropagation(); silentGenerateImageForItem(item, e.currentTarget); };
            card.onclick = () => showItemDetailModal(item);
            wrap.appendChild(card);
        });
    }

    // =========================================================================
    // 📡 双向实时强同步提示词（100% 满溢强制正文失禁喷出 + 实时数值回传协议！）
    // =========================================================================
    function buildBidirectionalPrompt(u, v) {
        if (!userSettings.injectPrompt) return "";
        const anat = buildAnatomyMatrix(v), curves = computeAllLedgerCurves(v);
        const arch = v.档案 || {}, out = v.外在 || {}, inn = v.内在 || {}, sp = v.储精 || {}, exc = v.排泄 || {}, role = v.角色 || {};
        const totalMl = safeNum(sp.口内毫升) + safeNum(sp.小穴毫升) + safeNum(sp.子宫毫升) + safeNum(sp.屁眼毫升);
        const peeMl = safeNum(exc.膀胱毫升), pooG = safeNum(exc.肠道克数);
        const peePct = Math.round((peeMl / BLADDER_MAX_ML) * 100), pooPct = Math.round((pooG / BOWEL_MAX_G) * 100);

        const rules = [];
        rules.push(`- 【🧬主角种族与解剖构造】：${u}当前真实种族形态为「${anat.speciesLabel}」${role.锁定外貌锚点 ? `，身体特征为「${role.锁定外貌锚点}」` : ""}。`);

        const states = [];
        if (out.脸) states.push(`脸=${out.脸}`);
        if (out.上身) states.push(`上身=${out.上身}`);
        if (out.下腹淫纹 && out.下腹淫纹 !== "无") states.push(`下腹淫纹=${out.下腹淫纹}`);
        if (out.下身) states.push(`下身=${out.下身}`);
        if (out.脚) states.push(`脚=${out.脚}`);
        if (inn.穴内道具 && inn.穴内道具 !== "无") states.push(`穴内塞着【${inn.穴内道具}】`);
        if (inn.后庭道具 && inn.后庭道具 !== "无") states.push(`屁眼塞着【${inn.后庭道具}】`);
        if (totalMl > 0) states.push(`体内储精${totalMl}ml(子宫${safeNum(sp.子宫毫升)}ml/穴${safeNum(sp.小穴毫升)}ml/嘴${safeNum(sp.口内毫升)}ml/屁眼${safeNum(sp.屁眼毫升)}ml)`);
        if (states.length) rules.push(`- 【👗当前外在&体内实况】：${states.join(" ｜ ")}。`);

        // ★ 膀胱尿量与肠道含量 100% 满溢强制正文失禁喷出！
        if (peeMl >= BLADDER_MAX_ML) {
            rules.unshift(`- 【🚨最高优先级生理崩溃：膀胱 100% 满溢强制失禁喷出（${peeMl}/${BLADDER_MAX_ML}ml）】：${u}的膀胱已经彻底撑爆极限，尿道括约肌在本轮完全失守崩溃！请务必在本轮小说正文中直接、具体地描写${u}再也憋不住，滚烫尿液当场失控喷涌而出（小便失禁），并在末尾输出 _.set('${u}.尿量', 0);！`);
        } else if (peePct >= 85) {
            rules.push(`- 【💧极度憋尿临界(${peeMl}/${BLADDER_MAX_ML}ml · ${peePct}%)】：${u}膀胱濒临极限，小腹酸胀发抖、双腿夹紧拼命忍耐尿意。`);
        }
        if (pooG >= BOWEL_MAX_G) {
            rules.unshift(`- 【🚨最高优先级生理崩溃：肠道 100% 满溢强制排泄失禁（${pooG}/${BOWEL_MAX_G}g）】：${u}的结肠与直肠已蓄满至极限，后庭括约肌在本轮彻底崩溃失守！请务必在本轮正文中直接描写${u}腹部绞痛难忍、当场发生后庭排泄失禁喷涌而出的画面，并在末尾输出 _.set('${u}.肠道', 0);！`);
        } else if (pooPct >= 85) {
            rules.push(`- 【💩肠道极度胀满(${pooG}/${BOWEL_MAX_G}g · ${pooPct}%)】：${u}肠道胀满坠痛，后庭括约肌剧烈颤抖拼命憋忍。`);
        }

        customPromptRules.forEach(fn => { try { const r = fn(u, v); if (r) rules.push(`- ${r}`); } catch (e) {} });
        if (Array.isArray(v.待同步场外变动) && v.待同步场外变动.length > 0) {
            rules.unshift(`- 【⚡本轮需立刻在正文中体现的即时状态变动】：\n  👉 ${v.待同步场外变动.join("；\n  👉 ")}`);
        }

        const openT = "<UpdateVariable>", closeT = "</UpdateVariable>";
        return `\n[系统后台只读状态参考（严禁在正文中复读）: ${u}(${anat.speciesLabel}) | 总账=${curves.totalActs}次 | 性欲=${safeNum(arch.性欲值)}%(临时值:有刺激升,无刺激降), 恶堕=${curves.corrCurve.val}%(Lv.${curves.corrCurve.stageNum}), 体力=${safeNum(role.体力, 100)}%, 尿量=${peeMl}/${BLADDER_MAX_ML}ml, 肠道=${pooG}/${BOWEL_MAX_G}g | 器官: 嘴Lv.${curves.mouthCurve.stageNum}, 胸Lv.${curves.chestCurve.stageNum}, 穴Lv.${curves.vagCurve.stageNum}, 子宫Lv.${curves.wombCurve.stageNum}, 屁眼Lv.${curves.analCurve.stageNum}]\n${rules.join("\n")}\n[请在正文最末尾用闭合的 ${openT}...${closeT} 根据本轮正文实际变化实时更新数值（如喝水/排尿/失禁后更新尿量，进食/灌肠/失禁后更新肠道，发情/平复后更新性欲）：\n${openT}\n_.set('${u}.体力', ${safeNum(role.体力, 100)});\n_.set('${u}.性欲', ${safeNum(arch.性欲值)});\n_.set('${u}.尿量', ${peeMl >= BLADDER_MAX_ML ? 0 : peeMl});\n_.set('${u}.肠道', ${pooG >= BOWEL_MAX_G ? 0 : pooG});\n_.set('${u}.子宫毫升', ${safeNum(sp.子宫毫升)});\n_.set('${u}.姿势', '当前简短姿势');\n_.set('${u}.心声', '第一人称想法');\n${closeT}]`;
    }

    function scrubRawTagsFromChat() {
        if (!userSettings.enabled || !userSettings.hideRawBlock || isGeneratingImageBusy) return;
        const imgReg = new RegExp("<" + "image>[\\s\\S]*?</" + "image>", "gi"), hashReg = new RegExp("image" + "###[\\s\\S]*?###", "gi");
        Array.from(document.querySelectorAll("#chat .mes_text")).slice(-5).forEach(el => {
            const raw = el.innerHTML;
            if (raw && (raw.includes("UpdateVariable") || raw.includes("image###") || raw.includes("&lt;image&gt;"))) {
                const cleaned = raw.replace(/&lt;UpdateVariable&gt;[\s\S]*?&lt;\/UpdateVariable&gt;/gi, "").replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, "").replace(imgReg, "").replace(hashReg, "");
                if (cleaned !== raw) el.innerHTML = cleaned;
            }
        });
    }

    function syncFromChat(forceFloor = null) {
        if (!userSettings.enabled || (isGeneratingImageBusy && forceFloor === null)) return;
        scrubRawTagsFromChat();
        const chat = safeCtx()?.chat || [];
        viewingHistoryFloor = (forceFloor !== null && !Number.isNaN(Number(forceFloor))) ? Math.max(0, Math.min(chat.length - 1, Number(forceFloor))) : null;

        const cached = loadChatCache();
        let base = getInitialVars();
        if (cached?.vars) {
            base = normalizeVars(cached.vars);
            if (typeof cached.clothDurability === "number" && viewingHistoryFloor === null) userSettings.clothDurability = cached.clothDurability;
        }

        const savedBtnDetails = JSON.parse(JSON.stringify(base.按钮详情 || {})), savedGodLocks = JSON.parse(JSON.stringify(base.上帝强制锁定 || {}));
        const savedPending = [...(base.待同步场外变动 || [])], savedAlbum = [...(base.专属相册 || [])];
        const cachedLustInfo = (typeof base._manualLustBoostFloor === "number" && base._manualLustBoostFloor >= 0)
            ? { floor: base._manualLustBoostFloor, lust: safeNum(base.档案?.性欲值), pleas: safeNum(base.档案?.快感值) } : null;

        const fresh = getInitialVars();
        fresh.角色 = JSON.parse(JSON.stringify(base.角色 || {}));
        fresh.上帝强制锁定 = savedGodLocks;
        fresh.外在 = { ...fresh.外在, ...JSON.parse(JSON.stringify(base.外在 || {})) };
        fresh.内在.穴内道具 = base.内在?.穴内道具 || "无";
        fresh.内在.后庭道具 = base.内在?.后庭道具 || "无";
        fresh.手动总账基准楼层 = typeof base.手动总账基准楼层 === "number" ? base.手动总账基准楼层 : -1;
        fresh.手动总账基准快照 = base.手动总账基准快照 ? JSON.parse(JSON.stringify(base.手动总账基准快照)) : null;
        fresh.手动储精基准楼层 = typeof base.手动储精基准楼层 === "number" ? base.手动储精基准楼层 : -1;
        fresh.手动储精基准快照 = base.手动储精基准快照 ? JSON.parse(JSON.stringify(base.手动储精基准快照)) : null;
        fresh.手动排泄基准楼层 = typeof base.手动排泄基准楼层 === "number" ? base.手动排泄基准楼层 : -1;
        fresh.手动排泄基准快照 = base.手动排泄基准快照 ? JSON.parse(JSON.stringify(base.手动排泄基准快照)) : null;

        curVars = scanChatAndComputeVars(chat, fresh, viewingHistoryFloor, viewingHistoryFloor === null ? cachedLustInfo : null);
        curVars.按钮详情 = savedBtnDetails;
        curVars.专属相册 = savedAlbum;
        if (viewingHistoryFloor === null) { curVars.待同步场外变动 = savedPending; saveChatCache(curVars); }
        renderBody();
    }

    // =========================================================================
    // 🪟 UI 注入、悬浮球与酒馆事件绑定
    // =========================================================================
    function injectStyles() {
        if (document.getElementById("st-v49-css")) return;
        const st = document.createElement("style"); st.id = "st-v49-css";
        st.textContent = `UpdateVariable,updatevariable{display:none!important}.st-v28-card{transition:transform .16s ease,box-shadow .16s ease,filter .16s ease;box-sizing:border-box}.st-v28-card:hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 8px 22px rgba(0,0,0,.55)}.st-compact-card{padding:7px 10px!important}.st-compact-card .st-card-preview,.st-compact-card .st-card-thumb-wrap{display:none!important}.st-pill-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:bold;cursor:pointer;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#f8fafc;white-space:nowrap}.st-pill-btn:hover{background:rgba(255,255,255,.2);border-color:#f472b6}@media(max-width:560px){#st-v5-panel{left:2vw!important;top:3vh!important;width:96vw!important;height:87dvh!important;border-radius:16px!important}#st-v5-resizer{display:none!important}}`;
        document.head.appendChild(st);
    }

    function applyTheme() {
        const panel = document.getElementById("st-v5-panel"), header = document.getElementById("st-v5-header"), toggle = document.getElementById("st-v5-toggle");
        const tc = THEMES[userSettings.theme] || THEMES["魅魔粉"];
        if (panel) {
            panel.style.background = tc.bg; panel.style.border = tc.border; panel.style.borderRadius = tc.radius; panel.style.boxShadow = tc.shadow; panel.style.color = tc.text;
            panel.style.width = `${Math.min(window.innerWidth - 12, userSettings.width)}px`; panel.style.height = `${Math.min(window.innerHeight - 50, userSettings.height)}px`;
        }
        if (header) header.style.background = tc.headerBg;
        if (toggle) { toggle.style.background = `linear-gradient(135deg, ${tc.prim}, ${tc.sec})`; toggle.style.boxShadow = `0 6px 20px ${tc.hi}`; }
    }

    function makeDraggable(handleEl, targetEl, onSave, isBall = false) {
        let sx = 0, sy = 0, il = 0, it = 0, moved = false, dragging = false;
        handleEl.style.touchAction = "none";
        const onMove = (e) => {
            if (!dragging) return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
            if (!moved) return;
            const nx = Math.max(0, Math.min(window.innerWidth - (targetEl.offsetWidth || 48), il + dx));
            const ny = Math.max(0, Math.min(window.innerHeight - 48, it + dy));
            targetEl.style.left = nx + "px"; targetEl.style.top = ny + "px"; onSave(nx, ny);
        };
        const onUp = () => { if (!dragging) return; dragging = false; window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); if (moved) saveSettings(); };
        handleEl.addEventListener("pointerdown", (e) => {
            if (!isBall && e.target.closest("button, input, select, textarea")) return;
            dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
            const r = targetEl.getBoundingClientRect(); il = r.left; it = r.top;
            window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
        });
        return () => moved;
    }

    function ensureUI() {
        if (document.getElementById("st-v5-root")) return;
        injectStyles();
        const root = document.createElement("div"); root.id = "st-v5-root";
        root.innerHTML = `
            <button id="st-v5-toggle" type="button" title="打开状态栏 (Alt+S)" style="position:fixed;left:${userSettings.btnX}px;top:${userSettings.btnY}px;z-index:2147483640;width:48px;height:48px;border-radius:50%;border:2px solid #fff;color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;user-select:none;">💗</button>
            <div id="st-v5-panel" style="position:fixed;left:${userSettings.panelX}px;top:${userSettings.panelY}px;z-index:2147483641;display:none;flex-direction:column;overflow:hidden;backdrop-filter:blur(14px);">
                <div id="st-v5-header" style="padding:7px 10px;display:flex;justify-content:space-between;align-items:center;gap:4px;cursor:move;user-select:none;border-bottom:1px solid rgba(255,255,255,0.14);">
                    <div id="st-v5-title" style="font-weight:bold;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">✨ 状态栏</div>
                    <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
                        <button id="st-hdr-undo" type="button" title="撤回上一步修改" style="background:rgba(255,255,255,0.12);color:#a6e3a1;border:none;border-radius:6px;padding:3px 6px;font-size:10.5px;cursor:pointer;">↩️</button>
                            <button id="st-hdr-prev" type="button" title="回溯上一楼层" style="background:rgba(255,255,255,0.12);color:#fff;border:none;border-radius:6px;padding:3px 6px;font-size:10.5px;cursor:pointer;">◀</button>
                            <button id="st-hdr-dice" type="button" title="一键轮换同阶配图" style="background:rgba(16,185,129,0.22);color:#6ee7b7;border:1px solid rgba(16,185,129,0.45);border-radius:6px;padding:3px 6px;font-size:10.5px;cursor:pointer;">🎲</button>
                            <button id="st-hdr-lib" type="button" title="打开本地初始底图库" style="background:rgba(166,227,161,0.18);color:#a6e3a1;border:1px solid rgba(166,227,161,0.4);border-radius:6px;padding:3px 6px;font-size:10.5px;cursor:pointer;">🖼️</button>
                            <button id="st-hdr-album" type="button" title="本局相册" style="background:rgba(255,255,255,0.12);color:#fbcfe8;border:none;border-radius:6px;padding:3px 6px;font-size:10.5px;cursor:pointer;">📸</button>
                            <button id="st-hdr-grid" type="button" title="切换单列/双列视图" style="background:rgba(255,255,255,0.12);color:#67e8f9;border:none;border-radius:6px;padding:3px 6px;font-size:10.5px;cursor:pointer;">🗖</button>
                            <button id="st-hdr-cfg" type="button" title="设置与插件中心" style="background:rgba(255,255,255,0.15);color:#fff;border:none;border-radius:6px;padding:3px 7px;font-size:10.5px;cursor:pointer;">⚙️</button>
                            <button id="st-hdr-close" type="button" title="收起" style="background:#ff003c;color:#fff;border:1px solid #ffe4e6;border-radius:7px;padding:3px 9px;font-size:12px;font-weight:bold;cursor:pointer;">✕</button>
                        </div>
                    </div>
                    <div id="st-v5-tabs" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:8px 10px 4px 10px;background:rgba(0,0,0,0.24);border-bottom:1px solid rgba(255,255,255,0.08);flex-shrink:0;"></div>
                    <div id="st-v5-body" style="flex:1;padding:10px 12px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;"></div>
                    <div id="st-v5-resizer" style="position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,rgba(244,114,182,0.75) 50%);"></div>
                </div>
                <div id="st-v5-modal" style="position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,0.78);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:12px;">
                    <div class="st-modal-box" style="width:100%;max-width:480px;max-height:86vh;overflow-y:auto;border-radius:16px;padding:14px;box-sizing:border-box;"></div>
                </div>
            `;
            document.body.appendChild(root);
            applyTheme();

            const toggleBtn = document.getElementById("st-v5-toggle");
            const panel = document.getElementById("st-v5-panel");
            const header = document.getElementById("st-v5-header");
            const wasDragged = makeDraggable(toggleBtn, toggleBtn, (x, y) => { userSettings.btnX = x; userSettings.btnY = y; }, true);
            makeDraggable(header, panel, (x, y) => { userSettings.panelX = x; userSettings.panelY = y; }, false);

            toggleBtn.onclick = () => {
                if (wasDragged()) return;
                isPanelOpen = !isPanelOpen;
                panel.style.display = isPanelOpen ? "flex" : "none";
                if (isPanelOpen) syncFromChat(viewingHistoryFloor);
            };

            document.getElementById("st-hdr-close").onclick = () => { isPanelOpen = false; panel.style.display = "none"; };
            document.getElementById("st-hdr-undo").onclick = () => performUndo();
            document.getElementById("st-hdr-prev").onclick = () => {
                const len = safeCtx()?.chat?.length || 0;
                if (!len) return;
                const cur = viewingHistoryFloor !== null ? viewingHistoryFloor : (len - 1);
                syncFromChat(Math.max(0, cur - 1));
            };
            document.getElementById("st-hdr-dice").onclick = () => {
                sessionRandomSeed = Math.floor(Math.random() * 100000);
                Object.keys(SLOTS_META).forEach(k => {
                    partRandomOffsetMap[k] = (partRandomOffsetMap[k] || 0) + 1;
                    if (curVars.按钮详情?.[k]) delete curVars.按钮详情[k].forceLatestImg;
                });
                renderBody();
                showToast("🎲 已在当前种族图池内随机轮换同阶配图！", "info", 1600);
            };
            document.getElementById("st-hdr-lib").onclick = () => openLocalImageLibraryModal();
            document.getElementById("st-hdr-album").onclick = () => openAlbumModal();
            document.getElementById("st-hdr-grid").onclick = () => {
                userSettings.wideGridCards = !userSettings.wideGridCards;
                saveSettings(); renderBody();
            };
            document.getElementById("st-hdr-cfg").onclick = () => { isSettingsOpen = !isSettingsOpen; renderBody(); };
            document.getElementById("st-v5-modal").onclick = (e) => { if (e.target.id === "st-v5-modal") e.target.style.display = "none"; };

            const resizer = document.getElementById("st-v5-resizer");
            let resizing = false, sw = 0, sh = 0, rx = 0, ry = 0;
            resizer.addEventListener("pointerdown", (e) => {
                e.stopPropagation();
                resizing = true; rx = e.clientX; ry = e.clientY;
                const r = panel.getBoundingClientRect(); sw = r.width; sh = r.height;
            });
            window.addEventListener("pointermove", (e) => {
                if (!resizing) return;
                userSettings.width = Math.max(330, Math.min(window.innerWidth - 12, Math.round(sw + e.clientX - rx)));
                userSettings.height = Math.max(380, Math.min(window.innerHeight - 24, Math.round(sh + e.clientY - ry)));
                panel.style.width = userSettings.width + "px";
                panel.style.height = userSettings.height + "px";
            });
            window.addEventListener("pointerup", () => { if (resizing) { resizing = false; saveSettings(); } });

            if (!window.__stV49KeyBound) {
                window.__stV49KeyBound = true;
                window.addEventListener("keydown", (ev) => {
                    if (!userSettings.enabled) return;
                    if (ev.altKey && (ev.key === "s" || ev.key === "S")) {
                        ev.preventDefault();
                        toggleBtn.click();
                        return;
                    }
                    if (ev.key === "Escape") {
                        const lb = document.getElementById("st-v49-lightbox");
                        if (lb && lb.style.display !== "none") { lb.style.display = "none"; return; }
                        const lem = document.getElementById("st-v49-ledger-modal");
                        if (lem) { lem.remove(); return; }
                        const libM = document.getElementById("st-v49-local-lib-modal");
                        if (libM) { libM.remove(); return; }
                        const poolM = document.getElementById("st-v49-pool-mgr");
                        if (poolM) { poolM.remove(); return; }
                        const batchM = document.getElementById("st-v49-batch-modal");
                        if (batchM && batchM.style.display !== "none") { batchM.style.display = "none"; return; }
                        const detM = document.getElementById("st-v5-modal");
                        if (detM && detM.style.display !== "none") { detM.style.display = "none"; return; }
                        if (isPanelOpen) { isPanelOpen = false; panel.style.display = "none"; }
                    }
                });
            }
        }

        function mountExtensionDrawer() {
            if (document.getElementById("st-v49-ext-drawer")) return;
            const container = document.getElementById("extensions_settings") || document.getElementById("extensions_settings2");
            if (!container) { setTimeout(mountExtensionDrawer, 1500); return; }
            const wrap = document.createElement("div");
            wrap.id = "st-v49-ext-drawer";
            wrap.className = "inline-drawer";
            wrap.innerHTML = `
                <div class="inline-drawer-toggle inline-drawer-header">
                    <b>📊 状态栏 4.9 (个位数细腻把玩 + 满溢正文失禁终极版)</b>
                    <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
                </div>
                <div class="inline-drawer-content" style="padding:8px 10px;display:flex;gap:8px;flex-wrap:wrap;">
                    <button id="st-ext-open" class="menu_button" type="button" style="width:auto;padding:4px 12px;">💗 呼出状态栏</button>
                    <button id="st-ext-lib" class="menu_button" type="button" style="width:auto;padding:4px 12px;">🖼️ 本地图库管理器</button>
                    <button id="st-ext-reset-ball" class="menu_button" type="button" style="width:auto;padding:4px 12px;">🎯 找回悬浮球</button>
                </div>
            `;
            container.appendChild(wrap);
            wrap.querySelector("#st-ext-open").onclick = () => {
                userSettings.enabled = true; saveSettings();
                const panel = document.getElementById("st-v5-panel");
                isPanelOpen = true;
                if (panel) panel.style.display = "flex";
                syncFromChat(null);
            };
            wrap.querySelector("#st-ext-lib").onclick = () => openLocalImageLibraryModal();
            wrap.querySelector("#st-ext-reset-ball").onclick = () => {
                userSettings.btnX = Math.max(12, window.innerWidth - 68);
                userSettings.btnY = Math.max(80, Math.round(window.innerHeight * 0.25));
                saveSettings();
                const tb = document.getElementById("st-v5-toggle");
                if (tb) { tb.style.left = userSettings.btnX + "px"; tb.style.top = userSettings.btnY + "px"; }
                showToast("🎯 悬浮球已复位！", "success");
            };
        }

        function attachTavernEvents() {
            const ctx = safeCtx();
            if (!ctx?.eventSource || !ctx?.event_types) {
                setTimeout(attachTavernEvents, 1200);
                return;
            }
            if (window.__stV49Attached) return;
            window.__stV49Attached = true;

            if (ctx.event_types.CHAT_CHANGED) {
                ctx.eventSource.on(ctx.event_types.CHAT_CHANGED, () => {
                    sessionRandomSeed = Math.floor(Math.random() * 100000);
                    capturedZhjSrcSet.clear();
                    undoStack.length = 0;
                    viewingHistoryFloor = null;
                    Object.keys(partRandomOffsetMap).forEach(k => delete partRandomOffsetMap[k]);
                    curVars = getInitialVars();
                    setTimeout(() => syncFromChat(null), 180);
                });
            }
            [ctx.event_types.CHARACTER_MESSAGE_RENDERED, ctx.event_types.MESSAGE_RECEIVED].filter(Boolean).forEach(ev => {
                ctx.eventSource.on(ev, () => {
                    if (isGeneratingImageBusy || Date.now() - lastImageGenFinishTime < 3000) return;
                    setTimeout(async () => {
                        syncFromChat(null);
                        if (userSettings.autoCallApiOnNewMsg) await triggerBatchAiRedrawAll(null);
                        curVars.待同步场外变动 = [];
                        saveChatCache(curVars);
                    }, 350);
                });
            });
            if (ctx.event_types.CHAT_COMPLETION_PROMPT_READY) {
                ctx.eventSource.on(ctx.event_types.CHAT_COMPLETION_PROMPT_READY, (evData) => {
                    if (!userSettings.enabled || !userSettings.injectPrompt) return;
                    const u = detectProtagonistName(curVars);
                    const inj = buildBidirectionalPrompt(u, curVars);
                    if (inj && evData && Array.isArray(evData.chat)) {
                        const exists = evData.chat.some(m => String(m?.content || "").includes("[系统后台只读状态参考"));
                        if (!exists) evData.chat.push({ role: "system", content: inj });
                    }
                });
            }
        }

        // 🚀 启动初始化
        function boot() {
            if (!document.body || !document.head) { setTimeout(boot, 80); return; }
            loadSettings();
            ensureUI();
            mountExtensionDrawer();
            executeStoredPatches();
            syncFromChat(null);
            attachTavernEvents();

            loadAndMigrateLegacyPoolFromIDB().then((totalCnt) => {
                renderBody();
                console.log(`✅ [状态栏 4.9 · 终极精修完全体] 加载成功！已激活 ${totalCnt} 张图池图片！`);
            }).catch(() => {});
        }

        if (document.readyState === "loading") {
            window.addEventListener("DOMContentLoaded", boot, { once: true });
        } else {
            boot();
        }
    } catch (err) {
        showDiagnosticError("初始化失败", err);
    }
})();