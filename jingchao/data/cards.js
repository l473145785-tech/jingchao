/* 牌组系统数据（v5）：开局选装配 = 选一副 20 张的牌组
 * 参考《杀戮尖塔》/《Slay the Web》(oskarrough/slaytheweb) 的「摸牌堆—手牌—弃牌堆—状态(power)—意图(intent)」模型，
 * 与本作三系固定装配（未定之器 / 余响之心 / 贪食之匣）一一对应，代码与文案全部自写。
 *
 * 卡牌字段：id, name, rig, type(attack 攻击 / skill 技能 / power 能力), cost(潮力), glyph, desc, flavor, fx[], sp?, retain?, exhaust?
 * fx 效果（按顺序结算）：dmg / bite / devour / block / heal / draw / energy / nextEnergy / nextDraw /
 *   rewrite / onBuff / str / echoBoost / hunger / mark / weaken / stun / reflect / counter / coins
 * fx.when 条件：eliteAlive / eliteDead / rewrite>=6 / rewrite>=9 / attackedBefore
 */
window.GameData = window.GameData || {};

GameData.cardRules = {
  baseHand: 6,        // 基础手牌上限（每回合最多保留 6 张）
  maxHandBonus: 3,    // 每装配 1 枚模组 +1 手牌上限，最多 +3 → 9 张
  energy: 3,          // 每回合潮力
  drawFirst: 5,       // 首回合起手
  drawPerTurn: 2      // 之后每回合抽 2 张（手牌跨回合保留，上限见上）
};

