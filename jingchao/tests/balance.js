/* 数值平衡探针：node tests/balance.js
 * 按「前期（1~4 岛）/ 后期（5~7 岛 + 真终战）」给三件装配各跑 N 场，输出胜率与平均回合。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
global.window = global;
const root = path.join(__dirname, '..');
['data/config.js', 'data/difficulties.js', 'data/modules.js', 'data/cards.js', 'data/companions.js', 'data/islands.js', 'data/events.js', 'data/originStory.js', 'data/endings.js', 'data/fates.js', 'data/islandLife.js', 'js/engine.js', 'js/battle.js'].forEach(f => {
  vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
});
const { JC, GameData } = global;
const D = GameData;
let seed = 777;
JC.rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const AI = require('./ai.js');

function setup(rigId, opts, diffId) {
  const diff = JC.difficultyById(diffId) || JC.difficultyById('hard');
  const qBoost = diffId === 'extreme' ? 2 : (diffId === 'brutal' || diffId === 'death') ? 1 : 0;
  const save = JC.newSave();
  save.meta.loops = opts.loops || 0;
  save.meta.mirrorFix = true;   // v6：自选出身模式（测试用六岛出身）
  save.meta.rules = ['r1','r2','r3','r4','r5','r6','r7'].slice(0, Math.min(7, save.meta.loops + 1));
  (opts.bossMods || []).forEach(b => {
    const isl = D.islands.find(i => i.module && i.module.baseId === b);
    if (isl) JC._addModule(save.meta, b, Math.min(4, isl.module.quality + (diff.bossQuality || 0)), 'boss');
  });
  (opts.frags || []).forEach(f => JC._addModule(save.meta, f.baseId, Math.min(4, Math.max(1, f.quality + qBoost)), 'frag'));
  D.truths = D.truths || {};
  const truthIds = ['t_yz', 't_hy', 't_dx', 't_zy', 't_tf', 't_yw', 't_jx'];
  save.meta.truths = {};
  truthIds.forEach(t => { if (opts.truths) save.meta.truths[t] = true; });
  save.meta.clues = {};
  ['yongzhou','huiyin','daoxuan','zhiyue','tingfeng','yiwang'].forEach(c => { if (opts.truths) save.meta.clues[c] = true; });
  save.meta.origins = D.origins.map(o => o.id);
  const rolled = JC.rollTalents(null, 3);
  JC.startLife(save, { originId: 'yongzhou', rigId, talentId: opts.talent || rolled[0].id, fateIds: [], difficulty: diffId || 'hard' });
  const r = save.run;
  const b = opts.attrBonus || 4;
  r.attrs.brave += b; r.attrs.body += b; r.attrs.dex += b; r.attrs.charm += b; r.attrs.intel += b; r.attrs.stamina += Math.ceil(b * 0.6);
  r.hp = JC.derived(save).maxHp;
  if (opts.truths) r.mirrorBridgeCleared = true;   // v6：真终战门槛＝走通镜桥（镜心真战）
  if (opts.helpers) D.companions.forEach(c => { r.bonds[c.id].affinity = 92; r.bonds[c.id].met = true; JC._maybeGift(save, c.id, { deltas: [], notes: [] }); JC.setBond(save, c.id, 'brother'); });
  return save;
}

function run(rigId, islandIdx, opts, trials, diffId) {
  let wins = 0, rounds = 0, hpLeft = 0, deaths = 0;
  const island = D.islands[islandIdx];
  for (let i = 0; i < trials; i++) {
    const save = setup(rigId, opts, diffId);
    const res = AI.fight(save, island, { tideLeft: 0 });
    if (res.status === 'win') { wins++; rounds += res.round; hpLeft += res.player.hp / res.player.maxHp; }
    else if (res.status === 'lose') deaths++;
  }
  return { win: (wins / trials * 100).toFixed(0) + '%', rounds: wins ? (rounds / wins).toFixed(1) : '-', hp: wins ? (hpLeft / wins * 100).toFixed(0) + '%' : '-' };
}

const EARLY = {
  undecided: { loops: 0, bossMods: [], frags: [], attrBonus: 4 },
  echo:      { loops: 0, bossMods: [], frags: [], attrBonus: 4 },
  glutton:   { loops: 0, bossMods: [], frags: [], attrBonus: 4 }
};
const LATE_BASE = {
  attrBonus: 7, loops: 3, truths: true, helpers: true,
  bossMods: ['changming', 'huixiang', 'fanjing', 'zhiyue', 'feng', 'ming'],
  frags: [
    { baseId: 'fengren', quality: 2 }, { baseId: 'houjia', quality: 2 }, { baseId: 'ruimu', quality: 2 },
    { baseId: 'shixue', quality: 2 }, { baseId: 'lianji', quality: 2 }, { baseId: 'xianfa', quality: 2 },
    { baseId: 'liansuo', quality: 2 }, { baseId: 'fuzhi', quality: 2 }, { baseId: 'yuyin', quality: 2 },
    { baseId: 'jifeng', quality: 1 }, { baseId: 'tunshi', quality: 2 }
  ]
};

console.log('=== 前期（第 1 世，仅初始 6 模组，属性+4）===');
for (const rig of ['undecided', 'echo', 'glutton']) {
  let line = rig.padEnd(10);
  for (let i = 0; i < 4; i++) {
    // 模拟“打到第 i+1 岛时已钉过之前几岛”：奖励对应 boss 模组 + 少量属性
    const bossMods = D.islands.slice(0, i).map(x => x.module.baseId).filter(Boolean);
    const opts = Object.assign({}, EARLY[rig], { bossMods, attrBonus: 4 + Math.floor(i / 2) });
    if (rig === 'glutton') opts.frags = Array.from({ length: i }, () => ({ baseId: JC.pick(D.modules.fragPool), quality: 1 }));
    const r = run(rig, i, opts, 40);
    line += `  ${D.islands[i].name} 胜${r.win}(回${r.rounds}/血${r.hp})`;
  }
  console.log(line);
}
console.log('\n=== 后期（回潮 3 次，全部潮像模组 + 11 碎片，属性+7，真终战带 6 伙伴）===');
for (const rig of ['undecided', 'echo', 'glutton']) {
  let line = rig.padEnd(10);
  for (let i = 4; i < 7; i++) {
    const opts = Object.assign({}, LATE_BASE);
    opts.truths = (i === 6);
    if (i === 6) opts.loops = 6;
    const r = run(rig, i, opts, 40);
    line += `  ${D.islands[i].name} 胜${r.win}(回${r.rounds}/血${r.hp})`;
  }
  console.log(line);
}


console.log('\n=== 难度对比（前期=第1世永昼岛；终=后期镜心真终战；30 场/项）===');
for (const rig of ['undecided', 'echo', 'glutton']) {
  let line = rig.padEnd(10);
  for (const d of D.difficulties) {
    const e = run(rig, 0, { loops: 0, bossMods: [], frags: [], attrBonus: 4 }, 30, d.id);
    const l = run(rig, 6, Object.assign({}, LATE_BASE, { loops: 6 }), 30, d.id);
    line += ` | ${d.name} 早${e.win}(${e.rounds}回/${e.hp}) 终${l.win}(${l.rounds}回/${l.hp})`;
  }
  console.log(line);
}
