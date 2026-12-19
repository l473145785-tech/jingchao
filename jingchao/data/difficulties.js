/* v8：五档难度（简易 / 困难 / 高难 / 死斗 / 绝本）与「机遇」卡池
 * 难度越高，潮像与野怪的气血、力道成倍上涨，但：
 *   - 可选天赋更多（talentChoices）、命签抽取更多（fateChoices）
 *   - 开局多送碎片（startFrag）、碎片品质更高（fragLuck，概率升品）、碎片掉率更高（fragRateMul）、潮像模组品质更高（bossQuality）
 *   - 「机遇」触发率更高、档位更高、奖励倍率更高（oppChance / oppTier / oppMul）
 * 基准难度为「困难」（倍率 1.0），与旧版数值一致。
 */
window.GameData = window.GameData || {};

GameData.difficulties = [
  {
    id: 'easy', name: '简易', glyph: '易', stars: 1, sub: '想看完故事的人',
    desc: '潮像与野怪都弱下来（气血 ×0.78、力道 ×0.78）。天赋二选一、命签两抽，收获少一点——把路走完最要紧。',
    enemyHp: 0.78, enemyAtk: 0.78,
    talentChoices: 2, fateChoices: 2,
    startFrag: 0, fragLuck: 0, fragRateMul: 0.85, bossQuality: 0,
    oppChance: 0.30, oppTier: 1, oppMul: 0.85
  },
  {
    id: 'hard', name: '困难', glyph: '难', stars: 2, sub: '标准潮位',
    desc: '标准难度：潮像按原本的力道出手。三选一天赋，每两次时间流逝大约遇上一回小机遇。',
    enemyHp: 1.0, enemyAtk: 1.0,
    talentChoices: 3, fateChoices: 2,
    startFrag: 0, fragLuck: 0, fragRateMul: 1.0, bossQuality: 0,
    oppChance: 0.45, oppTier: 1, oppMul: 1.0
  },
  {
    id: 'brutal', name: '高难', glyph: '高', stars: 3, sub: '潮像已经醒了',
    desc: '潮像气血 +55%、力道 +28%。开局多送 1 枚碎片，天赋四选一、命签三抽二；碎片品质与掉率提升，机遇更多也更好。',
    enemyHp: 1.55, enemyAtk: 1.28,
    talentChoices: 4, fateChoices: 3,
    startFrag: 1, fragLuck: 1, fragRateMul: 1.4, bossQuality: 1,
    oppChance: 0.65, oppTier: 2, oppMul: 1.25
  },
  {
    id: 'death', name: '死斗', glyph: '死', stars: 4, sub: '一步走错就回潮',
    desc: '潮像气血 ×2.45、力道 +75%。开局 2 枚碎片，天赋五选一、命签三抽二；碎片品质与掉落大幅提升，机遇更好、更勤。',
    enemyHp: 2.45, enemyAtk: 1.75,
    talentChoices: 5, fateChoices: 3,
    startFrag: 2, fragLuck: 2, fragRateMul: 1.8, bossQuality: 1,
    oppChance: 0.85, oppTier: 3, oppMul: 1.55
  },
  {
    id: 'extreme', name: '绝本', glyph: '绝', stars: 5, sub: '潮水不给人留路',
    desc: '潮像气血 ×3.0、力道 ×1.9，每一场都是绝境；但开局送 3 枚碎片，天赋六选一、命签四抽二，碎片品质跃升，每次时间流逝都有一场高级机遇。',
    enemyHp: 3.0, enemyAtk: 1.9,
    talentChoices: 6, fateChoices: 4,
    startFrag: 3, fragLuck: 3, fragRateMul: 2.3, bossQuality: 2,
    oppChance: 1.0, oppTier: 4, oppMul: 1.9
  }
];

GameData.difficultyMap = {};
GameData.difficulties.forEach(function (d) { GameData.difficultyMap[d.id] = d; });

