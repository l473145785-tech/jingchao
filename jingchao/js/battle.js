/* 战斗引擎 v5（纯逻辑，无 DOM）—— 牌组制回合战斗
 * 结构参考《Slay the Spire》/ Slay the Web 的「摸牌堆—手牌—弃牌堆—状态—意图」模型（全部自写）：
 *   · 开局选的固定装配 = 一副 20 张的牌组（data/cards.js）；每回合 +3 潮力、抽 2 张（首回合抽 5 张）
 *   · 手牌跨回合保留，上限 = 6 + 已装配模组数（每枚 +1，最多 +3 → 9 张）
 *   · 牌分 攻击 / 技能 / 能力；「保留」牌不弃（现在手牌本来就不弃，保留=不受弃牌效果影响，仍计入上限）
 *   · 装配机制保留：未定之器（改写值解锁槽位/品质）、余响之心（命中/受击 3 次复现）、贪食之匣（精英潮兽 + 吞噬掉碎片）
 *   · 七岛 Boss 机制变成「令牌牌」（点灯 / 换位 / 拆锚 / 喊回 / 押一把），起钉仍是长按松手
 *
 * 用法：
 *   var b = JC.Battle.create(save, island, opts);
 *   var r = JC.Battle.playCard(b, save, cardUid);   // { ok, events }
 *   var r = JC.Battle.useToken(b, save, tokenId);   // { ok, events }
 *   var r = JC.Battle.endTurn(b, save);             // 敌方回合 + 下一回合开始 { ok, events }
 *   JC.Battle.pull(b, save);                        // 起钉（真终战三阶段）
 *   b.status: 'active' | 'win' | 'lose'
 * events：供 UI 播动画的事件数组（hit / block / buff / draw / bossAttack / mechanic / phase ...）
 */
