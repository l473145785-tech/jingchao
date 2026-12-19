/* 《镜潮·回潮录》 基础配置数据（与逻辑分离）
 * 所有数值、文案、选项都在 data/ 目录下，改这里即可平衡与改词。
 */
window.GameData = window.GameData || {};

GameData.config = {
  title: '镜潮',
  subtitle: '回潮录',
  version: '1.1.0',
  saveKey: 'jingchao_save_v3',
  maxWidth: 460,

  // 八属性（前七项为数值属性，镜贝为货币；沿用《异世轮回录》的属性骨架并改名归位）
  attrs: [
    { key: 'brave',   name: '力量', desc: '招式伤害的基础' },
    { key: 'body',    name: '体魄', desc: '生命上限的基础' },
    { key: 'dex',     name: '迅捷', desc: '暴击与闪避' },
    { key: 'charm',   name: '魅力', desc: '好感度获取速度' },
    { key: 'intel',   name: '智力', desc: '识破与解谜' },
    { key: 'family',  name: '家境', desc: '镜贝收入与底子' },
    { key: 'stamina', name: '体力', desc: '生命上限的基础' }
  ],
  attrNames: { brave:'力量', body:'体魄', dex:'迅捷', charm:'魅力', intel:'智力', family:'家境', stamina:'体力', coins:'镜贝' },
  currency: '镜贝',

  stages: ['child', 'teen', 'adult', 'elder'],
  stageNames: { child: '幼年', teen: '少年', adult: '成年', elder: '晚年' },
  stageAges: { child: [6, 12], teen: [12, 18], adult: [18, 50], elder: [50, 60] },
  // v7：时间流逝慢一倍（每阶段回合数 ×2，年龄按阶段均摊）；每次时间流逝连续触发 2 个事件
  stageTurns: { child: 4, teen: 4, adult: 8, elder: 4 },
  eventsPerTurn: 2,

  // 固定装配（三选一）：未定之器（规则改写）/ 余响之心（触发复现）/ 贪食之匣（击杀吞噬）
  // 开局只定这一件，之后全靠装配「模组」（data/modules.js）——模组跨世保留、每世可重新装配
  rigs: [
    {
      id: 'undecided', name: '未定之器', sub: '规则改写平台', glyph: '未',
      desc: '还没定型的一块空白铁牌。自带 1 个规则槽 + 1 个数值槽，基础数值偏低；战斗中的「改写值」会局内解锁更多槽位、提升槽位品质。适合装配模组打 Boss。',
      attrMod: { intel: 1, dex: 1 },
      atkMul: 0.85, hpBonus: -10,
      passive: '攻击 ×0.8 · 生命 -15；每回合 +1 改写值（「覆写」再 +1）：2/4 开规则槽2/数值槽2，6 槽位品质→精良，9 规则槽3，12 数值槽3 且槽位品质→稀有',
      skills: [
        { id: 'shiren', name: '试刃', type: 'attack', desc: '伤害 ×0.85' },
        { id: 'fuxie',  name: '覆写', type: 'guard',  desc: '本回合减伤 50%，改写值 +1' },
        { id: 'luobi',  name: '落笔', type: 'attack', desc: '伤害 ×1.05' }
      ]
    },
    {
      id: 'echo', name: '余响之心', sub: '触发复现', glyph: '响',
      desc: '一颗停不下来的心。记录最近一次命中与受击的效果，每 3 次同类触发就复现一次弱化版。可装「连锁触发」「复制增益」类触发模组，走触发流。',
      attrMod: { dex: 2, charm: 1 },
      hpBonus: 0,
      passive: '每 3 次命中复现上次命中（40% 伤害）；每 3 次受击复现上次受击（35% 反伤并回 2 血）；第 1/3 次复现开启第 2/3 个触发槽',
      skills: [
        { id: 'kouxiang', name: '叩响', type: 'attack', desc: '伤害 ×1.0，计一次命中' },
        { id: 'yun',      name: '余韵', type: 'guard',  desc: '本回合减伤 50%、反弹 30% 伤害；获得一层增益' },
        { id: 'fudiao',   name: '复调', type: 'attack', desc: '二连击 ×0.55，每一击各计一次命中' }
      ]
    },
    {
      id: 'glutton', name: '贪食之匣', sub: '击杀吞噬', glyph: '食',
      desc: '一只永远饿着的匣子。每场战斗会引来一只精英潮兽，用「吞噬」咬死它就掉 1 个随机模组碎片；腹袋容量有限，Boss 前可临时替换。扩容、提纯碎片、临时装配，走局内拼装流。',
      attrMod: { body: 2, brave: 1 },
      atkMul: 0.95, hpBonus: 8,
      passive: '每场战斗 1 只精英潮兽；吞噬击杀掉落随机模组碎片（粗胚 62% / 精良 28% / 稀有 8% / 传说 2%）；每吞 3 只，腹袋容量 +1（上限 5）',
      skills: [
        { id: 'siyao',  name: '撕咬', type: 'attack', desc: '伤害 ×1.05' },
        { id: 'boshi',  name: '暴食', type: 'attack', desc: '咬潮像 ×0.7，同时咬精英 ×1.0' },
        { id: 'yingke', name: '硬壳', type: 'guard',  desc: '本回合减伤 55%，并反击 0.4 倍' }
      ]
    }
  ],

  // 天赋（开局摇三个选一；回潮后自动继承上一世锁定的那个 + 再摇三个选一）
  talents: [
    { id: 'chao',      name: '潮感',  desc: '镜贝收益 +20%；每次时间流逝额外 +1 镜贝', fx: { coinMul: 1.2, turnCoin: 1 } },
    { id: 'shouqiao',  name: '手巧',  desc: '迅捷 +3', fx: { attrMod: { dex: 3 } } },
    { id: 'jixing',    name: '记性',  desc: '智力 +3', fx: { attrMod: { intel: 3 } } },
    { id: 'duyun',     name: '赌运',  desc: '赌局胜率 +15%', fx: { luck: 0.15 } },
    { id: 'reng',      name: '惹人疼', desc: '好感度获取 +20%', fx: { affMul: 1.2 } },
    { id: 'yinggutou', name: '硬骨头', desc: '生命上限 +22', fx: { hpBonus: 22 } },
    { id: 'dadan',     name: '胆大',  desc: '力量 +3', fx: { attrMod: { brave: 3 } } },
    { id: 'lingya',    name: '伶牙',  desc: '魅力 +3', fx: { attrMod: { charm: 3 } } },
    { id: 'jiaojing',  name: '脚力',  desc: '体力 +3', fx: { attrMod: { stamina: 3 } } },
    { id: 'jiaozhu',   name: '家底',  desc: '家境 +3；开局镜贝 +15', fx: { attrMod: { family: 3 }, coins: 15 } },
    { id: 'zhizuo',    name: '会过',  desc: '镜贝收益 +25%', fx: { coinMul: 1.25 } },
    { id: 'changming', name: '长明',  desc: '生命低于 30% 时，伤害 +25%', fx: { lowHpRage: 0.25 } },
    { id: 'nengkang',  name: '能扛',  desc: '受到的伤害 -10%', fx: { dmgTaken: 0.9 } },
    { id: 'pangguan',  name: '旁观者', desc: '智力 +2，魅力 +2', fx: { attrMod: { intel: 2, charm: 2 } } }
  ],

  // 每阶段升级时的成长抉择（三选一）
  growthChoices: [
    { id: 'g_brave', name: '练手', desc: '把钉匣摸熟：力量 +2，体力 +1', fx: { brave: 2, stamina: 1 } },
    { id: 'g_body',  name: '吃好睡好', desc: '长身体：体魄 +2，体力 +1', fx: { body: 2, stamina: 1 } },
    { id: 'g_dex',   name: '学巧劲', desc: '手更稳：迅捷 +2，智力 +1', fx: { dex: 2, intel: 1 } },
    { id: 'g_charm', name: '串门子', desc: '跟人处：魅力 +2，家境 +1', fx: { charm: 2, family: 1 } },
    { id: 'g_intel', name: '翻守则', desc: '把规矩读薄：智力 +2', fx: { intel: 2 } },
    { id: 'g_family', name: '帮工攒钱', desc: '攒点镜贝：家境 +2，镜贝 +12', fx: { family: 2, coins: 12 } }
  ],

  // 战斗通用按钮
  battle: {
    wagerCoins: 6,
    wagerWin: 12,
    wagerMult: 1.6,
    wagerLoseSelfDmg: 5,
    baseHp: 40,
    hpPerBody: 7,
    hpPerStamina: 5,
    baseAtk: 6,
    atkPerBrave: 1.7,
    critBase: 0.05,
    critPerDex: 0.012,
    critMult: 1.7,
    dodgeBase: 0.02,
    dodgePerDex: 0.006,
    trapDmgBase: 6,
    trapTurns: 3,
    eliteBaseHp: 18,
    eliteHpPerOrder: 2,
    eliteAtkGap: 7,
    // v5 牌组制：一回合可打多张牌，潮像/野怪气血相应上调
    deckHpMul: 2.4,
    mobHpMul: 2.4,
    trueHpMul: 2.0,
    // 各岛潮像的气血倍率（按岛屿顺序 1~6；前期调高让 Boss 机制有回合展开）
    islandHpMul: [0, 3.4, 3.0, 2.8, 2.6, 2.4, 2.4],
    // v6 地洞/镜桥多波次：每波气血/攻击/奖励倍率，清波后回复最大生命百分比
    dungeonWaves: 3,
    waveHpMul: [1.0, 1.45, 2.05],
    waveAtkMul: [0.95, 1.1, 1.3],
    waveExpMul: [0.8, 1.0, 1.5],
    waveCoinMul: [0.8, 1.0, 1.5],
    waveHealPct: 0.12
  },

  // 回潮规则
  reincarnation: {
    // 每回潮一次解锁一条守则留言（loop 0→第1条；loop 7=第7世 拥有第0条）
    rules: [
      { id: 'r1', text: '钉。先活下去。' },
      { id: 'r2', text: '你以为你在救人。看看灯。' },
      { id: 'r3', text: '八拍里，第八拍不要留手。' },
      { id: 'r4', text: '他们骂你的时候，先别还嘴——他们在骂被钉住的那天。' },
      { id: 'r5', text: '台本写你是什么人，你就是什么人吗？' },
      { id: 'r6', text: '押自己的，别押别人的。' },
      { id: 'r7', text: '第 0 条：如果流程有问题，就改流程。' }
    ],
    // v6 出生规则：第一世固定本岛；第二世起随机投生六岛之一；
    // 在出生岛击败潮像得「破镜重圆」后（meta.mirrorFix），入世可自选六岛出生
    mirrorFixLoop: 1,
    // 旧版「第七世」门槛保留作守则第 0 条解锁用；真结局不再要求回潮次数
    originUnlockLoops: 1,
    trueEndingLoop: 6,
    // 回潮后残温的基础好感（结契过的更高）
    residualBase: 45,
    residualBonded: 65,
    // 每回潮一次镜海深度（boss 血量系数）
    depthHpPerLoop: 0.03
  }
};
