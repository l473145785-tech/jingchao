'use strict';
(function (T) {
  T.version = '9.1.0';
  T.levels = [
    ['简易', 0.78, 0.78, '初次渡界，专心读故事'],
    ['标准', 1, 1, '兼顾剧情与牌组策略'],
    ['高难', 1.55, 1.28, '首领更强，起步多一枚碎片'],
    ['死斗', 2.1, 1.55, '务必清除错位点，善用支援'],
    ['绝本', 2.45, 1.75, '熟悉各界机制后再来挑战']
  ];
  T.modules = [
    ['灯盏', '战斗开始时与每波交替时，恢复 8 生命。'],
    ['棱镜', '每回合第一张攻击牌额外造成 6 点伤害。'],
    ['鳞甲', '每回合开始时获得 5 护盾。']
  ];
  T.talents = [
    ['回声', '每打三张牌，抽一张牌。'], ['巧手', '每回合第一张守牌免费。'],
    ['听潮', '每场战斗的首回合多 1 潮力。'], ['逆风', '生命不足一半时，攻击伤害 +6。'],
    ['回春', '每次结束回合时恢复 3 生命。'], ['锋芒', '攻击伤害 +3。']
  ];
  T.rings = [
    ['刃', '每次攻击追击 5 点'], ['木', '回合结束恢复 4 生命'], ['兽', '每回合首攻 +9'],
    ['燧', '每回合结束打出 8 点火焰'], ['声', '每回合多抽 1 张'], ['影', '每回合多 5 护盾']
  ];
  T.pets = [['咕噜', '恢复 3 生命'], ['炭尾', '护盾 +5'], ['炉牙', '追加 5 伤害'], ['瓷耳', '护盾 +6'], ['灯球', '追加 6 伤害']];
  T.pathCards = ['bell','knives','time','pair','meteor','guard','bloom','quill','wolf','sea','seal','sun'];
  T.paths = ['钟', '刃', '门', '影', '炉', '秤', '歌', '书', '夜', '镜', '疫', '雾'];
  T.colors = ['#87dcea','#aadaaa','#e4c386'];
  // [名、图、潮力、牌系、伤害、护盾、额外说明、咏序]
  const defs = {
    slash: ['折光', 0, 1, 0, 13, 0, '', 0],
    guard: ['镜盾', 1, 1, 1, 0, 13, '', 1],
    sun: ['破晓', 2, 2, 0, 29, 0, '', 2],
    bloom: ['莲息', 3, 1, 1, 0, 5, '恢复 8 生命', 1],
    quill: ['改笔', 4, 0, 2, 0, 0, '抽 2 张，下一击 +5', 0],
    sea: ['横潮', 5, 1, 0, 10, 6, '', 2],
    time: ['拾刻', 6, 0, 2, 0, 0, '抽 1 张，回复 1 潮力', 1],
    pair: ['交刃', 7, 1, 0, 7, 0, '打击两次', 0],
    bell: ['余音', 8, 1, 2, 0, 9, '下一击 +9，抽 1 张', 1],
    seal: ['定心', 9, 1, 1, 0, 10, '下一击 +6', 0],
    knives: ['千响', 10, 2, 0, 9, 0, '打击三次', 2],
    wolf: ['贪狼', 11, 1, 0, 16, 0, '吸取 3 生命', 0],
    crucible: ['纳火', 12, 0, 2, 0, 6, '弃掉最左一张，抽 2 张', 1],
    meteor: ['陨星', 13, 2, 0, 23, 0, '每有一张弃牌再加 2，最多 +16', 2],
    sight: ['看破', 14, 0, 2, 0, 5, '下一击 +10，抽 1 张', 0],
    strike: ['重击', 15, 1, 0, 26, 0, '', 0],
    stomp: ['踩踏', 13, 1, 0, 18, 8, '', 2],
    wall: ['壁盾', 1, 1, 1, 0, 24, '', 1],
    blast: ['炉爆', 13, 1, 0, 38, 0, '可投入炉心', 2],
    shell: ['炉壳', 12, 1, 1, 0, 30, '恢复 8 生命，可投入炉心', 1],
    cinder: ['承火', 5, 0, 0, 21, 0, '抽 1 张，可投入炉心', 0],
    ash: ['炉渣', 12, 1, 2, 0, 0, '打出即移除', 1],
    stain: ['浊牌', 14, 1, 2, 0, 0, '受 2 伤害，涤浊 3，移除', 0],
    record: ['万家灯', 2, 0, 0, 22, 12, '十二座碑的回响', 2]
  };
  // 每界归位后可从界门兑换。最多携三张，替入基础攻击牌，维持二十张常备牌。
  const gifts = {
    hundred: ['百环', 7, 1, 0, 9, 4, '两次命中', 0],
    vow: ['灯誓', 8, 1, 1, 0, 15, '抽 1 张', 1],
    well: ['甘泉', 3, 1, 1, 0, 8, '恢复 12 生命', 1],
    carve: ['刻名', 15, 1, 0, 17, 0, '下一击 +8', 0],
    crown: ['灰冠', 10, 2, 0, 12, 0, '三次命中', 2],
    spark: ['炉种', 12, 0, 2, 0, 6, '抽 1 张，下一击 +5', 1],
    ocean: ['赴海', 5, 1, 0, 14, 13, '', 2]
  };
  T.gifts = Object.keys(gifts);
  Object.assign(defs,gifts);
  T.cards = Object.fromEntries(Object.entries(defs).map(([id, a]) => {
    const [name, art, cost, type, damage, block, extra, beat] = a;
    return [id, { id, name, art, cost, type, damage, block, extra, beat }];
  }));
  const deck = counts => Object.entries(counts).flatMap(([id, n]) => Array(n).fill(id));
  T.rigs = [
    { name: '回潮', element: '律', art: 6, trait: '攻守兼备。每第三张牌使下一击额外造成 10 伤害。',
      deck: deck({ slash: 6, guard: 4, sun: 3, bloom: 2, quill: 2, time: 1, sea: 2 }) },
    { name: '余韵', element: '幻', art: 8, trait: '擅长连击。每第三次命中，额外造成 9 伤害。',
      deck: deck({ pair: 5, knives: 3, guard: 3, bloom: 2, bell: 3, slash: 2, time: 2 }) },
    { name: '吞噬', element: '器', art: 11, trait: '以战养战。打出攻击牌恢复 2 生命，弃牌越多陨星越强。',
      deck: deck({ wolf: 5, meteor: 3, seal: 4, crucible: 3, guard: 2, sea: 2, time: 1 }) }
  ];
  T.deck = s => {
    const deck = [...T.rigOf(s).deck];
    for (const [slot, gift] of s.loadout.entries()) deck[slot] = T.gifts[gift];
    return deck;
  };
  T.bound = (v, min, max) => Math.min(max, Math.max(min, v));
  T.rand = (s, n) => {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(s.seed * n / 4294967296);
  };
  T.shuffle = (s, a) => {
    const list = [...a];
    for (let i = list.length - 1; i > 0; i--) {
      const j = T.rand(s, i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  T.copy = obj => JSON.parse(JSON.stringify(obj));
  T.realm = s => T.realms[s.chapter];
  T.area = s => T.realm(s).areas[s.place];
  T.zone = s => s.world.zones[s.place];
  T.tideName = n => n > 75 ? '溢界' : n > 50 ? '潮痕' : n > 25 ? '退色' : '白汛';
  T.known = s => s.insight >= 12 ? 3 : s.insight >= 8 ? 2 : s.insight >= 4 ? 1 : 0;
  T.heal = (s, n) => { s.hp = T.bound(s.hp + n, 0, s.maxHp); };
  T.insight = (s, n) => { s.insight = Math.min(20, s.insight + n); };
  T.need = (condition, reason = '眼下还不能这样做。') => {
    if (!condition) throw new T.RuleError(reason);
  };
  T.RuleError = class extends Error {};
  T.notify = (s, text) => { s.notice = text; };
})(Tide);