(function (global) {
  'use strict';
  var JC = global.JC, DATA = global.GameData, CFG = DATA.config, BCFG = CFG.battle, M = DATA.modules;
  var CD = { rules: DATA.cardRules, list: DATA.cards, decks: DATA.decks, tokens: DATA.tokenCards };
  var E = M.echo, RW = M.rewrite;
  var rng = function () { return JC.rand(); };
  var Battle = JC.Battle = {};

  function log(b, text, kind) {
    b.log.push({ text: text, kind: kind || 'info', round: b.round });
    if (b.log.length > 90) b.log.splice(0, b.log.length - 90);
  }
  function emptyMods() {
    return { atkPct: 0, hpFlat: 0, critAddPct: 0, dodgeAddPct: 0, dmgReducePct: 0, firstCutPct: 0,
      firstHitPct: 0, reflectPct: 0, reviveOnce: 0, regenFlat: 0, comboChancePct: 0, killHeal: 0,
      chainChancePct: 0, buffCopyPct: 0, echoBoostPct: 0, echoHitChance: 0 };
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function uniq(arr) { var out = []; arr.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); }); return out; }
  function halted(b) { return b.status !== 'active' || !!b.waveSpawned; }

  var WEATHERS = [
    { name: '顺潮', desc: '你的伤害 +10%', fx: { atkPct: 10 } },
    { name: '逆潮', desc: '潮像的力道 +12%', fx: { bossAtkPct: 12 } },
    { name: '黑月', desc: '你的暴击率 +12%', fx: { critAddPct: 12 } },
    { name: '起雾', desc: '你的闪避 +10%', fx: { dodgeAddPct: 10 } },
    { name: '暖流', desc: '每回合回复 3 点生命', fx: { regenFlat: 3 } }
  ];

  /* ============================================================ 创建战斗 */
  Battle.create = function (save, island, opts) {
    opts = opts || {};
    var run = save.run, der = JC.derived(save), rig = der.rig;
    var isFinal = island.id === 'jingxin' && !opts.mob;
    var isMob = !!opts.mob;
    var qualified = JC.isQualifiedForTrue(save);
    var bossAtk = island.boss.atk;
    var bossHp = island.boss.hp;
    var depth = Math.min(save.meta.loops, 8) * CFG.reincarnation.depthHpPerLoop;
    var hpMul = isMob ? (BCFG.mobHpMul || 1)
      : (BCFG.islandHpMul && BCFG.islandHpMul[island.order]) ? BCFG.islandHpMul[island.order]
      : (BCFG.deckHpMul || 1);
    if (!w0) bossHp = Math.round(bossHp * (1 + depth) * hpMul);
    var tideLeft = (opts.tideLeft == null) ? null : Math.max(0, opts.tideLeft);
    var tideFactor = 1;
    if (!isMob && tideLeft != null && !isFinal) tideFactor = Math.max(0.68, 1 - 0.045 * tideLeft);
    bossHp = Math.round(bossHp * tideFactor);
    var weather = (isMob || opts.noWeather) ? null : WEATHERS[Math.floor(rng() * WEATHERS.length)];
    var waves = (opts.waves && opts.waves.length) ? opts.waves : null;
    var w0 = waves ? waves[0] : null;
    if (w0) { bossAtk = w0.atk; bossHp = w0.hp; weather = null; }
    // v8：难度倍率（基准「困难」= 1.0；绝本 气血 ×2.75 / 力道 ×1.75）
    var diff = (JC.difficulty ? JC.difficulty(save) : null) || {};
    var dh = diff.enemyHp || 1, da = diff.enemyAtk || 1;
    if (!w0) { bossHp = Math.round(bossHp * dh); bossAtk = Math.max(3, Math.round(bossAtk * da)); }

    var b = {
      save: save,
      islandId: island.id, islandName: island.name,
      bossName: w0 ? w0.name : island.boss.name,
      bossTitle: w0 ? (w0.title || '') : island.boss.title,
      accent: island.accent, glyph: w0 ? (w0.glyph || island.glyph) : island.glyph,
      waves: waves ? waves.map(function (w) { var c = {}; for (var k in w) c[k] = w[k]; c.hp = Math.max(1, Math.round(w.hp * dh)); c.atk = Math.max(3, Math.round(w.atk * da)); return c; }) : null,
      waveIndex: 0, waveTotal: waves ? waves.length : 1, waveSpawned: false, bridge: !!opts.bridge,
      difficulty: diff.id || 'hard', diffHp: dh, diffAtk: da,
      rigId: rig.id,
      isFinal: isFinal, isMob: isMob,
      tideLeft: tideLeft, tideFactor: tideFactor, weather: weather,
      trueBattle: isFinal && qualified,
      scripted: isFinal && !qualified,
      status: 'active', over: null, round: 1, log: [], pulled: false,
      helpers: [], mech: {},
      base: { atk: der.atk, maxHp: der.maxHp, crit: der.crit, dodge: der.dodge },
      mod: emptyMods(), modList: [],
      boss: { hp: bossHp, maxHp: bossHp, atk: bossAtk, stun: 0, marked: 0, weakTurns: 0, phase: 1, attackNames: (w0 ? (w0.attacks || ['扑咬']) : (island.boss.attacks || ['潮涌'])) },
      player: {
        hp: run.hp, maxHp: der.maxHp, atk: der.atk, crit: der.crit, critMult: der.critMult, dodge: der.dodge,
        rig: rig, coins: run.coins,
        block: 0, str: 0, hunger: 0,
        reflect: false, reflectRate: 0, reflectRatio: 0, counter: 0,
        firstHit: true, wagerUsed: false, wagerMult: 1,
        lowHpRage: der.lowHpRage, dmgTaken: der.dmgTaken, luck: der.luck, dex: run.attrs.dex,
        reviveUsed: false
      },
      rigState: null,
      hand: [], drawPile: [], discardPile: [], exhausted: [],
      maxEnergy: CD.rules.energy, energy: CD.rules.energy,
      turn: { cards: 0, attacks: 0, skills: 0, lastAttack: null, energyNext: 0, drawNext: 0, beatBroken: false },
      tokens: [], intentName: null
    };

    // 装配初始
    if (rig.id === 'undecided') {
      b.rigState = { rewrite: 0, ruleUnlocked: 1, valueUnlocked: 1, slotQuality: 1 };
    } else if (rig.id === 'echo') {
      b.rigState = { hitCount: 0, hurtCount: 0, lastHit: 0, lastHurt: 0, echoes: 0, triggerUnlocked: 1, buffStacks: 0, echoBonus: 0 };
    } else {
      var ehp = Math.round((BCFG.eliteBaseHp + (island.order || 1) * BCFG.eliteHpPerOrder + Math.min(save.meta.loops, 8) * 1.2) * (0.45 + 0.35 * dh));
      var eatk = Math.max(4, bossAtk - BCFG.eliteAtkGap);
      b.rigState = { capacity: JC.bagCapacity(save.meta), elite: { name: '精英·潮兽', hp: ehp, maxHp: ehp, atk: eatk, alive: true } };
      if (!run.equip.bag) run.equip.bag = [];
      while (run.equip.bag.length < b.rigState.capacity) run.equip.bag.push(null);
    }

    if (!w0) { b.boss.hp = bossHp; b.boss.maxHp = bossHp; b.boss.atk = bossAtk; }
    else { b.boss.hp = Math.round(w0.hp * dh); b.boss.maxHp = b.boss.hp; b.boss.atk = Math.max(3, Math.round(w0.atk * da)); }
    if (b.scripted) { b.boss.maxHp = 9999; b.boss.hp = 9999; }
    if (b.trueBattle) {
      b.boss.maxHp = Math.round((Math.round(island.boss.hp * 1.7) + 60) * (BCFG.trueHpMul || 1) * dh);
      b.boss.hp = b.boss.maxHp;
      b.boss.atk = Math.max(3, Math.round((island.boss.atk || 10) * da));
      b.mech.guardianPhase = 1;
      DATA.companions.forEach(function (c) {
        var bond = run.bonds[c.id];
        if (bond && bond.met && bond.affinity >= 90) b.helpers.push({ id: c.id, name: c.name, glyph: c.glyph, bond: bond.bond || 'friend', color: c.color });
      });
    }
    var mech = b.mech;
    switch (island.boss.mechId) {
      case 'lightdark': mech.lit = true; break;
      case 'mirror': mech.mirror = true; break;
      case 'anchor': mech.anchors = [30, 30]; break;
      case 'name': mech.stolen = []; break;
      default: break;
    }

    // 牌组：20 张 → 洗牌 → 摸牌堆
    var deckIds = (CD.decks[rig.id] && CD.decks[rig.id].cards) || [];
    b.deckIds = deckIds.slice();
    b.drawPile = deckIds.map(function (id, i) { return { uid: 'c' + i, id: id, def: CD.list[id] }; });
    shuffle(b.drawPile);

    Battle._syncStats(b, true);
    log(b, '—— ' + island.name + ' · ' + b.bossName + ' ——', 'system');
    Battle._startRound(b, true, []);
    return b;
  };

  /* ============================================================ 装配模组 → 战斗数值 */
  Battle._aggregate = function (b) {
    var run = b.save.run, eq = run.equip || {}, rs = b.rigState, rigId = b.rigId;
    var mods = emptyMods(), list = [];
    function add(uid, qEff, wantKind) {
      if (!uid) return;
      var mod = JC.getModule(b.save, uid);
      if (!mod) return;
      var base = JC.moduleBase(mod);
      if (!base) return;
      if (wantKind && wantKind !== 'any' && base.kind !== wantKind) return;
      var fx = JC.moduleFx(mod, qEff);
      list.push({ mod: mod, qEff: qEff, fx: fx });
      for (var k in mods) if (fx[k] != null) mods[k] += fx[k];
    }
    if (rigId === 'undecided') {
      var qr = rs.slotQuality - 1, i, m;
      for (i = 0; i < rs.ruleUnlocked; i++) { m = JC.getModule(b.save, eq.rule && eq.rule[i]); if (m) add(m.uid, m.quality + qr, 'rule'); }
      for (i = 0; i < rs.valueUnlocked; i++) { m = JC.getModule(b.save, eq.value && eq.value[i]); if (m) add(m.uid, m.quality + qr, 'value'); }
    } else if (rigId === 'echo') {
      for (var j = 0; j < rs.triggerUnlocked; j++) { var mt = JC.getModule(b.save, eq.trigger && eq.trigger[j]); if (mt) add(mt.uid, mt.quality, 'trigger'); }
    } else {
      var cap = Math.min(rs.capacity || 0, 5);
      for (var k2 = 0; k2 < cap; k2++) { var mb = JC.getModule(b.save, eq.bag && eq.bag[k2]); if (mb) add(mb.uid, mb.quality, 'any'); }
    }
    if (b.weather) {
      var wx = b.weather.fx;
      mods.atkPct += wx.atkPct || 0; mods.critAddPct += wx.critAddPct || 0; mods.dodgeAddPct += wx.dodgeAddPct || 0; mods.regenFlat += wx.regenFlat || 0;
    }
    b.mod = mods; b.modList = list;
  };

  Battle._syncStats = function (b, init) {
    Battle._aggregate(b);
    var p = b.player, mods = b.mod;
    var newMaxHp = Math.max(20, Math.round(b.base.maxHp + (mods.hpFlat || 0)));
    if (init) {
      var delta0 = Math.max(0, newMaxHp - b.base.maxHp);
      p.maxHp = newMaxHp;
      p.hp = Math.min(p.maxHp, b.save.run.hp + delta0);
    } else {
      var delta = newMaxHp - p.maxHp;
      p.maxHp = newMaxHp;
      if (delta > 0) p.hp += delta;
      p.hp = Math.min(p.hp, p.maxHp);
    }
    p.atk = Math.max(1, Math.round(b.base.atk * (1 + (mods.atkPct || 0) / 100)));
    p.crit = JC.clamp(b.base.crit + (mods.critAddPct || 0) / 100, 0, 0.75);
    p.dodge = JC.clamp(b.base.dodge + (mods.dodgeAddPct || 0) / 100, 0, 0.6);
  };

  // 手牌上限 = 6 + 已装配模组数（每枚 +1，最多 +3 → 9）
  Battle.handCap = function (b) {
    return CD.rules.baseHand + Math.min(CD.rules.maxHandBonus, (b.modList || []).length);
  };
  Battle.handBonus = function (b) { return Math.min(CD.rules.maxHandBonus, (b.modList || []).length); };

  /* ============================================================ 摸牌 / 洗牌 / 令牌 */
  Battle._draw = function (b, n, events) {
    events = events || [];
    var cap = Battle.handCap(b), drawn = 0;
    for (var i = 0; i < n; i++) {
      if (b.hand.length >= cap) { log(b, '手牌已到上限（' + cap + ' 张），抽不动了。', 'info'); events.push({ t: 'handfull', cap: cap }); break; }
      if (!b.drawPile.length) {
        if (!b.discardPile.length) break;
        b.drawPile = shuffle(b.discardPile.splice(0));
        events.push({ t: 'shuffle', n: b.drawPile.length });
        log(b, '弃牌堆洗回摸牌堆。', 'info');
      }
      var c = b.drawPile.pop();
      b.hand.push(c); drawn++;
      events.push({ t: 'draw', card: c.id, handSize: b.hand.length });
    }
    return drawn;
  };

  Battle._refreshTokens = function (b) {
    var toks = [], mech = b.mech, p = b.player;
    if (b.status !== 'active') { b.tokens = []; return toks; }
    if (b.islandId === 'yongzhou' && !mech.lit) toks.push(CD.tokens.diandeng);
    if (b.islandId === 'daoxuan' && mech.mirror) toks.push(CD.tokens.huanwei);
    if (b.islandId === 'tingfeng' && mech.anchors && mech.anchors.length) toks.push(CD.tokens.chaiao);
    if (b.islandId === 'yiwang' && mech.stolen && mech.stolen.length) toks.push(CD.tokens.hanhui);
    if (!b.scripted && !p.wagerUsed) toks.push(CD.tokens.wager);
    b.tokens = toks;
    return toks;
  };

  /* ============================================================ 未定之器：改写值 */
  Battle._checkRewrite = function (b, events) {
    events = events || [];
    var rs = b.rigState; if (!rs || b.rigId !== 'undecided') return;
    var changed = false;
    function hit(cond, label, fn) { if (cond) { fn(); log(b, '改写值 ' + rs.rewrite + '：' + label, 'good'); events.push({ t: 'mechanic', id: 'rewrite', text: label }); changed = true; } }
    hit(rs.rewrite >= RW.rule2 && rs.ruleUnlocked < 2, '规则槽·二 解锁了。', function () { rs.ruleUnlocked = 2; });
    hit(rs.rewrite >= RW.value2 && rs.valueUnlocked < 2, '数值槽·二 解锁了。', function () { rs.valueUnlocked = 2; });
    hit(rs.rewrite >= RW.quality2 && rs.slotQuality < 2, '槽位品质提升：精良（槽内模组效果 ×1.25）。', function () { rs.slotQuality = 2; });
    hit(rs.rewrite >= RW.rule3 && rs.ruleUnlocked < 3, '规则槽·三 解锁了。', function () { rs.ruleUnlocked = 3; });
    hit(rs.rewrite >= RW.value3AndQuality3 && rs.valueUnlocked < 3, '数值槽·三 解锁了。', function () { rs.valueUnlocked = 3; });
    hit(rs.rewrite >= RW.value3AndQuality3 && rs.slotQuality < 3, '槽位品质提升：稀有（槽内模组效果 ×1.5）。', function () { rs.slotQuality = 3; });
    if (changed) Battle._syncStats(b);
  };

  /* ============================================================ 余响之心：触发复现 */
  Battle._onBuff = function (b, events) {
    events = events || [];
    if (b.rigId !== 'echo') return;
    var rs = b.rigState;
    if (rs.buffStacks < E.maxBuffStacks) {
      rs.buffStacks++;
      var pct = (b.mod.buffCopyPct > 0) ? b.mod.buffCopyPct : 20;
      log(b, '获得增益 ×' + rs.buffStacks + '：下一次复现 +' + Math.round(pct) + '%。', 'info');
      events.push({ t: 'buff', key: 'buffStack', label: '增益 ×' + rs.buffStacks, val: rs.buffStacks });
    }
  };

  Battle._countHit = function (b, dmg, events) {
    var rs = b.rigState;
    rs.lastHit = Math.max(1, Math.round(dmg));
    rs.hitCount++;
    if (rs.hitCount >= E.hitsPerEcho) { rs.hitCount = 0; Battle._echoNow(b, 'hit', rs.lastHit, events); }
  };

  Battle._countHurt = function (b, dmg, events) {
    var rs = b.rigState;
    rs.lastHurt = Math.max(1, Math.round(dmg));
    rs.hurtCount++;
    if (rs.hurtCount >= E.hurtsPerEcho) { rs.hurtCount = 0; Battle._echoNow(b, 'hurt', rs.lastHurt, events); }
  };

  Battle._echoNow = function (b, type, baseDmg, events) {
    events = events || [];
    var rs = b.rigState, p = b.player, mods = b.mod;
    if (b.scripted) return;
    var ratio = type === 'hit' ? E.hitRatio : E.hurtRatio;
    var buffPct = (mods.buffCopyPct > 0) ? mods.buffCopyPct : 20;
    var boost = 1 + ((mods.echoBoostPct || 0) + (rs.echoBonus || 0)) / 100 + (rs.buffStacks * buffPct / 100);
    rs.buffStacks = 0;
    var amt = Math.max(1, Math.round(baseDmg * ratio * boost));
    events.push({ t: 'echoBurst', effect: type, boost: boost });
    Battle._hurtBoss(b, amt, events, 'echo', { label: type === 'hit' ? '余响·复现' : '余响·受击' });
    log(b, '余响·' + (type === 'hit' ? '命中' : '受击') + '复现：' + amt + ' 点' + (boost > 1.001 ? '（×' + boost.toFixed(2) + '）' : '') + '。', 'good');
    if (type === 'hurt') {
      var heal = E.hurtHeal;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      events.push({ t: 'heal', val: heal, hpAfter: p.hp, hpMax: p.maxHp, tag: 'echo' });
      log(b, '复现了刚才的疼：回 ' + heal + ' 点血。', 'good');
    }
    if (b.status !== 'active') return;
    var cc = mods.chainChancePct || 0;
    if (cc > 0 && rng() < cc / 100) {
      var chain = Math.max(1, Math.round(amt * 0.5));
      events.push({ t: 'echoBurst', effect: 'chain' });
      Battle._hurtBoss(b, chain, events, 'echo', { label: '连锁触发' });
      log(b, '连锁触发！再复现一次：' + chain + ' 点。', 'good');
      if (b.status !== 'active') return;
    }
    rs.echoes++;
    if (rs.echoes >= E.trigger2At && rs.triggerUnlocked < 2) { rs.triggerUnlocked = 2; Battle._syncStats(b); log(b, '第 1 次复现——触发槽·二 醒来。', 'good'); events.push({ t: 'mechanic', id: 'rewrite', text: '触发槽·二 醒来' }); }
    if (rs.echoes >= E.trigger3At && rs.triggerUnlocked < 3) { rs.triggerUnlocked = 3; Battle._syncStats(b); log(b, '复现 3 次——触发槽·三 醒来。', 'good'); events.push({ t: 'mechanic', id: 'rewrite', text: '触发槽·三 醒来' }); }
  };

  /* ============================================================ 贪食之匣：精英与吞噬 */
  Battle._hurtElite = function (b, dmg, events, kind) {
    events = events || [];
    var e = b.rigState.elite;
    if (!e || !e.alive || b.status !== 'active') return 0;
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    events.push({ t: 'hit', target: 'elite', dmg: dmg, crit: false, kind: kind || 'attack', hpAfter: Math.max(0, e.hp), hpMax: e.maxHp });
    log(b, (kind === 'devour' ? '吞噬' : '咬了精英潮兽') + '：' + dmg + ' 点（剩 ' + Math.max(0, e.hp) + '）。', 'good');
    if (e.hp <= 0) Battle._killElite(b, events);
    return dmg;
  };

  Battle._biteElite = function (b, mult, events) {
    var e = b.rigState.elite;
    if (!e || !e.alive || b.status !== 'active') return 0;
    var p = b.player;
    var dmg = Math.max(1, Math.round(p.atk * mult * (1 + (p.hunger || 0) * 0.08) + (p.str || 0)));
    return Battle._hurtElite(b, dmg, events, 'bite');
  };

  Battle._devourElite = function (b, events) {
    var e = b.rigState.elite;
    if (!e || !e.alive || b.status !== 'active') return false;
    var p = b.player;
    var dmg = Math.max(1, Math.round(p.atk * 1.35 * (1 + (p.hunger || 0) * 0.08) + (p.str || 0)));
    e.hp -= dmg;
    events.push({ t: 'hit', target: 'elite', dmg: dmg, crit: false, kind: 'devour', hpAfter: Math.max(0, e.hp), hpMax: e.maxHp });
    log(b, '吞噬：' + dmg + ' 点。', 'good');
    if (e.hp <= 0) Battle._killElite(b, events);
    else log(b, '它还活着（剩 ' + e.hp + '），再咬一口。', 'info');
    return true;
  };

  Battle._killElite = function (b, events) {
    events = events || [];
    var e = b.rigState.elite, p = b.player, rs = b.rigState, save = b.save;
    e.alive = false; e.hp = 0;
    var heal = 12 + Math.round(b.mod.killHeal || 0);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    log(b, '精英潮兽被吞掉了！回复 ' + heal + ' 点生命。', 'good');
    save.meta.fragmentsEaten = (save.meta.fragmentsEaten || 0) + 1;
    var mod = JC.rollFragment(save);
    log(b, '掉落模组碎片：' + JC.moduleName(mod) + ' —— ' + JC.moduleDesc(mod) + '。', 'good');
    var newCap = JC.bagCapacity(save.meta);
    if (!save.run.equip.bag) save.run.equip.bag = [];
    if (newCap > rs.capacity) {
      rs.capacity = newCap;
      while (save.run.equip.bag.length < newCap) save.run.equip.bag.push(null);
      log(b, '吃了 ' + save.meta.fragmentsEaten + ' 只——腹袋扩容，容量 ' + newCap + '。', 'good');
    }
    while (save.run.equip.bag.length < rs.capacity) save.run.equip.bag.push(null);
    var placed = false;
    for (var i = 0; i < rs.capacity; i++) {
      if (!save.run.equip.bag[i]) { save.run.equip.bag[i] = mod.uid; placed = true; break; }
    }
    if (placed) { Battle._syncStats(b); log(b, '碎片塞进腹袋，立刻生效。', 'good'); }
    else log(b, '腹袋满了：碎片先放进碎片仓。Boss 前在「装配」里临时替换。', 'warn');
    events.push({ t: 'killElite', name: e.name, heal: heal, hpAfter: p.hp, hpMax: p.maxHp, frag: JC.moduleName(mod), fragDesc: JC.moduleDesc(mod), placed: placed, cap: rs.capacity });
  };

  /* ============================================================ 伤害 / 治疗 / 护盾 */
  Battle._bossReduce = function (b) {
    var mul = 1, parts = [], mech = b.mech;
    if (b.islandId === 'yongzhou' && !mech.lit) { mul *= 0.5; parts.push('场黑'); }
    if (b.islandId === 'daoxuan' && mech.mirror) { mul *= 0.7; parts.push('镜像'); }
    if (b.islandId === 'tingfeng' && mech.anchors && mech.anchors.length) { mul *= 0.3; parts.push('压舱'); }
    return { mul: mul, parts: parts };
  };

  Battle._hurtBoss = function (b, amount, events, kind, opts) {
    events = events || []; opts = opts || {};
    if (b.status !== 'active') return 0;
    if (b.scripted) {
      b.boss.hp = 9999;
      events.push({ t: 'hit', target: 'boss', dmg: 0, raw: Math.round(amount), blockedAll: true, kind: kind || 'attack', hpAfter: b.boss.hp, hpMax: b.boss.maxHp, label: opts.label || '', crit: false });
      return 0;
    }
    var before = b.boss.hp;
    b.boss.hp = Math.max(0, b.boss.hp - Math.round(amount));
    var dealt = before - b.boss.hp;
    if (amount > 0) {
      events.push({ t: 'hit', target: 'boss', dmg: dealt, raw: Math.round(amount), crit: !!opts.crit, kind: kind || 'attack', label: opts.label || '', hpAfter: b.boss.hp, hpMax: b.boss.maxHp });
      log(b, b.bossName + ' 受到 ' + Math.round(amount) + ' 点伤害。', 'good');
    }
    if (b.boss.hp <= 0) {
      if (b.waves && b.waveIndex < b.waveTotal - 1) {
        events.push({ t: 'waveClear', index: b.waveIndex, total: b.waveTotal, name: b.bossName });
        Battle._nextWave(b, events);
      } else { Battle._win(b); events.push({ t: 'win' }); }
    } else Battle._checkGuardianPhase(b, events);
    return dealt;
  };

  Battle._checkGuardianPhase = function (b, events) {
    if (!b.trueBattle) return;
    events = events || [];
    var mech = b.mech;
    var ratio = b.boss.hp / b.boss.maxHp;
    var phase = ratio > 0.7 ? 1 : ratio > 0.3 ? 2 : 3;
    if (phase <= mech.guardianPhase) return;
    mech.guardianPhase = phase;
    if (phase === 2) {
      log(b, '—— 二阶段 · 失名 ——\n潮漫上来，他的轮廓开始化进镜海。', 'warn');
      events.push({ t: 'phase', phase: 2, text: '二阶段 · 失名' });
    }
    if (phase === 3) {
      log(b, '—— 三阶段 · 撑锚 ——\n总钉松了。撑住，然后「起钉」。', 'warn');
      events.push({ t: 'phase', phase: 3, text: '三阶段 · 撑锚' });
      if (b.helpers.length) b.helpers.forEach(function (h) {
        log(b, h.name + ' 到了，用信物撑住一个锚点。', 'good');
        events.push({ t: 'helper', name: h.name, glyph: h.glyph, bond: h.bond });
      });
      else log(b, DATA.texts.trueBattle.noHelper, 'bad');
    }
    Battle._rollIntentName(b);
  };

  // v6 多波次：清掉一波 → 下一波潮影出现（回一点血、进入新回合：刷新潮力、抽牌、新意图）
  Battle._nextWave = function (b, events) {
    events = events || [];
    b.waveIndex++;
    var w = b.waves[b.waveIndex];
    b.boss = { hp: w.hp, maxHp: w.hp, atk: w.atk, stun: 0, marked: 0, weakTurns: 0, phase: 1, attackNames: w.attacks || ['扑咬'] };
    b.bossName = w.name; b.bossTitle = w.title || ''; b.glyph = w.glyph || b.glyph;
    b.mech = {};
    b.waveSpawned = true;
    var p = b.player, heal = 0, pct = (BCFG.waveHealPct != null ? BCFG.waveHealPct : 0.12);
    if (pct > 0 && p.hp < p.maxHp) { var before = p.hp; p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * pct)); heal = p.hp - before; }
    b.round++;
    log(b, '—— 第 ' + (b.waveIndex + 1) + ' / ' + b.waveTotal + ' 波：' + w.name + ' ——', 'system');
    events.push({ t: 'waveStart', index: b.waveIndex, total: b.waveTotal, name: w.name, glyph: w.glyph || '', hp: w.hp, atk: w.atk, heal: heal, hpAfter: p.hp, hpMax: p.maxHp });
    Battle._startRound(b, false, events);
    events.push({ t: 'playerTurn' });
  };

  Battle._win = function (b) {
    if (b.status !== 'active') return;
    b.status = 'win';
    b.over = { type: b.trueBattle ? 'trueEnding' : (b.bridge ? 'bridgeWin' : (b.isMob ? 'mobWin' : 'islandWin')) };
    log(b, '—— ' + b.bossName + ' 退了。', 'system');
  };

  Battle._lose = function (b, cause) {
    if (b.status !== 'active') return;
    b.status = 'lose';
    b.over = { type: b.scripted ? 'guardianPush' : 'death', cause: cause || 'battle' };
    log(b, DATA.texts.battle.lose + '。', 'bad');
  };

  Battle._down = function (b, events) {
    events = events || [];
    var p = b.player;
    if (p.hp <= 0) {
      if ((b.mod.reviveOnce || 0) > 0 && !p.reviveUsed) {
        p.reviveUsed = true; p.hp = 1;
        log(b, '纸月模组亮了一下——你留住了最后 1 点生命。', 'good');
        events.push({ t: 'revive', hpAfter: 1, hpMax: p.maxHp });
      } else {
        p.hp = 0;
        events.push({ t: 'lose' });
        Battle._lose(b, 'battle');
      }
    }
  };

  Battle._heal = function (b, val, events, tag) {
    var p = b.player, heal = Math.min(p.maxHp - p.hp, Math.max(0, Math.round(val)));
    p.hp += heal;
    if (heal > 0) events.push({ t: 'heal', val: heal, hpAfter: p.hp, hpMax: p.maxHp, tag: tag || '' });
    return heal;
  };

  /* ============================================================ 卡牌效果 */
  Battle._cond = function (b, cond, ctx) {
    if (!cond) return true;
    if (cond === 'eliteAlive') return !!(b.rigState.elite && b.rigState.elite.alive);
    if (cond === 'eliteDead') return !(b.rigState.elite && b.rigState.elite.alive);
    if (cond === 'attackedBefore') return ((ctx && ctx.atkBefore) || 0) > 0;
    var m = /^rewrite>=(\d+)$/.exec(cond);
    if (m) return (b.rigState.rewrite || 0) >= parseInt(m[1], 10);
    var h = /^hpBelow(\d+)$/.exec(cond);
    if (h) return b.player.hp / b.player.maxHp < parseInt(h[1], 10) / 100;
    return true;
  };

  Battle._calcHit = function (b, fx, ctx, events) {
    var p = b.player, mods = b.mod;
    var eff = fx.mult;
    if (p.wagerMult > 1) {
      eff *= p.wagerMult;
      p.wagerMult = 1;
      log(b, '押注兑现：这一击 ×' + BCFG.wagerMult + '！', 'good');
      events.push({ t: 'buff', key: 'wager', label: '押注兑现 ×' + BCFG.wagerMult, val: 1 });
    }
    if (p.lowHpRage && p.hp / p.maxHp <= 0.3) eff *= (1 + p.lowHpRage);
    if (b.boss.marked > 0) eff *= 1.3;
    if (b.mech.expose) eff *= 1.25;
    if (p.hunger) eff *= (1 + p.hunger * 0.08);
    var isBeat = false;
    if (b.islandId === 'huiyin' && b.round % 8 === 0) { eff *= 1.5; isBeat = true; }
    if (p.firstHit) { eff *= 1 + (mods.firstHitPct || 0) / 100; p.firstHit = false; }
    var red = Battle._bossReduce(b);
    var raw = p.atk * eff * red.mul + (p.str || 0);
    var isCrit = rng() < p.crit;
    if (isCrit) { raw *= p.critMult; log(b, '会心一击！', 'good'); }
    return { dmg: Math.max(1, Math.round(raw)), crit: isCrit, isBeat: isBeat, redParts: red.parts };
  };

  // 攻击牌：可多段、打 Boss / 精英 / 两边
  Battle._cardAttack = function (b, fx, ctx, events) {
    var p = b.player, mods = b.mod, target = fx.target || 'boss', hits = fx.hits || 1, total = 0;
    for (var h = 0; h < hits && !halted(b); h++) {
      if (target === 'elite') {
        if (b.rigState.elite && b.rigState.elite.alive) total += Battle._hurtElite(b, p.atk * fx.mult * (1 + (p.hunger || 0) * 0.08) + (p.str || 0), events, 'attack');
        continue;
      }
      var res = Battle._calcHit(b, fx, ctx, events);
      total += Battle._hurtBoss(b, res.dmg, events, 'attack', { crit: res.crit, label: fx.label || '' });
      if (res.isBeat && !halted(b)) {
        b.turn.beatBroken = true;
        if (b.boss.stun < 1) { b.boss.stun = 1; events.push({ t: 'breakBeat' }); log(b, '破拍！第八拍被你打断了。', 'good'); }
      }
      if (h === 0 && res.redParts.length && total > 0) log(b, '（' + res.redParts.join('、') + '让它少吃了些伤害）', 'info');
      if (halted(b)) break;
      // 回响模组（任何流派都能触发）
      var ech = mods.echoHitChance || 0;
      if (ech > 0 && rng() < ech / 100) {
        var ex = Math.max(1, Math.round(res.dmg * 0.5));
        Battle._hurtBoss(b, ex, events, 'echo', { label: '回响' });
        log(b, '回响模组跟着响了一声：' + ex + ' 点。', 'good');
        if (halted(b)) break;
      }
      // 余响之心：每次命中累计
      if (b.rigId === 'echo') {
        Battle._countHit(b, res.dmg, events);
        if (halted(b)) break;
      }
      if (target === 'both' && b.rigState.elite && b.rigState.elite.alive) {
        Battle._biteElite(b, fx.biteMult || 0.9, events);
      }
    }
    // 连击碎片：每次攻击牌追加一次（概率）
    if (fx.noFollow !== true && !halted(b) && hits > 0) {
      var cc = mods.comboChancePct || 0;
      if (cc > 0 && rng() < cc / 100) {
        var ex2 = Math.max(1, Math.round(p.atk * (fx.mult || 1) * 0.6 + (p.str || 0)));
        Battle._hurtBoss(b, ex2, events, 'combo', { label: '连击碎片' });
        log(b, '连击碎片：追了一下，' + ex2 + ' 点。', 'good');
      }
    }
    return total;
  };

  Battle._execFx = function (b, fx, def, ctx, events, isReplay) {
    if (halted(b)) return;
    if (!Battle._cond(b, fx.when, ctx)) return;
    var p = b.player, rs = b.rigState, boss = b.boss;
    switch (fx.t) {
      case 'dmg': Battle._cardAttack(b, fx, ctx, events); break;
      case 'bite': Battle._biteElite(b, fx.mult, events); break;
      case 'devour': Battle._devourElite(b, events); break;
      case 'block':
        p.block += fx.val;
        events.push({ t: 'block', val: fx.val, blockAfter: p.block });
        log(b, '获得 ' + fx.val + ' 点护盾。', 'good');
        break;
      case 'heal': Battle._heal(b, fx.val, events); break;
      case 'draw': Battle._draw(b, fx.n, events); break;
      case 'energy': b.energy += fx.n; events.push({ t: 'energy', val: fx.n, energyAfter: b.energy }); break;
      case 'nextEnergy': b.turn.energyNext += fx.n; events.push({ t: 'buff', key: 'nextEnergy', label: '下回合潮力 +' + fx.n, val: fx.n }); break;
      case 'nextDraw': b.turn.drawNext += fx.n; events.push({ t: 'buff', key: 'nextDraw', label: '下回合多抽 ' + fx.n + ' 张', val: fx.n }); break;
      case 'rewrite':
        rs.rewrite += fx.n;
        events.push({ t: 'buff', key: 'rewrite', label: '改写值 +' + fx.n + (fx.n > 0 ? '（共 ' + rs.rewrite + '）' : ''), val: fx.n });
        log(b, '改写值 +' + fx.n + '（现在 ' + rs.rewrite + '）。', 'info');
        Battle._checkRewrite(b, events);
        break;
      case 'onBuff': Battle._onBuff(b, events); break;
      case 'str':
        p.str += fx.n;
        events.push({ t: 'buff', key: 'str', label: '力 +' + fx.n, val: fx.n });
        log(b, '获得 ' + fx.n + ' 点「力」：每段伤害 +' + fx.n + '。', 'good');
        break;
      case 'echoBoost':
        rs.echoBonus = (rs.echoBonus || 0) + fx.n;
        events.push({ t: 'buff', key: 'echoBoost', label: '余响复现 +' + fx.n + '%', val: fx.n });
        log(b, '共鸣：余响复现的伤害 +' + fx.n + '%。', 'good');
        break;
      case 'hunger':
        p.hunger = (p.hunger || 0) + fx.n;
        events.push({ t: 'buff', key: 'hunger', label: '馋 ×' + p.hunger, val: fx.n });
        log(b, '获得 1 层「馋」：攻击牌伤害 +8%（共 ' + p.hunger + ' 层）。', 'good');
        break;
      case 'mark':
        boss.marked = Math.max(boss.marked, fx.n);
        events.push({ t: 'debuff', key: 'mark', label: '标记 ' + fx.n + ' 回合', val: fx.n });
        log(b, '它被镜片标记了（受伤 +30%）。', 'good');
        break;
      case 'weaken':
        boss.weakTurns = Math.max(boss.weakTurns || 0, fx.n);
        events.push({ t: 'debuff', key: 'weaken', label: '虚弱 ' + fx.n + ' 回合', val: fx.n });
        break;
      case 'stun':
        boss.stun = Math.max(boss.stun, fx.n);
        events.push({ t: 'debuff', key: 'stun', label: '停顿 ' + fx.n + ' 拍', val: fx.n });
        break;
      case 'reflect':
        p.reflect = true; p.reflectRatio = fx.ratio;
        events.push({ t: 'buff', key: 'reflect', label: '反伤 ' + Math.round(fx.ratio * 100) + '%', val: fx.ratio });
        break;
      case 'counter':
        p.counter = fx.mult;
        events.push({ t: 'buff', key: 'counter', label: '反击 ×' + fx.mult, val: fx.mult });
        break;
      case 'coins':
        p.coins += fx.n;
        events.push({ t: 'coins', val: fx.n, coinsAfter: p.coins });
        break;
      default: break;
    }
  };

  Battle._execCard = function (b, def, ctx, events, isReplay) {
    if (halted(b)) return;
    if (def.sp === 'chongzou') {
      var last = b.turn.lastAttack;
      if (last && last.def) {
        log(b, '回响重奏：把「' + last.def.name + '」又演了一遍。', 'good');
        events.push({ t: 'replay', id: last.def.id, name: last.def.name });
        Battle._execCard(b, last.def, { atkBefore: ctx.atkBefore, replay: true }, events, true);
      } else {
        events.push({ t: 'replay', id: 'none' });
        log(b, '回响重奏：还没有可复奏的攻击牌，只敲了一下。', 'info');
        Battle._execFx(b, { t: 'dmg', mult: 1.0 }, def, ctx, events, isReplay);
      }
      return;
    }
    var fxList = def.fx || [];
    for (var i = 0; i < fxList.length && !halted(b); i++) Battle._execFx(b, fxList[i], def, ctx, events, isReplay);
  };

  /* ============================================================ 出牌 / 令牌 / 结束回合 */
  Battle._isStolen = function (b, cardId) {
    return !!(b.mech.stolen && b.mech.stolen.indexOf(cardId) >= 0);
  };

  Battle.cardPlayable = function (b, card) {
    if (!card) return { ok: false, reason: '没有这张牌' };
    if (b.status !== 'active') return { ok: false, reason: '战斗已经结束了' };
    if (Battle._isStolen(b, card.id)) return { ok: false, reason: '「' + card.def.name + '」这个名字被收走了——用「喊回」抢回来' };
    if (b.energy < (card.def.cost || 0)) return { ok: false, reason: '潮力不够' };
    return { ok: true };
  };

  function finishEvents(b, events) {
    var last = events[events.length - 1];
    if (b.status === 'win' && (!last || last.t !== 'win')) events.push({ t: 'win' });
    if (b.status === 'lose' && (!last || last.t !== 'lose')) events.push({ t: 'lose' });
    return events;
  }

  Battle.playCard = function (b, save, uid) {
    var events = [];
    if (b.status !== 'active') return { ok: false, events: events };
    var idx = -1;
    for (var i = 0; i < b.hand.length; i++) if (b.hand[i].uid === uid) { idx = i; break; }
    if (idx < 0) return { ok: false, events: events, err: '这张牌不在手里' };
    var card = b.hand[idx], def = card.def;
    var chk = Battle.cardPlayable(b, card);
    if (!chk.ok) return { ok: false, events: events, err: chk.reason };

    var cost = def.cost || 0;
    var atkBefore = b.turn.attacks;
    b.energy -= cost;
    b.hand.splice(idx, 1);
    b.turn.cards++;
    if (def.type === 'attack') b.turn.attacks++; else b.turn.skills++;
    events.push({ t: 'card', id: def.id, name: def.name, type: def.type, cost: cost, uid: uid });
    log(b, '你打出「' + def.name + '」。', 'info');

    var ctx = { atkBefore: atkBefore, replay: false };
    Battle._execCard(b, def, ctx, events, false);

    // 结算后归位：消耗 / 弃牌堆；记录「本回合上一张攻击牌」
    if (b.status === 'active' || b.status === 'win') {
      if (def.exhaust) b.exhausted.push(card); else b.discardPile.push(card);
      if (def.type === 'attack' && def.id !== 'chongzou') b.turn.lastAttack = { def: def };
    }
    if (b.status === 'active') {
      // 纸月「演对了」立即反馈（打出了符合追光的牌）
      if (b.islandId === 'zhiyue' && b.mech.demand && !b.mech.roundWeak && !b.mech.roundStrong) {
        // 在结束回合时统一结算（以便玩家还能补救），这里只记录
      }
      Battle._refreshTokens(b);
    }
    finishEvents(b, events);
    b.waveSpawned = false;
    return { ok: true, events: events };
  };

  Battle.useToken = function (b, save, id) {
    var events = [];
    if (b.status !== 'active') return { ok: false, events: events };
    var p = b.player, mech = b.mech;
    var tk = null;
    (b.tokens || []).forEach(function (t) { if (t.id === id) tk = t; });
    if (!tk) return { ok: false, events: events, err: '现在用不了这张牌' };
    var cost = tk.cost || 0;
    if (b.energy < cost) return { ok: false, events: events, err: '潮力不够' };
    if (id === 'wager' && (p.wagerUsed || p.coins < BCFG.wagerCoins)) return { ok: false, events: events, err: '押不了' };
    b.energy -= cost;
    events.push({ t: 'token', id: id, name: tk.name, cost: cost });

    if (id === 'diandeng') {
      mech.lit = true;
      log(b, '你点亮了灯盆——看得见它了。', 'good');
      events.push({ t: 'mechanic', id: 'lightOn', text: '灯点回来了' });
    } else if (id === 'huanwei') {
      mech.mirror = false; mech.mirrorBreak = b.round + 3;
      log(b, '换位！三面镜子照空了。', 'good');
      events.push({ t: 'mechanic', id: 'mirrorBreak', text: '三面镜子照空了' });
    } else if (id === 'chaiao') {
      if (mech.anchors && mech.anchors.length) {
        var a = mech.anchors[0], d = Math.max(1, Math.round(p.atk * 1.5 + (p.str || 0)));
        a -= d;
        if (a <= 0) {
          mech.anchors.shift();
          events.push({ t: 'anchorHit', dmg: d, broken: true, left: mech.anchors.length });
          log(b, '一条压舱锚被你拆断了！' + (mech.anchors.length ? '还剩 ' + mech.anchors.length + ' 条。' : '鲸浮了起来，不再只吃三成伤了。'), 'good');
        } else {
          mech.anchors[0] = a;
          events.push({ t: 'anchorHit', dmg: d, broken: false, left: mech.anchors.length, remain: a });
          log(b, '你砸在锚上：' + d + ' 点。这条锚还剩 ' + a + '。', 'good');
        }
      }
    } else if (id === 'hanhui') {
      if (mech.stolen && mech.stolen.length) {
        log(b, '你喊回了「' + mech.stolenName + '」！', 'good');
        events.push({ t: 'mechanic', id: 'nameBack', name: mech.stolenName, text: '喊回「' + mech.stolenName + '」' });
        mech.stolen = []; mech.stolenUntil = 0;
        Battle._hurtBoss(b, 10, events, 'echo', { label: '喊回' });
      }
    } else if (id === 'wager') {
      p.wagerUsed = true;
      var win = rng() < Math.min(0.95, 0.5 + p.luck);
      if (win) {
        p.coins += BCFG.wagerWin; p.wagerMult = BCFG.wagerMult;
        events.push({ t: 'wager', win: true, coinsAfter: p.coins, text: '押中了！+' + BCFG.wagerWin + ' 贝，下一击 ×' + BCFG.wagerMult });
        log(b, '押一把：中了！+' + BCFG.wagerWin + ' 镜贝，下一击 ×' + BCFG.wagerMult + '。', 'good');
      } else {
        p.coins = Math.max(0, p.coins - BCFG.wagerCoins);
        p.hp = Math.max(0, p.hp - BCFG.wagerLoseSelfDmg);
        events.push({ t: 'wager', win: false, coinsAfter: p.coins, text: '押偏了：-' + BCFG.wagerCoins + ' 贝' });
        events.push({ t: 'hit', target: 'player', dmg: BCFG.wagerLoseSelfDmg, own: true, hpAfter: p.hp, hpMax: p.maxHp, absorbed: 0, blockAfter: p.block, name: '押注反噬' });
        log(b, '押一把：输了。' + BCFG.wagerLoseSelfDmg + ' 点心疼。', 'bad');
        Battle._down(b, events);
      }
    }
    Battle._refreshTokens(b);
    finishEvents(b, events);
    b.waveSpawned = false;
    return { ok: true, events: events };
  };

  Battle.pull = function (b, save) {
    if (!(b.islandId === 'jingxin' && b.trueBattle && b.mech.guardianPhase === 3)) return { ok: false, events: [] };
    log(b, DATA.texts.trueBattle.pullSuccess, 'system');
    b.pulled = true;
    b.status = 'win';
    b.over = { type: 'trueEnding' };
    return { ok: true, events: [{ t: 'pull' }, { t: 'win' }] };
  };

  Battle.endTurn = function (b, save) {
    var events = [];
    if (b.status !== 'active') return { ok: false, events: events };
    events.push({ t: 'enemyTurn' });
    var mech = b.mech, islandId = b.islandId;

    // 纸月岛：这一幕演对没有（攻击牌 → 攻；技能/能力牌 → 守势）
    if (islandId === 'zhiyue' && mech.demand && b.status === 'active') {
      var matched = mech.demand === 'attack' ? b.turn.attacks > 0 : b.turn.skills > 0;
      if (matched) {
        mech.roundWeak = true;
        Battle._hurtBoss(b, 10, events, 'stage', { label: '演对了' });
        log(b, '演对了。班主顿了一下，追光晃了晃。', 'good');
        events.push({ t: 'mechanic', id: 'actRight', text: '演对了' });
      } else {
        mech.roundStrong = true;
        b.boss.hp = Math.min(b.boss.maxHp, b.boss.hp + 8);
        log(b, '演错了。台下笑了——班主笑得很响。', 'bad');
        events.push({ t: 'healBoss', val: 8, hpAfter: b.boss.hp, hpMax: b.boss.maxHp });
      }
    }
    if (b.status === 'active') Battle._bossTurn(b, events);
    if (b.status === 'active') {
      b.round++;
      Battle._startRound(b, false, events);
      events.push({ t: 'playerTurn' });
    }
    Battle._refreshTokens(b);
    finishEvents(b, events);
    b.waveSpawned = false;
    return { ok: true, events: events };
  };

  /* ============================================================ 回合开始 */
  Battle._rollIntentName = function (b) {
    if (b.scripted) { b.intentName = '把你推回船上'; return; }
    if (b.trueBattle) {
      var ph = b.mech.guardianPhase;
      b.intentName = ph === 1 ? '把你推回船上' : ph === 2 ? '失名潮涌' : '镜海倒灌';
      return;
    }
    var names = b.boss.attackNames || ['潮涌'];
    b.intentName = names[Math.floor(rng() * names.length)];
  };

  Battle._bossDamage = function (b) {
    var boss = b.boss, mech = b.mech, islandId = b.islandId;
    var dmg = boss.atk + Math.floor((b.round - 1) * 0.6);
    var helpCut = 1 - Math.min(0.36, b.helpers.length * 0.06);
    if (b.trueBattle) {
      var ph = mech.guardianPhase;
      if (ph === 1) { dmg = 9 + Math.floor(b.round * 0.5); helpCut = 1; }
      else if (ph === 2) { dmg = 22 + Math.floor(b.round * 0.9); }
      else { dmg = 27 + Math.floor(b.round * 0.8); }
      dmg *= helpCut;
    }
    if (islandId === 'yongzhou' && !mech.lit) dmg *= 1.15;
    if (islandId === 'tingfeng' && mech.anchors && mech.anchors.length) dmg *= 1.1;
    if (islandId === 'daoxuan' && !mech.mirror) dmg *= 0.85;
    if (islandId === 'zhiyue') { if (mech.roundStrong) dmg *= 1.5; if (mech.roundWeak) dmg *= 0.5; }
    if (mech.surge) dmg *= 1.3;
    if (b.weather && b.weather.fx.bossAtkPct) dmg *= (1 + b.weather.fx.bossAtkPct / 100);
    if (boss.weakTurns > 0) dmg *= 0.75;
    return Math.max(1, Math.round(dmg));
  };

  Battle.intent = function (b) {
    if (!b) return null;
    if (b.boss.stun > 0) return { name: '停了一拍', dmg: 0, stun: true };
    return { name: b.intentName || '潮涌', dmg: Battle._bossDamage(b), scripted: !!b.scripted };
  };

  Battle.eliteIntent = function (b) {
    var e = b.rigState && b.rigState.elite;
    if (!e || !e.alive || b.rigId !== 'glutton') return null;
    return { name: '扑咬', dmg: e.atk };
  };

  Battle._startRound = function (b, first, events) {
    events = events || [];
    var mech = b.mech, r = b.round, p = b.player, rs = b.rigState;
    var bonusEnergy = b.turn ? b.turn.energyNext : 0;
    var bonusDraw = b.turn ? b.turn.drawNext : 0;

    // 回合初重置
    p.block = 0; p.reflect = false; p.reflectRatio = 0; p.counter = 0;
    mech.expose = false; mech.surge = false;
    mech.roundStrong = false; mech.roundWeak = false; mech.demand = null;
    b.turn = { cards: 0, attacks: 0, skills: 0, lastAttack: null, energyNext: 0, drawNext: 0, beatBroken: false };
    if (r > 1 && b.boss.marked > 0) b.boss.marked--;

    // 随机战况：破绽（玩家伤害 +25% 一回合） / 潮涌（Boss 力道 +30% 一回合）
    if (!b.isMob && !b.scripted && r > 1) {
      if (rng() < 0.22) { mech.expose = true; log(b, '破绽！它这一回合露出空门——你的伤害 +25%。', 'good'); events.push({ t: 'mechanic', id: 'expose', text: '破绽！你的伤害 +25%' }); }
      if (rng() < 0.18) { mech.surge = true; log(b, '潮涌！它的力道这一回合 +30%。', 'warn'); events.push({ t: 'mechanic', id: 'surge', text: '潮涌！它的力道 +30%' }); }
    }
    // 回血类模组
    if (r > 1 && (b.mod.regenFlat || 0) > 0 && p.hp < p.maxHp) {
      var heal = Math.min(p.maxHp - p.hp, Math.round(b.mod.regenFlat));
      if (heal > 0) { p.hp += heal; log(b, '嗜血碎片回了 ' + heal + ' 点。', 'good'); events.push({ t: 'heal', val: heal, hpAfter: p.hp, hpMax: p.maxHp, tag: 'regen' }); }
    }
    // 未定之器：从第 2 回合起，每回合改写值 +2
    if (b.rigId === 'undecided' && r > 1) { rs.rewrite += RW.perRound; log(b, '回合开始：改写值 +' + RW.perRound + '（现在 ' + rs.rewrite + '）。', 'info'); Battle._checkRewrite(b, events); }

    // 潮像机制
    if (b.islandId === 'yongzhou') {
      if (mech.lit && r % 3 === 0 && r > 1) {
        mech.lit = false;
        var dtxt = DATA.islandMap.yongzhou.boss.darkMove;
        log(b, dtxt + '。', 'warn');
        events.push({ t: 'mechanic', id: 'dark', text: dtxt });
      }
    }
    if (b.islandId === 'daoxuan') {
      if (!mech.mirror && mech.mirrorBreak && r >= mech.mirrorBreak) {
        mech.mirror = true; mech.mirrorBreak = 0;
        log(b, '倒影重新聚了起来，三面镜子照着你的架势。', 'warn');
        events.push({ t: 'mechanic', id: 'mirror', text: '倒影重新聚了起来' });
      }
    }
    if (b.islandId === 'zhiyue') {
      var cats = ['attack', 'guard'];
      mech.demand = cats[Math.floor(rng() * cats.length)];
      log(b, '追光打在你身上——这一幕，班主要你「' + (mech.demand === 'attack' ? '攻击' : '守势') + '」。', 'warn');
      events.push({ t: 'mechanic', id: 'spotlight', demand: mech.demand, text: '追光要你「' + (mech.demand === 'attack' ? '攻击' : '守势') + '」' });
    }
    if (b.islandId === 'yiwang') {
      if (r % 2 === 0 && (!mech.stolen || !mech.stolen.length)) {
        var ids = uniq(b.deckIds || []);
        var cid = ids[Math.floor(rng() * ids.length)];
        var cdef = CD.list[cid];
        if (cdef) {
          mech.stolen = [cid]; mech.stolenName = cdef.name; mech.stolenUntil = r + 2;
          log(b, '记名先生翻开账本，收走了「' + cdef.name + '」这个名字。', 'warn');
          events.push({ t: 'mechanic', id: 'steal', name: cdef.name, text: '收走了「' + cdef.name + '」' });
        }
      }
    }
    if (b.islandId === 'jingxin' && b.trueBattle) {
      Battle._checkGuardianPhase(b, events);
      if (mech.guardianPhase === 3 && b.helpers.length) {
        var heal2 = b.helpers.length * 6;
        var before = p.hp; p.hp = Math.min(p.maxHp, p.hp + heal2);
        if (p.hp > before) events.push({ t: 'heal', val: p.hp - before, hpAfter: p.hp, hpMax: p.maxHp, tag: 'helper' });
      }
    }

    // 意图 + 潮力 + 抽牌
    Battle._rollIntentName(b);
    b.energy = b.maxEnergy + bonusEnergy;
    events.push({ t: 'energy', val: b.energy, max: b.maxEnergy, bonus: bonusEnergy, first: !!first });
    if (first) Battle._draw(b, CD.rules.drawFirst, events);
    else Battle._draw(b, CD.rules.drawPerTurn + bonusDraw, events);
    Battle._refreshTokens(b);
  };

  /* ============================================================ 敌方回合 */
  Battle._bossTurn = function (b, events) {
    events = events || [];
    var p = b.player, boss = b.boss, mech = b.mech, islandId = b.islandId;
    if (boss.stun > 0) {
      boss.stun--;
      events.push({ t: 'stun' });
      log(b, b.bossName + ' 停了一拍。', 'info');
      return;
    }
    // 脚本战：守衡人（未达标）——只把你推回去
    if (b.scripted) {
      var push = 18 + b.round * 6;
      events.push({ t: 'bossAttack', name: '把你推回船上', dmg: push, big: true, scripted: true });
      Battle._hitPlayer(b, push, '把你推回船上', events);
      if (b.status === 'active') {
        log(b, '他只用一只手，把你往船的方向推。', 'warn');
        if (b.round >= 4) {
          var before = p.hp; p.hp = 0;
          events.push({ t: 'hit', target: 'player', dmg: before, absorbed: 0, blockAfter: p.block, hpAfter: 0, hpMax: p.maxHp, name: '推回船上', own: true });
          events.push({ t: 'lose' });
          Battle._lose(b, 'guardianPush');
        }
      }
      return;
    }
    var attackName = b.intentName || boss.attackNames[0];
    if (b.trueBattle) {
      var ph = mech.guardianPhase;
      attackName = ph === 1 ? '把你推回船上' : ph === 2 ? '失名潮涌' : '镜海倒灌';
    }
    if (islandId === 'zhiyue' && mech.roundStrong) attackName = '班主笑了一声';
    var dmg = Battle._bossDamage(b);
    events.push({ t: 'bossAttack', name: attackName, dmg: dmg, phase: mech.guardianPhase, strong: !!mech.roundStrong, weak: !!mech.roundWeak });
    Battle._hitPlayer(b, dmg, attackName, events);
    if (boss.weakTurns > 0) boss.weakTurns--;
    if (b.status !== 'active') return;
    // 贪食之匣：精英潮兽也来扑咬
    if (b.rigId === 'glutton') {
      var e = b.rigState.elite;
      if (e && e.alive) {
        events.push({ t: 'eliteAttack', dmg: e.atk });
        Battle._hitPlayer(b, e.atk, '精英·潮兽扑咬', events);
      }
    }
  };

  // 敌方对玩家造成伤害（闪避 / 护盾 / 减伤 / 反伤 / 反击 / 余响受击 / 复活）
  Battle._hitPlayer = function (b, dmg, attackName, events) {
    events = events || [];
    var p = b.player, mods = b.mod, mech = b.mech;
    if (rng() < p.dodge) {
      log(b, (b.scripted ? '' : b.bossName + '「') + attackName + (b.scripted ? '' : '」') + '——你闪开了。', 'good');
      events.push({ t: 'dodge', name: attackName });
      return 0;
    }
    var final = dmg;
    if (b.round === 1) final *= (1 - (mods.firstCutPct || 0) / 100);
    final *= (1 - (mods.dmgReducePct || 0) / 100);
    final *= p.dmgTaken;
    final = Math.max(1, Math.round(final));
    var absorbed = Math.min(p.block, final);
    p.block -= absorbed;
    var hpLoss = final - absorbed;
    p.hp = Math.max(0, p.hp - hpLoss);
    events.push({ t: 'hit', target: 'player', dmg: hpLoss, absorbed: absorbed, raw: final, blockAfter: p.block, hpAfter: p.hp, hpMax: p.maxHp, name: attackName });
    var eliteAtk = attackName.indexOf('精英') === 0;
    log(b, (eliteAtk ? '' : (b.scripted ? '' : b.bossName + '「')) + attackName + (eliteAtk || b.scripted ? '' : '」') + ' 造成 ' + final + ' 点伤害' + (absorbed > 0 ? '（护盾挡下 ' + absorbed + '）' : '') + '。', 'bad');

    // 反伤：余韵 / 反镜模组
    var reflectDmg = 0;
    if (p.reflect && p.reflectRatio > 0) reflectDmg += Math.round(final * p.reflectRatio);
    if ((mods.reflectPct || 0) > 0) reflectDmg += Math.round(final * mods.reflectPct / 100);
    if (reflectDmg > 0 && b.status === 'active') {
      log(b, '你把它的一部分力道还了回去（' + reflectDmg + '）。', 'good');
      events.push({ t: 'fx', name: 'reflect' });
      Battle._hurtBoss(b, reflectDmg, events, 'reflect', { label: '反伤' });
      if (b.status !== 'active') return final;
    }
    if (p.counter > 0 && b.status === 'active') {
      events.push({ t: 'fx', name: 'counter' });
      Battle._hurtBoss(b, Math.round(p.atk * p.counter * (b.boss.marked > 0 ? 1.3 : 1)), events, 'counter', { label: '反击' });
      if (b.status !== 'active') return final;
    }
    // 余响之心：受击计数
    if (b.rigId === 'echo' && b.status === 'active') {
      Battle._countHurt(b, final, events);
      if (b.status !== 'active') return final;
    }
    Battle._down(b, events);
    return final;
  };

  // 战斗结果回写存档
  Battle.syncToSave = function (b, save) {
    if (!save.run) return;
    save.run.coins = b.player.coins;
    if (b.status === 'win') save.run.hp = Math.max(1, Math.min(b.player.hp, JC.derived(save).maxHp));
    else if (b.status === 'lose') save.run.hp = 0;
    else save.run.hp = Math.min(b.player.hp, JC.derived(save).maxHp);
  };

  /* ============================================================ 给 UI / 测试的状态文本 */
  Battle.status = function (b) {
    var mech = b.mech, lines = [];
    if (b.weather) lines.push('天象·' + b.weather.name + '（' + b.weather.desc + '）');
    if (b.islandId === 'yongzhou') lines.push(mech.lit ? '灯亮着' : '灯灭了（伤害减半 · 可点灯）');
    if (b.islandId === 'huiyin') {
      var beat = ((b.round - 1) % 8) + 1;
      lines.push('拍子：第 ' + beat + ' / 8 拍' + (beat === 8 ? ' —— 破拍！攻击牌 +50% 并打断' : ''));
    }
    if (b.islandId === 'daoxuan') lines.push(mech.mirror ? '镜像亮着（伤害 -30%）' : '镜像碎了');
    if (b.islandId === 'zhiyue' && mech.demand) lines.push('追光要你：' + (mech.demand === 'attack' ? '攻击牌' : '守势牌（技能/能力）'));
    if (b.islandId === 'tingfeng') lines.push('压舱锚：' + ((mech.anchors && mech.anchors.length) ? mech.anchors.map(function (x) { return x + 'HP'; }).join(' / ') : '已全拆'));
    if (b.islandId === 'yiwang') lines.push((mech.stolen && mech.stolen.length) ? ('被收走：' + mech.stolenName) : '名字都在');
    if (b.islandId === 'jingxin' && b.trueBattle) {
      lines.push(['赶你走', '失名', '撑锚'][mech.guardianPhase - 1] || '');
      if (b.helpers.length) lines.push('撑锚：' + b.helpers.map(function (h) { return h.name; }).join('、'));
    }
    // 固定装配状态
    var rs = b.rigState;
    if (b.rigId === 'undecided') {
      var qName = rs.slotQuality === 1 ? '粗胚' : rs.slotQuality === 2 ? '精良' : '稀有';
      lines.push('改写值 ' + rs.rewrite + '｜规则槽 ' + rs.ruleUnlocked + '/3 · 数值槽 ' + rs.valueUnlocked + '/3 · 槽位品质 ' + qName + (rs.slotQuality > 1 ? '（模组 ×' + JC.moduleMul(rs.slotQuality).toFixed(2) + '）' : ''));
    } else if (b.rigId === 'echo') {
      lines.push('余响·命中 ' + rs.hitCount + '/3（上次 ' + Math.round(rs.lastHit) + '）');
      lines.push('余响·受击 ' + rs.hurtCount + '/3（上次 ' + Math.round(rs.lastHurt) + '）');
      lines.push('触发槽 ' + rs.triggerUnlocked + '/3' + (rs.buffStacks ? ' · 增益 ×' + rs.buffStacks : '') + (rs.echoBonus ? ' · 共鸣 +' + rs.echoBonus + '%' : ''));
    } else if (b.rigId === 'glutton') {
      var e = rs.elite;
      lines.push(e && e.alive ? ('精英·潮兽 ' + Math.max(0, e.hp) + '/' + e.maxHp + ' · 攻 ' + e.atk) : '精英已被吞噬');
      var used = 0; (b.save.run.equip.bag || []).forEach(function (u, i) { if (u && i < rs.capacity) used++; });
      lines.push('腹袋 ' + used + '/' + rs.capacity);
    }
    if (b.scripted) lines.push('打不赢的。他只是在送你回去。');
    return lines;
  };

  // 调试 / 兼容：列出全部可选动作
  Battle.actions = function (b) {
    var acts = [];
    (b.hand || []).forEach(function (c) {
      var chk = Battle.cardPlayable(b, c);
      acts.push({ id: 'card:' + c.uid, uid: c.uid, label: c.def.name, type: c.def.type, cat: c.def.type === 'attack' ? 'attack' : 'guard', cost: c.def.cost, desc: c.def.desc, disabled: !chk.ok || b.status !== 'active' });
    });
    (b.tokens || []).forEach(function (t) {
      acts.push({ id: 'token:' + t.id, type: 'token', cat: 'guard', label: t.name, cost: t.cost || 0, desc: t.desc, disabled: b.status !== 'active' || b.energy < (t.cost || 0) || (t.id === 'wager' && (b.player.wagerUsed || b.player.coins < BCFG.wagerCoins)) });
    });
    if (b.trueBattle && b.mech.guardianPhase === 3) acts.push({ id: 'pull', type: 'special', cat: 'guard', label: '起钉', desc: '握住总钉，再松开（长按后松开）', disabled: false });
    acts.push({ id: 'endturn', type: 'endturn', label: '结束回合', desc: '结束本回合，潮像行动。', disabled: b.status !== 'active' });
    return acts;
  };

})(typeof window !== 'undefined' ? window : globalThis);