GameData.cards = {
  /* ============================ 未定之器 ·「空白稿」 ============================ */
  shiren: {
    id: 'shiren', name: '试刃', rig: 'undecided', type: 'attack', cost: 0, glyph: '刃',
    desc: '造成 0.7 倍伤害。', flavor: '先试试这块还没定型的铁。',
    fx: [{ t: 'dmg', mult: 0.7 }]
  },
  luobi: {
    id: 'luobi', name: '落笔', rig: 'undecided', type: 'attack', cost: 1, glyph: '笔',
    desc: '造成 1.0 倍伤害；改写值 +1。', flavor: '定稿的一下。',
    fx: [{ t: 'dmg', mult: 1.0 }, { t: 'rewrite', n: 1 }]
  },
  fuxie: {
    id: 'fuxie', name: '覆写', rig: 'undecided', type: 'skill', cost: 1, glyph: '覆',
    desc: '获得 6 护盾；改写值 +2。', flavor: '把这一回合的力道改小一半。',
    fx: [{ t: 'block', val: 6 }, { t: 'rewrite', n: 2 }]
  },
  zhanmo: {
    id: 'zhanmo', name: '蘸墨', rig: 'undecided', type: 'skill', cost: 0, glyph: '墨',
    desc: '抽 1 张牌；改写值 +1。', flavor: '笔尖在砚台边转半圈。',
    fx: [{ t: 'draw', n: 1 }, { t: 'rewrite', n: 1 }]
  },
  tugai: {
    id: 'tugai', name: '涂改', rig: 'undecided', type: 'attack', cost: 2, glyph: '涂',
    desc: '造成 1.4 倍伤害；改写值 ≥6 时，再造成 0.6 倍伤害。',
    fx: [{ t: 'dmg', mult: 1.4 }, { t: 'dmg', mult: 0.6, when: 'rewrite>=6' }]
  },
  dinggao: {
    id: 'dinggao', name: '定稿', rig: 'undecided', type: 'attack', cost: 2, glyph: '稿',
    desc: '造成 1.8 倍伤害；改写值 ≥9 时，再造成 0.8 倍伤害。',
    fx: [{ t: 'dmg', mult: 1.8 }, { t: 'dmg', mult: 0.8, when: 'rewrite>=9' }]
  },
  bijiao: {
    id: 'bijiao', name: '边角批注', rig: 'undecided', type: 'power', cost: 1, glyph: '注',
    desc: '改写值 +3；获得 4 护盾。', flavor: '空白处的小字，才是自己的。',
    fx: [{ t: 'rewrite', n: 3 }, { t: 'block', val: 4 }]
  },
  kongye: {
    id: 'kongye', name: '空页留白', rig: 'undecided', type: 'skill', cost: 1, glyph: '白', retain: true,
    desc: '保留。获得 8 护盾；下回合潮力 +1。', flavor: '没写的那一页，留给下一回合。',
    fx: [{ t: 'block', val: 8 }, { t: 'nextEnergy', n: 1 }]
  },

  /* ============================ 余响之心 ·「回音谱」 ============================ */
  kouxiang: {
    id: 'kouxiang', name: '叩响', rig: 'echo', type: 'attack', cost: 0, glyph: '叩',
    desc: '造成 0.6 倍伤害（计一次命中）。', flavor: '敲在它身上，余音自己会记账。',
    fx: [{ t: 'dmg', mult: 0.6 }]
  },
  fudiao: {
    id: 'fudiao', name: '复调', rig: 'echo', type: 'attack', cost: 1, glyph: '调',
    desc: '二连击，每击 0.5 倍伤害（各计一次命中）。', flavor: '两下，敲出两个余音。',
    fx: [{ t: 'dmg', mult: 0.5, hits: 2 }]
  },
  yun: {
    id: 'yun', name: '余韵', rig: 'echo', type: 'skill', cost: 1, glyph: '韵',
    desc: '获得 5 护盾；本回合反伤 30%；获得 1 层增益。', flavor: '护住心口，把这口气咽回去。',
    fx: [{ t: 'block', val: 5 }, { t: 'reflect', ratio: 0.3 }, { t: 'onBuff' }]
  },
  dieyin: {
    id: 'dieyin', name: '叠音', rig: 'echo', type: 'skill', cost: 1, glyph: '叠',
    desc: '抽 2 张牌；获得 1 层增益。', flavor: '一个音叠在另一个音上。',
    fx: [{ t: 'draw', n: 2 }, { t: 'onBuff' }]
  },
  chanyin: {
    id: 'chanyin', name: '颤音', rig: 'echo', type: 'attack', cost: 1, glyph: '颤',
    desc: '二连击，每击 0.5 倍伤害；若本回合已打出过攻击牌，追加一击 0.5 倍。',
    fx: [{ t: 'dmg', mult: 0.5, hits: 2 }, { t: 'dmg', mult: 0.5, when: 'attackedBefore' }]
  },
  gongming: {
    id: 'gongming', name: '共鸣', rig: 'echo', type: 'power', cost: 2, glyph: '鸣',
    desc: '本场战斗「余响复现」的伤害 +15%（可叠加）。', flavor: '两只耳朵一起响。',
    fx: [{ t: 'echoBoost', n: 15 }]
  },
  shengdiao: {
    id: 'shengdiao', name: '升调', rig: 'echo', type: 'power', cost: 1, glyph: '升',
    desc: '获得 2 点「力」：本场战斗每段伤害 +2。', flavor: '调门起高半格，整首歌都不一样了。',
    fx: [{ t: 'str', n: 2 }]
  },
  chongzou: {
    id: 'chongzou', name: '回响重奏', rig: 'echo', type: 'attack', cost: 2, glyph: '奏',
    desc: '复奏本回合上一张攻击牌（不另付潮力）；若还没有，则造成 1.0 倍伤害。',
    flavor: '把刚才那一下，原样再来一遍。',
    sp: 'chongzou', fx: [{ t: 'dmg', mult: 1.0 }]
  },
  xiuzhifu: {
    id: 'xiuzhifu', name: '休止符', rig: 'echo', type: 'skill', cost: 0, glyph: '止', retain: true,
    desc: '保留。获得 3 护盾；下回合多抽 1 张牌。', flavor: '停半拍，是为了下一拍更准。',
    fx: [{ t: 'block', val: 3 }, { t: 'nextDraw', n: 1 }]
  },

  /* ============================ 贪食之匣 ·「齿列」 ============================ */
  siyao: {
    id: 'siyao', name: '撕咬', rig: 'glutton', type: 'attack', cost: 1, glyph: '咬',
    desc: '造成 1.0 倍伤害。', flavor: '匣口咬在潮像上。',
    fx: [{ t: 'dmg', mult: 1.0 }]
  },
  boshi: {
    id: 'boshi', name: '暴食', rig: 'glutton', type: 'attack', cost: 1, glyph: '暴',
    desc: '咬潮像 0.6 倍伤害，并同时咬精英潮兽 0.9 倍。', flavor: '一口分给两边。',
    fx: [{ t: 'dmg', mult: 0.6 }, { t: 'bite', mult: 0.9 }]
  },
  yingke: {
    id: 'yingke', name: '硬壳', rig: 'glutton', type: 'skill', cost: 1, glyph: '壳',
    desc: '获得 6 护盾；本回合被击时反击 0.4 倍伤害。', flavor: '把匣盖扣上，硌它一下。',
    fx: [{ t: 'block', val: 6 }, { t: 'counter', mult: 0.4 }]
  },
  jujue: {
    id: 'jujue', name: '咀嚼', rig: 'glutton', type: 'attack', cost: 0, glyph: '嚼',
    desc: '精英还活着：咬它 0.6 倍伤害；精英已死：改为造成 0.8 倍伤害。',
    fx: [{ t: 'bite', mult: 0.6, when: 'eliteAlive' }, { t: 'dmg', mult: 0.8, when: 'eliteDead' }]
  },
  tunshi: {
    id: 'tunshi', name: '吞噬', rig: 'glutton', type: 'skill', cost: 1, glyph: '吞',
    desc: '吞噬精英 ×1.35（咬死掉落碎片并回血）；精英已死则回复 5 点生命并获得 4 护盾。',
    fx: [{ t: 'devour', when: 'eliteAlive' }, { t: 'heal', val: 5, when: 'eliteDead' }, { t: 'block', val: 4, when: 'eliteDead' }]
  },
  jie: {
    id: 'jie', name: '饥饿感', rig: 'glutton', type: 'power', cost: 1, glyph: '饥',
    desc: '获得 1 层「馋」（攻击牌伤害 +8%，整场可叠）；抽 1 张牌。',
    fx: [{ t: 'hunger', n: 1 }, { t: 'draw', n: 1 }]
  },
  chushi: {
    id: 'chushi', name: '储食', rig: 'glutton', type: 'skill', cost: 1, glyph: '储', retain: true,
    desc: '保留。获得 5 护盾；下回合潮力 +1。', flavor: '先把这一口存着。',
    fx: [{ t: 'block', val: 5 }, { t: 'nextEnergy', n: 1 }]
  },
  fanchu: {
    id: 'fanchu', name: '反刍', rig: 'glutton', type: 'skill', cost: 1, glyph: '刍',
    desc: '回复 6 点生命；抽 1 张牌。', flavor: '吞下去的，还能再嚼一遍。',
    fx: [{ t: 'heal', val: 6 }, { t: 'draw', n: 1 }]
  },
  xuekou: {
    id: 'xuekou', name: '血口', rig: 'glutton', type: 'attack', cost: 2, glyph: '口',
    desc: '造成 1.3 倍伤害；精英已死时，再造成 0.6 倍伤害。', flavor: '吃完之后，才真正张开嘴。',
    fx: [{ t: 'dmg', mult: 1.3 }, { t: 'dmg', mult: 0.6, when: 'eliteDead' }]
  }
};

