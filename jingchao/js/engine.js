/* 核心引擎：存档、属性、模组/装配、事件、生命流程、回潮（无 DOM 依赖，可用于测试） */
(function (global) {
  'use strict';
  var DATA = global.GameData;
  var CFG = DATA.config;
  var M = DATA.modules;
  var JC = global.JC = global.JC || {};
  JC.rng = Math.random;

  /* ---------------- 工具 ---------------- */
  JC.rand = function () { return JC.rng(); };
  JC.randInt = function (min, max) { return Math.floor(JC.rand() * (max - min + 1)) + min; };
  JC.pick = function (arr) { return arr[Math.floor(JC.rand() * arr.length)]; };
  JC.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(JC.rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  JC.clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  JC.companionOf = function (island) { return island && island.companionId ? DATA.companionMap[island.companionId] : null; };

  /* ---------------- 难度（v8：简易/困难/高难/死斗/绝本） ---------------- */
  JC.difficultyList = function () { return DATA.difficulties || []; };
  JC.difficultyById = function (id) {
    var list = DATA.difficulties || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };
  JC.difficulty = function (save) {
    var id = save && save.run && save.run.difficulty;
    return JC.difficultyById(id) || JC.difficultyById('hard') || (DATA.difficulties || [])[0] ||
      { id: 'hard', name: '困难', enemyHp: 1, enemyAtk: 1, talentChoices: 3, fateChoices: 2, startFrag: 0, fragLuck: 0, fragRateMul: 1, bossQuality: 0, oppChance: 0, oppTier: 1, oppMul: 1 };
  };
  // 碎片品质升品：难度 fragLuck 每 1 点给 35% 概率品质 +1（最高传说 4）
  JC.diffQualityBoost = function (save, q) {
    var d = JC.difficulty(save), n = d.fragLuck || 0;
    for (var i = 0; i < n; i++) { if (q < 4 && JC.rand() < 0.35) q++; }
    return q;
  };

  /* ---------------- 模组 ---------------- */
  JC.moduleBase = function (mod) { return mod ? M.bases[mod.baseId] : null; };
  JC.moduleMul = function (qEff) { return 1 + 0.25 * (Math.max(1, qEff) - 1); };
  JC.moduleQName = function (q) { return M.qualityNames[q] || ('品质' + q); };

  // 把模组的基础效果按（模组品质 + 槽位品质加成）放大
  JC.moduleFx = function (mod, qEff) {
    var base = JC.moduleBase(mod);
    if (!base) return {};
    var mul = JC.moduleMul(qEff == null ? mod.quality : qEff);
    var out = {};
    for (var k in base.fx) {
      var v = base.fx[k];
      if (k === 'reviveOnce') out[k] = 1;
      else out[k] = Math.round(v * mul * 10) / 10;
    }
    return out;
  };

  JC.moduleDesc = function (mod, qEff) {
    var base = JC.moduleBase(mod);
    if (!base) return '';
    var fx = JC.moduleFx(mod, qEff);
    return base.desc.replace(/\{(\w+)\}/g, function (_, k) { return fx[k] != null ? fx[k] : ''; });
  };

  JC.moduleName = function (mod, withQuality) {
    var base = JC.moduleBase(mod);
    if (!base) return '';
    return base.name + (withQuality === false ? '' : ' · ' + JC.moduleQName(mod.quality));
  };

  JC.getModule = function (save, uid) {
    if (!uid) return null;
    var arr = save.meta.modules;
    for (var i = 0; i < arr.length; i++) if (arr[i].uid === uid) return arr[i];
    return null;
  };

  JC._addModule = function (meta, baseId, quality, source) {
    var mod = { uid: 'm' + (meta.nextUid++), baseId: baseId, quality: quality || 1, source: source || 'frag' };
    meta.modules.push(mod);
    return mod;
  };

  JC.rollFragQuality = function () {
    var r = JC.rand(), acc = 0;
    for (var i = 0; i < M.fragQuality.length; i++) { acc += M.fragQuality[i].p; if (r <= acc) return M.fragQuality[i].q; }
    return 1;
  };

  // 贪食之匣：掉 1 个随机模组碎片
  JC.rollFragment = function (save, opts) {
    opts = opts || {};
    var baseId = opts.baseId || JC.pick(M.fragPool);
    var q = opts.quality || JC.rollFragQuality();
    if (!opts.noBoost) q = JC.diffQualityBoost(save, q);
    return JC._addModule(save.meta, baseId, q, 'frag');
  };

  JC.bagCapacity = function (meta) {
    var B = M.bag;
    return Math.min(B.maxCapacity, B.baseCapacity + Math.floor((meta.fragmentsEaten || 0) / B.perEats));
  };

  // 当前装配的槽位规格
  JC.equipSpec = function (save) {
    var run = save.run;
    if (!run) return null;
    if (run.rigId === 'undecided') {
      return { rigId: 'undecided', groups: [
        { key: 'rule',  label: '规则槽', accept: 'rule',  max: 3, hint: '自带 1 个；改写值 2 / 9 各开一个' },
        { key: 'value', label: '数值槽', accept: 'value', max: 3, hint: '自带 1 个；改写值 4 / 12 各开一个' }
      ] };
    }
    if (run.rigId === 'echo') {
      return { rigId: 'echo', groups: [
        { key: 'trigger', label: '触发槽', accept: 'trigger', max: 3, hint: '自带 1 个；第 1 / 3 次复现各开一个' }
      ] };
    }
    return { rigId: 'glutton', groups: [
      { key: 'bag', label: '腹袋', accept: 'any', max: JC.bagCapacity(save.meta), hint: '容量 ' + JC.bagCapacity(save.meta) + '：每吞噬 3 只精英 +1（上限 5）' }
    ] };
  };

  JC.initEquip = function (save) {
    var run = save.run;
    var cap = JC.bagCapacity(save.meta);
    run.equip = {
      rule: [null, null, null],
      value: [null, null, null],
      trigger: [null, null, null],
      bag: new Array(cap).fill(null)
    };
    JC.autoEquip(save);
  };

  function acceptKind(base, accept) { return accept === 'any' || base.kind === accept; }

  JC._usedUids = function (run) {
    var used = {};
    ['rule', 'value', 'trigger', 'bag'].forEach(function (k) {
      (run.equip[k] || []).forEach(function (u) { if (u) used[u] = true; });
    });
    return used;
  };

  // 自动把仓里最好的模组装进空槽（新的一世／进战前都可以再手动换）
  JC.autoEquip = function (save) {
    var run = save.run, meta = save.meta, spec = JC.equipSpec(save);
    if (!spec) return;
    if (run.equip.bag && run.equip.bag.length !== JC.bagCapacity(meta)) {
      var cap = JC.bagCapacity(meta);
      run.equip.bag = run.equip.bag.slice(0, cap);
      while (run.equip.bag.length < cap) run.equip.bag.push(null);
    }
    var used = JC._usedUids(run);
    var pool = meta.modules.slice().sort(function (a, b) { return b.quality - a.quality; });
    spec.groups.forEach(function (g) {
      var arr = run.equip[g.key];
      if (!arr) arr = run.equip[g.key] = [];
      for (var i = 0; i < g.max; i++) {
        if (arr[i]) continue;
        for (var j = 0; j < pool.length; j++) {
          var m = pool[j];
          if (used[m.uid]) continue;
          if (!acceptKind(M.bases[m.baseId], g.accept)) continue;
          arr[i] = m.uid; used[m.uid] = true; break;
        }
      }
    });
  };

  JC.setEquip = function (save, group, index, uid) {
    var run = save.run, spec = JC.equipSpec(save);
    if (!spec || !run.equip[group]) return false;
    var g = spec.groups.filter(function (x) { return x.key === group; })[0];
    if (!g || index < 0 || index >= g.max) return false;
    if (uid) {
      var mod = JC.getModule(save, uid);
      if (!mod || !acceptKind(M.bases[mod.baseId], g.accept)) return false;
      // 同一个模组不能装两处：先从别的槽摘下来
      ['rule', 'value', 'trigger', 'bag'].forEach(function (k) {
        (run.equip[k] || []).forEach(function (u, i2) { if (u === uid) run.equip[k][i2] = null; });
      });
    }
    run.equip[group][index] = uid || null;
    return true;
  };

  // 可放入某类槽的模组
  JC.modulesForGroup = function (save, group) {
    var spec = JC.equipSpec(save);
    if (!spec) return [];
    var g = spec.groups.filter(function (x) { return x.key === group; })[0];
    if (!g) return [];
    var used = JC._usedUids(save.run);
    return save.meta.modules.filter(function (m) {
      return acceptKind(M.bases[m.baseId], g.accept);
    }).sort(function (a, b) {
      var au = used[a.uid] ? 1 : 0, bu = used[b.uid] ? 1 : 0;
      if (au !== bu) return au - bu;
      return b.quality - a.quality;
    });
  };

  // 提纯：3 个同品质碎片 → 1 个高一品的随机碎片（只动未装配、来自掉落的碎片）
  JC.purify = function (save) {
    var meta = save.meta, run = save.run;
    var used = run ? JC._usedUids(run) : {};
    var byQ = {};
    meta.modules.forEach(function (m) {
      var base = M.bases[m.baseId];
      if (!base || !base.frag) return;
      if (used[m.uid]) return;
      if (m.quality >= 4) return;
      (byQ[m.quality] = byQ[m.quality] || []).push(m);
    });
    var pickQ = null;
    for (var q = 1; q <= 3; q++) { if (byQ[q] && byQ[q].length >= 3) { pickQ = q; break; } }
    if (!pickQ) return null;
    var chosen = byQ[pickQ].slice(0, 3);
    var rm = {}; chosen.forEach(function (m) { rm[m.uid] = true; });
    meta.modules = meta.modules.filter(function (m) { return !rm[m.uid]; });
    var got = JC.rollFragment(save, { quality: pickQ + 1 });
    return { used: chosen, got: got, fromQ: pickQ };
  };

  /* ---------------- 存档 ---------------- */
  JC.newSave = function () {
    var s = {
      meta: {
        loops: 0,              // 已完成的回潮次数（第 N 世 = loops + 1）
        rules: [],             // 已收集守则留言 id
        truths: {},            // 真相碎片 { t_yz: true, ... }
        clues: {},             // 六岛线索（v6：六岛皆钉 + 六线索 → 镜桥 → 镜心）
        memory: [],            // 潮记（跨世图鉴）
        modules: [],           // 模组（跨世保留：潮像模组 + 碎片）
        nextUid: 1,
        fragmentsEaten: 0,     // 贪食之匣累计吞噬的精英数（每 3 只容量 +1）
        keptTalent: null,      // 上一世锁定的天赋（继承）
        contracts: {},         // 残温：{ compId: { base, bonded, gift, bond } }
        endings: [],           // 已见结局
        origins: ['home'],     // 已解锁出身
        mirrorFix: false,      // 关键道具·破镜重圆（第二世击败出生岛潮像获得；之后入世可自选六岛）
        mirrorFixLife: 0,      // 获得破镜重圆时是第几世
        seenEvents: [],        // 见过的剧情事件
        trueEnded: false,
        lastDifficulty: 'hard', // v8：上次选的难度（下次入世默认沿用）
        diffCleared: {}         // v8：{ diffId: true } 已通关（真结局）的难度
      },
      run: null
    };
    M.starter.forEach(function (st) { JC._addModule(s.meta, st.baseId, st.quality, 'start'); });
    return s;
  };

  JC.hasSave = function () {
    try { return !!global.localStorage.getItem(CFG.saveKey); } catch (e) { return false; }
  };
  JC.saveGame = function (save) {
    try { global.localStorage.setItem(CFG.saveKey, JSON.stringify(save)); return true; } catch (e) { return false; }
  };
  JC.loadGame = function () {
    try {
      var raw = global.localStorage.getItem(CFG.saveKey);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.meta) return null;
      var base = JC.newSave();
      for (var k in base.meta) if (s.meta[k] === undefined) s.meta[k] = base.meta[k];
      return s;
    } catch (e) { return null; }
  };
  JC.clearSave = function () { try { global.localStorage.removeItem(CFG.saveKey); } catch (e) {} };

  /* ---------------- 天赋 / 出身 ---------------- */
  JC.talentById = function (id) {
    for (var i = 0; i < CFG.talents.length; i++) if (CFG.talents[i].id === id) return CFG.talents[i];
    return null;
  };
  JC.rollTalents = function (excludeId, n) {
    var pool = CFG.talents.filter(function (t) { return t.id !== excludeId; });
    return JC.shuffle(pool).slice(0, n || 3);
  };
  JC.islandOrigins = function () {
    return DATA.origins.filter(function (o) { return !!o.homeIsland; });
  };
  // v6 出生规则：第一世固定本岛（home）；第二世起随机投生六岛之一（random）；
  // 拿到「破镜重圆」后入世可自选六岛之一（free）
  JC.originMode = function (save) {
    var m = (save && save.meta) || {};
    if ((m.loops || 0) === 0) return 'home';
    return m.mirrorFix ? 'free' : 'random';
  };
  JC.rollBirthOrigin = function (save) {
    var pool = JC.islandOrigins();
    return pool[Math.floor(JC.rand() * pool.length)].id;
  };
  JC.unlockedOrigins = function (save) {
    var mode = JC.originMode(save);
    if (mode === 'home') return DATA.origins.filter(function (o) { return o.id === 'home'; });
    return JC.islandOrigins();
  };

  /* ---------------- 属性与派生 ---------------- */
  JC.baseAttrs = function (originId) {
    var o = DATA.originMap[originId] || DATA.origins[0];
    return { brave: o.attrs.brave, body: o.attrs.body, dex: o.attrs.dex, charm: o.attrs.charm, intel: o.attrs.intel, family: o.attrs.family, stamina: o.attrs.stamina };
  };

  JC.talentFxs = function (run) {
    // 当前生效的天赋：本世选的 + 继承的（若不同）
    var ids = [];
    if (run.talentId) ids.push(run.talentId);
    if (run.inheritedTalent && run.inheritedTalent !== run.talentId) ids.push(run.inheritedTalent);
    return ids.map(JC.talentById).filter(Boolean).map(function (t) { return t.fx; });
  };

  // 出战时基础属性（不含模组加成；模组由战斗引擎在装配槽里实时计算）
  JC.derived = function (save) {
    var run = save.run, B = CFG.battle;
    var tFxs = run ? JC.talentFxs(run) : [];
    var coinMul = 1, affMul = 1, luck = 0, hpBonus = 0, lowHpRage = 0, dmgTaken = 1;
    tFxs.forEach(function (fx) {
      if (fx.coinMul) coinMul *= fx.coinMul;
      if (fx.affMul) affMul *= fx.affMul;
      if (fx.luck) luck += fx.luck;
      if (fx.hpBonus) hpBonus += fx.hpBonus;
      if (fx.lowHpRage) lowHpRage += fx.lowHpRage;
      if (fx.dmgTaken) dmgTaken *= fx.dmgTaken;
    });
    if (!run) return { maxHp: 60, atk: 10, crit: 0.05, critMult: 1.7, dodge: 0.02, coinMul: 1, affMul: 1, luck: 0, lowHpRage: 0, dmgTaken: 1 };
    var a = run.attrs, rig = CFG.rigs.filter(function (r) { return r.id === run.rigId; })[0] || CFG.rigs[0];
    var accFx = { hpFlat: 0, atkPct: 0, critAddPct: 0, dodgeAddPct: 0, coinMulPct: 0 };
    (run.accSlots || []).forEach(function (aid) {
      var acc = DATA.accessories && DATA.accessories[aid];
      if (!acc) return;
      for (var k in acc.fx) accFx[k] = (accFx[k] || 0) + acc.fx[k];
    });
    var fl = run.flags || {};
    var maxHp = B.baseHp + a.body * B.hpPerBody + a.stamina * B.hpPerStamina + (rig.hpBonus || 0) + hpBonus + accFx.hpFlat;
    var atk = Math.round((B.baseAtk + a.brave * B.atkPerBrave) * (rig.atkMul || 1) * (1 + accFx.atkPct / 100));
    var crit = B.critBase + a.dex * B.critPerDex + (rig.critBonus || 0) + accFx.critAddPct / 100 + (fl.critAddPct || 0) / 100;
    var dodge = B.dodgeBase + a.dex * B.dodgePerDex + (rig.dodgeBonus || 0) + accFx.dodgeAddPct / 100 + (fl.dodgeFlat || 0) / 100;
    return {
      maxHp: Math.max(20, Math.round(maxHp)),
      atk: atk,
      crit: Math.min(0.6, crit),
      critMult: B.critMult,
      dodge: Math.min(0.5, dodge),
      coinMul: (coinMul + a.family * 0.02) * (1 + accFx.coinMulPct / 100),
      affMul: affMul + a.charm * 0.025,
      luck: luck + a.dex * 0.003,
      lowHpRage: lowHpRage,
      dmgTaken: dmgTaken,
      rig: rig
    };
  };

  /* ---------------- 开始新的一生 ---------------- */
  JC.startLife = function (save, opts) {
    var meta = save.meta;
    // v8：难度（不传则沿用上次/默认「困难」）
    var diff = JC.difficultyById(opts.difficulty) || JC.difficultyById(meta.lastDifficulty) || JC.difficultyById('hard');
    opts.difficulty = diff.id;
    meta.lastDifficulty = diff.id;
    // v6：按出生模式校正出身
    var mode = JC.originMode(save), islandPool = JC.islandOrigins();
    var picked = DATA.originMap[opts.originId];
    if (mode === 'home') opts.originId = 'home';
    else if (mode === 'random') { if (!picked || !picked.homeIsland) opts.originId = JC.rollBirthOrigin(save); }
    else if (!picked || !picked.homeIsland) opts.originId = islandPool[0].id;
    var origin = DATA.originMap[opts.originId] || DATA.origins[0];
    var rig = CFG.rigs.filter(function (r) { return r.id === opts.rigId; })[0] || CFG.rigs[0];
    var talent = JC.talentById(opts.talentId);
    var inherited = meta.keptTalent || null;
    if (inherited && inherited === opts.talentId) inherited = null; // 避免重复叠加

    var attrs = JC.baseAttrs(origin.id);
    // 潮记成长：每回潮一次，记得更多，底子更厚（最多 +6）
    var memBonus = Math.min(meta.loops, 6);
    if (memBonus > 0) {
      attrs.brave += memBonus; attrs.body += memBonus; attrs.dex += memBonus; attrs.intel += memBonus;
      attrs.stamina += Math.ceil(memBonus / 2);
    }
    var addAttrMod = function (mod) { if (!mod) return; for (var k in mod) attrs[k] = (attrs[k] || 0) + mod[k]; };
    addAttrMod(rig.attrMod);
    if (talent && talent.fx.attrMod) addAttrMod(talent.fx.attrMod);
    var inhT = inherited ? JC.talentById(inherited) : null;
    if (inhT && inhT.fx.attrMod) addAttrMod(inhT.fx.attrMod);

    // 命签（每世随机两张，破固定开局）
    var fateIds = opts.fateIds || [];
    var fateFx = { coins: 0, tideBonus: 0, affRandom: 0, shopMul: 1, commissionMul: 1, critAddPct: 0, dodgeFlat: 0, startFrag: 0, mem: [] };
    var fates = [];
    fateIds.forEach(function (fid) {
      var f = (DATA.fates || []).filter(function (x) { return x.id === fid; })[0];
      if (!f) return;
      fates.push(fid);
      if (f.fx.attrs) addAttrMod(f.fx.attrs);
      if (f.fx.coins) fateFx.coins += f.fx.coins;
      if (f.fx.tideBonus) fateFx.tideBonus += f.fx.tideBonus;
      if (f.fx.affRandom) fateFx.affRandom += f.fx.affRandom;
      if (f.fx.shopMul) fateFx.shopMul *= f.fx.shopMul;
      if (f.fx.commissionMul) fateFx.commissionMul *= f.fx.commissionMul;
      if (f.fx.critAddPct) fateFx.critAddPct += f.fx.critAddPct;
      if (f.fx.dodgeFlat) fateFx.dodgeFlat += f.fx.dodgeFlat;
      if (f.fx.startFrag) fateFx.startFrag += f.fx.startFrag;
      if (f.fx.mem) fateFx.mem.push(f.fx.mem);
    });

    // 起始阶段：本岛出身从幼年开始（第二世起可自选跳段）；六岛出身从少年（12 岁）开始
    var stage = origin.startStage || 'child';
    if (origin.startStage === 'child' && meta.loops >= 1 && opts.startStage && CFG.stages.indexOf(opts.startStage) >= 0) stage = opts.startStage;

    var bonds = {};
    DATA.companions.forEach(function (c) {
      var con = meta.contracts[c.id];
      var aff = 0, met = false, gift = false;
      if (con) {
        aff = con.base || CFG.reincarnation.residualBase;
        gift = !!con.gift;
        met = aff > 0;
      }
      if (origin.companionId === c.id) { aff = Math.min(100, aff + (origin.homeIsland ? 35 : 15)); met = true; }
      bonds[c.id] = { affinity: Math.min(100, aff), met: met, gift: gift, bond: null };
    });

    var run = {
      loopNo: meta.loops + 1,
      originId: origin.id,
      rigId: rig.id,
      talentId: opts.talentId || null,
      inheritedTalent: inherited,
      fates: fates,
      difficulty: diff.id,
      difficultyName: diff.name,
      opps: 0,
      homeIsland: origin.homeIsland || null,
      birthIsland: origin.homeIsland || null,
      islandChain: JC.buildIslandChain(origin.homeIsland || null),
      keyItems: [],             // 本世击败各岛潮像拿到的过路关键道具（岛 id）
      mirrorBridgeCleared: false,
      mirrorFixThisLife: false,
      stage: stage,
      turnsLeft: CFG.stageTurns[stage],
      turnInStage: 0,
      attrs: attrs,
      coins: 10 + attrs.family * 2 + ((talent && talent.fx.coins) || 0) + ((inhT && inhT.fx.coins) || 0) + fateFx.coins,
      hp: 1, // 下面按上限补满
      level: 1,
      exp: 0,
      islandsCleared: [],
      currentIsland: null,
      enteredIsland: false,
      hubs: {},                 // 每岛探索状态（潮位、已聊、已接委托、已购、地洞深度、赌局次数）
      intel: {},                // 每岛已掌握的情报
      accOwned: [],
      accSlots: [null, null],
      bonds: bonds,
      flags: { tideBonus: fateFx.tideBonus, shopMul: fateFx.shopMul, commissionMul: fateFx.commissionMul, critAddPct: fateFx.critAddPct, dodgeFlat: fateFx.dodgeFlat },
      seenEvents: [],
      mem: [],
      equip: null,
      status: 'alive',
      cause: null
    };
    if (inherited === opts.talentId) run.inheritedTalent = null;
    save.run = run;
    JC.initEquip(save); // 按这一世选的装配，把仓里合适的模组自动装进槽
    for (var fi = 0; fi < (fateFx.startFrag || 0); fi++) JC.rollFragment(save, { quality: 1 });
    // v8：高难度开局多送碎片（品质受难度升品影响），自动装进可用槽位
    for (var dfi = 0; dfi < (diff.startFrag || 0); dfi++) JC.rollFragment(save, {});
    if (diff.startFrag) JC.autoEquip(save);
    if (fateFx.affRandom) {
      var comps = DATA.companions, cp = comps[Math.floor(JC.rand() * comps.length)];
      run.bonds[cp.id].affinity = JC.clamp(run.bonds[cp.id].affinity + fateFx.affRandom, 0, 100);
      run.bonds[cp.id].met = true;
      run.flags.fateNote = '贵人命签：' + cp.name + ' 好感 +' + fateFx.affRandom;
    }
    (fateFx.mem || []).forEach(function (m) { if (run.mem.indexOf(m) < 0) run.mem.push(m); if (save.meta.memory.indexOf(m) < 0) save.meta.memory.push(m); });
    run.hp = JC.derived(save).maxHp;
    return run;
  };

  JC.age = function (run) {
    var st = run.stage, a = CFG.stageAges[st], turns = CFG.stageTurns[st];
    return Math.round(a[0] + (a[1] - a[0]) * (run.turnInStage / turns));
  };

  /* ---------------- 效果应用 ---------------- */
  // fx: 七属性, coins, aff:{id:n}, mem:'...'
  JC.applyFx = function (save, fx, opts) {
    opts = opts || {};
    var run = save.run, meta = save.meta;
    var out = { deltas: [], notes: [] };
    if (!fx || !run) return out;
    var der = JC.derived(save);
    ['brave', 'body', 'dex', 'charm', 'intel', 'family', 'stamina'].forEach(function (k) {
      if (fx[k]) {
        run.attrs[k] = JC.clamp((run.attrs[k] || 0) + fx[k], 0, 60);
        out.deltas.push({ type: 'attr', label: CFG.attrNames[k], val: fx[k] });
      }
    });
    if (fx.coins) {
      var c = fx.coins > 0 ? Math.round(fx.coins * der.coinMul) : fx.coins;
      run.coins = Math.max(0, run.coins + c);
      out.deltas.push({ type: 'coin', label: '镜贝', val: c });
    }
    if (fx.aff) {
      for (var cid in fx.aff) {
        var b = run.bonds[cid];
        if (!b) continue;
        var gain = Math.round(fx.aff[cid] * der.affMul);
        if (gain === 0) gain = fx.aff[cid] > 0 ? 1 : -1;
        b.affinity = JC.clamp(b.affinity + gain, 0, 100);
        b.met = true;
        out.deltas.push({ type: 'aff', label: (DATA.companionMap[cid] ? DATA.companionMap[cid].name : cid) + ' 好感', val: gain });
        JC._maybeGift(save, cid, out);
      }
    }
    if (fx.mem) {
      if (run.mem.indexOf(fx.mem) < 0) run.mem.push(fx.mem);
      if (meta.memory.indexOf(fx.mem) < 0) meta.memory.push(fx.mem);
      out.deltas.push({ type: 'mem', label: '潮记', text: fx.mem });
    }
    if (fx.hp) { run.hp = JC.clamp(run.hp + fx.hp, 1, JC.derived(save).maxHp); }
    if (out.deltas.length) { run.hp = Math.min(run.hp, JC.derived(save).maxHp); }
    return out;
  };

  JC._maybeGift = function (save, cid, out) {
    var b = save.run.bonds[cid], comp = DATA.companionMap[cid], meta = save.meta;
    if (!b || !comp) return;
    if (b.affinity >= 90 && !b.gift) {
      b.gift = true;
      var con = meta.contracts[cid] || {};
      con.base = Math.max(con.base || 0, CFG.reincarnation.residualBase);
      con.gift = true;
      meta.contracts[cid] = con;
      out.notes.push(comp.name + ' 把「' + comp.gift.name + '」交到你手里了。');
      out.deltas.push({ type: 'gift', label: '信物', text: comp.gift.name });
    }
    if (b.affinity >= 60 && !b.met) b.met = true;
  };

  JC.canBond = function (save, cid) {
    var b = save.run && save.run.bonds[cid];
    var comp = DATA.companionMap[cid];
    if (!b || !comp) return false;
    return b.met && b.affinity >= 90 && !b.bond;
  };
  JC.setBond = function (save, cid, type) {
    var b = save.run.bonds[cid], comp = DATA.companionMap[cid], meta = save.meta;
    if (!JC.canBond(save, cid)) return null;
    b.bond = type;
    var con = meta.contracts[cid] || {};
    con.base = CFG.reincarnation.residualBonded;
    con.bonded = true; con.bond = type; con.gift = true;
    meta.contracts[cid] = con;
    return type === 'lover' ? comp.bond.lover : comp.bond.brother;
  };

  /* ---------------- 事件 ---------------- */
  JC._originAllows = function (ev, originId) {
    if (!ev.origins || !ev.origins.length) return true;
    return ev.origins.indexOf(originId) >= 0;
  };

  JC.drawEvent = function (save) {
    var run = save.run, meta = save.meta;
    var pool = (DATA.eventsByStage[run.stage] || []).filter(function (ev) {
      return JC._originAllows(ev, run.originId) && run.seenEvents.indexOf(ev.id) < 0;
    });
    if (!pool.length) {
      // 本阶段事件见完了：清空本世该阶段记录再抽
      run.seenEvents = run.seenEvents.filter(function (id) {
        var ev = DATA.events.filter(function (e) { return e.id === id; })[0];
        return ev && ev.stages && ev.stages.indexOf(run.stage) < 0;
      });
      pool = (DATA.eventsByStage[run.stage] || []).filter(function (ev) { return JC._originAllows(ev, run.originId); });
    }
    if (!pool.length) return null;
    // 权重：没见过的事件权重更高
    var weights = pool.map(function (ev) {
      var w = ev.weight || 1;
      if (ev.origins && ev.origins.indexOf(run.originId) >= 0) w *= 1.6;   // v6：出身专属剧情优先推动
      if (meta.seenEvents.indexOf(ev.id) >= 0) w *= 0.45;
      return w;
    });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = JC.rand() * total, acc = 0, chosen = pool[0];
    for (var i = 0; i < pool.length; i++) { acc += weights[i]; if (r <= acc) { chosen = pool[i]; break; } }
    run.seenEvents.push(chosen.id);
    if (meta.seenEvents.indexOf(chosen.id) < 0) meta.seenEvents.push(chosen.id);
    return chosen;
  };

  /* ---------------- 机遇（v8：难度越高，触发率 / 档位 / 倍率越高） ---------------- */
  JC.rollOpportunity = function (save, force) {
    var run = save && save.run, diff = JC.difficulty(save);
    if (!run) return null;
    if (!force && JC.rand() > (diff.oppChance || 0)) return null;
    var top = diff.oppTier || 1;
    var pool = (DATA.opportunities || []).filter(function (o) { return o.tier <= top; });
    if (!pool.length) return null;
    var weights = pool.map(function (o) { return Math.pow(1.7, o.tier - 1) * (o.tier === top ? 1.4 : 1); });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = JC.rand() * total, acc = 0, chosen = pool[0];
    for (var i = 0; i < pool.length; i++) { acc += weights[i]; if (r <= acc) { chosen = pool[i]; break; } }
    return JC.applyOpportunity(save, chosen);
  };
  JC.applyOpportunity = function (save, chosen) {
    var run = save.run, diff = JC.difficulty(save);
    var fx = chosen.fx || {}, mul = diff.oppMul || 1;
    var out = { id: chosen.id, tier: chosen.tier, title: chosen.title, text: chosen.text, deltas: [], notes: [] };
    if (fx.coins) {
      var ap = JC.applyFx(save, { coins: Math.round(fx.coins * mul) });
      out.deltas = out.deltas.concat(ap.deltas || []); out.notes = out.notes.concat(ap.notes || []);
    }
    if (fx.exp) {
      var gain = Math.max(1, Math.round(fx.exp * mul));
      var ge = JC.gainExp(save, gain);
      out.notes.push('经验 +' + gain);
      out.notes = out.notes.concat(ge.notes || []);
    }
    if (fx.healPct) {
      var der = JC.derived(save), old = run.hp;
      run.hp = Math.min(der.maxHp, run.hp + Math.round(der.maxHp * fx.healPct));
      if (run.hp > old) out.notes.push('生命 +' + (run.hp - old));
    }
    if (fx.attrs) {
      for (var k in fx.attrs) {
        run.attrs[k] = JC.clamp((run.attrs[k] || 0) + fx.attrs[k], 0, 60);
        out.notes.push((CFG.attrNames[k] || k) + ' +' + fx.attrs[k]);
      }
    }
    if (fx.frag) {
      for (var fi = 0; fi < fx.frag; fi++) {
        var q = Math.min(4, fx.fragQ || 1);
        var mod = JC.rollFragment(save, { quality: q });
        var auto = JC._autoPlaceHint(save, mod.uid);
        out.notes.push('碎片：' + JC.moduleName(mod) + ' —— ' + JC.moduleDesc(mod) + (auto ? '（已自动装入槽位）' : '（已放进模组仓）'));
      }
    }
    run.hp = Math.min(run.hp, JC.derived(save).maxHp);
    run.opps = (run.opps || 0) + 1;
    return out;
  };

  JC.optionLocked = function (save, choice) {
    if (!choice.req) return false;
    for (var k in choice.req) {
      if ((save.run.attrs[k] || 0) < choice.req[k]) return true;
    }
    return false;
  };

  // 应用事件选项；gamble 用概率结算
  JC.applyChoice = function (save, ev, idx) {
    var choice = ev.choices[idx];
    if (!choice) return null;
    if (JC.optionLocked(save, choice)) return { locked: true };
    var run = save.run;
    var res = { result: '', deltas: [], notes: [], gamble: null };
    if (choice.gamble) {
      var der = JC.derived(save);
      var p = JC.clamp(choice.gamble.chance + der.luck, 0.05, 0.95);
      var win = JC.rand() < p;
      var branch = win ? choice.gamble.win : choice.gamble.lose;
      var applied = JC.applyFx(save, branch.fx || {});
      res.result = branch.result;
      res.deltas = applied.deltas; res.notes = applied.notes;
      res.gamble = { win: win, p: p };
    } else {
      var ap = JC.applyFx(save, choice.fx || {});
      res.result = choice.result || '';
      res.deltas = ap.deltas; res.notes = ap.notes;
    }
    run.hp = Math.min(run.hp, JC.derived(save).maxHp);
    return res;
  };

  /* ---------------- 时间流逝 ---------------- */
  JC.tick = function (save) {
    var run = save.run, der = JC.derived(save);
    var extra = [];
    JC.talentFxs(run).forEach(function (fx) { if (fx.turnCoin) { var gain = Math.max(1, Math.round(fx.turnCoin * (der.coinMul || 1))); run.coins += gain; extra.push('潮感 +' + gain + ' 镜贝'); } });
    run.coins = Math.round(run.coins);
    run.turnInStage++;
    run.turnsLeft--;
    if (run.turnsLeft > 0) return { type: 'continue', extra: extra };
    // 阶段结束
    var idx = CFG.stages.indexOf(run.stage);
    if (idx >= CFG.stages.length - 1) {
      return { type: 'lifeEnd', extra: extra };
    }
    // 给出成长抉择
    var growth = JC.shuffle(CFG.growthChoices).slice(0, 3);
    return { type: 'growth', choices: growth, extra: extra };
  };

  JC.applyGrowth = function (save, gid) {
    var g = CFG.growthChoices.filter(function (x) { return x.id === gid; })[0];
    var run = save.run;
    var applied = JC.applyFx(save, g ? g.fx : {});
    var idx = CFG.stages.indexOf(run.stage);
    var next = CFG.stages[idx + 1];
    run.stage = next;
    run.turnsLeft = CFG.stageTurns[next];
    run.turnInStage = 0;
    run.hp = Math.min(JC.derived(save).maxHp, run.hp + 10);
    return { applied: applied, nextStage: next };
  };

  /* ---------------- 活法结局 ---------------- */
  JC.truthCount = function (meta) {
    var ids = ['t_yz', 't_hy', 't_dx', 't_zy', 't_tf', 't_yw'];
    return ids.filter(function (id) { return !!meta.truths[id]; }).length;
  };

  JC.calcLifeEnding = function (save) {
    var meta = save.meta, run = save.run;
    var eid = 'anwen';
    var hasBond = Object.keys(run.bonds).some(function (cid) { return !!run.bonds[cid].bond; });
    var cleared = run.islandsCleared.length;
    if (meta.rules.length >= 7 && JC.truthCount(meta) >= 6) eid = 'duwan';
    else if (hasBond) eid = 'family';
    else if (cleared >= 3 && run.mem.length >= 5) eid = 'beichao';
    else eid = 'anwen';
    JC.recordEnding(save, eid);
    return { id: eid, data: DATA.texts.lifeEndings[eid] };
  };

  JC.recordEnding = function (save, eid) {
    if (save.meta.endings.indexOf(eid) < 0) save.meta.endings.push(eid);
  };

  /* ---------------- 岛屿进度（v6：岛链推进 + 线索显形 + 镜桥 + 镜心） ---------------- */
  JC.SIX = DATA.islands.filter(function (i) { return i.id !== 'jingxin'; });
  // 岛链：本岛出身从永昼开始；六岛出身从出生岛开始，按 永昼→回音→倒悬→纸月→停风→遗忘 环形推进
  JC.buildIslandChain = function (birthIsland) {
    var six = JC.SIX.map(function (i) { return i.id; });
    var start = birthIsland ? six.indexOf(birthIsland) : 0;
    if (start < 0) start = 0;
    return six.slice(start).concat(six.slice(0, start));
  };
  JC.islandChain = function (save) {
    var run = save && save.run;
    if (!run) return JC.SIX.map(function (i) { return i.id; });
    if (!run.islandChain || !run.islandChain.length) run.islandChain = JC.buildIslandChain(run.homeIsland || null);
    return run.islandChain;
  };
  JC.clearedCount = function (save) { return (save && save.run && save.run.islandsCleared.length) || 0; };
  JC.currentIslandId = function (save) {
    var chain = JC.islandChain(save), n = JC.clearedCount(save);
    return n >= chain.length ? null : chain[n];
  };
  JC.currentIsland = function (save) {
    var id = JC.currentIslandId(save);
    return id ? DATA.islandMap[id] : null;
  };
  // 已解锁：已钉下的岛（可重访收集线索）+ 当前这一座待挑战的岛；再往后必须击败当前岛潮像拿到过路钥才开放
  JC.islandUnlocked = function (save, islandId) {
    var chain = JC.islandChain(save), idx = chain.indexOf(islandId);
    return idx >= 0 && idx <= JC.clearedCount(save);
  };
  JC.prevIslandId = function (save, islandId) {
    var chain = JC.islandChain(save), idx = chain.indexOf(islandId);
    return idx > 0 ? chain[idx - 1] : null;
  };
  JC.islandKeyName = function (islandId) {
    var k = DATA.gateKeys && DATA.gateKeys[islandId];
    return k ? k.name : '过路钥';
  };
  // 显形：未解锁的岛界面不显示；线索 + 真相每攒够 2 个，多显形一座岛的位置（已解锁的必然显形）
  JC.visibleIslandCount = function (save) {
    var meta = save.meta;
    var byClue = 1 + Math.floor((JC.clueCount(meta) + JC.truthCount(meta)) / 2);
    var byProgress = JC.clearedCount(save) + 1;
    return Math.max(1, Math.min(6, Math.max(byClue, byProgress)));
  };
  JC.revealedIslands = function (save) {
    var chain = JC.islandChain(save), n = JC.visibleIslandCount(save), out = [];
    for (var i = 0; i < n && i < chain.length; i++) out.push(chain[i]);
    return out;
  };
  JC.revealGap = function (save) {
    // 下一座岛还差多少「线索+真相」才显形（0 = 已显形或已全部显形）
    var n = JC.visibleIslandCount(save);
    if (n >= 6) return 0;
    var need = n * 2; // visibleCount = 1 + floor((clue+truth)/2) → 下一座需 clue+truth ≥ 2*n
    return Math.max(0, need - (JC.clueCount(save.meta) + JC.truthCount(save.meta)));
  };
  JC.nextIsland = function (save) {
    var run = save.run;
    if (!run) return null;
    var cur = JC.currentIsland(save);
    if (cur) return cur;
    return JC.canChallengeJingxin(save) ? DATA.islandMap.jingxin : null;
  };
  JC.allSixCleared = function (save) {
    var run = save.run;
    return !!run && JC.SIX.every(function (i) { return run.islandsCleared.indexOf(i.id) >= 0; });
  };
  JC.clueCount = function (meta) {
    var n = 0;
    DATA.islands.forEach(function (i) { if (i.id !== 'jingxin' && meta.clues && meta.clues[i.id]) n++; });
    return n;
  };
  JC.mirrorFixOwned = function (save) { return !!(save.meta && save.meta.mirrorFix); };
  // 镜桥：六岛皆钉 + 六条线索 → 隐藏关卡出现
  JC.bridgeUnlocked = function (save) {
    var run = save.run;
    if (!run) return false;
    return JC.allSixCleared(save) && JC.clueCount(save.meta) >= 6;
  };
  JC.bridgeCleared = function (save) { return !!(save.run && save.run.mirrorBridgeCleared); };
  // v6 真结局门槛：不再要求第几世——第一世也能完成：六岛皆钉+六线索→镜桥全波次→镜心
  JC.isQualifiedForTrue = function (save) { return JC.bridgeCleared(save); };
  JC.canChallengeJingxin = function (save) { return JC.allSixCleared(save) && JC.bridgeCleared(save); };
  JC.trueGaps = function (save) {
    var meta = save.meta, run = save.run, gaps = [];
    if (!run) return gaps;
    var cleared = run.islandsCleared.length;
    if (cleared < 6) gaps.push('六岛皆钉（' + cleared + '/6）');
    if (JC.clueCount(meta) < 6) gaps.push('线索 ' + JC.clueCount(meta) + '/6');
    if (!JC.bridgeCleared(save)) gaps.push(JC.bridgeUnlocked(save) ? '走通镜桥（5 波潮影）' : '镜桥（六岛+六线索后显形）');
    return gaps;
  };

  // 进入岛屿：记录状态（文本由 UI 展示）
  JC.enterIsland = function (save, island) {
    save.run.currentIsland = island.id;
    save.run.enteredIsland = false;
  };

  // 钉后结算：潮像模组（首通）、真相、伙伴好感、回血
  JC.finishIsland = function (save, island) {
    var run = save.run, meta = save.meta, out = { newModule: null, newTruth: null, aff: null, notes: [] };
    if (island.module) {
      var owned = meta.modules.some(function (m) { return m.source === 'boss' && m.baseId === island.module.baseId; });
      if (!owned) {
        var bq = Math.min(4, (island.module.quality || 1) + (JC.difficulty(save).bossQuality || 0));
        var mod = JC._addModule(meta, island.module.baseId, bq, 'boss');
        out.newModule = mod;
        JC.autoEquip(save); // 新模组自动进入可用空槽
      }
    }
    if (island.truth && !meta.truths[island.truth.id]) {
      meta.truths[island.truth.id] = true;
      out.newTruth = island.truth;
    }
    if (run.islandsCleared.indexOf(island.id) < 0) run.islandsCleared.push(island.id);
    // v6 关键道具：过路钥（击败当前岛潮像，才走得去下一个区域）
    if (DATA.gateKeys && DATA.gateKeys[island.id]) {
      if (!run.keyItems) run.keyItems = [];
      if (run.keyItems.indexOf(island.id) < 0) {
        run.keyItems.push(island.id);
        out.gateKey = DATA.gateKeys[island.id];
      }
    }
    if (JC.allSixCleared(save)) {
      out.notes.push('六座岛的潮像都钉下了。六条线索齐了，镜海中央会浮出「镜桥」。');
    } else {
      var chain = JC.islandChain(save), nextId = chain[chain.indexOf(island.id) + 1];
      if (nextId) {
        var nextVisible = JC.visibleIslandCount(save) > chain.indexOf(nextId);
        out.notes.push(nextVisible ? ('去' + DATA.islandMap[nextId].name + '的水路通了——回镜海就能看见它。') : ('海雾里还看不清下一座岛——多攒些线索与真相，它的位置才会显形。'));
      }
    }
    // v6 破镜重圆：第二世起、尚未持有时，击败出生岛的潮像（本岛章节最终 Boss）即得
    if (!meta.mirrorFix && (meta.loops || 0) >= (CFG.reincarnation.mirrorFixLoop || 1) && run.homeIsland === island.id) {
      meta.mirrorFix = true; meta.mirrorFixLife = (meta.loops || 0) + 1;
      run.mirrorFixThisLife = true;
      out.mirrorFix = DATA.mirrorFix;
    }
    // 伙伴：相遇 + 好感
    if (island.companionId) {
      var b = run.bonds[island.companionId], comp = DATA.companionMap[island.companionId];
      if (b) {
        var wasMet = b.met;
        b.met = true;
        var gain = Math.round(8 * JC.derived(save).affMul);
        b.affinity = JC.clamp(b.affinity + gain, 0, 100);
        out.aff = { id: island.companionId, gain: gain, name: comp.name };
        JC._maybeGift(save, island.companionId, out);
        if (!wasMet && !b.gift) out.notes.push('认识了 ' + comp.name + '。');
      }
    }
    run.currentIsland = null;
    run.enteredIsland = false;
    var maxHp = JC.derived(save).maxHp;
    run.hp = Math.min(maxHp, run.hp + Math.max(14, Math.round(maxHp * 0.36)));
    return out;
  };

  /* ---------------- 回潮 ---------------- */
  JC.reincarnate = function (save, cause) {
    var meta = save.meta, run = save.run;
    // 结算残温
    if (run) {
      DATA.companions.forEach(function (c) {
        var b = run.bonds[c.id]; if (!b) return;
        var con = meta.contracts[c.id] || {};
        var base = con.base || 0;
        if (b.bond) { base = Math.max(base, CFG.reincarnation.residualBonded); con.bonded = true; con.bond = b.bond; con.gift = true; }
        else if (b.affinity >= 90) { base = Math.max(base, 50); con.gift = true; }
        else if (b.affinity >= 60) { base = Math.max(base, 42); }
        else if (b.affinity >= 30) { base = Math.max(base, 35); }
        else if (b.met) { base = Math.max(base, 30); }
        else if (base === 0) return;
        con.base = base;
        meta.contracts[c.id] = con;
      });
      meta.keptTalent = run.talentId || meta.keptTalent;
    }
    meta.loops += 1;
    // 出身解锁记录（v6 实际出生模式由 JC.originMode 决定：本岛固定 → 随机投生 → 破镜重圆后自选）
    if (meta.loops >= 1) {
      DATA.origins.forEach(function (o) { if (meta.origins.indexOf(o.id) < 0) meta.origins.push(o.id); });
    }
    // 守则留言（第 6 次回潮时一次给出第 6 条与第 0 条）
    var rules = CFG.reincarnation.rules;
    var target = meta.loops >= CFG.reincarnation.trueEndingLoop ? rules.length : Math.min(meta.loops, rules.length - 1);
    var newRules = [];
    while (meta.rules.length < target) {
      var ri = meta.rules.length;
      meta.rules.push(rules[ri].id);
      newRules.push(rules[ri]);
    }
    save.run = null;
    return { loopNo: meta.loops + 1, loops: meta.loops, newRules: newRules, cause: cause || null };
  };

  /* ================= v3：等级 / 命签 / 护符 / 探岛（潮位/委托/集市/赌坊/地洞/对话） ================= */
  JC.rollFates = function (n) { return JC.shuffle(DATA.fates).slice(0, n || 2).map(function (f) { return f.id; }); };
  JC.fateById = function (id) { return (DATA.fates || []).filter(function (f) { return f.id === id; })[0] || null; };
  JC.expNeed = function (level) { return DATA.expNeed(level); };

  // 经验与升级：升一级 体魄/力量/迅捷 +1，并回一点血
  JC.gainExp = function (save, n) {
    var run = save.run;
    if (!run) return { levels: 0, notes: [] };
    run.exp = (run.exp || 0) + Math.max(0, Math.round(n));
    var lv = 0;
    while (run.level < 20 && run.exp >= JC.expNeed(run.level)) {
      run.exp -= JC.expNeed(run.level);
      run.level++;
      lv++;
      run.attrs.body = JC.clamp(run.attrs.body + 1, 0, 60);
      run.attrs.brave = JC.clamp(run.attrs.brave + 1, 0, 60);
      run.attrs.dex = JC.clamp(run.attrs.dex + 1, 0, 60);
      run.hp = Math.min(JC.derived(save).maxHp, run.hp + 8);
    }
    return { levels: lv, notes: lv ? ['升级！Lv.' + run.level + '：体魄/力量/迅捷 +1，回血 +8'] : [] };
  };

  // 出身与命签带来的镜贝倍率
  JC.commissionMul = function (save, islandId) {
    var run = save.run, m = run.flags.commissionMul || 1;
    if (run.originId === 'home') m *= 1.2;
    else if (run.originId === islandId) m *= 1.25;
    return m;
  };
  JC.shopMul = function (save, islandId) {
    var run = save.run, m = run.flags.shopMul || 1;
    if (run.originId === islandId) m *= 0.85;
    return m;
  };

  /* ---- 探岛 / 潮位 ---- */
  JC.tideMax = function (save, island) {
    var run = save.run;
    return 5 + (island.order >= 3 ? 1 : 0) + (island.order >= 5 ? 1 : 0) + ((run && run.flags.tideBonus) || 0);
  };
  JC.getHub = function (save, islandId) {
    var run = save.run, hubs = run.hubs || (run.hubs = {});
    if (!hubs[islandId]) {
      var isl = DATA.islandMap[islandId];
      var mx = JC.tideMax(save, isl);
      hubs[islandId] = { tide: mx, max: mx, talked: {}, doneComms: [], bought: {}, specials: {}, dungeonDepth: 0, gambles: 0, scans: 0, log: [] };
    }
    return hubs[islandId];
  };
  JC.hubLog = function (save, islandId, text) {
    var h = JC.getHub(save, islandId);
    h.log.unshift(text);
    if (h.log.length > 6) h.log.length = 6;
  };
  // 消耗 1 点潮位：可能触发「潮像提前翻涌」（剩余潮位 ≤2 时 16%）
  JC.spendTide = function (save, islandId, n) {
    var h = JC.getHub(save, islandId);
    h.tide = Math.max(0, h.tide - (n || 1));
    var res = { tide: h.tide, max: h.max, forced: h.tide <= 0, surge: false };
    if (!res.forced && h.tide <= 2 && JC.rand() < 0.16) res.surge = true;
    return res;
  };

  // 巡岛打探：首次必得本岛线索，之后给点小收获
  JC.scoutIsland = function (save, islandId) {
    var meta = save.meta, data = DATA.islandLife[islandId], h = JC.getHub(save, islandId);
    var out = { text: '', deltas: [], notes: [], clue: null };
    if (!data) return out;
    h.scans++;
    if (data.clue && !meta.clues[islandId]) {
      meta.clues[islandId] = true;
      out.clue = data.clue;
      out.text = data.scout.clue + '\n\n——你记下了「' + data.clue.name + '」：' + data.clue.text;
      out.notes.push('线索 ' + JC.clueCount(meta) + ' / 6');
      var ge = JC.gainExp(save, 5);
      out.notes.push('经验 +5');
      out.notes = out.notes.concat(ge.notes);
      JC.hubLog(save, islandId, '打探到一条线索：' + data.clue.name);
    } else {
      var r = JC.rand();
      if (r < 0.55) {
        var coins = JC.randInt(4, 9);
        var ap = JC.applyFx(save, { coins: coins });
        out.text = JC.pick(data.scout.finds);
        out.deltas = ap.deltas;
      } else {
        out.text = JC.pick(data.scout.nothing);
        var ap2 = JC.applyFx(save, { intel: 1 });
        out.deltas = ap2.deltas;
      }
      var ge2 = JC.gainExp(save, 4);
      out.notes.push('经验 +4');
      out.notes = out.notes.concat(ge2.notes);
    }
    return out;
  };

  // 接委托：相关属性 ≥10 触发「大成功」（镜贝 ×1.5、经验 +3、好感 +2）
  JC.doCommission = function (save, islandId, cid) {
    var data = DATA.islandLife[islandId], run = save.run;
    if (!data) return null;
    var comm = data.commissions.filter(function (c) { return c.id === cid; })[0];
    var h = JC.getHub(save, islandId);
    if (!comm || h.doneComms.indexOf(cid) >= 0) return null;
    h.doneComms.push(cid);
    var big = (run.attrs[comm.attr] || 0) >= 10;
    var coinsRaw = Math.round(comm.coins * (big ? 1.5 : 1) * JC.commissionMul(save, islandId));
    var fx = { coins: coinsRaw };
    var compId = DATA.islandMap[islandId].companionId;
    if (compId) { fx.aff = {}; fx.aff[compId] = comm.aff + (big ? 2 : 0); }
    var ap = JC.applyFx(save, fx);
    var expGain = comm.exp + (big ? 3 : 0);
    var ge = JC.gainExp(save, expGain);
    JC.hubLog(save, islandId, '完成委托「' + comm.title + '」' + (big ? '，大成功' : ''));
    return { comm: comm, big: big, text: comm.text + (big ? '\n\n（' + DATA.config.attrNames[comm.attr] + '够用，事情办得漂亮。）' : ''), deltas: ap.deltas, notes: ap.notes.concat(['经验 +' + expGain], ge.notes) };
  };

  /* ---- 集市 ---- */
  var ACC_PRICE = { lamp: 28, echo: 30, walk: 28, mask: 32, nail: 30, ring: 30 };
  JC.accPrice = function (id) { return ACC_PRICE[id] || 28; };

  JC.buyItem = function (save, islandId, key) {
    var run = save.run, data = DATA.islandLife[islandId], h = JC.getHub(save, islandId);
    var mul = JC.shopMul(save, islandId);
    if (!data) return { err: '这里没有集市。' };
    var places = DATA.islandPlaces && DATA.islandPlaces[islandId];
    var shop = (places && places.shop) || {};
    var salveN = (shop.salve && shop.salve.name) || '金创药';
    var fragN = (shop.frag && shop.frag.name) || '模组碎片';
    if (key === 'salve') {
      var bought = h.bought.salve || 0;
      if (bought >= DATA.shopExtras.salve.stock) return { err: '今日的' + salveN + '卖完了。' };
      var price = Math.round(DATA.shopExtras.salve.price * mul);
      if (run.coins < price) return { err: '镜贝不够。' };
      run.coins -= price;
      var der = JC.derived(save), old = run.hp;
      run.hp = Math.min(der.maxHp, run.hp + Math.round(der.maxHp * DATA.shopExtras.salve.healPct));
      h.bought.salve = bought + 1;
      h.log.unshift('买了一份' + salveN);
      return { ok: true, name: salveN, price: price, text: ((shop.salve && shop.salve.text) || '你处理了伤口。') + ' 回复 ' + (run.hp - old) + ' 点生命。', deltas: [{ type: 'coin', label: '镜贝', val: -price }], notes: [] };
    }
    if (key === 'frag') {
      if (h.bought.frag) return { err: '今天的' + fragN + '已经被人摸走了。' };
      var p2 = Math.round(DATA.shopExtras.frag.price * mul);
      if (run.coins < p2) return { err: '镜贝不够。' };
      run.coins -= p2;
      h.bought.frag = 1;
      var q = JC.rand() < 0.35 ? 2 : 1;
      var mod = JC.rollFragment(save, { quality: q });
      var auto = JC._autoPlaceHint(save, mod.uid);
      h.log.unshift('买了一份' + fragN + '：' + JC.moduleName(mod));
      return { ok: true, name: fragN, price: p2, text: ((shop.frag && shop.frag.text) || '你摸到一枚碎片：') + JC.moduleName(mod) + ' —— ' + JC.moduleDesc(mod) + (auto ? '（已自动装入可用槽位）' : '（已放进模组仓）'), deltas: [{ type: 'coin', label: '镜贝', val: -p2 }], notes: [] };
    }
    var acc = DATA.accessories[key];
    if (!acc) return { err: '没有这件东西。' };
    if (h.bought[key]) return { err: '这件护符你已经买过了。' };
    var p3 = Math.round(JC.accPrice(key) * mul);
    if (run.coins < p3) return { err: '镜贝不够。' };
    run.coins -= p3;
    h.bought[key] = 1;
    run.accOwned.push(key);
    var slot = run.accSlots.indexOf(null);
    if (slot >= 0) run.accSlots[slot] = key;
    else run.accSlots[0] = key;
    h.log.unshift('买了护符：' + acc.name);
    return { ok: true, name: acc.name, price: p3, text: '你买下了「' + acc.name + '」：' + acc.desc, deltas: [{ type: 'coin', label: '镜贝', val: -p3 }], notes: ['护符已装备（' + run.accSlots.map(function (x) { return x ? DATA.accessories[x].name : '空'; }).join(' / ') + '）'] };
  };

  // 尝试把新模组自动装进空槽（不动已有装备）；返回是否装入
  JC._autoPlaceHint = function (save, uid) {
    var run = save.run, spec = JC.equipSpec(save), base = JC.moduleBase(JC.getModule(save, uid));
    if (!spec || !base) return false;
    var used = JC._usedUids(run);
    for (var gi = 0; gi < spec.groups.length; gi++) {
      var g = spec.groups[gi];
      if (g.accept !== 'any' && base.kind !== g.accept) continue;
      var arr = run.equip[g.key] || (run.equip[g.key] = []);
      for (var i = 0; i < g.max; i++) {
        if (!arr[i]) { arr[i] = uid; return true; }
      }
    }
    return false;
  };

  // 卖一枚闲置碎片（最低品质，未装配）
  JC.sellSpareFrag = function (save) {
    var run = save.run, meta = save.meta;
    var used = JC._usedUids(run);
    var cands = meta.modules.filter(function (m) {
      var b = JC.moduleBase(m);
      return b && b.frag && !used[m.uid];
    }).sort(function (a, b) { return a.quality - b.quality; });
    if (!cands.length) return null;
    var m = cands[0];
    meta.modules = meta.modules.filter(function (x) { return x.uid !== m.uid; });
    var price = 7 * m.quality;
    run.coins += price;
    h_logSafe();
    function h_logSafe() {}
    return { name: JC.moduleName(m), price: price };
  };

  // 每个地方独有的一次性小互动（场景热点 special）：回血 / 经验 / 属性 / 镜贝 / 好感
  JC.doSpecial = function (save, islandId, spot) {
    var run = save.run, h = JC.getHub(save, islandId);
    var hs = h.specials || (h.specials = {});
    if (hs[spot.id]) return { already: '这里的事已经做过了。' };
    var sp = spot.special || {}, fx = sp.fx || {}, notes = [], deltas = [];
    hs[spot.id] = true;
    if (fx.healPct) {
      var der = JC.derived(save), old = run.hp;
      run.hp = Math.min(der.maxHp, run.hp + Math.round(der.maxHp * fx.healPct));
      if (run.hp > old) notes.push('生命 +' + (run.hp - old));
    }
    if (fx.coins) {
      var ap = JC.applyFx(save, { coins: fx.coins });
      deltas = deltas.concat(ap.deltas || []); notes = notes.concat(ap.notes || []);
    }
    if (fx.attrs) {
      for (var k in fx.attrs) {
        run.attrs[k] = JC.clamp((run.attrs[k] || 0) + fx.attrs[k], 0, 60);
        notes.push((DATA.config.attrNames[k] || k) + ' +' + fx.attrs[k]);
      }
    }
    if (fx.aff) {
      var ap2 = JC.applyFx(save, { aff: fx.aff });
      deltas = deltas.concat(ap2.deltas || []); notes = notes.concat(ap2.notes || []);
    }
    if (fx.exp) {
      var ge = JC.gainExp(save, fx.exp);
      notes.push('经验 +' + fx.exp);
      notes = notes.concat(ge.notes || []);
    }
    if (fx.frag) {
      var q = JC.rand() < (fx.fragQ2 == null ? 0.3 : fx.fragQ2) ? 2 : 1;
      var mod = JC.rollFragment(save, { quality: q });
      var auto = JC._autoPlaceHint(save, mod.uid);
      notes.push('拾到碎片：' + JC.moduleName(mod) + ' —— ' + JC.moduleDesc(mod) + (auto ? '（已自动装入可用槽位）' : '（已放进模组仓）'));
    }
    JC.hubLog(save, islandId, (spot.label || '这里') + '：' + (sp.title || '做了点小事'));
    return { text: sp.text || '', deltas: deltas, notes: notes, title: sp.title || spot.label };
  };

  /* ---- 赌坊 ---- */
  JC.gamble = function (save, islandId, guess, stake, labels) {
    var run = save.run, h = JC.getHub(save, islandId);
    labels = labels || {};
    if (h.gambles >= 3) return { err: '今天这桌只开三把，庄家收摊了。' };
    if (run.coins < stake) return { err: '镜贝不够押。' };
    var pWin = JC.clamp(0.5 + JC.derived(save).luck * 0.8, 0.2, 0.8);
    var win = JC.rand() < pWin;
    var parity = guess === 'odd' ? 1 : 0;
    if (!win) parity = 1 - parity;
    var die = parity === 1 ? JC.pick([1, 3, 5]) : JC.pick([2, 4, 6]);
    run.coins = Math.max(0, run.coins + (win ? stake : -stake));
    h.gambles++;
    h.log.unshift('赌局：押' + (guess === 'odd' ? (labels.odd || '单') : (labels.even || '双')) + ' ' + stake + '，' + (win ? '赢' : '输') + '（开出 ' + die + '）');
    return { win: win, die: die, stake: stake, delta: win ? stake : -stake, guess: guess };
  };

  /* ---- 护符 ---- */
  JC.equipAcc = function (save, id) {
    var run = save.run;
    if (!DATA.accessories[id] || run.accOwned.indexOf(id) < 0) return null;
    var i = run.accSlots.indexOf(id);
    if (i >= 0) { run.accSlots[i] = null; return { equipped: false, id: id }; }
    var e = run.accSlots.indexOf(null);
    if (e < 0) e = 0;
    run.accSlots[e] = id;
    return { equipped: true, id: id, slot: e };
  };

  /* ---- 与岛上的人对话（闲聊 / 打听 / 本地人） ---- */
  JC.npcView = function (islandId, npc) {
    if (npc.companionId) {
      var c = DATA.companionMap[npc.companionId];
      return { id: npc.companionId, companionId: npc.companionId, name: c.name, role: c.role, glyph: c.glyph, color: c.color, data: npc };
    }
    return { id: npc.id, name: npc.name, role: npc.role, glyph: npc.glyph, data: npc };
  };
  JC.talkNpc = function (save, islandId, npcId, topic) {
    var run = save.run, data = DATA.islandLife[islandId];
    if (!data) return null;
    var npc = data.npcs.filter(function (n) { return (n.companionId || n.id) === npcId; })[0];
    if (!npc) return null;
    var h = JC.getHub(save, islandId);
    var T = h.talked[npcId] || (h.talked[npcId] = {});
    var out = { text: '', deltas: [], notes: [], topic: topic };
    if (topic === 'chat') {
      if (T.chat) return { already: '这个话题刚聊过，换个人或做点别的吧。' };
      T.chat = true;
      out.text = JC.pick(npc.chat);
      if (npc.companionId) {
        var ap = JC.applyFx(save, { aff: (function () { var o = {}; o[npc.companionId] = 4; return o; })() });
        out.deltas = ap.deltas; out.notes = ap.notes;
      } else {
        var ap2 = JC.applyFx(save, { coins: 2 });
        var ge = JC.gainExp(save, 2);
        out.deltas = ap2.deltas; out.notes = ['经验 +2'].concat(ge.notes);
      }
    } else if (topic === 'ask') {
      if (T.ask) return { already: '该问的都问过了。' };
      T.ask = true;
      var meta = save.meta;
      if (data.clue && !meta.clues[islandId]) {
        meta.clues[islandId] = true;
        out.text = npc.ask.a + '\n\n——你记下了「' + data.clue.name + '」：' + data.clue.text;
        out.notes.push('线索 ' + JC.clueCount(meta) + ' / 6');
        if (npc.companionId) {
          var ap3 = JC.applyFx(save, { aff: (function () { var o = {}; o[npc.companionId] = 3; return o; })() });
          out.deltas = ap3.deltas; out.notes = out.notes.concat(ap3.notes);
        }
        JC.hubLog(save, islandId, '打听到一条线索：' + data.clue.name);
      } else if (!run.intel[islandId]) {
        run.intel[islandId] = true;
        out.text = npc.ask.a + '\n\n——情报：' + data.intel;
        out.notes.push('掌握本岛情报（战斗里的机制提示会更完整）');
        JC.hubLog(save, islandId, '摸清了潮像的底细：' + data.intel);
      } else {
        out.text = npc.ask.a;
        var ap4 = JC.applyFx(save, { coins: 3 });
        out.deltas = ap4.deltas; out.notes = ['TA 又给你添了一壶茶：镜贝 +3'];
      }
    } else if (topic === 'local') {
      if (run.originId !== islandId || !npc.local) return { err: '你在这座岛上不是本地人。' };
      if (T.local) return { already: '本地话也聊过了。' };
      T.local = true;
      out.text = npc.local.a;
      if (npc.companionId) {
        var affFx = {}; affFx[npc.companionId] = 8;
        var ap5 = JC.applyFx(save, { aff: affFx, coins: 8 });
        out.deltas = ap5.deltas; out.notes = ap5.notes.concat(['本地人身份：好感 +8，镜贝 +8']);
      } else {
        var ap6 = JC.applyFx(save, { coins: 10 });
        var ge2 = JC.gainExp(save, 4);
        out.deltas = ap6.deltas; out.notes = ['本地人身份：镜贝 +10，经验 +4'].concat(ge2.notes);
      }
    } else return null;
    return out;
  };

  JC.allOriginsUnlocked = function (save) { return save.meta.origins.length >= DATA.origins.length; };

  JC.resetSave = function () {
    var s = JC.newSave();
    JC.clearSave();
    return s;
  };

})(typeof window !== 'undefined' ? window : globalThis);
