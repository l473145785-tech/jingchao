/* 无界面模拟测试：node tests/sim.js
 * 三系装配轮流上阵 + 命签 + 探岛线索 + 七条出身线，多世模拟到真结局。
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
const DATA = GameData;
const AI = require('./ai.js');

let seed = Number(process.env.SEED || 20261216);
JC.rng = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

function chooseIdx(save, ev) {
  const opts = ev.choices.map((c, i) => i).filter(i => !JC.optionLocked(save, ev.choices[i]));
  return opts[Math.floor(JC.rng() * opts.length)];
}

function doIslands(save) {
  let guard = 0;
  while (save.run && guard++ < 26) {
    if (!JC.allSixCleared(save)) {
      const curId = JC.currentIslandId(save);
      if (!curId) break;
      const isl = DATA.islandMap[curId];
      // 打探拿线索（耗 1 潮；模拟里直接 scout）
      if (!save.meta.clues[curId]) JC.scoutIsland(save, curId);
      JC.getHub(save, curId);
      JC.applyFx(save, isl.entryEvent.choices[0].fx || {});
      const b = AI.fight(save, isl, { tideLeft: 0 });
      if (b.status === 'win') {
        JC.finishIsland(save, isl);
        if (isl.companionId) {
          const bond = save.run.bonds[isl.companionId];
          bond.affinity = Math.max(bond.affinity, 92);
          JC._maybeGift(save, isl.companionId, { deltas: [], notes: [] });
          if (JC.canBond(save, isl.companionId)) JC.setBond(save, isl.companionId, 'brother');
        }
        continue;
      }
      if (b.status === 'lose') { JC.reincarnate(save, 'battle'); return { done: true, death: isl.id }; }
      break;
    } else if (!JC.bridgeCleared(save)) {
      // 六岛皆钉后：先把缺的线索在已钉各岛打探齐（镜桥显形条件：六岛+六线索）
      if (!JC.bridgeUnlocked(save)) {
        let any = false;
        for (const isl of JC.SIX) { if (!save.meta.clues[isl.id]) { JC.scoutIsland(save, isl.id); any = true; } }
        if (!any) break;
        continue;
      }
      const mb = DATA.mirrorBridge;
      const waves = mb.waves.map((w, i) => ({ name: w.name, glyph: w.glyph, title: '镜桥 · 第 ' + (i + 1) + ' 波', hp: w.hp, atk: w.atk, attacks: w.attacks }));
      const pseudo = { id: 'jingqiao', name: '镜桥', accent: mb.accent, glyph: mb.glyph, order: 0, boss: { name: waves[0].name, title: waves[0].title, hp: waves[0].hp, atk: waves[0].atk, mechId: 'none', mechName: '潮影', attacks: waves[0].attacks } };
      const b = AI.fight(save, pseudo, { waves, bridge: true, noWeather: true });
      if (b.status === 'win') { save.run.mirrorBridgeCleared = true; save.run.hp = Math.max(1, Math.min(b.player.hp, JC.derived(save).maxHp)); continue; }
      if (b.status === 'lose') { JC.reincarnate(save, 'battle'); return { done: true, death: 'jingqiao' }; }
      break;
    } else {
      // 镜心 · 守衡人（第一世起也可达成真结局）
      const jx = DATA.islandMap.jingxin;
      const b = AI.fight(save, jx, {});
      if (b.status === 'win' && b.over && b.over.type === 'trueEnding') {
        JC.recordEnding(save, 'trueEnding');
        save.meta.trueEnded = true;
        save.meta.loops = (save.meta.loops || 0) + 1;   // 真结局后继续入世 = 下一世
        save.run = null;
        return { done: true, trueEnding: true };
      }
      if (b.status === 'lose') { JC.reincarnate(save, 'battle'); return { done: true, death: 'jingxin' }; }
      break;
    }
  }
  return { done: true, sixDone: JC.allSixCleared(save) };
}

function playLife(save) {
  const loopNo = save.meta.loops + 1;
  const mode = JC.originMode(save);
  let origin;
  if (mode === 'home') origin = DATA.originMap.home;
  else if (mode === 'random') origin = DATA.originMap[JC.rollBirthOrigin(save)];
  else { const pool = JC.unlockedOrigins(save); origin = pool[Math.floor(JC.rng() * pool.length)]; }
  const rig = DATA.config.rigs[(loopNo - 1) % 3];
  const inh = save.meta.keptTalent;
  const rolled = JC.rollTalents(inh, 3);
  let startStage;
  if (loopNo === 1) startStage = 'child';
  else if (origin.startStage === 'teen') startStage = 'teen';
  else startStage = 'child';
  JC.startLife(save, { originId: origin.id, rigId: rig.id, talentId: rolled[0].id, fateIds: JC.rollFates(2), startStage });

  let steps = 0, islandsDone = false;
  while (save.run && save.run.status === 'alive' && steps++ < 40) {
    if (save.run.stage === 'adult' && !islandsDone) {
      islandsDone = true;
      const r = doIslands(save);
      if (r.trueEnding) return { type: 'trueEnding' };
      if (r.death) return { type: 'death', where: r.death };
      if (!save.run) return { type: 'unknown' };
    }
    const ev = JC.drawEvent(save);
    if (!ev) throw new Error('no event for stage ' + save.run.stage);
    JC.applyChoice(save, ev, chooseIdx(save, ev));
    const t = JC.tick(save);
    if (t.type === 'growth') {
      JC.applyGrowth(save, t.choices[0].id);
    } else if (t.type === 'lifeEnd') {
      const ending = JC.calcLifeEnding(save);
      JC.reincarnate(save, 'lifeEnd');
      return { type: 'lifeEnd', ending: ending.id };
    }
  }
  if (save.run) {
    JC.calcLifeEnding(save);
    JC.reincarnate(save, 'lifeEnd');
    return { type: 'lifeEnd', forced: true };
  }
  return { type: 'unknown' };
}

let save = JC.newSave();
let trueAt = 0;
for (let i = 0; i < 10; i++) {
  const res = playLife(save);
  console.log('life', i + 1, '→', JSON.stringify({ res: res.type, where: res.where, ending: res.ending, origin: save.run && save.run.originId, loopDone: save.meta.loops, mirrorFix: save.meta.mirrorFix, rules: save.meta.rules.length, truths: JC.truthCount(save.meta), clues: JC.clueCount(save.meta), mods: save.meta.modules.length, endings: save.meta.endings.join('|') }));
  if (res.type === 'trueEnding' && !trueAt) { trueAt = i + 1; console.log('*** TRUE ENDING reached on life', trueAt); }
  if (i >= 5 && trueAt) break;   // 真结局后再多走几世，验证随机投生 / 破镜重圆 / 自选出生
}
console.log('origins:', save.meta.origins.join(','));
console.log('memory:', save.meta.memory.length);

/* v6 出生规则断言：第一世本岛固定 → 第二世随机 → 击败出生岛潮像得破镜重圆 → 此后自选六岛 */
(function birthRulesCheck() {
  const s = JC.newSave();
  if (JC.originMode(s) !== 'home') throw new Error('第一世应为 home 模式');
  const o1 = JC.unlockedOrigins(s).map(o => o.id);
  if (o1.length !== 1 || o1[0] !== 'home') throw new Error('第一世只能选本岛');
  JC.startLife(s, { originId: 'zhiyue', rigId: 'undecided', talentId: 'dang', fateIds: [], startStage: 'adult' });
  if (s.run.originId !== 'home') throw new Error('第一世应强制本岛出生，实际 ' + s.run.originId);
  if (s.run.islandChain.join(',') !== 'yongzhou,huiyin,daoxuan,zhiyue,tingfeng,yiwang') throw new Error('本岛岛链顺序错');
  if (JC.islandUnlocked(s, 'huiyin') || !JC.islandUnlocked(s, 'yongzhou')) throw new Error('岛链解锁错');
  if (JC.visibleIslandCount(s) !== 1) throw new Error('初始只应显形 1 座岛');
  JC.reincarnate(s, 'lifeEnd');
  if (JC.originMode(s) !== 'random') throw new Error('第二世应为随机投生模式');
  JC.startLife(s, { originId: 'home', rigId: 'echo', talentId: 'dang', fateIds: [], startStage: 'adult' });
  if (s.run.originId === 'home' || !JC.islandOrigins().some(o => o.id === s.run.originId)) throw new Error('第二世应随机到六岛之一，实际 ' + s.run.originId);
  const first = s.run.islandChain[0];
  if (first !== s.run.originId) throw new Error('岛链应从出生岛开始');
  JC.scoutIsland(s, first); JC.getHub(s, first);
  const b = AI.fight(s, DATA.islandMap[first], { tideLeft: 0 });
  if (b.status !== 'win') throw new Error('第二世出生岛战斗未胜：' + b.status);
  const out = JC.finishIsland(s, DATA.islandMap[first]);
  if (!out.gateKey) throw new Error('应获得过路关键道具');
  if (!s.meta.mirrorFix || !out.mirrorFix) throw new Error('第二世击败出生岛潮像应得破镜重圆');
  if (JC.islandUnlocked(s, s.run.islandChain[1]) !== true) throw new Error('击败后下一岛应可前往');
  if (JC.islandUnlocked(s, s.run.islandChain[2]) !== false) throw new Error('未击败第二岛时第三岛不应解锁');
  JC.reincarnate(s, 'lifeEnd');
  if (JC.originMode(s) !== 'free') throw new Error('拿到破镜重圆后应为自选模式');
  JC.startLife(s, { originId: 'yiwang', rigId: 'glutton', talentId: 'dang', fateIds: [], startStage: 'adult' });
  if (s.run.originId !== 'yiwang' || s.run.islandChain[0] !== 'yiwang') throw new Error('自选出生失败');
  console.log('*** v6 birth rules OK: home → random(' + first + ') → 破镜重圆 → free(yiwang)');
})();


