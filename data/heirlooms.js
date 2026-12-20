/* 从原工程提取的独立数据快照。字牌沿用 glyph、费用、原牌序及风格。无旧版运行时依赖。 */
'use strict';
Tide.heirlooms = {
  cards: {
    "shiren": {"id":"shiren","name":"试刃","rig":"undecided","type":"attack","cost":0,"glyph":"刃","desc":"造成 0.7 倍伤害。","flavor":"先试试这块还没定型的铁。","fx":[{"t":"dmg","mult":0.7}]},
    "luobi": {"id":"luobi","name":"落笔","rig":"undecided","type":"attack","cost":1,"glyph":"笔","desc":"造成 1.0 倍伤害；改写值 +1。","flavor":"定稿的一下。","fx":[{"t":"dmg","mult":1},{"t":"rewrite","n":1}]},
    "fuxie": {"id":"fuxie","name":"覆写","rig":"undecided","type":"skill","cost":1,"glyph":"覆","desc":"获得 6 护盾；改写值 +2。","flavor":"把这一回合的力道改小一半。","fx":[{"t":"block","val":6},{"t":"rewrite","n":2}]},
    "zhanmo": {"id":"zhanmo","name":"蘸墨","rig":"undecided","type":"skill","cost":0,"glyph":"墨","desc":"抽 1 张牌；改写值 +1。","flavor":"笔尖在砚台边转半圈。","fx":[{"t":"draw","n":1},{"t":"rewrite","n":1}]},
    "tugai": {"id":"tugai","name":"涂改","rig":"undecided","type":"attack","cost":2,"glyph":"涂","desc":"造成 1.4 倍伤害；改写值 ≥6 时，再造成 0.6 倍伤害。","fx":[{"t":"dmg","mult":1.4},{"t":"dmg","mult":0.6,"when":"rewrite>=6"}]},
    "dinggao": {"id":"dinggao","name":"定稿","rig":"undecided","type":"attack","cost":2,"glyph":"稿","desc":"造成 1.8 倍伤害；改写值 ≥9 时，再造成 0.8 倍伤害。","fx":[{"t":"dmg","mult":1.8},{"t":"dmg","mult":0.8,"when":"rewrite>=9"}]},
    "bijiao": {"id":"bijiao","name":"边角批注","rig":"undecided","type":"power","cost":1,"glyph":"注","desc":"改写值 +3；获得 4 护盾。","flavor":"空白处的小字，才是自己的。","fx":[{"t":"rewrite","n":3},{"t":"block","val":4}]},
    "kongye": {"id":"kongye","name":"空页留白","rig":"undecided","type":"skill","cost":1,"glyph":"白","retain":true,"desc":"保留。获得 8 护盾；下回合潮力 +1。","flavor":"没写的那一页，留给下一回合。","fx":[{"t":"block","val":8},{"t":"nextEnergy","n":1}]},
    "kouxiang": {"id":"kouxiang","name":"叩响","rig":"echo","type":"attack","cost":0,"glyph":"叩","desc":"造成 0.6 倍伤害（计一次命中）。","flavor":"敲在它身上，余音自己会记账。","fx":[{"t":"dmg","mult":0.6}]},
    "fudiao": {"id":"fudiao","name":"复调","rig":"echo","type":"attack","cost":1,"glyph":"调","desc":"二连击，每击 0.5 倍伤害（各计一次命中）。","flavor":"两下，敲出两个余音。","fx":[{"t":"dmg","mult":0.5,"hits":2}]},
    "yun": {"id":"yun","name":"余韵","rig":"echo","type":"skill","cost":1,"glyph":"韵","desc":"获得 5 护盾；本回合反伤 30%；获得 1 层增益。","flavor":"护住心口，把这口气咽回去。","fx":[{"t":"block","val":5},{"t":"reflect","ratio":0.3},{"t":"onBuff"}]},
    "dieyin": {"id":"dieyin","name":"叠音","rig":"echo","type":"skill","cost":1,"glyph":"叠","desc":"抽 2 张牌；获得 1 层增益。","flavor":"一个音叠在另一个音上。","fx":[{"t":"draw","n":2},{"t":"onBuff"}]},
    "chanyin": {"id":"chanyin","name":"颤音","rig":"echo","type":"attack","cost":1,"glyph":"颤","desc":"二连击，每击 0.5 倍伤害；若本回合已打出过攻击牌，追加一击 0.5 倍。","fx":[{"t":"dmg","mult":0.5,"hits":2},{"t":"dmg","mult":0.5,"when":"attackedBefore"}]},
    "gongming": {"id":"gongming","name":"共鸣","rig":"echo","type":"power","cost":2,"glyph":"鸣","desc":"本场战斗「余响复现」的伤害 +15%（可叠加）。","flavor":"两只耳朵一起响。","fx":[{"t":"echoBoost","n":15}]},
    "shengdiao": {"id":"shengdiao","name":"升调","rig":"echo","type":"power","cost":1,"glyph":"升","desc":"获得 2 点「力」：本场战斗每段伤害 +2。","flavor":"调门起高半格，整首歌都不一样了。","fx":[{"t":"str","n":2}]},
    "chongzou": {"id":"chongzou","name":"回响重奏","rig":"echo","type":"attack","cost":2,"glyph":"奏","desc":"复奏本回合上一张攻击牌（不另付潮力）；若还没有，则造成 1.0 倍伤害。","flavor":"把刚才那一下，原样再来一遍。","sp":"chongzou","fx":[{"t":"dmg","mult":1}]},
    "xiuzhifu": {"id":"xiuzhifu","name":"休止符","rig":"echo","type":"skill","cost":0,"glyph":"止","retain":true,"desc":"保留。获得 3 护盾；下回合多抽 1 张牌。","flavor":"停半拍，是为了下一拍更准。","fx":[{"t":"block","val":3},{"t":"nextDraw","n":1}]},
    "siyao": {"id":"siyao","name":"撕咬","rig":"glutton","type":"attack","cost":1,"glyph":"咬","desc":"造成 1.0 倍伤害。","flavor":"匣口咬在潮像上。","fx":[{"t":"dmg","mult":1}]},
    "boshi": {"id":"boshi","name":"暴食","rig":"glutton","type":"attack","cost":1,"glyph":"暴","desc":"咬潮像 0.6 倍伤害，并同时咬精英潮兽 0.9 倍。","flavor":"一口分给两边。","fx":[{"t":"dmg","mult":0.6},{"t":"bite","mult":0.9}]},
    "yingke": {"id":"yingke","name":"硬壳","rig":"glutton","type":"skill","cost":1,"glyph":"壳","desc":"获得 6 护盾；本回合被击时反击 0.4 倍伤害。","flavor":"把匣盖扣上，硌它一下。","fx":[{"t":"block","val":6},{"t":"counter","mult":0.4}]},
    "jujue": {"id":"jujue","name":"咀嚼","rig":"glutton","type":"attack","cost":0,"glyph":"嚼","desc":"精英还活着：咬它 0.6 倍伤害；精英已死：改为造成 0.8 倍伤害。","fx":[{"t":"bite","mult":0.6,"when":"eliteAlive"},{"t":"dmg","mult":0.8,"when":"eliteDead"}]},
    "tunshi": {"id":"tunshi","name":"吞噬","rig":"glutton","type":"skill","cost":1,"glyph":"吞","desc":"吞噬精英 ×1.35（咬死掉落碎片并回血）；精英已死则回复 5 点生命并获得 4 护盾。","fx":[{"t":"devour","when":"eliteAlive"},{"t":"heal","val":5,"when":"eliteDead"},{"t":"block","val":4,"when":"eliteDead"}]},
    "jie": {"id":"jie","name":"饥饿感","rig":"glutton","type":"power","cost":1,"glyph":"饥","desc":"获得 1 层「馋」（攻击牌伤害 +8%，整场可叠）；抽 1 张牌。","fx":[{"t":"hunger","n":1},{"t":"draw","n":1}]},
    "chushi": {"id":"chushi","name":"储食","rig":"glutton","type":"skill","cost":1,"glyph":"储","retain":true,"desc":"保留。获得 5 护盾；下回合潮力 +1。","flavor":"先把这一口存着。","fx":[{"t":"block","val":5},{"t":"nextEnergy","n":1}]},
    "fanchu": {"id":"fanchu","name":"反刍","rig":"glutton","type":"skill","cost":1,"glyph":"刍","desc":"回复 6 点生命；抽 1 张牌。","flavor":"吞下去的，还能再嚼一遍。","fx":[{"t":"heal","val":6},{"t":"draw","n":1}]},
    "xuekou": {"id":"xuekou","name":"血口","rig":"glutton","type":"attack","cost":2,"glyph":"口","desc":"造成 1.3 倍伤害；精英已死时，再造成 0.6 倍伤害。","flavor":"吃完之后，才真正张开嘴。","fx":[{"t":"dmg","mult":1.3},{"t":"dmg","mult":0.6,"when":"eliteDead"}]}
  },
  decks: {
    "undecided": {"name":"空白稿","sub":"未定之器 · 20 张","style":"攒改写值，到阈值就翻盘","guide":"「试刃」0 费探路，「覆写 / 蘸墨 / 批注」攒改写值——2/4/6/9/12 依次解锁模组槽位与槽位品质；「涂改」「定稿」在阈值后多打一段；「空页留白」留着下回合多 1 点潮力。","key":["覆写","涂改","定稿"],"cards":["shiren","shiren","shiren","shiren","luobi","luobi","luobi","luobi","fuxie","fuxie","fuxie","fuxie","zhanmo","zhanmo","tugai","tugai","dinggao","dinggao","bijiao","kongye"]},
    "echo": {"name":"回音谱","sub":"余响之心 · 20 张","style":"多段命中，每 3 击复现一次","guide":"「复调」「颤音」「叩响」多段命中攒余响（每 3 次命中复现上次命中的 40%）；「余韵」「叠音」叠增益层数喂给复制增益模组；「升调」加「力」让每一段都更疼；「回响重奏」把本回合上一张攻击牌原样再来一遍。","key":["复调","余韵","回响重奏"],"cards":["kouxiang","kouxiang","kouxiang","kouxiang","fudiao","fudiao","fudiao","fudiao","yun","yun","yun","dieyin","dieyin","chanyin","chanyin","gongming","gongming","shengdiao","chongzou","xiuzhifu"]},
    "glutton": {"name":"齿列","sub":"贪食之匣 · 20 张","style":"咬精英、吞噬掉碎片、越吃越强","guide":"「暴食」「咀嚼」「吞噬」集火精英潮兽——用「吞噬」咬死它掉 1 枚随机模组碎片并回血、扩腹袋；精英死后「血口」「咀嚼」伤害变高；「饥饿感」叠「馋」（攻击牌 +8%）；「硬壳」护住自己并反击。","key":["吞噬","暴食","血口"],"cards":["siyao","siyao","siyao","siyao","boshi","boshi","boshi","yingke","yingke","yingke","jujue","jujue","tunshi","tunshi","jie","jie","chushi","chushi","fanchu","xuekou"]}
  },
  mods: {
    "changming": {"name":"长明模组","kind":"rule","boss":true,"desc":"每场战斗第一击伤害 +{firstHitPct}%","fx":{"firstHitPct":30}},
    "huixiang": {"name":"回响模组","kind":"trigger","boss":true,"desc":"攻击时 {echoHitChance}% 概率追加一次 0.5 倍伤害","fx":{"echoHitChance":20}},
    "fanjing": {"name":"反镜模组","kind":"rule","boss":true,"desc":"受到攻击时反弹 {reflectPct}% 伤害","fx":{"reflectPct":20}},
    "zhiyue": {"name":"纸月模组","kind":"rule","boss":true,"desc":"每场战斗第一次倒下时保留 1 点生命","fx":{"reviveOnce":1}},
    "feng": {"name":"风芯模组","kind":"value","boss":true,"desc":"闪避 +{dodgeAddPct}%；首回合受到的伤害 -{firstCutPct}%","fx":{"dodgeAddPct":12,"firstCutPct":30}},
    "ming": {"name":"名芯模组","kind":"value","boss":true,"desc":"攻击伤害 +{atkPct}%","fx":{"atkPct":12}},
    "fengren": {"name":"锋刃碎片","kind":"value","frag":true,"desc":"攻击伤害 +{atkPct}%","fx":{"atkPct":15}},
    "houjia": {"name":"厚甲碎片","kind":"value","frag":true,"desc":"生命上限 +{hpFlat}","fx":{"hpFlat":28}},
    "ruimu": {"name":"锐目碎片","kind":"value","frag":true,"desc":"暴击率 +{critAddPct}%","fx":{"critAddPct":10}},
    "jifeng": {"name":"疾步碎片","kind":"value","frag":true,"desc":"闪避 +{dodgeAddPct}%","fx":{"dodgeAddPct":8}},
    "jingzhi": {"name":"定盘碎片","kind":"value","frag":true,"desc":"受到的伤害 -{dmgReducePct}%","fx":{"dmgReducePct":8}},
    "shixue": {"name":"嗜血碎片","kind":"rule","frag":true,"desc":"每回合回复 {regenFlat} 点生命","fx":{"regenFlat":5}},
    "xianfa": {"name":"先手碎片","kind":"rule","frag":true,"desc":"每场战斗第一击伤害 +{firstHitPct}%","fx":{"firstHitPct":50}},
    "lianji": {"name":"连击碎片","kind":"rule","frag":true,"desc":"攻击命中时 {comboChancePct}% 概率追加一次 0.6 倍伤害","fx":{"comboChancePct":30}},
    "tunshi": {"name":"吞噬本能","kind":"rule","frag":true,"desc":"吞噬精英时回复 {killHeal} 点生命","fx":{"killHeal":8}},
    "liansuo": {"name":"连锁触发","kind":"trigger","frag":true,"desc":"余响复现时，{chainChancePct}% 概率再连锁复现一次（再衰减 50%）","fx":{"chainChancePct":50}},
    "fuzhi": {"name":"复制增益","kind":"trigger","frag":true,"desc":"每次获得增益，下一次复现效果 +{buffCopyPct}%（最多叠 3 层）","fx":{"buffCopyPct":50}},
    "yuyin": {"name":"余音","kind":"trigger","frag":true,"desc":"余响复现的效果 +{echoBoostPct}%","fx":{"echoBoostPct":25}}
  },
  skills: [
    {"id":"chao","name":"潮感","desc":"镜贝收益 +20%；每次时间流逝额外 +1 镜贝","fx":{"coinMul":1.2,"turnCoin":1}},
    {"id":"shouqiao","name":"手巧","desc":"迅捷 +3","fx":{"attrMod":{"dex":3}}},
    {"id":"jixing","name":"记性","desc":"智力 +3","fx":{"attrMod":{"intel":3}}},
    {"id":"duyun","name":"赌运","desc":"时段机遇概率 +15%，每次事件多得 2 镜贝。","fx":{"luck":0.15}},
    {"id":"reng","name":"惹人疼","desc":"好感度获取 +20%","fx":{"affMul":1.2}},
    {"id":"yinggutou","name":"硬骨头","desc":"生命上限 +22","fx":{"hpBonus":22}},
    {"id":"dadan","name":"胆大","desc":"力量 +3","fx":{"attrMod":{"brave":3}}},
    {"id":"lingya","name":"伶牙","desc":"魅力 +3","fx":{"attrMod":{"charm":3}}},
    {"id":"jiaojing","name":"脚力","desc":"体力 +3","fx":{"attrMod":{"stamina":3}}},
    {"id":"jiaozhu","name":"家底","desc":"家境 +3；开局镜贝 +15","fx":{"attrMod":{"family":3},"coins":15}},
    {"id":"zhizuo","name":"会过","desc":"镜贝收益 +25%","fx":{"coinMul":1.25}},
    {"id":"changming","name":"长明","desc":"生命低于 30% 时，伤害 +25%","fx":{"lowHpRage":0.25}},
    {"id":"nengkang","name":"能扛","desc":"受到的伤害 -10%","fx":{"dmgTaken":0.9}},
    {"id":"pangguan","name":"旁观者","desc":"智力 +2，魅力 +2","fx":{"attrMod":{"intel":2,"charm":2}}}
  ],
  fates: [
    {"id":"shunchao","name":"顺潮","desc":"开局镜贝 +18","fx":{"coins":18}},
    {"id":"guideng","name":"灯下黑","desc":"本界每区余潮上限 +1，至多 7 点。","fx":{"tideBonus":1}},
    {"id":"guiren","name":"贵人","desc":"随机一位伙伴好感 +12","fx":{"affRandom":12}},
    {"id":"yingyan","name":"眼尖","desc":"迅捷 +2，暴击 +4%","fx":{"attrs":{"dex":2},"critAddPct":4}},
    {"id":"cushi","name":"粗手","desc":"力量 +3，迅捷 -1","fx":{"attrs":{"brave":3,"dex":-1}}},
    {"id":"erbei","name":"耳背","desc":"魅力 -1，家境 +3","fx":{"attrs":{"charm":-1,"family":3}}},
    {"id":"chaoji","name":"潮记缠身","desc":"智力 +2，开局多一条潮记","fx":{"attrs":{"intel":2},"mem":"无名潮记：这日子你总觉得过过一遍。"}},
    {"id":"egui","name":"饿鬼转世","desc":"体力 +2，集市价格 -15%","fx":{"attrs":{"stamina":2},"shopMul":0.85}},
    {"id":"tiexie","name":"铁鞋","desc":"体魄 +2，闪避 -3%","fx":{"attrs":{"body":2},"dodgeFlat":-3}},
    {"id":"zuitian","name":"嘴甜","desc":"魅力 +2，委托镜贝 +15%","fx":{"attrs":{"charm":2},"commissionMul":1.15}},
    {"id":"renlu","name":"认路","desc":"体魄 +1，迅捷 +1","fx":{"attrs":{"body":1,"dex":1}}},
    {"id":"modao","name":"摸到好东西","desc":"开局多一枚随机粗胚碎片","fx":{"startFrag":1}}
  ],
  accessories: {
    "lamp": {"id":"lamp","name":"灯芯护符","desc":"生命上限 +14。一截不烫手的灯芯，阿砾的手艺。","fx":{"hpFlat":14}},
    "echo": {"id":"echo","name":"回声耳坠","desc":"暴击率 +6%。贴在耳边能听见自己的心跳慢半拍。","fx":{"critAddPct":6}},
    "walk": {"id":"walk","name":"正走鞋","desc":"闪避 +6%。鞋底是正的，路也是正的。","fx":{"dodgeAddPct":6}},
    "mask": {"id":"mask","name":"纸月面具","desc":"攻击伤害 +6%。戴上去，演谁都不像自己。","fx":{"atkPct":6}},
    "nail": {"id":"nail","name":"船钉坠","desc":"生命上限 +10，攻击 +3%。钉亲手敲的船钉。","fx":{"hpFlat":10,"atkPct":3}},
    "ring": {"id":"ring","name":"记名铜环","desc":"镜贝收益 +15%。环上刻着你的名字。","fx":{"coinMulPct":15}}
  },
  shopExtras: {
    "salve": {"id":"salve","name":"金创药","desc":"立刻回复 40% 生命","price":12,"healPct":0.4,"stock":2},
    "frag": {"id":"frag","name":"模组碎片（随机）","desc":"一枚随机碎片，粗胚或精良","price":26,"stock":1}
  },
  difficulties: [
    {"id":"easy","name":"简易","glyph":"易","stars":1,"sub":"想看完故事的人","enemyHp":0.78,"enemyAtk":0.78,"talentChoices":2,"fateChoices":2,"startFrag":0,"fragLuck":0,"fragRateMul":0.85,"bossQuality":0,"oppChance":0.3,"oppTier":1,"oppMul":0.85},
    {"id":"hard","name":"困难","glyph":"难","stars":2,"sub":"标准潮位","enemyHp":1,"enemyAtk":1,"talentChoices":3,"fateChoices":2,"startFrag":0,"fragLuck":0,"fragRateMul":1,"bossQuality":0,"oppChance":0.45,"oppTier":1,"oppMul":1},
    {"id":"brutal","name":"高难","glyph":"高","stars":3,"sub":"潮像已经醒了","enemyHp":1.55,"enemyAtk":1.28,"talentChoices":4,"fateChoices":3,"startFrag":1,"fragLuck":1,"fragRateMul":1.4,"bossQuality":1,"oppChance":0.65,"oppTier":2,"oppMul":1.25},
    {"id":"death","name":"死斗","glyph":"死","stars":4,"sub":"一步走错就回潮","enemyHp":2.45,"enemyAtk":1.75,"talentChoices":5,"fateChoices":3,"startFrag":2,"fragLuck":2,"fragRateMul":1.8,"bossQuality":1,"oppChance":0.85,"oppTier":3,"oppMul":1.55},
    {"id":"extreme","name":"绝本","glyph":"绝","stars":5,"sub":"潮水不给人留路","enemyHp":3,"enemyAtk":1.9,"talentChoices":6,"fateChoices":4,"startFrag":3,"fragLuck":3,"fragRateMul":2.3,"bossQuality":2,"oppChance":1,"oppTier":4,"oppMul":1.9}
  ]
};