/* 三副 20 张的牌组 */
GameData.decks = {
  undecided: {
    name: '空白稿', sub: '未定之器 · 20 张', style: '攒改写值，到阈值就翻盘',
    guide: '「试刃」0 费探路，「覆写 / 蘸墨 / 批注」攒改写值——2/4/6/9/12 依次解锁模组槽位与槽位品质；「涂改」「定稿」在阈值后多打一段；「空页留白」留着下回合多 1 点潮力。',
    key: ['覆写', '涂改', '定稿'],
    cards: [
      'shiren', 'shiren', 'shiren', 'shiren',
      'luobi', 'luobi', 'luobi', 'luobi',
      'fuxie', 'fuxie', 'fuxie', 'fuxie',
      'zhanmo', 'zhanmo',
      'tugai', 'tugai',
      'dinggao', 'dinggao',
      'bijiao', 'kongye'
    ]
  },
  echo: {
    name: '回音谱', sub: '余响之心 · 20 张', style: '多段命中，每 3 击复现一次',
    guide: '「复调」「颤音」「叩响」多段命中攒余响（每 3 次命中复现上次命中的 40%）；「余韵」「叠音」叠增益层数喂给复制增益模组；「升调」加「力」让每一段都更疼；「回响重奏」把本回合上一张攻击牌原样再来一遍。',
    key: ['复调', '余韵', '回响重奏'],
    cards: [
      'kouxiang', 'kouxiang', 'kouxiang', 'kouxiang',
      'fudiao', 'fudiao', 'fudiao', 'fudiao',
      'yun', 'yun', 'yun',
      'dieyin', 'dieyin',
      'chanyin', 'chanyin',
      'gongming', 'gongming',
      'shengdiao', 'chongzou', 'xiuzhifu'
    ]
  },
  glutton: {
    name: '齿列', sub: '贪食之匣 · 20 张', style: '咬精英、吞噬掉碎片、越吃越强',
    guide: '「暴食」「咀嚼」「吞噬」集火精英潮兽——用「吞噬」咬死它掉 1 枚随机模组碎片并回血、扩腹袋；精英死后「血口」「咀嚼」伤害变高；「饥饿感」叠「馋」（攻击牌 +8%）；「硬壳」护住自己并反击。',
    key: ['吞噬', '暴食', '血口'],
    cards: [
      'siyao', 'siyao', 'siyao', 'siyao',
      'boshi', 'boshi', 'boshi',
      'yingke', 'yingke', 'yingke',
      'jujue', 'jujue',
      'tunshi', 'tunshi',
      'jie', 'jie',
      'chushi', 'chushi',
      'fanchu', 'xuekou'
    ]
  }
};

/* 令牌牌（不占牌组、不占手牌上限；每回合按战况刷新） */
GameData.tokenCards = {
  diandeng: { id: 'diandeng', name: '点灯', type: 'token', cost: 1, glyph: '灯', desc: '把灯点回来。' },
  huanwei:  { id: 'huanwei',  name: '换位', type: 'token', cost: 1, glyph: '换', desc: '打碎镜像 3 回合。' },
  chaiao:   { id: 'chaiao',   name: '拆锚', type: 'token', cost: 1, glyph: '锚', desc: '对一条压舱锚造成 1.5 倍伤害。' },
  hanhui:   { id: 'hanhui',   name: '喊回', type: 'token', cost: 0, glyph: '名', desc: '把被收走的名字喊回来，并伤它 10 点。' },
  wager:    { id: 'wager',    name: '押一把', type: 'token', cost: 0, glyph: '押', desc: '押 6 镜贝：赢了 +12 贝、下一击 ×1.6；输了掉 6 贝、受 5 点伤。每场一次。' }
};