/* v8 难度断言：五档名单、天赋/命签数量、开局碎片、敌人倍率递增、机遇强制触发 */
(function difficultyCheck() {
  const list = JC.difficultyList();
  if (list.length !== 5) throw new Error('应有 5 档难度');
  if (list.map(d => d.name).join(',') !== '简易,困难,高难,死斗,绝本') throw new Error('难度名单错：' + list.map(d => d.name).join(','));
  // 默认（不传难度）= 困难
  const s0 = JC.newSave();
  JC.startLife(s0, { originId: 'home', rigId: 'echo', talentId: 'dang', fateIds: [], startStage: 'adult' });
  if (s0.run.difficulty !== 'hard' || s0.run.difficultyName !== '困难') throw new Error('默认难度应为困难');
  // 可选天赋 / 命签数量随难度增加
  const tCounts = list.map(d => JC.rollTalents(null, d.talentChoices).length);
  const fCounts = list.map(d => JC.rollFates(d.fateChoices).length);
  if (tCounts.join(',') !== '2,3,4,5,6') throw new Error('天赋数量错：' + tCounts);
  if (fCounts.join(',') !== '2,2,3,3,4') throw new Error('命签数量错：' + fCounts);
  // 开局碎片：绝本比困难多 3 枚模组
  const s1 = JC.newSave(); s1.meta.mirrorFix = true;
  JC.startLife(s1, { originId: 'yongzhou', rigId: 'echo', talentId: 'dang', fateIds: [], startStage: 'adult', difficulty: 'extreme' });
  if (s1.run.difficulty !== 'extreme') throw new Error('绝本难度未生效');
  if (s1.meta.modules.length !== s0.meta.modules.length + 3) throw new Error('绝本应多 3 枚开局碎片，实际 ' + s1.meta.modules.length + ' vs ' + s0.meta.modules.length);
  // 潮像气血随难度递增
  const hps = list.map(d => {
    const s = JC.newSave();
    JC.startLife(s, { originId: 'home', rigId: 'echo', talentId: 'dang', fateIds: [], startStage: 'adult', difficulty: d.id });
    s.run.islandsCleared = []; s.run.hp = JC.derived(s).maxHp;
    return JC.Battle.create(s, DATA.islandMap.yongzhou, { tideLeft: 0 }).boss.maxHp;
  });
  for (let i = 1; i < hps.length; i++) if (!(hps[i] > hps[i - 1])) throw new Error('难度气血未递增：' + hps.join(','));
  // 机遇：强制触发 + 档位不超上限 + 给奖励
  const s2 = JC.newSave();
  JC.startLife(s2, { originId: 'home', rigId: 'echo', talentId: 'dang', fateIds: [], startStage: 'adult', difficulty: 'extreme' });
  const before = s2.run.coins + s2.run.exp + s2.meta.modules.length;
  let got = null;
  for (let i = 0; i < 12 && !got; i++) { const o = JC.rollOpportunity(s2, true); if (o) got = o; }
  if (!got) throw new Error('绝本强制机遇未返回');
  if (got.tier < 1 || got.tier > 4) throw new Error('机遇档位越界');
  const after = s2.run.coins + s2.run.exp + s2.meta.modules.length;
  if (after < before) throw new Error('机遇不应扣资源');
  console.log('*** v8 difficulty rules OK: 5 档 ' + list.map(d => d.name + '×' + d.enemyHp).join(' / ') + ' | 天赋 ' + tCounts.join('/') + ' | 永昼潮像气血 ' + hps.join('→'));
})();