/* 机遇卡池：tier 1~4，越高越好；难度决定能抽到的档位与奖励倍率 */
GameData.opportunities = [
  // ---- tier 1 ----
  { id: 'op_coin1', tier: 1, title: '路边的小钱袋', text: '潮水退下去的时候，石缝里卡着一只湿透的小布袋。倒出来，是几枚还带着咸味的镜贝。', fx: { coins: 10 } },
  { id: 'op_exp1', tier: 1, title: '旧书摊上的一页', text: '你在收摊的旧书堆里翻到一页手记，字迹潦草，却正好解开了你这几天一直没想通的事。', fx: { exp: 10 } },
  { id: 'op_heal1', tier: 1, title: '难得的一场好觉', text: '风停了一会儿。你靠着墙根打了个盹，醒来时肩上的酸沉全散了。', fx: { healPct: 0.24 } },
  { id: 'op_coin2', tier: 1, title: '帮人搭了把手', text: '你顺手替一个搬货的人抬了两只箱子。他硬塞给你几枚镜贝，说「拿着，别嫌少」。', fx: { coins: 14, exp: 4 } },
  // ---- tier 2 ----
  { id: 'op_attr2', tier: 2, title: '手感正顺', text: '不知怎么，今天做什么都顺。你趁热打铁，把前几天一直练不顺的那几下又过了一遍。', fx: { attrs: { brave: 1, dex: 1 } } },
  { id: 'op_frag2', tier: 2, title: '滩上拾到的一枚碎片', text: '退潮后的滩涂上，半枚模组碎片在日光里亮了一瞬。你把它擦干净，揣进了怀里。', fx: { frag: 1, fragQ: 2 } },
  { id: 'op_coin3', tier: 2, title: '一笔意外之财', text: '你替人看了一下午摊子，摊主回来时心情很好，把零钱匣往你手里一推：「随便抓。」', fx: { coins: 26 } },
  { id: 'op_body2', tier: 2, title: '吃得好，睡得沉', text: '这几天饭量见长，觉也睡得沉。早上起来，你觉得骨头缝里都是劲。', fx: { attrs: { body: 1, stamina: 1 } } },
  { id: 'op_heal2', tier: 2, title: '一碗热的', text: '有人往你手里塞了一碗热的，什么话也没说。你一口一口喝完，整个人都活了过来。', fx: { healPct: 0.45, exp: 6 } },
  // ---- tier 3 ----
  { id: 'op_frag3', tier: 3, title: '潮像褪下的一层壳', text: '你在潮水退尽的礁石上，看见一片泛着蓝光的壳。入手很轻，像是某种更硬的东西凝出来的。', fx: { frag: 1, fragQ: 3 } },
  { id: 'op_attr3', tier: 3, title: '灵光一现', text: '夜里翻来覆去睡不着，忽然想通了好几件事。第二天醒来，你看人、看路、看自己也清楚了些。', fx: { attrs: { intel: 1, charm: 1, dex: 1 } } },
  { id: 'op_exp3', tier: 3, title: '一场大梦', text: '你梦见自己在镜海里走了很久，看见很多张脸、很多句话。醒来时，那些东西都留在了你身上。', fx: { exp: 32, coins: 16 } },
  { id: 'op_coin4', tier: 3, title: '旧账本里的夹页', text: '一本旧账夹层里掉出几张镜贝票。你拿去换了现钱，柜台后的人多看了你两眼，还是给你兑了。', fx: { coins: 40, exp: 8 } },
  // ---- tier 4 ----
  { id: 'op_frag4', tier: 4, title: '绝境里的馈赠', text: '潮水让开了一条从没见过的路。路尽头，两枚模组碎片静静躺在水洼里，像一直在等人来捡。', fx: { frag: 2, fragQ: 3 } },
  { id: 'op_grand4', tier: 4, title: '潮水让开了一条路', text: '你在那条不该出现的路上走了很久。回来时，兜里是钱，心里是光，身上的伤也好了大半。', fx: { coins: 52, exp: 38, healPct: 0.55, attrs: { brave: 2, body: 2 } } },
  { id: 'op_tide4', tier: 4, title: '潮眼里的一枚镜子', text: '潮水在礁石间旋出一只眼睛，眼里映着你。你看清了自己一直缺的那一块，也捡起了它留下的东西。', fx: { frag: 1, fragQ: 4, exp: 26 } }
];
