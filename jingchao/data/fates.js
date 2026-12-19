/* 命签（每世随机两张，破掉固定开局）＋ 护符（集市可买，行装里可装备两个槽） */
window.GameData = window.GameData || {};

GameData.fates = [
  { id: 'shunchao', name: '顺潮', desc: '开局镜贝 +18', fx: { coins: 18 } },
  { id: 'guideng', name: '灯下黑', desc: '每次探岛，潮位上限 +1（多一口气）', fx: { tideBonus: 1 } },
  { id: 'guiren', name: '贵人', desc: '随机一位伙伴好感 +12', fx: { affRandom: 12 } },
  { id: 'yingyan', name: '眼尖', desc: '迅捷 +2，暴击 +4%', fx: { attrs: { dex: 2 }, critAddPct: 4 } },
  { id: 'cushi', name: '粗手', desc: '力量 +3，迅捷 -1', fx: { attrs: { brave: 3, dex: -1 } } },
  { id: 'erbei', name: '耳背', desc: '魅力 -1，家境 +3', fx: { attrs: { charm: -1, family: 3 } } },
  { id: 'chaoji', name: '潮记缠身', desc: '智力 +2，开局多一条潮记', fx: { attrs: { intel: 2 }, mem: '无名潮记：这日子你总觉得过过一遍。' } },
  { id: 'egui', name: '饿鬼转世', desc: '体力 +2，集市价格 -15%', fx: { attrs: { stamina: 2 }, shopMul: 0.85 } },
  { id: 'tiexie', name: '铁鞋', desc: '体魄 +2，闪避 -3%', fx: { attrs: { body: 2 }, dodgeFlat: -3 } },
  { id: 'zuitian', name: '嘴甜', desc: '魅力 +2，委托镜贝 +15%', fx: { attrs: { charm: 2 }, commissionMul: 1.15 } },
  { id: 'renlu', name: '认路', desc: '体魄 +1，迅捷 +1', fx: { attrs: { body: 1, dex: 1 } } },
  { id: 'modao', name: '摸到好东西', desc: '开局多一枚随机粗胚碎片', fx: { startFrag: 1 } }
];

GameData.accessories = {
  lamp:  { id: 'lamp',  name: '灯芯护符', desc: '生命上限 +14。一截不烫手的灯芯，阿昼的手艺。', fx: { hpFlat: 14 } },
  echo:  { id: 'echo',  name: '回声耳坠', desc: '暴击率 +6%。贴在耳边能听见自己的心跳慢半拍。', fx: { critAddPct: 6 } },
  walk:  { id: 'walk',  name: '正走鞋', desc: '闪避 +6%。鞋底是正的，路也是正的。', fx: { dodgeAddPct: 6 } },
  mask:  { id: 'mask',  name: '纸月面具', desc: '攻击伤害 +6%。戴上去，演谁都不像自己。', fx: { atkPct: 6 } },
  nail:  { id: 'nail',  name: '船钉坠', desc: '生命上限 +10，攻击 +3%。小帆亲手敲的船钉。', fx: { hpFlat: 10, atkPct: 3 } },
  ring:  { id: 'ring',  name: '记名铜环', desc: '镜贝收益 +15%。环上刻着你的名字。', fx: { coinMulPct: 15 } }
};

// 集市通用货（每座岛都有，金创药 2 份、碎片 1 份）
GameData.shopExtras = {
  salve: { id: 'salve', name: '金创药', desc: '立刻回复 40% 生命', price: 12, healPct: 0.4, stock: 2 },
  frag:  { id: 'frag',  name: '模组碎片（随机）', desc: '一枚随机碎片，粗胚或精良', price: 26, stock: 1 }
};

// 等级所需经验
GameData.expNeed = function (level) { return 16 + level * 12; };
