/* 《镜潮·回潮录》界面层 v3（纯 DOM）
 * 生活界面改为 5 个底部页签：镜海 / 角色 / 行装 / 人物 / 设置
 * 每座镜岛是一张可探索的地图页：潮位倒计时 + 委托板 / 集市 / 赌坊 / 地洞 / 打探 / 对话 / 迎战
 */
(function () {
  'use strict';
  var D = window.GameData, C = D.config, T = D.texts, JC = window.JC;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function viewRoot() { return document.getElementById('view'); }
  function overlayRoot() { return document.getElementById('overlay'); }
  function bgRoot() { return document.getElementById('bg'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function setBg(cls) { var el = bgRoot(); el.className = ''; el.classList.add(cls); }
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }
  function save() { JC.saveGame(App.save); }
  function rigOf(id) { return C.rigs.filter(function (r) { return r.id === id; })[0] || C.rigs[0]; }
  function stageName(st) { return C.stageNames[st] || st; }
  function originOf(run) { return D.originMap[run.originId] || D.origins[0]; }
  function hubIsland() { return D.islandMap[App.hubIslandId] || D.islands[0]; }

  var App = window.App = {
    save: null, route: 'title', tab: 'sea', charTab: 'attr',
    create: null, equipSel: null, battle: null, battleIsland: null, battleKind: 'boss',
    busy: false, selCard: null, fxFast: false, dealPending: false,
    nail: null, lastReinc: null, feed: [], pendingEnding: null, codexTab: 'endings',
    shake: false, hubIslandId: null, mobCtx: null, trueSummary: null,
    placeLocId: null, sceneReturn: null, hubMapOpen: false
  };

  function deltaChips(deltas) {
    if (!deltas || !deltas.length) return '';
    return '<div class="delta-chips">' + deltas.map(function (d) {
      var cls = '', text = '';
      if (d.type === 'attr') { text = d.label + ' ' + (d.val > 0 ? '+' : '') + d.val; }
      else if (d.type === 'coin') { text = '镜贝 ' + (d.val > 0 ? '+' : '') + d.val; cls = d.val < 0 ? 'minus' : ''; }
      else if (d.type === 'aff') { text = d.label + ' ' + (d.val > 0 ? '+' : '') + d.val; cls = d.val < 0 ? 'minus' : 'aff'; }
      else if (d.type === 'mem') { text = '潮记 · ' + d.text; cls = 'mem'; }
      else if (d.type === 'gift') { text = '信物 · ' + d.text; cls = 'gift'; }
      else { text = d.label || ''; }
      return '<span class="delta ' + cls + '">' + esc(text) + '</span>';
    }).join('') + '</div>';
  }
  function notesHtml(notes) {
    if (!notes || !notes.length) return '';
    return notes.map(function (n) { return '<div class="result-extra">◆ ' + esc(n) + '</div>'; }).join('');
  }
  function pushFeed(item) { App.feed.push(item); if (App.feed.length > 14) App.feed.shift(); }

  /* ---------------- 路由 ---------------- */
  function go(route) {
    App.route = route;
    closeOverlay();
    var v = viewRoot(); v.innerHTML = '';
    if (route === 'title') renderTitle();
    else if (route === 'create') renderCreate();
    else if (route === 'life') renderLife();
    else if (route === 'hub') renderHub();
    else if (route === 'place') renderPlace();
    else if (route === 'battle') { App.busy = false; App.selCard = null; App.dealPending = true; renderBattle(); }
    else if (route === 'nail') renderNail();
    else if (route === 'reinc') renderReinc();
    else if (route === 'ending') renderLifeEnding();
    else if (route === 'trueEnding') renderTrueEnding();
    else renderTitle();
  }
  App.go = go;
  function goTab(tab) { App.tab = tab; App.route = 'life'; renderLife(); }
  function goHub(island) { App.hubIslandId = island.id; App.placeLocId = null; App.hubMapOpen = false; App.route = 'hub'; closeOverlay(); viewRoot().innerHTML = ''; renderHub(); window.scrollTo(0, 0); }

  function closeOverlay() { var o = overlayRoot(); o.classList.remove('active'); o.innerHTML = ''; }
  function openOverlay(inner, center) {
    var o = overlayRoot();
    o.classList.add('active');
    o.innerHTML = '<div class="overlay ' + (center ? 'center' : '') + '"><div class="mask" data-ovclose="1"></div>' + inner + '</div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.getAttribute) {
      if (t.getAttribute('data-ovclose') === '1') closeOverlay();
      if (t.getAttribute('data-ovx') === '1') closeOverlay();
    }
  });
  function sheetHead(title, extra) {
    return '<div class="sheet-head"><div class="sheet-title">' + title + (extra ? '<small>' + extra + '</small>' : '') + '</div><button class="sheet-x" data-ovx="1">×</button></div>';
  }

  /* ---------------- 标题 ---------------- */
  function renderTitle() {
    setBg('bg-title');
    var s = App.save, meta = s && s.meta, hasRun = s && s.run;
    var hasSave = meta && (meta.loops > 0 || hasRun || meta.trueEnded);
    var loopNo = meta ? meta.loops + 1 : 1;
    var metaLine = '';
    if (hasSave) metaLine = '<div class="title-meta">已回潮 <b>' + meta.loops + '</b> 次 · 模组 <b>' + meta.modules.length + '</b> 枚 · 真相 <b>' + JC.truthCount(meta) + '</b>/6 · 真结局 ' + (meta.trueEnded ? '<b>已达成</b>' : '未达成') + '</div>';
    var badges = '';
    if (meta) {
      badges = '<div class="title-badges">' +
        (meta.trueEnded ? '<span class="badge on">不再重来</span>' : '') +
        (meta.loops >= 6 ? '<span class="badge on">守则第 0 条</span>' : '') +
        (meta.loops >= 1 ? '<span class="badge on">七条出身线</span>' : '') +
        '<span class="badge">七座镜岛</span><span class="badge">回潮轮回</span></div>';
    }
    var primary;
    if (hasRun) primary = '<button class="btn primary block" id="btn-continue"><span>继续 · 第 ' + loopNo + ' 世</span><span class="sub-txt">' + stageName(s.run.stage) + ' · ' + JC.age(s.run) + ' 岁</span></button>';
    else primary = '<button class="btn primary block" id="btn-enter"><span>' + (hasSave ? '入世 · 第 ' + loopNo + ' 世' : '入世 · 开始第一世') + '</span></button>';
    viewRoot().innerHTML =
      '<div class="screen screen-title">' +
        '<div class="title-top">' +
          '<div class="title-kicker">MIRROR TIDE · 回 潮 录</div>' +
          '<h1 class="logo">镜潮</h1>' +
          '<div class="logo-sub">回潮录</div>' +
          '<div class="title-tag">「' + esc(T.titleTagline) + '」</div>' + badges +
        '</div>' +
        '<div class="title-bottom">' + metaLine + primary +
          '<div class="btn-row"><button class="btn ghost sm" id="btn-codex">轮回记录</button><button class="btn ghost sm" id="btn-codex2">图鉴 · 守则</button></div>' +
          (hasSave ? '<button class="btn ghost sm" id="btn-reset" style="border:none;background:none;color:var(--muted);min-height:34px;">重置存档，从头再来</button>' : '') +
          '<div class="title-foot">v' + C.version + ' · ' + esc(T.titleFoot) + '</div>' +
        '</div>' +
      '</div>';
    var b1 = $('#btn-enter'); if (b1) b1.onclick = function () { openCreate(); };
    var b2 = $('#btn-continue'); if (b2) b2.onclick = function () { App.feed = []; App.tab = 'sea'; go('life'); };
    $('#btn-codex').onclick = function () { openCodex('endings'); };
    $('#btn-codex2').onclick = function () { openCodex('truths'); };
    var br = $('#btn-reset'); if (br) br.onclick = confirmReset;
  }
  function confirmReset() {
    openOverlay('<div class="sheet dialog">' + sheetHead('重置存档') +
      '<p class="ev-text" style="margin-bottom:14px;">回潮记录、模组、守则、结局都会消失——像没下过水一样。确定吗？</p>' +
      '<div class="btn-row"><button class="btn ghost" data-ovx="1">再想想</button><button class="btn primary" id="btn-reset-yes">重置</button></div></div>', true);
    $('#btn-reset-yes').onclick = function () { App.save = JC.resetSave(); save(); App.feed = []; closeOverlay(); go('title'); toast('潮退了。什么都没有发生过。'); };
  }

  /* ---------------- 创世 ---------------- */
  /* ---------- v8：难度（简易/困难/高难/死斗/绝本） ---------- */
  function diffList() { return D.difficulties || []; }
  function diffById(id) { return JC.difficultyById(id) || JC.difficultyById('hard') || { id: 'hard', name: '困难', glyph: '难', stars: 2, sub: '', desc: '', enemyHp: 1, enemyAtk: 1, talentChoices: 3, fateChoices: 2, startFrag: 0, fragLuck: 0, fragRateMul: 1, bossQuality: 0, oppChance: 0, oppTier: 1, oppMul: 1 }; }
  function diffStars(n) { var out = ''; for (var i = 1; i <= 5; i++) out += i <= n ? '●' : '○'; return out; }

  function openCreate() {
    var s = App.save, meta = s.meta;
    var mode = JC.originMode(s);
    var origins = JC.unlockedOrigins(s);
    var inherited = meta.keptTalent || null;
    // v6 出生：第一世固定本岛；第二世起随机投生（每次入世滚一次）；拿到破镜重圆后六岛自选
    var startOrigin = mode === 'home' ? 'home' : (mode === 'random' ? JC.rollBirthOrigin(s) : origins[0].id);
    var diff = diffById(meta.lastDifficulty || 'hard');
    App.create = {
      originId: startOrigin, originMode: mode, difficulty: diff.id, rigId: 'undecided', talentId: null,
      talents: JC.rollTalents(inherited, diff.talentChoices),
      fateIds: JC.rollFates(diff.fateChoices), startStage: 'child'
    };
    App._createScroll = 0;
    go('create');
  }

  var STAGE_START_LABEL = { child: '幼年（6 岁，可多过几幕日常）', teen: '少年（12 岁，跳过幼年两幕）', adult: '成年（18 岁，直接启程，少拿几段成长）' };

  function renderCreate() {
    setBg('bg-dark');
    var s = App.save, meta = s.meta, cr = App.create;
    var origins = JC.unlockedOrigins(s);
    var inherited = meta.keptTalent || null;
    var inhT = inherited ? JC.talentById(inherited) : null;
    var loopNo = meta.loops + 1;
    var mode = cr.originMode || JC.originMode(s);
    var origin = D.originMap[cr.originId] || origins[0];
    var diff = diffById(cr.difficulty || meta.lastDifficulty || 'hard');
    var diffCards = diffList().map(function (d) {
      var on = diff.id === d.id;
      return '<button class="diff-card ' + (on ? 'on' : '') + ' ' + d.id + '" data-diff="' + d.id + '">' +
        '<div class="diff-top"><span class="diff-seal">' + esc(d.glyph) + '</span><b>' + esc(d.name) + '</b><i>' + diffStars(d.stars) + '</i></div>' +
        '<small>' + esc(d.sub || '') + '</small></button>';
    }).join('');
    var diffDetail = '<div class="diff-detail">' +
      '<div class="dd-row"><span>潮像 / 野怪</span><b>气血 ×' + diff.enemyHp + ' · 力道 ×' + diff.enemyAtk + '</b></div>' +
      '<div class="dd-row"><span>天赋 / 命签</span><b>天赋 ' + diff.talentChoices + ' 选 1 · 命签 ' + diff.fateChoices + ' 张全带</b></div>' +
      '<div class="dd-row"><span>模组获取</span><b>开局碎片 +' + diff.startFrag + ' · 升品 ×' + diff.fragLuck + ' · 掉率 ×' + diff.fragRateMul + ' · 潮像模组品质 +' + diff.bossQuality + '</b></div>' +
      '<div class="dd-row"><span>机遇</span><b>每次时间流逝 ' + Math.round(diff.oppChance * 100) + '% 触发 · 最高 ' + diff.oppTier + ' 档 · 奖励 ×' + diff.oppMul + '</b></div>' +
      '<p>' + esc(diff.desc) + '</p></div>';

    var originCards = origins.map(function (o) {
      var on = cr.originId === o.id;
      var dim = (mode === 'random' && !on);
      var mods = Object.keys(o.attrs).slice(0, 3).map(function (k) { return C.attrNames[k] + ' ' + o.attrs[k]; }).join(' · ');
      return '<div class="origin-card ' + (on ? 'on' : '') + (dim ? ' dim' : '') + '" data-origin="' + o.id + '">' +
        '<div class="seal">' + esc(o.glyph) + '</div>' +
        '<div class="nm">' + esc(o.name) + (dim ? ' <small style="opacity:.5;">？</small>' : '') + '</div>' +
        '<div class="tl">' + (dim ? '这一世没落在这里' : esc(o.tagline)) + '</div>' +
        '<div class="mini-attrs">' + esc(mods) + '</div>' +
      '</div>';
    }).join('');

    var rigCards = C.rigs.map(function (r) {
      var on = cr.rigId === r.id;
      var deck = D.decks[r.id] || { name: '牌组', cards: [], key: [], style: '' };
      return '<div class="rig-card ' + (on ? 'on' : '') + '" data-rig="' + r.id + '">' +
        '<div class="glyph-seal">' + esc(r.glyph) + '</div>' +
        '<div style="flex:1;min-width:0;">' +
          '<h4>' + esc(r.name) + '<small>' + esc(r.sub) + '</small></h4>' +
          '<p>' + esc(r.desc) + '</p>' +
          '<div class="skills-mini"><span class="chip-mini deck-chip">牌组「' + esc(deck.name) + '」' + deck.cards.length + ' 张</span>' + (deck.key || []).map(function (k) { return '<span class="chip-mini">' + esc(k) + '</span>'; }).join('') + '</div>' +
          '<p style="margin-top:6px;color:rgba(47,111,228,.9);font-size:11.5px;line-height:1.65;">' + esc(deck.style || '') + '</p>' +
          '<p style="margin-top:2px;color:var(--muted);font-size:11px;line-height:1.6;">' + esc(r.passive) + '</p>' +
          '<button class="btn ghost xs" style="margin-top:7px;" data-viewdeck="' + r.id + '">查看牌组（20 张）</button>' +
        '</div>' +
      '</div>';
    }).join('');

    var talentCards = cr.talents.map(function (t) {
      var on = cr.talentId === t.id;
      return '<div class="talent-card ' + (on ? 'on' : '') + '" data-talent="' + t.id + '">' +
        '<div class="seal sm">' + esc(t.name.charAt(0)) + '</div>' +
        '<div style="flex:1;"><b>' + esc(t.name) + '</b><small>' + esc(t.desc) + '</small></div></div>';
    }).join('');

    var fateCards = (cr.fateIds || []).map(function (fid) {
      var f = JC.fateById(fid); if (!f) return '';
      return '<div class="fate-card"><div class="seal sm">签</div><div><b>' + esc(f.name) + '</b><small>' + esc(f.desc) + '</small></div></div>';
    }).join('');

    var stagePicker = '';
    if (origin.startStage === 'child' && meta.loops >= 1) {
      stagePicker = '<div class="sec-label">这一世从哪儿开始 <small>跳过会少拿成长，但更快入世</small></div><div class="stage-picker">' +
        C.stages.slice(0, 3).map(function (st) {
          return '<button class="pill-btn ' + (cr.startStage === st ? 'on' : '') + '" data-startstage="' + st + '">' + esc(STAGE_START_LABEL[st]) + '</button>';
        }).join('') + '</div>';
    } else if (origin.startStage === 'teen') {
      stagePicker = '<div class="hint" style="margin-top:10px;">本地出身：这一世从<b>少年（12 岁）</b>开始——你已经在岛上长大，认得这里的每条巷子。</div>';
    }

    viewRoot().innerHTML =
      '<div class="screen screen-create">' +
        '<div class="create-head">' +
          '<div><h2>' + esc(T.createTitle) + '</h2><div class="sub" style="margin-top:4px;">第 ' + loopNo + ' 世 · 先选怎么活，再抽两张命签</div></div>' +
          '<div class="loop-tag">' + (meta.loops > 0 ? '已回潮 ' + meta.loops + ' 次' : '第一世') + '<small>' + (meta.trueEnded ? '真结局已达成' : '') + '</small></div>' +
        '</div>' +
        '<div class="create-scroll">' +
          '<div class="sec-label">出身 <small>' + (mode === 'home' ? '第一世 · 固定本岛' : mode === 'random' ? '随机投生 · 得「破镜重圆」后可自选六岛' : '破镜重圆在手 · 六岛自选出生') + '</small></div>' +
          '<div class="origin-grid">' + originCards + '</div>' +
          '<div class="origin-note" id="origin-note"></div>' +
          stagePicker +
          '<div class="sec-label">难度 · 五选一 <small>越往后越难；机遇 / 模组 / 天赋也越多</small></div>' +
          '<div class="diff-grid">' + diffCards + '</div>' + diffDetail +
          '<div class="sec-label">命签 <small>本世抽 ' + diff.fateChoices + ' 张全带（难度越高抽得越多）</small></div>' +
          '<div class="fate-list">' + fateCards + '</div>' +
          '<div class="sec-label">固定装配 · 三选一<small>选装配 = 选一副 20 张牌组</small></div>' +
          '<div class="rig-list">' + rigCards + '</div>' +
          '<div class="sec-label">天赋 <small>摇 ' + diff.talentChoices + ' 个选一个带进这一世</small></div>' +
          (inhT ? '<div class="talent-inherit"><div class="seal sm">继</div><div><b>继承 · ' + esc(inhT.name) + '</b><small>' + esc(inhT.desc) + '（上世锁定，自动生效；与今世所选相同时不重复叠加）</small></div></div>' : '') +
          '<div class="talent-list">' + talentCards + '</div>' +
          '<div class="talent-reroll"><button class="btn ghost xs" id="btn-reroll">重 摇</button></div>' +
          '<div class="hint">提示：选装配就是选一副 20 张的牌组——三副牌组打法各不相同；战斗中每回合 3 点潮力、抽 2 张牌（首回合 5 张），手牌上限 6 张 + 每枚已装配模组 +1（最多 9 张）。模组与潮记跨世保留。</div>' +
        '</div>' +
        '<div class="create-foot">' +
          '<button class="btn ghost" id="btn-back-title" style="flex:0 0 92px;">返回</button>' +
          '<button class="btn primary" id="btn-start" style="flex:1;">入 世</button>' +
        '</div>' +
      '</div>';

    var scEl = viewRoot().querySelector('.create-scroll');
    if (scEl) { scEl.scrollTop = App._createScroll || 0; scEl.addEventListener('scroll', function () { App._createScroll = scEl.scrollTop; }); }
    var modeNote = '';
    if (mode === 'home') modeNote = '第一世 · 固定生在本岛（钉镜班）。';
    else if (mode === 'random') modeNote = '随机投生 · 这一世你落在「' + origin.name + '」。击败出生岛的潮像（本岛章节最终 Boss），可得关键道具「破镜重圆」——此后入世可自选六岛之一出生。';
    else modeNote = '破镜重圆在手 · 入世可自选六岛之一出生；你选的这座岛，就是这一世岛链的第一站。';
    $('#origin-note').innerHTML = '<b class="gold">' + esc(modeNote) + '</b><br>' + esc(origin.intro) + '<br><span class="gold">' + esc(origin.perk) + '</span>';
    document.querySelectorAll('[data-origin]').forEach(function (el) {
      el.onclick = function () {
        var oid = el.getAttribute('data-origin');
        if (mode === 'home') { toast('第一世固定生在本岛。'); return; }
        if (mode === 'random') { toast('这一世是随机投生——出生地由潮决定，不能挑。'); return; }
        cr.originId = oid;
        renderCreate();
      };
    });
    document.querySelectorAll('[data-rig]').forEach(function (el) {
      el.onclick = function (e) {
        var vd = e.target && e.target.closest ? e.target.closest('[data-viewdeck]') : null;
        if (vd) { deckOverlay(el.getAttribute('data-rig')); return; }
        cr.rigId = el.getAttribute('data-rig'); renderCreate();
      };
    });
    document.querySelectorAll('[data-diff]').forEach(function (el) {
      el.onclick = function () {
        var id = el.getAttribute('data-diff');
        if (cr.difficulty === id) return;
        var d = diffById(id);
        cr.difficulty = id;
        // 难度改变会改变可摇天赋 / 命签数量：重摇并清空已选天赋
        cr.talents = JC.rollTalents(inherited, d.talentChoices);
        cr.talentId = null;
        cr.fateIds = JC.rollFates(d.fateChoices);
        renderCreate();
      };
    });
    document.querySelectorAll('[data-talent]').forEach(function (el) {
      el.onclick = function () { cr.talentId = el.getAttribute('data-talent'); renderCreate(); };
    });
    document.querySelectorAll('[data-startstage]').forEach(function (el) {
      el.onclick = function () { cr.startStage = el.getAttribute('data-startstage'); renderCreate(); };
    });
    $('#btn-reroll').onclick = function () { cr.talents = JC.rollTalents(inherited, diffById(cr.difficulty).talentChoices); cr.talentId = null; renderCreate(); };
    $('#btn-back-title').onclick = function () { go('title'); };
    $('#btn-start').onclick = function () {
      if (!cr.talentId) { toast('先选一个天赋。'); return; }
      var originNow = D.originMap[cr.originId];
      var st = originNow.startStage === 'child' ? cr.startStage : originNow.startStage;
      var diffNow = diffById(cr.difficulty);
      JC.startLife(s, { originId: cr.originId, rigId: cr.rigId, talentId: cr.talentId, fateIds: cr.fateIds, startStage: st, difficulty: cr.difficulty });
      meta.lastDifficulty = cr.difficulty;
      App.feed = [];
      App.tab = 'sea';
      pushFeed({ kicker: '第 ' + s.run.loopNo + ' 世 · 难度「' + diffNow.name + '」', text: diffNow.desc });
      pushFeed({ kicker: '第 ' + s.run.loopNo + ' 世 · 出身', text: originNow.intro });
      var fates = (s.run.fates || []).map(function (fid) { var f = JC.fateById(fid); return f ? f.name + '：' + f.desc : ''; }).filter(Boolean);
      if (fates.length) pushFeed({ kicker: '命签', text: fates.join('\n') });
      if (s.run.flags.fateNote) pushFeed({ kicker: '命签', text: s.run.flags.fateNote });
      var ostory = (D.originStory || {})[originNow.id];
      if (s.run.loopNo >= 2 && ostory && ostory.stages && ostory.stages[s.run.stage]) pushFeed({ kicker: '第 ' + s.run.loopNo + ' 世 · ' + stageName(s.run.stage), text: ostory.stages[s.run.stage] });
      save();
      go('life');
      if (s.run.loopNo === 1) showOpening();
      else showOriginOpening(originNow, ostory);
    };
  }

  function showOpening() {
    var lines = T.opening.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
    openOverlay('<div class="sheet dialog"><div class="ev-kicker">序章 · 本岛</div><div class="ev-text fade-seq" style="margin-bottom:16px;">' + lines + '</div><button class="btn primary block" id="btn-opening-ok">上 船</button></div>', true);
    $('#btn-opening-ok').onclick = closeOverlay;
  }

  // v6：第二世起，各岛出身有自己的入世序章
  function showOriginOpening(origin, story) {
    var run = App.save.run;
    story = story || { opening: [origin.intro], stages: {} };
    var lines = (story.opening || [origin.intro]).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
    var stLine = (story.stages && story.stages[run.stage]) || '';
    openOverlay('<div class="sheet dialog"><div class="ev-kicker">第 ' + run.loopNo + ' 世 · 入世 · ' + esc(origin.name) + '</div>' +
      '<div class="ev-text fade-seq" style="margin-bottom:12px;">' + lines + '</div>' +
      (stLine ? '<div class="hint" style="margin-bottom:12px;">' + esc(stLine) + '</div>' : '') +
      '<div class="hint" style="margin-bottom:10px;">' + esc(origin.perk) + '</div>' +
      '<button class="btn primary block" id="btn-origin-ok">睁 眼</button></div>', true);
    $('#btn-origin-ok').onclick = function () { closeOverlay(); renderLife(); };
  }

  /* ================= 生活主界面：底部 5 页签 ================= */
  var STAGE_FLAVOR = {
    child: '你还小。本岛的太阳每天从镜塔后面升起来，日子长得很。',
    teen: '你长高了。岛上的人开始把你当半个大人使唤——有人在等你出头。',
    adult: '成年了。六座镜岛都在海上，潮位一阵一阵地涨。',
    elder: '你老了。剩下的日子，够把这一世想明白吗？'
  };

  function dockHtml() {
    var tabs = [['sea', '海', '镜海'], ['char', '人', '角色'], ['bag', '匣', '行装'], ['people', '缘', '人物'], ['settings', '设', '设置']];
    return '<nav class="dock">' + tabs.map(function (t) {
      var dot = '';
      if (t[0] === 'people' && App.save.run && D.companions.some(function (c) { return JC.canBond(App.save, c.id); })) dot = '<span class="dot"></span>';
      if (t[0] === 'char' && App.save.run && (JC.clueCount(App.save.meta) < 6 && Object.keys(App.save.run.hubs || {}).length)) dot = '<span class="dot"></span>';
      return '<button class="dock-btn ' + (App.tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '"><i>' + t[1] + '</i><span>' + t[2] + dot + '</span></button>';
    }).join('') + '</nav>';
  }

  function renderLife() {
    var s = App.save, run = s && s.run;
    if (!run) { go('title'); return; }
    if (!App.tab) App.tab = 'sea';
    setBg(App.tab === 'sea' ? 'bg-map' : 'bg-dark');
    var origin = originOf(run);
    viewRoot().innerHTML =
      '<div class="screen screen-life">' +
        '<div class="life-top">' +
          '<div class="l">第 ' + run.loopNo + ' 世 · ' + stageName(run.stage) + ' <small>' + JC.age(run) + ' 岁 · ' + esc(origin.name) + ' · Lv.' + (run.level || 1) + ' · ' + esc(rigOf(run.rigId).name) + '</small></div>' +
          '<div class="r"><span class="coin-pill"><i>◈</i>' + run.coins + '</span><button class="icon-btn" id="btn-menu" aria-label="设置">≡</button></div>' +
        '</div>' +
        '<div class="tab-body" id="tab-body"></div>' +
        dockHtml() +
      '</div>';
    var body = $('#tab-body');
    if (App.tab === 'sea') renderSea(body);
    else if (App.tab === 'char') renderChar(body);
    else if (App.tab === 'bag') renderBagTab(body);
    else if (App.tab === 'people') renderPeopleTab(body);
    else renderSettingsTab(body);
    viewRoot().querySelectorAll('[data-tab]').forEach(function (b) {
      b.onclick = function () { goTab(b.getAttribute('data-tab')); };
    });
    var bm = $('#btn-menu'); if (bm) bm.onclick = function () { goTab('settings'); };
  }

  /* ---------- 页签：镜海（主界面） ---------- */
  function renderSea(body) {
    var s = App.save, run = s.run, meta = s.meta;
    var origin = originOf(run);
    var der = JC.derived(s);
    var loopNo = run.loopNo;
    var nextExp = JC.expNeed(run.level || 1);
    var chain = JC.islandChain(s);
    var clearedCount = JC.clearedCount(s);

    var keyTags = '';
    if (run.keyItems && run.keyItems.length) keyTags += run.keyItems.map(function (id) { var k = D.gateKeys && D.gateKeys[id]; return k ? '<span class="tag gold-tag">钥 · ' + esc(k.name) + '</span>' : ''; }).join('');
    if (JC.mirrorFixOwned(s)) keyTags += '<span class="tag gold-tag">破镜重圆</span>';

    var hero =
      '<div class="hero-card">' +
        '<div class="hero-row">' +
          '<button class="hero-avatar-btn" id="hero-card-btn" aria-label="我的人物卡">' + avatarHtml('me', 'smile', 'xl') + '</button>' +
          '<div class="hero-info"><b>' + esc(origin.name) + ' <span class="hero-mini">· ' + esc(origin.glyph) + '</span></b><small>第 ' + loopNo + ' 世 · ' + stageName(run.stage) + ' · ' + JC.age(run) + ' 岁 · Lv.' + (run.level || 1) + '</small>' +
            '<div class="bar exp"><i style="width:' + Math.min(100, (run.exp / nextExp * 100)) + '%"></i></div>' +
            '<div class="hint" style="margin-top:3px;">经验 ' + run.exp + ' / ' + nextExp + ' · 生命 ' + run.hp + ' / ' + der.maxHp + ' · 镜贝 ' + run.coins + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="tag-row"><span class="tag diff-tag">难度 · ' + esc(JC.difficulty(s).name) + '</span>' + (run.fates || []).map(function (fid) { var f = JC.fateById(fid); return f ? '<span class="tag">命签 · ' + esc(f.name) + '</span>' : ''; }).join('') + '</div>' +
        (keyTags ? '<div class="tag-row" style="margin-top:6px;">' + keyTags + '</div>' : '') +
      '</div>';

    // v6：只显示「已显形」的岛；未解锁的显形岛写明缺哪把过路钥，未显形的不显示
    var revealed = JC.revealedIslands(s);
    var six = revealed.map(function (id, idx) {
      var isl = D.islandMap[id];
      var cleared = run.islandsCleared.indexOf(id) >= 0;
      var unlocked = idx <= clearedCount;
      var isCurrent = (idx === clearedCount);
      var h = run.hubs && run.hubs[id];
      var comp = JC.companionOf(isl);
      var clueGot = meta.clues && meta.clues[id];
      var prevId = idx > 0 ? chain[idx - 1] : null;
      var lockNote = '';
      if (!cleared && !unlocked) lockNote = '先击败' + (prevId ? D.islandMap[prevId].name : '上一座岛') + '的潮像，取得「' + JC.islandKeyName(prevId) + '」才能前往';
      var state = cleared ? '已钉 · 可重访' : (unlocked ? (h ? '探岛中 · 潮 ' + h.tide + '/' + h.max : '可登岛') : '已显形 · 未通水路');
      var tag = cleared ? ' <span class="tag">已钉</span>' : (isCurrent ? ' <span class="tag" style="border-color:var(--gold-b);color:var(--gold-b);">当前</span>' : ' <span class="tag" style="opacity:.55;">未通</span>');
      return '<div class="isl-row' + (cleared ? ' cleared' : '') + (unlocked ? '' : ' locked') + '" style="--accent:' + isl.accent + '" data-goisl="' + id + '"' + (unlocked ? '' : ' data-reason="' + esc(lockNote) + '"') + '>' +
        '<div class="seal" style="border-color:' + isl.accent + ';color:' + isl.accent + ';">' + esc(isl.glyph) + '</div>' +
        '<div class="isl-row-main"><b>' + esc(isl.name) + tag + '</b>' +
          '<small>' + esc(unlocked ? isl.themeLine : '位置已从雾里显形') + (unlocked && comp ? ' · ' + esc(comp.name) : '') + (clueGot ? ' · 线索✓' : '') +
          (lockNote ? '<br><span class="lock-note">' + esc(lockNote) + '</span>' : '') + '</small></div>' +
        '<div class="isl-row-side"><small>' + esc(state) + '</small>' + (unlocked ? '<span class="go-arrow">≥</span>' : '<span class="lock-ico">锁</span>') + '</div>' +
      '</div>';
    }).join('');

    var fogHtml = '';
    if (revealed.length < 6) {
      var gap = JC.revealGap(s);
      fogHtml = '<div class="isl-fog"><span class="fog-ico">雾</span><div><b>海雾里还藏着 ' + (6 - revealed.length) + ' 座岛</b>' +
        '<small>再攒 <b class="gold">' + gap + '</b> 点「线索 / 真相」，下一座岛的位置就会显形（线索 ' + JC.clueCount(meta) + '/6 · 真相 ' + JC.truthCount(meta) + '/6）。</small></div></div>';
    }

    // 隐藏关卡：镜桥（六岛皆钉 + 六线索）→ 镜心
    var sixDone = JC.allSixCleared(s);
    var bridgeUnlocked = JC.bridgeUnlocked(s);
    var bridgeCleared = JC.bridgeCleared(s);
    var bridgeCard = '';
    if (sixDone && !bridgeCleared) {
      if (bridgeUnlocked) {
        bridgeCard = '<div class="jxin-card open bridge" data-jq="1">' +
          '<div class="seal" style="border-color:#4b8ff0;color:#4b8ff0;">桥</div>' +
          '<div class="isl-row-main"><b>镜桥 · 隐藏关卡</b><small>' + esc(D.mirrorBridge.themeLine) + ' · 共 ' + D.mirrorBridge.waves.length + ' 波潮影</small></div>' +
          '<div class="isl-row-side"><small>可挑战</small><span class="go-arrow">≥</span></div></div>';
      } else {
        bridgeCard = '<div class="jxin-card locked"><div class="seal" style="opacity:.5;">桥</div>' +
          '<div class="isl-row-main"><b>镜海深处 · ？？？</b><small>六岛都钉完了，海面却只起雾。把六条线索凑齐（' + JC.clueCount(meta) + '/6），隐藏关卡「镜桥」的位置才会显形。</small></div>' +
          '<div class="isl-row-side"><small>锁着</small></div></div>';
      }
    }
    var jx = D.islandMap.jingxin;
    var jxCard;
    if (JC.canChallengeJingxin(s)) {
      jxCard = '<div class="jxin-card open" data-jxin="1">' +
        '<div class="seal" style="border-color:var(--gold);color:var(--gold-b);">' + esc(jx.glyph) + '</div>' +
        '<div class="isl-row-main"><b>镜心 · 第七岛</b><small>空无一人的「自己家」。那个老头坐在镜塔底下，像在等谁。</small></div>' +
        '<div class="isl-row-side"><small>可挑战</small><span class="go-arrow">≥</span></div></div>';
    } else {
      var gaps = JC.trueGaps(s);
      var lockTxt;
      if (!sixDone) lockTxt = '六座镜岛都钉完之后，也许能看见它。';
      else if (bridgeCleared) lockTxt = '镜心就在桥那头。';
      else lockTxt = '镜心藏在镜海尽头。还差：' + gaps.join('、');
      jxCard = '<div class="jxin-card locked">' +
        '<div class="seal" style="opacity:.5;">守</div>' +
        '<div class="isl-row-main"><b>镜心 · ？？？</b><small>' + esc(lockTxt) + '</small></div>' +
        '<div class="isl-row-side"><small>锁着</small></div></div>';
    }

    var feedHtml = App.feed.length ? App.feed.slice(-3).map(function (f) {
      return '<div class="feed-item' + (f.gift ? ' gift' : '') + '"><small>' + esc(f.kicker) + '</small>' + esc(f.text) + deltaChips(f.deltas) + notesHtml(f.notes) + '</div>';
    }).join('') : '<div class="feed-item"><small>' + stageName(run.stage) + ' · ' + JC.age(run) + ' 岁</small>' + esc(STAGE_FLAVOR[run.stage]) + '</div>';

    var canEnd = sixDone || run.stage === 'elder';
    body.innerHTML =
      hero +
      '<div class="sec-label">镜岛 · 第 ' + Math.min(6, clearedCount + 1) + ' / 6 站 <small>胜当前潮像得钥 · 方可前往下一座</small></div>' +
      '<div class="isl-list">' + six + '</div>' + fogHtml +
      bridgeCard + jxCard +
      '<div class="life-actions" style="padding:12px 0 2px;">' +
        '<button class="btn primary" id="btn-time"><span>让时间流逝</span><small>' + stageName(run.stage) + ' · ' + JC.age(run) + ' 岁 · 本幕余 ' + run.turnsLeft + ' 次 · 每次触发 ' + (C.eventsPerTurn || 2) + ' 件事</small></button>' +
        (canEnd ? '<button class="btn ghost" id="btn-endlife"><span>把这一世过完</span><small>' + (sixDone ? '六岛已钉，可结算这一世的活法结局' : '走到晚年了，结算这一世') + '</small></button>' : '') +
      '</div>' +
      '<div class="sec-label">近况</div>' +
      '<div class="scene-card"><div class="feed">' + feedHtml + '</div></div>';

    var hcb = $('#hero-card-btn'); if (hcb) hcb.onclick = function () { openCharacterCard('me'); };
    var jqEl0 = body.querySelector('[data-jq]');
    document.querySelectorAll('[data-goisl]').forEach(function (el) {
      el.onclick = function () {
        var id = el.getAttribute('data-goisl');
        var isl = D.islandMap[id];
        if (run.stage !== 'adult') { toast('成年之后才能出海走镜。现在先过日子。'); return; }
        if (!JC.islandUnlocked(s, id)) { toast(el.getAttribute('data-reason') || '这座岛还去不了。'); return; }
        goHub(isl);
      };
    });
    var jqEl = body.querySelector('[data-jq]');
    if (jqEl) jqEl.onclick = function () { confirmBridge(); };
    var jxEl = body.querySelector('[data-jxin]');
    if (jxEl) jxEl.onclick = function () { challengeJingxin(); };
    $('#btn-time').onclick = function () {
      // v7：每次时间流逝连续触发 eventsPerTurn（2）个事件，事件走完再推进时间
      var per = C.eventsPerTurn || 1, evs = [], i;
      for (i = 0; i < per; i++) { var ev0 = JC.drawEvent(s); if (ev0) evs.push(ev0); }
      if (!evs.length) { toast('海面很平。什么也没有发生。'); return; }
      var idx = 0;
      function finishTurn() {
        var t = JC.tick(s);
        if (t.extra && t.extra.length) toast(t.extra.join('，'));
        if (t.type === 'growth') { renderLife(); showGrowth(t.choices); }
        else if (t.type === 'lifeEnd') { save(); showLifeEnding(); }
        else { save(); renderLife(); }
      }
      function afterEvents() {
        // v8：事件走完后按难度掷一次「机遇」；中了就展示机遇卡，收下后再推进时间
        var opp = JC.rollOpportunity ? JC.rollOpportunity(s) : null;
        if (!opp) { finishTurn(); return; }
        showOpportunityCard(opp, finishTurn);
      }
      function nextEvent() {
        if (idx >= evs.length) { afterEvents(); return; }
        var ev = evs[idx], seq = idx + 1; idx++;
        showEventCard(ev, {
          kicker: stageName(run.stage) + ' · ' + JC.age(run) + ' 岁' + (evs.length > 1 ? ' · 事件 ' + seq + ' / ' + evs.length : ''),
          onContinue: nextEvent
        });
      }
      nextEvent();
    };
    var be = $('#btn-endlife');
    if (be) be.onclick = function () {
      openOverlay('<div class="sheet dialog">' + sheetHead('把这一世过完') +
        '<p class="ev-text">现在合上这一世，按你走过的路结算「活法结局」，然后入回潮。</p>' +
        '<div class="btn-row"><button class="btn ghost" data-ovx="1">再走走</button><button class="btn primary" id="btn-endlife-yes">过完这一世</button></div></div>', true);
      $('#btn-endlife-yes').onclick = function () { closeOverlay(); save(); showLifeEnding(); };
    };
  }

  /* ---------- 页签：角色 ---------- */
  function renderChar(body) {
    var s = App.save, run = s.run, meta = s.meta, der = JC.derived(s);
    var origin = originOf(run);
    var sub = App.charTab || 'attr';
    var tabs = [['attr', '属性'], ['clue', '线索'], ['bio', '传记']];
    var tabHtml = '<div class="modal-tabs" style="margin-bottom:10px;">' + tabs.map(function (t) {
      return '<button class="tab-btn ' + (sub === t[0] ? 'on' : '') + '" data-chartab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';
    var html = '';
    if (sub === 'attr') {
      var attrs = C.attrs.map(function (a) { return '<div class="attr-big"><b>' + run.attrs[a.key] + '</b><span>' + esc(a.name) + '</span><small>' + esc(a.desc) + '</small></div>'; }).join('');
      var fates = (run.fates || []).map(function (fid) { var f = JC.fateById(fid); return f ? '<div class="card"><h4>命签 · ' + esc(f.name) + '</h4><p>' + esc(f.desc) + '</p></div>' : ''; }).join('');
      var talents = [run.talentId, run.inheritedTalent].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (id) { var t = JC.talentById(id); return t ? '<div class="card"><h4>天赋 · ' + esc(t.name) + '</h4><p>' + esc(t.desc) + '</p></div>' : ''; }).join('');
      var rig = rigOf(run.rigId);
      html = tabHtml +
        '<div class="hero-card"><div class="hero-row"><button class="hero-avatar-btn" id="char-hero-btn" aria-label="我的人物卡">' + avatarHtml('me', 'smile', 'xl') + '</button>' +
          '<div class="hero-info"><b>' + esc(origin.name) + ' · Lv.' + (run.level || 1) + '</b>' +
          '<small>' + esc(origin.tagline) + ' · 难度「' + esc(JC.difficulty(s).name) + '」</small>' +
          '<div class="bar exp"><i style="width:' + Math.min(100, run.exp / JC.expNeed(run.level || 1) * 100) + '%"></i></div>' +
          '<div class="hint" style="margin-top:3px;">经验 ' + run.exp + ' / ' + JC.expNeed(run.level || 1) + ' · 生命 ' + run.hp + ' / ' + der.maxHp + ' · 镜贝 ' + run.coins + '</div></div></div>' +
          '<p class="hint" style="margin-top:8px;">' + esc(origin.intro) + '</p>' +
          '<div class="hint gold">' + esc(origin.perk) + '</div></div>' +
        '<div class="sec-label">属性 <small>委托大成功阈值：对应属性 ≥10</small></div>' +
        '<div class="attr-grid">' + attrs + '</div>' +
        '<div class="sec-label">固定装配</div>' +
        '<div class="card"><h4>' + esc(rig.name) + ' <span class="tag">' + esc(rig.sub) + '</span></h4><p>' + esc(rig.desc) + '</p><p class="hint" style="color:rgba(47,111,228,.9);">' + esc(rig.passive) + '</p></div>' +
        '<div class="sec-label">护符 <small>集市可买，行装可换</small></div>' +
        '<div class="hint" style="margin:0 0 4px;">' + (run.accSlots.map(function (id) { return id ? esc(D.accessories[id].name) : '空槽'; }).join(' / ')) + '</div>' +
        '<div class="sec-label">命签与天赋</div><div class="list">' + (fates || '') + (talents || '') + '</div>';
    } else if (sub === 'clue') {
      var clues = JC.SIX.map(function (isl) {
        var got = meta.clues && meta.clues[isl.id];
        var c = D.islandLife[isl.id].clue;
        return '<div class="card ' + (got ? '' : 'locked') + '"><h4>' + (got ? esc(c.name) : '？？？') + ' <span class="tag">' + esc(isl.name) + '</span></h4><p>' + (got ? esc(c.text) : '去' + esc(isl.name) + '「巡岛打探」或向岛上的人「打听」。') + '</p></div>';
      }).join('');
      var truthMap = {}; D.islands.forEach(function (i) { if (i.truth) truthMap[i.truth.id] = i; });
      var truths = ['t_yz', 't_hy', 't_dx', 't_zy', 't_tf', 't_yw'].map(function (id) {
        var isl = truthMap[id], got = !!meta.truths[id];
        return '<div class="card ' + (got ? '' : 'locked') + '"><h4>' + (got ? esc(isl.truth.name) : '？？？') + ' <span class="tag">' + esc(isl.name) + '</span></h4><p>' + (got ? esc(isl.truth.text) : '钉下这座岛的潮像，真相自会到手。') + '</p></div>';
      }).join('');
      var rules = C.reincarnation.rules.map(function (r, i) {
        var owned = meta.rules.indexOf(r.id) >= 0;
        var no = r.id === 'r7' ? '第 0 条' : '第 ' + (i + 1) + ' 条';
        return '<div class="rule-item ' + (owned ? '' : 'lock') + '"><span class="no">' + no + '</span><span>' + (owned ? esc(r.text) : '（还没读到的字）') + '</span></div>';
      }).join('');
      var intels = JC.SIX.map(function (isl) {
        var got = run.intel && run.intel[isl.id];
        return '<div class="card ' + (got ? '' : 'locked') + '"><h4>情报 · ' + esc(isl.name) + '</h4><p>' + (got ? esc(D.islandLife[isl.id].intel) : '在' + esc(isl.name) + '向人「打听」，或巡岛时留意潮像的动静。') + '</p></div>';
      }).join('');
      html = tabHtml +
        '<div class="hint" style="margin:0 0 8px;">真结局门槛：<b>六岛皆钉</b> + <b>六条线索</b> → 隐藏关卡「镜桥」（5 波）→ <b>镜心</b>（第一世也能达成）。当前还差：' + esc(JC.trueGaps(s).join('、') || '什么都不差了') + '</div>' +
        '<div class="sec-label">六岛线索 <small>' + JC.clueCount(meta) + ' / 6</small></div><div class="list">' + clues + '</div>' +
        '<div class="sec-label">六块真相 <small>' + JC.truthCount(meta) + ' / 6</small></div><div class="list">' + truths + '</div>' +
        '<div class="sec-label">守则留言 <small>' + meta.rules.length + ' / 7</small></div><div>' + rules + '</div>' +
        '<div class="sec-label">潮像情报</div><div class="list">' + intels + '</div>';
    } else {
      var items = App.feed.length ? App.feed.slice().reverse().map(function (f) {
        return '<div class="feed-item' + (f.gift ? ' gift' : '') + '" style="margin-bottom:9px;"><small>' + esc(f.kicker) + '</small>' + esc(f.text) + deltaChips(f.deltas) + notesHtml(f.notes) + '</div>';
      }).join('') : '<div class="empty-note">这一世的传记还空着。<br>让时间流逝，或者出海走镜。</div>';
      html = tabHtml +
        '<div class="keep-grid" style="margin-top:0;margin-bottom:10px;">' +
          '<div class="keep"><small>出身</small><b>' + esc(origin.name) + '</b></div>' +
          '<div class="keep"><small>固定装配</small><b>' + esc(rigOf(run.rigId).name) + '</b></div>' +
          '<div class="keep"><small>已钉镜岛</small><b>' + run.islandsCleared.length + ' / 6</b></div>' +
          '<div class="keep"><small>等级</small><b>Lv.' + (run.level || 1) + '</b></div>' +
          '<div class="keep"><small>潮记</small><b>' + run.mem.length + ' 条</b></div>' +
          '<div class="keep"><small>护符</small><b>' + run.accOwned.length + ' 件</b></div>' +
        '</div>' + items;
    }
    body.innerHTML = html;
    var chb = $('#char-hero-btn'); if (chb) chb.onclick = function () { openCharacterCard('me'); };
    body.querySelectorAll('[data-chartab]').forEach(function (b) {
      b.onclick = function () { App.charTab = b.getAttribute('data-chartab'); renderLife(); };
    });
  }

  /* ---------- 页签：行装 ---------- */
  function renderBagTab(body) {
    var s = App.save, run = s.run, meta = s.meta, der = JC.derived(s);
    var rig = rigOf(run.rigId);
    var deck = D.decks[run.rigId] || { name: '牌组', cards: [], guide: '', style: '' };
    var eqCount = 0;
    ['rule', 'value', 'trigger', 'bag'].forEach(function (k) { (run.equip[k] || []).forEach(function (u, i) { if (u && !(k === 'bag' && i >= JC.bagCapacity(s.meta))) eqCount++; }); });
    var eqBonus = Math.min(D.cardRules.maxHandBonus, eqCount);
    var deckLine = '<div class="hint" style="margin:6px 0 0;">牌组「' + esc(deck.name) + '」' + deck.cards.length + ' 张 · ' + esc(deck.style || '') + '</div>' +
      '<div class="hint" style="margin:2px 0 0;">' + esc(deck.guide || '') + '</div>' +
      '<div class="hint" style="margin:2px 0 0;">手牌上限 = ' + D.cardRules.baseHand + '（基础）+ ' + eqBonus + '（已装 ' + eqCount + ' 枚模组，每枚 +1，最多 +' + D.cardRules.maxHandBonus + '）= <b class="gold">' + (D.cardRules.baseHand + eqBonus) + '</b> 张；战斗内解锁新槽位或吞噬扩容后还能涨，最多 ' + (D.cardRules.baseHand + D.cardRules.maxHandBonus) + ' 张。</div>';
    var accSlots = run.accSlots.map(function (id, i) {
      var a = id ? D.accessories[id] : null;
      return '<div class="acc-slot"><small>护符槽 ' + (i + 1) + '</small><b>' + (a ? esc(a.name) : '空') + '</b><p>' + (a ? esc(a.desc) : '在六岛集市买护符后，可装两个槽。') + '</p>' +
        (a ? '<button class="btn ghost xs" data-unequipacc="' + esc(id) + '">卸下</button>' : '') + '</div>';
    }).join('');
    var owned = run.accOwned.filter(function (id) { return run.accSlots.indexOf(id) < 0; }).map(function (id) {
      var a = D.accessories[id];
      return '<button class="btn ghost xs" data-equipacc="' + id + '">装备 ' + esc(a.name) + '</button>';
    }).join('');
    var modsHtml = meta.modules.length ? meta.modules.slice().sort(function (a, b) {
      var au = a.source === 'boss' ? 0 : 1, bu = b.source === 'boss' ? 0 : 1;
      if (au !== bu) return au - bu;
      return b.quality - a.quality;
    }).map(function (m) {
      var base = JC.moduleBase(m), used = JC._usedUids(run)[m.uid];
      return '<div class="card' + (used ? ' equipped' : '') + '"><h4>' + esc(JC.moduleName(m)) +
        ' <span class="tag" style="border-color:rgba(75,95,214,.5);color:#3a48b8;">' + esc(D.modules.kindNames[base.kind]) + '</span>' +
        (m.source === 'boss' ? '<span class="tag">潮像</span>' : '<span class="tag">碎片</span>') +
        (used ? '<span class="tag" style="border-color:var(--gold);color:var(--gold-b);">已装备</span>' : '') + '</h4>' +
        '<p>' + esc(JC.moduleDesc(m)) + '</p></div>';
    }).join('') : '<div class="empty-note">还没有模组。</div>';
    var gifts = D.companions.filter(function (c) { return run.bonds[c.id] && run.bonds[c.id].gift; }).map(function (c) { return '<div class="card"><h4>信物 · ' + esc(c.gift.name) + '</h4><p>来自 ' + esc(c.name) + '。' + esc(c.gift.desc) + '</p></div>'; }).join('');

    body.innerHTML =
      '<div class="card"><h4>' + esc(rig.name) + ' <span class="tag">' + esc(rig.sub) + '</span></h4><p>' + esc(rig.desc) + '</p>' + deckLine +
        '<div style="margin-top:8px;"><button class="btn ghost xs" id="bag-deck">查看牌组（' + deck.cards.length + ' 张）</button></div></div>' +
      '<div class="sec-label">装配 <small>槽位/数量由装配决定 · Boss 前可随时改</small></div>' +
      '<div class="hint" style="margin:0 0 6px;">' + equippedSummary(s) + '</div>' +
      '<div class="btn-row"><button class="btn ghost sm" id="bag-equip">整理装配</button>' +
        (run.rigId === 'glutton' ? '<button class="btn ghost sm" id="bag-purify">提纯碎片</button>' : '') +
        '<button class="btn ghost sm" id="bag-sell">卖闲置碎片</button></div>' +
      '<div class="sec-label">护符 <small>最多 2 个槽</small></div>' +
      '<div class="acc-grid">' + accSlots + '</div>' + (owned ? '<div class="btn-row" style="margin-top:6px;flex-wrap:wrap;">' + owned + '</div>' : '') +
      '<div class="sec-label">模组仓 <small>' + moduleSummary(meta) + ' · 跨世保留</small></div>' +
      '<div class="list">' + modsHtml + '</div>' +
      (gifts ? '<div class="sec-label">信物</div><div class="list">' + gifts + '</div>' : '') +
      '<div class="hint">天赋：' + esc([run.talentId, run.inheritedTalent].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (id) { var t = JC.talentById(id); return t ? t.name : ''; }).join('、') || '无') + ' · 镜贝：' + run.coins + ' · 生命：' + run.hp + ' / ' + der.maxHp + '</div>';

    var bd = $('#bag-deck'); if (bd) bd.onclick = function () { deckOverlay(run.rigId); };
    $('#bag-equip').onclick = function () { App.equipSel = null; openEquip(); };
    var bp = $('#bag-purify'); if (bp) bp.onclick = doPurify;
    $('#bag-sell').onclick = function () {
      var r = JC.sellSpareFrag(s);
      if (!r) { toast('没有闲置的碎片可卖。'); return; }
      save(); toast('卖掉了 ' + r.name + '，+ ' + r.price + ' 镜贝'); renderLife();
    };
    body.querySelectorAll('[data-equipacc]').forEach(function (b) { b.onclick = function () { JC.equipAcc(s, b.getAttribute('data-equipacc')); save(); renderLife(); toast('护符已装备'); }; });
    body.querySelectorAll('[data-unequipacc]').forEach(function (b) { b.onclick = function () { JC.equipAcc(s, b.getAttribute('data-unequipacc')); save(); renderLife(); toast('护符已卸下'); }; });
  }

  /* ---------- 页签：人物（羁绊） ---------- */
  /* ---------- v7：人物头像 / 人物卡 / 交互表情 ---------- */
  function CA() { return window.CharArt; }
  function avatarHtml(key, expr, cls) {
    return '<span class="avatar ' + (cls || 'md') + '">' + CA().avatar(key, expr || 'neutral') + '</span>';
  }
  function charInfo(key, islandId) {
    if (key === 'me') {
      var o = originOf(App.save.run);
      return { key: 'me', name: '我', role: o.name, islandId: null, islandName: '本岛', isMe: true };
    }
    var comp = D.companionMap && D.companionMap[key];
    if (comp) return { key: key, name: comp.name, role: comp.role, color: comp.color, islandId: comp.islandId, islandName: comp.islandName, companion: comp };
    var ids = islandId ? [islandId] : JC.SIX.map(function (i) { return i.id; });
    for (var i = 0; i < ids.length; i++) {
      var isl = D.islandMap[ids[i]], data = D.islandLife[ids[i]];
      if (!data) continue;
      var npc = data.npcs.filter(function (n) { return !n.companionId && n.id === key; })[0];
      if (npc) return { key: key, name: npc.name, role: npc.role, islandId: ids[i], islandName: isl.name, npc: npc, data: data };
    }
    return null;
  }
  function openCharacterCard(key, islandId) {
    var info = charInfo(key, islandId);
    if (!info) return;
    var s = App.save, run = s && s.run;
    if (!run) return;
    var expr = 'smile';
    var comp = info.companion, bond = comp && run.bonds ? run.bonds[comp.id] : null;
    var tags = '';
    if (info.isMe) tags = '<span class="tag">第 ' + run.loopNo + ' 世</span><span class="tag">' + esc(rigOf(run.rigId).name) + '</span>';
    else if (comp) {
      tags += '<span class="tag">' + esc(comp.islandName) + '</span>';
      tags += bond && bond.met ? '<span class="tag">相识</span>' : '<span class="tag" style="opacity:.55;">尚未相识</span>';
      if (bond && bond.gift) tags += '<span class="tag gold-tag">信物 · ' + esc(comp.gift.name) + '</span>';
      if (bond && bond.bond) tags += '<span class="tag blue-tag">' + (bond.bond === 'lover' ? '恋人' : '结拜兄弟') + '</span>';
    } else {
      tags += '<span class="tag">' + esc(info.islandName) + '</span><span class="tag">岛上的人</span>';
    }
    var quote = info.isMe ? '第 ' + run.loopNo + ' 世 · ' + stageName(run.stage) + ' · ' + JC.age(run) + ' 岁' :
      (comp ? comp.quote : info.npc.greet);
    var body = '';
    if (comp) {
      var lineKey = bond ? (bond.affinity >= 90 ? 90 : bond.affinity >= 60 ? 60 : bond.affinity >= 30 ? 30 : 0) : 0;
      body += '<div class="cc-sec"><div class="cc-aff"><span>好感</span><b>' + (bond ? bond.affinity : 0) + ' / 100' + (bond && bond.affinity >= 90 ? ' · 可撑锚' : '') + '</b></div>' +
        '<div class="bar"><i style="width:' + (bond ? bond.affinity : 0) + '%"></i></div>' +
        '<p class="cc-text">' + esc(comp.desc) + '</p>' +
        (lineKey && comp.affinityLines[lineKey] ? '<div class="quote-line">' + esc(comp.affinityLines[lineKey]) + '</div>' : '') + '</div>';
      if (bond && bond.gift) body += '<div class="cc-sec"><div class="cc-k">信物</div><div class="cc-gift"><b>' + esc(comp.gift.name) + '</b><small>' + esc(comp.gift.desc) + '</small></div></div>';
    } else if (info.npc) {
      body += '<div class="cc-sec"><p class="cc-text">' + esc((info.npc.chat && info.npc.chat[0]) || info.npc.greet) + '</p></div>';
      if (info.data && info.data.clue) body += '<div class="cc-sec"><div class="cc-k">关于这座岛</div><p class="cc-text">找 TA「打听」，也许能问出「' + esc(info.data.clue.name) + '」。</p></div>';
    } else {
      body += '<div class="cc-sec"><p class="cc-text">' + esc(originOf(run).intro) + '</p></div>';
    }
    var reactBtns = CA().reactionOrder.map(function (k) {
      var r = CA().reactions[k];
      return '<button class="cc-react" data-react="' + k + '">' + esc(r.name) + '</button>';
    }).join('');
    openOverlay('<div class="sheet cc-sheet">' +
      '<div class="sheet-head"><div class="sheet-title">人物卡<small>' + (comp ? '伙伴' : info.isMe ? '我自己' : '岛上的人') + '</small></div><button class="sheet-x" data-ovx="1">×</button></div>' +
      '<div class="cc-top">' +
        '<div class="cc-avatar" id="cc-avatar">' + avatarHtml(key, expr, 'xl') + '<span class="emote-slot" id="cc-emote"></span></div>' +
        '<div class="cc-id"><h3>' + esc(info.name) + '</h3><small>' + esc(info.role) + '</small><div class="tag-row" style="margin-top:5px;">' + tags + '</div></div>' +
      '</div>' +
      '<div class="quote-line cc-quote" id="cc-line">' + esc(quote) + '</div>' +
      body +
      '<div class="cc-sec"><div class="cc-k">逗逗 TA <small>点一下，看看 TA 的反应</small></div><div class="cc-react-row">' + reactBtns + '</div></div>' +
      '<div class="hint">每张人物卡都有自己的头像与表情——闲聊、打听、本地话、逗一逗，表情都会变。</div>' +
    '</div>');
    overlayRoot().querySelectorAll('[data-react]').forEach(function (btn) {
      btn.onclick = function () {
        var k = btn.getAttribute('data-react'), r = CA().reactions[k];
        if (!r) return;
        expr = r.expr;
        var av = document.getElementById('cc-avatar');
        if (av) av.innerHTML = avatarHtml(key, expr, 'xl') + '<span class="emote-slot"><span class="emote-bubble">' + CA().emote(r.emote) + '</span></span>';
        var lineEl = document.getElementById('cc-line');
        if (lineEl) lineEl.textContent = r.lines[(btn._n || (btn._n = Math.floor(Math.random() * r.lines.length))) % r.lines.length];
      };
    });
  }
  window.App.openCharacterCard = openCharacterCard;
  window.App.openDialogue = function (npcId) {
    var island = hubIsland();
    openDialogue(island, npcId);
  };

  function renderPeopleTab(body) {
    var s = App.save, run = s.run;
    var html = D.companions.map(function (c) {
      var b = run.bonds[c.id];
      if (!b) return '';
      var lineKey = b.affinity >= 90 ? 90 : b.affinity >= 60 ? 60 : b.affinity >= 30 ? 30 : 0;
      var quote = lineKey ? c.affinityLines[lineKey] : c.quote;
      var con = s.meta.contracts[c.id];
      var tags = (b.met ? '<span class="tag">相识</span>' : '<span class="tag" style="opacity:.5">尚未相识</span>');
      if (b.gift) tags += '<span class="tag">信物 ' + esc(c.gift.name) + '</span>';
      if (b.bond) tags += '<span class="tag blue-tag">' + (b.bond === 'lover' ? '恋人' : '结拜兄弟') + '</span>';
      if (con && con.base) tags += '<span class="tag">残温 ' + con.base + '</span>';
      var bondBtns = '';
      if (JC.canBond(s, c.id)) {
        bondBtns = '<div class="bond-row"><button class="btn violet xs" data-bond="lover" data-cid="' + c.id + '">结契 · 恋人</button><button class="btn ghost xs" data-bond="brother" data-cid="' + c.id + '">结契 · 兄弟</button></div>';
      }
      return '<div class="card comp-card" style="--accent:' + c.color + ';">' +
        '<div class="comp-head">' +
          '<button class="comp-avatar-btn" data-card="' + c.id + '" aria-label="' + esc(c.name) + '的人物卡">' + avatarHtml(c.id, b.affinity >= 60 ? 'happy' : b.met ? 'smile' : 'neutral', 'lg') + '</button>' +
          '<div class="comp-info"><div class="comp-name"><b>' + esc(c.name) + '</b><small>' + esc(c.role) + ' · ' + esc(c.islandName) + '</small></div>' +
          '<div style="margin-top:6px;">' + tags + '</div>' +
          '<div class="aff-row"><span>好感</span><span>' + b.affinity + ' / 100' + (b.affinity >= 90 ? ' · 可撑锚' : '') + '</span></div>' +
          '<div class="bar"><i style="width:' + b.affinity + '%"></i></div>' +
          '<div class="quote-line">' + esc(quote) + '</div>' + bondBtns +
          '<button class="btn ghost xs" style="margin-top:7px;" data-card="' + c.id + '">人物卡 · 看头像与表情</button>' +
        '</div></div></div>';
    }).join('');

    // 岛上的人：去过的岛，每位本地人一张小卡（头像 + 名字 + 身份），点开是人物卡
    var npcSections = '';
    JC.SIX.forEach(function (isl) {
      var h = run.hubs && run.hubs[isl.id];
      if (!h) return;
      var data = D.islandLife[isl.id];
      var locals = data.npcs.filter(function (n) { return !n.companionId; });
      if (!locals.length) return;
      var talked = h.talked || {};
      npcSections += '<div class="sec-label">' + esc(isl.name) + ' 上的人 <small>' + locals.length + ' 位</small></div><div class="npc-grid">' +
        locals.map(function (n) {
          var T = talked[n.id] || {};
          var done = (T.chat ? 1 : 0) + (T.ask ? 1 : 0) + (T.local ? 1 : 0);
          return '<button class="npc-card" data-npccard="' + esc(n.id) + '" data-island="' + esc(isl.id) + '">' +
            avatarHtml(n.id, T.chat ? 'smile' : 'neutral', 'md') +
            '<b>' + esc(n.name) + '</b><small>' + esc(n.role) + '</small>' +
            '<i>' + (done >= 3 ? '聊透了' : done ? '聊过 ' + done + '/3' : '还没说过话') + '</i></button>';
        }).join('') + '</div>';
    });

    body.innerHTML = '<div class="hint" style="margin:4px 0 10px;">上岛后找岛上的人「闲聊 / 打听 / 本地话」可涨好感；≥90 送信物，可结契；镜心终战时 ≥90 的伙伴会来撑锚。点开头像能看人物卡、逗 TA 换表情。</div>' +
      '<div class="list">' + html + '</div>' + npcSections;
    body.querySelectorAll('[data-bond]').forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute('data-cid'), type = btn.getAttribute('data-bond');
        var comp = D.companionMap[cid];
        var line = JC.setBond(s, cid, type);
        if (line) {
          pushFeed({ kicker: '结契 · ' + (type === 'lover' ? '恋人' : '兄弟') + ' · ' + comp.name, text: line, deltas: [], notes: [], gift: true });
          save(); toast(comp.name + '：' + line.slice(0, 20) + '…'); renderLife();
        }
      };
    });
    body.querySelectorAll('[data-card]').forEach(function (btn) {
      btn.onclick = function () { openCharacterCard(btn.getAttribute('data-card')); };
    });
    body.querySelectorAll('[data-npccard]').forEach(function (btn) {
      btn.onclick = function () { openCharacterCard(btn.getAttribute('data-npccard'), btn.getAttribute('data-island')); };
    });
  }

  /* ---------- 页签：设置 ---------- */
  function renderSettingsTab(body) {
    var s = App.save, meta = s.meta;
    body.innerHTML =
      '<div class="hero-card"><div class="hero-row"><div class="seal lg">设</div><div class="hero-info"><b>设置</b><small>《镜潮·回潮录》v' + C.version + ' · 自动存档</small>' +
        '<div class="hint" style="margin-top:4px;">已回潮 ' + meta.loops + ' 次 · 模组 ' + meta.modules.length + ' 枚 · 真相 ' + JC.truthCount(meta) + '/6 · 线索 ' + JC.clueCount(meta) + '/6</div>' +
        '<div class="hint" style="margin-top:2px;">难度：' + esc(JC.difficulty(s).name) + ' · 已通关难度：' + esc(diffList().filter(function (d) { return meta.diffCleared && meta.diffCleared[d.id]; }).map(function (d) { return d.name; }).join('、') || '还没有') + '</div></div></div>' +
      '<div class="sec-label">菜单</div>' +
      '<div class="list">' +
        '<button class="btn ghost block" id="set-codex">图鉴 · 轮回记录（结局/守则/真相/模组/残温/潮记）</button>' +
        '<button class="btn ghost block" id="set-help">玩法说明</button>' +
        '<button class="btn ghost block" id="set-title">回到标题（自动保存）</button>' +
        '<button class="btn ghost block" id="set-reset" style="color:#d25757;">重置存档</button>' +
      '</div>' +
      '<div class="hint">进度每一步都会自动保存。存档在手机浏览器本机：清站点数据或换设备会丢档。装到主屏幕后可离线玩。</div>';
    $('#set-codex').onclick = function () { openCodex('endings'); };
    $('#set-title').onclick = function () { save(); go('title'); };
    $('#set-reset').onclick = confirmReset;
    $('#set-help').onclick = openHelp;
  }

  function openHelp() {
    openOverlay('<div class="sheet">' + sheetHead('玩 法 说 明') +
      '<div class="rule-item"><span class="no">出生</span><span>第一世固定生在本岛（钉镜班）；第二世随机投生六岛之一；在出生岛击败潮像（本岛章节最终 Boss）可得关键道具「破镜重圆」，此后入世可在六岛里自选出生地。每次入世都有自己那条出身线的序章、阶段旁白与专属事件。</span></div>' +
      '<div class="rule-item"><span class="no">岛链</span><span>每世从出生岛开始，按岛链一座一座走：击败当前岛的潮像，拿到过路关键道具（长明引灯 / 停拍钟摆 / 正镜残片 / 折月提纲 / 逆风船哨 / 合潮镜），才走得去下一区域。已钉的岛可随时重访，补齐线索与委托。</span></div>' +
      '<div class="rule-item"><span class="no">显形</span><span>未解锁的岛不显示；「线索 + 真相」每攒够 2 点，海雾里就多显形一座岛的位置。显形了但还没拿到前一座岛的过路钥，仍然去不了。</span></div>' +
      '<div class="rule-item"><span class="no">难度</span><span>入世时五选一：<b>简易 / 困难 / 高难 / 死斗 / 绝本</b>（基准「困难」= 1.0）。越往后潮像与野怪的气血、力道越高（绝本 气血 ×2.75、力道 ×1.75）；但可选天赋越多（2→6 选 1）、命签抽得越多（2→4 张）、开局送碎片（0→3 枚）、碎片升品与掉率、潮像模组品质、以及每次时间流逝触发的「机遇」概率 / 档位 / 奖励倍率都会同步提升。</span></div>' +
      '<div class="rule-item"><span class="no">牌组</span><span>选固定装配 = 选一副 20 张的牌组：未定之器「空白稿」（攒改写值到阈值多打一段）、余响之心「回音谱」（多段命中，每 3 击复现一次）、贪食之匣「齿列」（咬精英、吞噬掉碎片）。创世页与行装页都能「查看牌组」。</span></div>' +
      '<div class="rule-item"><span class="no">战斗</span><span>每回合 3 点潮力、抽 2 张牌（首回合 5 张）；手牌跨回合保留，上限 = 6 + 已装配模组数（每枚 +1，最多 9 张）。点牌选中，再点一次或向上拖打出；令牌（点灯 / 换位 / 拆锚 / 喊回 / 押一把 / 起钉）在牌列上方。敌人头顶的意图会预告它这一回合打多少。</span></div>' +
      '<div class="rule-item"><span class="no">波次</span><span>地洞每层 3 波怪（幼体 → 凶 → 巢主，逐波更硬）；隐藏关卡「镜桥」共 5 波潮影。每清一波回复 12% 生命并立刻进入新回合（重新抽牌、回满潮力）；全清才有奖励。</span></div>' +
      '<div class="rule-item"><span class="no">潮位</span><span>委托 / 打探 / 下洞各耗 1 潮；逛摊、赌局、聊天不耗潮。余潮 ≤2 时每次耗潮有 16% 概率「潮像提前翻涌」直接开战；潮退尽则潮像满血现身。也可随时提前迎战——按余潮打折，最多只剩约 68% 气血。</span></div>' +
      '<div class="rule-item"><span class="no">镜桥</span><span>真结局不再要求第几世——第一世也能达成：六岛皆钉 + 六条线索 → 隐藏关卡「镜桥」显形 → 击败桥上全部 5 波潮影 → 镜心浮出 → 击退守衡人「起钉」（长按后松手）。</span></div>' +
      '<div class="rule-item"><span class="no">回潮</span><span>战败或寿终入回潮：带走潮记、模组、守则、残温与破镜重圆；线索与真相跨世保留。每回潮一次镜海深一寸。</span></div>' +
      '<button class="btn ghost block" style="margin-top:10px;" data-ovx="1">知道了</button></div>');
  }

  function moduleSummary(meta) {
    if (!meta.modules.length) return '还没有';
    var boss = 0, frag = 0;
    meta.modules.forEach(function (m) { if (m.source === 'boss') boss++; else if (m.source === 'frag') frag++; });
    return meta.modules.length + ' 枚（潮像 ' + boss + ' · 碎片 ' + frag + '）';
  }
  function equippedSummary(save) {
    var run = save.run, spec = JC.equipSpec(save), out = [];
    if (!spec) return '';
    spec.groups.forEach(function (g) {
      var arr = run.equip[g.key] || [], names = [];
      for (var i = 0; i < g.max; i++) { var m = JC.getModule(save, arr[i]); names.push(m ? JC.moduleBase(m).name : '—'); }
      out.push('<span class="tag">' + g.label + '：' + esc(names.join(' / ')) + '</span>');
    });
    return out.join(' ');
  }

  /* ---------- 事件卡 / 成长（沿用） ---------- */
  function showEventCard(ev, opts) {
    opts = opts || {};
    var html = '<div class="sheet">' +
      '<div class="ev-kicker"><span>' + esc(opts.kicker || '事件') + '</span><small></small></div>' +
      '<h3 class="ev-title">' + esc(ev.title) + '</h3>' +
      '<div class="ev-text">' + esc(ev.text) + '</div>' +
      '<div class="choices">' + ev.choices.map(function (c, i) {
        var locked = JC.optionLocked(App.save, c);
        var reqTxt = '';
        if (c.req) reqTxt = '<span class="req">需要 ' + Object.keys(c.req).map(function (k) { return C.attrNames[k] + ' ≥ ' + c.req[k]; }).join('，') + '</span>';
        return '<button class="choice ' + (locked ? 'locked' : '') + '" data-choice="' + i + '">' + esc(c.text) + (c.gamble ? '<span class="gamble-tag">赌一把</span>' : '') + reqTxt + '</button>';
      }).join('') + '</div>' +
      (opts.hint ? '<div class="hint">' + opts.hint + '</div>' : '') + '</div>';
    openOverlay(html);
    overlayRoot().querySelectorAll('[data-choice]').forEach(function (btn) {
      btn.onclick = function () {
        var i = parseInt(btn.getAttribute('data-choice'), 10);
        if (JC.optionLocked(App.save, ev.choices[i])) { toast('还差一点。'); return; }
        var res = JC.applyChoice(App.save, ev, i);
        save();
        var extra = res.gamble ? (res.gamble.win ? '◆ 赌赢了。' : '◆ 赌输了。') : '';
        openOverlay('<div class="sheet">' +
          '<div class="ev-kicker"><span>' + esc(opts.kicker || '事件') + '</span><small>' + esc(ev.title) + '</small></div>' +
          '<div class="result-text">' + esc(res.result) + '</div>' + deltaChips(res.deltas) + notesHtml(res.notes) +
          (extra ? '<div class="result-extra">' + extra + '</div>' : '') + '<div style="height:14px;"></div>' +
          '<button class="btn primary block" id="btn-ev-continue">继 续</button></div>');
        $('#btn-ev-continue').onclick = function () {
          closeOverlay();
          pushFeed({ kicker: opts.feedKicker || (stageName(App.save.run.stage) + ' · ' + ev.title), text: res.result, deltas: res.deltas, notes: res.notes });
          if (opts.onContinue) opts.onContinue(res);
        };
      };
    });
  }

  // v8：机遇卡（难度越高越常出现、档位越高、奖励倍率越高）
  function showOpportunityCard(opp, onDone) {
    var run = App.save && App.save.run;
    var tierName = opp.tier >= 4 ? '绝级' : opp.tier >= 3 ? '上上签' : opp.tier >= 2 ? '好兆头' : '小确幸';
    openOverlay('<div class="sheet opp-sheet">' +
      '<div class="ev-kicker"><span>机 遇 · 难度 ' + esc((run && run.difficultyName) || JC.difficulty(App.save).name) + '</span><small>' + tierName + ' · ' + opp.tier + ' 档</small></div>' +
      '<h3 class="ev-title">' + esc(opp.title) + '</h3>' +
      '<div class="ev-text">' + esc(opp.text) + '</div>' + deltaChips(opp.deltas) + notesHtml(opp.notes) +
      '<div style="height:12px;"></div><button class="btn primary block" id="btn-opp-ok">收 下 这 份 机 遇</button></div>');
    $('#btn-opp-ok').onclick = function () {
      closeOverlay();
      pushFeed({ kicker: '机遇 · ' + opp.title, text: opp.text, deltas: opp.deltas, notes: opp.notes });
      if (onDone) onDone();
    };
  }

  function showGrowth(choices) {
    openOverlay('<div class="sheet">' +
      '<div class="ev-kicker"><span>成长 · 新阶段</span><small>' + stageName(App.save.run.stage) + '</small></div>' +
      '<h3 class="ev-title">这一段日子，你把时间花在了——</h3>' +
      '<div class="choices">' + choices.map(function (g) { return '<button class="choice" data-growth="' + g.id + '">' + esc(g.name) + '<span class="req">' + esc(g.desc) + '</span></button>'; }).join('') + '</div></div>');
    overlayRoot().querySelectorAll('[data-growth]').forEach(function (btn) {
      btn.onclick = function () {
        var gid = btn.getAttribute('data-growth');
        var g = C.growthChoices.filter(function (x) { return x.id === gid; })[0];
        var out = JC.applyGrowth(App.save, gid);
        pushFeed({ kicker: '成长 · ' + stageName(out.nextStage), text: g.name + '：' + g.desc, deltas: out.applied.deltas });
        var ostory = (D.originStory || {})[originOf(App.save.run).id];
        if (ostory && ostory.stages && ostory.stages[out.nextStage]) pushFeed({ kicker: '第 ' + App.save.run.loopNo + ' 世 · ' + stageName(out.nextStage), text: ostory.stages[out.nextStage] });
        save(); closeOverlay(); renderLife();
        if (out.nextStage === 'adult') toast('成年了：按岛链一座一座走——击败当前岛潮像，拿到过路关键道具才能去下一座。');
        else toast('你' + ({ child: '还小', teen: '长成了少年', adult: '成年了', elder: '老了' }[out.nextStage] || '又长了一岁'));
      };
    });
  }

  function showLifeEnding() {
    var e = JC.calcLifeEnding(App.save);
    App.pendingEnding = e;
    save();
    go('ending');
  }

  /* ================= 镜岛探索页（潮位倒计时） ================= */
  function showResultSheet(kicker, title, text, deltas, notes, btnLabel, onDone) {
    openOverlay('<div class="sheet">' +
      '<div class="ev-kicker"><span>' + esc(kicker) + '</span></div>' +
      '<h3 class="ev-title">' + esc(title) + '</h3>' +
      '<div class="result-text">' + esc(text) + '</div>' + deltaChips(deltas) + notesHtml(notes) +
      '<div style="height:14px;"></div><button class="btn primary block" id="btn-sheet-ok">' + esc(btnLabel || '继 续') + '</button></div>');
    $('#btn-sheet-ok').onclick = onDone || closeOverlay;
  }

  function tideText(h) {
    return h.tide <= 0 ? '潮像已现身' : h.tide <= 2 ? '潮已将尽 · 潮像将醒' : h.tide <= 4 ? '潮声渐近' : '潮还在睡';
  }

  // 场景热点的显示状态：label / glyph / done（已做过）/ off（售罄/用尽）
  function spotResolved(island, spot) {
    var s = App.save, h = JC.getHub(s, island.id);
    var out = { label: spot.label || '', glyph: spot.glyph || '·', done: false, off: false };
    if (spot.type === 'npc') {
      var npc = D.islandLife[island.id].npcs.filter(function (n) { return (n.companionId || n.id) === spot.ref; })[0];
      if (npc) { var v = JC.npcView(island.id, npc); out.label = spot.label || v.name; out.glyph = spot.glyph || v.glyph; }
    } else if (spot.type === 'commission') {
      out.done = h.doneComms.indexOf(spot.ref) >= 0;
    } else if (spot.type === 'special') {
      out.done = !!(h.specials && h.specials[spot.id]);
    } else if (spot.type === 'shop') {
      if (spot.ref === 'salve') out.off = (h.bought.salve || 0) >= D.shopExtras.salve.stock;
      else out.off = !!h.bought[spot.ref];
    } else if (spot.type === 'gamble') {
      out.off = h.gambles >= 3;
    }
    return out;
  }

  function spotsHtml(island, loc) {
    return loc.spots.map(function (spot) {
      var r = spotResolved(island, spot);
      var cls = 'scene-spot type-' + spot.type + (r.done ? ' done' : '') + (r.off ? ' off' : '') + (spot.type === 'npc' ? ' npc-spot' : '');
      var pin = spot.type === 'npc'
        ? '<span class="spot-pin avatar-pin">' + avatarHtml(spot.ref, 'smile', 'pin') + '</span>'
        : '<span class="spot-pin"><i>' + esc(r.glyph) + '</i></span>';
      return '<button class="' + cls + '" style="left:' + spot.x + '%;top:' + spot.y + '%;" data-spot="' + esc(spot.id) + '" aria-label="' + esc(r.label) + '">' +
        pin +
        '<span class="spot-tag">' + esc(r.label) + '</span></button>';
    }).join('');
  }

  function overviewSpotsHtml(island) {
    var places = D.islandPlaces[island.id];
    return places.locations.map(function (loc) {
      return '<button class="scene-spot loc-spot" style="left:' + loc.ox + '%;top:' + loc.oy + '%;" data-loc="' + esc(loc.id) + '" aria-label="' + esc(loc.name) + '">' +
        '<span class="spot-pin"><i>' + esc(loc.glyph) + '</i></span>' +
        '<span class="spot-tag">' + esc(loc.name) + '</span></button>';
    }).join('');
  }

  // 让场景画框保持与 viewBox 相同的比例（热点按百分比对齐画面，不裁切不偏移）
  function fitScenes() {
    var wraps = viewRoot().querySelectorAll('.scene-wrap');
    for (var i = 0; i < wraps.length; i++) {
      var w = wraps[i], frame = w.querySelector('.scene-frame');
      if (!frame) continue;
      var cw = w.clientWidth, ch = w.clientHeight;
      var ratio = parseFloat(frame.getAttribute('data-ratio')) || (400 / 520);
      if (!cw || !ch) continue;
      var fw = cw, fh = fw / ratio;
      if (fh > ch) { fh = ch; fw = fh * ratio; }
      frame.style.width = Math.round(fw) + 'px';
      frame.style.height = Math.round(fh) + 'px';
    }
  }

  function enterPlace(island, locId) {
    var places = D.islandPlaces[island.id];
    if (!places) return;
    var loc = places.locations.filter(function (l) { return l.id === locId; })[0];
    if (!loc) return;
    App.placeLocId = locId;
    App.route = 'place';
    closeOverlay();
    renderPlace();
    window.scrollTo(0, 0);
  }

  function renderScene() {
    var s = App.save;
    if (!s || !s.run) { go('title'); return; }
    if (App.route === 'place' && App.placeLocId) renderPlace();
    else { App.route = 'hub'; renderHub(); }
  }

  function askFight(island) {
    var s = App.save, run = s.run;
    if (run.islandsCleared.indexOf(island.id) >= 0) { toast('这座岛的潮像已经钉下了。回岛上走走，收集线索或补齐没做的事。'); return; }
    if (!JC.islandUnlocked(s, island.id)) { toast('这座岛还没通水路：先击败前一座岛的潮像，拿到过路关键道具。'); return; }
    var hh = JC.getHub(s, island.id);
    var tf2 = Math.max(0.68, 1 - 0.045 * hh.tide);
    openOverlay('<div class="sheet dialog">' + sheetHead('迎战潮像') +
      '<p class="ev-text">潮位还剩 ' + hh.tide + ' / ' + hh.max + '，潮像大约只有 ' + Math.round(tf2 * 100) + '% 气血。<br>现在就打吗？（打不过就会入回潮）</p>' +
      '<div class="btn-row"><button class="btn ghost" data-ovx="1">再准备一下</button><button class="btn primary" id="btn-fight-yes">迎 战</button></div></div>', true);
    $('#btn-fight-yes').onclick = function () { closeOverlay(); startBossFromHub(island, false); };
  }

  /* ---------- 岛图：一座岛一张画，地点直接点在画上；另有「岛图」海图视图 ---------- */
  function mapSmoothClosed(pts) {
    var d = '', n = pts.length;
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (i === 0) d += 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ',' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ',' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d + ' Z';
  }

  /* 每座岛一张海图（400×520）：海面 + 岛形 + 罗盘 + 航线 + 四角花纹 */
  function isleMapSvg(island) {
    var places = D.islandPlaces[island.id];
    var locs = (places && places.locations) || [];
    var seed = 7; for (var i = 0; i < island.id.length; i++) seed = (seed * 31 + island.id.charCodeAt(i)) % 9973;
    function rr() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var cx = 200, cy = 280, pts = [], N = 18;
    for (i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2, jit = 1 + (rr() - 0.5) * 0.1;
      pts.push([cx + Math.cos(a) * 162 * jit, cy + Math.sin(a) * 202 * jit]);
    }
    var blob = mapSmoothClosed(pts);
    var accent = island.accent || '#3b82f6';
    var seaId = 'msea_' + island.id, landId = 'mland_' + island.id, shId = 'msh_' + island.id;
    var svg = '<svg class="isle-map-svg" viewBox="0 0 400 520" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="' + seaId + '" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#e8f3ff"/><stop offset=".55" stop-color="#d7e9fc"/><stop offset="1" stop-color="#c3ddf8"/></linearGradient>' +
        '<linearGradient id="' + landId + '" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f0f7ff"/></linearGradient>' +
        '<filter id="' + shId + '" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#2f6fe4" flood-opacity=".18"/></filter>' +
      '</defs>' +
      '<rect width="400" height="520" fill="url(#' + seaId + ')"/>' +
      // 经纬网
      '<g stroke="#9fc0e8" stroke-width=".6" opacity=".35">' +
        [40, 110, 180, 250, 320, 390, 460].map(function (y) { return '<path d="M0 ' + y + ' H400"/>'; }).join('') +
        [50, 130, 210, 290, 350].map(function (x) { return '<path d="M' + x + ' 0 V520"/>'; }).join('') +
      '</g>' +
      // 海浪
      '<g fill="none" stroke="#8ab4e8" stroke-width="1.1" stroke-linecap="round" opacity=".55">' +
        (function () {
          var o = '';
          for (var k = 0; k < 14; k++) {
            var x = 16 + rr() * 360, y = 24 + rr() * 474, w = 14 + rr() * 16;
            o += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' q' + (w / 2).toFixed(1) + ' -4 ' + w.toFixed(1) + ' 0 t' + w.toFixed(1) + ' 0"/>';
          }
          return o;
        })() +
      '</g>' +
      // 岛影 / 浅滩 / 岛身
      '<path d="' + blob + '" fill="#9fc4f2" opacity=".38" transform="translate(' + cx + ' ' + cy + ') scale(1.07) translate(' + (-cx) + ' ' + (-cy) + ')"/>' +
      '<path d="' + blob + '" fill="url(#' + landId + ')" stroke="#4f86d6" stroke-width="2.2" filter="url(#' + shId + ')"/>' +
      '<path d="' + blob + '" fill="none" stroke="#9dc0ee" stroke-width="1" stroke-dasharray="3 5" transform="translate(' + cx + ' ' + cy + ') scale(0.93) translate(' + (-cx) + ' ' + (-cy) + ')" opacity=".85"/>' +
      // 岛内等高线小山
      '<g fill="none" stroke="#b6d1f2" stroke-width="1.5" stroke-linecap="round" opacity=".9">' +
        '<path d="M150 250 q18 -22 36 0 q18 -26 38 0"/><path d="M160 262 q14 -16 28 0 q14 -18 30 0"/>' +
        '<path d="M214 330 q16 -20 32 0 q16 -22 34 0"/><path d="M138 336 q14 -16 28 0 q14 -18 30 0"/>' +
        '<path d="M196 196 q14 -16 28 0 q14 -18 30 0"/>' +
      '</g>' +
      // 岛名水印
      '<text x="' + cx + '" y="' + (cy + 8) + '" text-anchor="middle" font-size="52" font-weight="700" fill="' + accent + '" opacity=".1" letter-spacing="8">' + esc(island.name) + '</text>' +
      // 航线（按经度串联各地点，再从渡口出发）
      (function () {
        var sorted = locs.slice().sort(function (a, b) { return a.ox - b.ox; });
        var o = '<g fill="none" stroke="#2f6fe4" stroke-width="1.4" stroke-dasharray="5 5" opacity=".5" stroke-linecap="round">';
        var px = 200, py = 486;
        sorted.forEach(function (l) {
          var x = l.ox * 4, y = l.oy * 5.2, mx = (px + x) / 2 + (y - py) * 0.08, my = (py + y) / 2 - (x - px) * 0.05;
          o += '<path d="M' + px.toFixed(1) + ' ' + py.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + '"/>';
          px = x; py = y;
        });
        return o + '</g>';
      })() +
      // 渡口
      '<g transform="translate(200 492)"><circle r="10" fill="#2f6fe4"/><circle r="10" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M-4 2 L4 2 L2.6 -1 L-2.6 -1 Z M0 -1 V-6 L4 -2" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></g>' +
      '<text x="200" y="515" text-anchor="middle" font-size="9.5" fill="#4a6a9a" letter-spacing="2">渡 口</text>' +
      // 罗盘
      '<g transform="translate(344 66)">' +
        '<circle r="27" fill="#ffffff" opacity=".72" stroke="#4f86d6" stroke-width="1.4"/><circle r="21" fill="none" stroke="#9dc0ee" stroke-width="1" stroke-dasharray="2 3"/>' +
        '<path d="M0 -20 L5 -4 L20 0 L5 4 L0 20 L-5 4 L-20 0 L-5 -4 Z" fill="#2f6fe4"/>' +
        '<path d="M0 -20 L5 -4 L0 0 Z M0 20 L-5 4 L0 0 Z" fill="#9dc0ee"/>' +
        '<circle r="3" fill="#fff"/>' +
        '<text x="0" y="-30" text-anchor="middle" font-size="12" font-weight="700" fill="#2f6fe4" font-family="serif">北</text>' +
      '</g>' +
      // 左上角题头
      '<g transform="translate(14 14)">' +
        '<rect width="146" height="50" rx="8" fill="#ffffff" opacity=".88" stroke="#9dc0ee" stroke-width="1.2"/>' +
        '<text x="12" y="23" font-size="17" font-weight="700" fill="#16386e" letter-spacing="3">' + esc(island.name) + '</text>' +
        '<text x="12" y="40" font-size="10" fill="#5a7aa8" letter-spacing="1.5">' + esc(island.alias || '') + ' · 岛 图</text>' +
      '</g>' +
      // 比例尺
      '<g transform="translate(16 492)" stroke="#3f6aa8" stroke-width="1.2" fill="none">' +
        '<path d="M0 0 H58 M0 -4 V4 M19 -3 V3 M39 -3 V3 M58 -4 V4"/><text x="0" y="15" font-size="8.5" fill="#4a6a9a" stroke="none" letter-spacing="1">0 —— 一 里</text>' +
      '</g>' +
      // 四角装饰
      '<g fill="none" stroke="#4f86d6" stroke-width="1.3" opacity=".75">' +
        '<path d="M8 26 V8 H26 M374 8 H392 V26 M392 494 V512 H374 M26 512 H8 V494"/>' +
      '</g>' +
      '</svg>';
    // 修正：真正的海图底图用独立节点（上面 svg 字符串放进容器）
    return svg;
  }

  function mapPinsHtml(island) {
    var s = App.save, run = s.run;
    var places = D.islandPlaces[island.id];
    var h = JC.getHub(s, island.id);
    return places.locations.map(function (loc, i) {
      var visited = (h.visited || {})[loc.id];
      return '<button class="map-pin' + (visited ? ' visited' : '') + '" style="left:' + loc.ox + '%;top:' + loc.oy + '%;" data-loc="' + esc(loc.id) + '" aria-label="' + esc(loc.name) + '">' +
        '<span class="mp-dot"><i>' + (i + 1) + '</i></span>' +
        '<span class="mp-tag"><b>' + esc(loc.glyph) + '</b>' + esc(loc.name) + '</span>' +
      '</button>';
    }).join('');
  }

  function renderHub() {
    var s = App.save, run = s.run;
    if (!run) { go('title'); return; }
    var island = hubIsland();
    if (island.id === 'jingxin') { challengeJingxin(); return; }
    var isCleared = run.islandsCleared.indexOf(island.id) >= 0;
    setBg('bg-dark');
    var data = D.islandLife[island.id], places = D.islandPlaces[island.id], art = D.sceneArt[island.id];
    var h = JC.getHub(s, island.id);
    var tidePct = h.max ? (h.tide / h.max * 100) : 0;
    var tf = Math.max(0.68, 1 - 0.045 * h.tide);
    var clueGot = s.meta.clues && s.meta.clues[island.id];
    var intel = run.intel && run.intel[island.id];
    var visited = places.locations.filter(function (l) { return (h.visited || {})[l.id]; }).length;
    var mapOpen = !!App.hubMapOpen;

    var sceneHtml = mapOpen
      ? '<div class="scene-wrap hub-map"><div class="scene-frame isle-map-frame" data-ratio="0.7692">' +
          isleMapSvg(island) +
          '<div class="map-pins">' + mapPinsHtml(island) + '</div>' +
          '<div class="map-legend"><span class="ml-dot on"></span>点图钉走进地方 · 已踏足 ' + visited + ' / ' + places.locations.length + '</div>' +
        '</div></div>'
      : '<div class="scene-wrap hub-scene"><div class="scene-frame" data-ratio="0.7692">' +
          (art ? art.overview : '') +
          '<div class="scene-topline"><span class="tide-pill">潮位 ' + h.tide + ' / ' + h.max + '</span><span class="scene-state">' + esc(tideText(h)) + '</span></div>' +
          overviewSpotsHtml(island) +
          '<div class="scene-hintline">点画里的地方走进去 · 已踏足 ' + visited + ' / ' + places.locations.length + ' 处</div>' +
        '</div></div>';

    viewRoot().innerHTML =
      '<div class="screen screen-hub' + (mapOpen ? ' map-view' : '') + '" style="--accent:' + island.accent + ';">' +
        '<div class="hub-top">' +
          '<button class="btn ghost xs" id="hub-back">← 回船</button>' +
          '<div class="hub-title"><div class="island-glyph sm" style="--accent:' + island.accent + ';">' + esc(island.glyph) + '</div>' +
            '<div><b>' + esc(island.name) + '</b><small>' + esc(island.alias) + ' · ' + esc(island.themeLine) + '</small></div></div>' +
          '<button class="btn ghost xs hub-map-btn" id="hub-map-toggle">' + (mapOpen ? '场景图' : '岛图') + '</button>' +
        '</div>' +
        sceneHtml +
        '<div class="hub-info">' +
          '<div class="bar tide"><i style="width:' + tidePct + '%"></i></div>' +
          '<div class="hub-info-row"><span>潮退尽，潮像满力现身；此刻约 <b class="gold">' + Math.round(tf * 100) + '%</b> 气血</span></div>' +
          '<div class="tag-row" style="margin-top:6px;">' +
            '<span class="tag">第 ' + (JC.islandChain(s).indexOf(island.id) + 1) + ' 站' + (isCleared ? ' · 已钉' : '') + '</span>' +
            (clueGot ? '<span class="tag">线索 ✓</span>' : '<span class="tag" style="opacity:.6;">线索未得</span>') +
            (intel ? '<span class="tag">情报 ✓</span>' : '<span class="tag" style="opacity:.6;">情报未得</span>') +
            '<span class="tag">' + esc((h.log && h.log[0]) || '刚上岛，四下还静着') + '</span>' +
          '</div>' +
          (intel ? '<div class="hint gold" style="margin-top:6px;">' + esc(data.intel) + '</div>' : '<div class="hint" style="margin-top:6px;">在岛上走一走：委托、打探、下洞各耗 1 潮；逛摊、赌局、说话不耗潮。线索要找人打听，或细看某处。</div>') +
        '</div>' +
        '<div class="scene-bar">' +
          (isCleared
            ? '<div class="hint" style="margin:0;text-align:center;">潮像已钉下。这座岛可以随时重访——把没拿的线索、委托、小摊和地洞补齐。</div>'
            : '<button class="btn ghost sm" id="btn-enter-boss"><span>提前迎战潮像</span><small>此刻约 ' + Math.round(tf * 100) + '% 气血 · 打不过会入回潮</small></button>') +
        '</div>' +
      '</div>';

    $('#hub-back').onclick = function () { save(); App.tab = 'sea'; App.route = 'life'; renderLife(); };
    $('#hub-map-toggle').onclick = function () { App.hubMapOpen = !App.hubMapOpen; renderHub(); };
    viewRoot().querySelectorAll('[data-loc]').forEach(function (el) {
      el.onclick = function () { enterPlace(island, el.getAttribute('data-loc')); };
    });
    var ebh = $('#btn-enter-boss'); if (ebh) ebh.onclick = function () { askFight(island); };
    fitScenes(); requestAnimationFrame(fitScenes);
  }

  /* ---------- 地点：一张自己的场景画 + 画里的可点热点 ---------- */
  function renderPlace() {
    var s = App.save, run = s.run;
    if (!run) { go('title'); return; }
    var island = hubIsland();
    var isClearedPlace = run.islandsCleared.indexOf(island.id) >= 0;
    var places = D.islandPlaces[island.id];
    var loc = places && places.locations.filter(function (l) { return l.id === App.placeLocId; })[0];
    if (!loc) { App.route = 'hub'; renderHub(); return; }
    var h = JC.getHub(s, island.id);
    if (!h.visited) h.visited = {};
    var first = !h.visited[loc.id];
    h.visited[loc.id] = true;
    setBg('bg-dark');
    var art = D.sceneArt[island.id];
    var tidePct = h.max ? (h.tide / h.max * 100) : 0;
    var tf = Math.max(0.68, 1 - 0.045 * h.tide);
    var seen = loc.spots.map(function (sp) { return spotResolved(island, sp).label; }).join('、');
    var plogHtml = (h.log && h.log.length ? h.log.slice(0, 2) : ['此地暂时没什么新动静。潮位每降一分，潮像就近一分。']).map(function (l) { return '<div class="mem-item">' + esc(l) + '</div>'; }).join('');

    viewRoot().innerHTML =
      '<div class="screen screen-hub screen-place" style="--accent:' + island.accent + ';">' +
        '<div class="hub-top">' +
          '<button class="btn ghost xs" id="place-back">← ' + esc(island.name) + '</button>' +
          '<div class="hub-title"><div class="island-glyph sm" style="--accent:' + island.accent + ';">' + esc(loc.glyph) + '</div>' +
            '<div><b>' + esc(loc.name) + '</b><small>' + esc(loc.sub) + '</small></div></div>' +
          '<span class="tag">' + esc(tideText(h)) + '</span>' +
        '</div>' +
        '<div class="scene-wrap place-scene scene-in"><div class="scene-frame" data-ratio="1.3333">' +
          (art && art.locs[loc.id] ? art.locs[loc.id] : '') +
          '<div class="scene-topline"><span class="tide-pill">潮位 ' + h.tide + ' / ' + h.max + '</span>' + (first ? '<span class="scene-state new">初见</span>' : '') + '</div>' +
          spotsHtml(island, loc) +
          '<div class="scene-hintline">点亮着的地方</div>' +
        '</div></div>' +
        '<div class="place-info">' +
          '<p class="place-desc">' + esc(loc.desc) + '</p>' +
          '<div class="bar tide"><i style="width:' + tidePct + '%"></i></div>' +
          '<div class="place-see"><span>此处可见</span>' + esc(seen) + '</div>' +
          '<div class="place-log"><div class="pl-k">' + ((h.log && h.log.length) ? '岛上近况' : '手记') + '</div>' + plogHtml + '</div>' +
        '</div>' +
        '<div class="scene-bar">' +
          (isClearedPlace
            ? '<div class="hint" style="margin:0;text-align:center;">潮像已钉下——这座岛可以重访，慢慢看。</div>'
            : '<button class="btn ghost sm" id="btn-enter-boss"><span>提前迎战潮像</span><small>此刻约 ' + Math.round(tf * 100) + '% 气血 · 打不过会入回潮</small></button>') +
        '</div>' +
      '</div>';

    $('#place-back').onclick = function () { save(); App.route = 'hub'; App.placeLocId = null; renderHub(); };
    var ebp = $('#btn-enter-boss'); if (ebp) ebp.onclick = function () { askFight(island); };
    viewRoot().querySelectorAll('[data-spot]').forEach(function (btn) {
      btn.onclick = function () { onSpot(island, loc, btn.getAttribute('data-spot')); };
    });
    fitScenes(); requestAnimationFrame(fitScenes);
  }

  function onSpot(island, loc, spotId) {
    var spot = loc.spots.filter(function (x) { return x.id === spotId; })[0];
    if (!spot) return;
    if (spot.type === 'npc') openDialogue(island, spot.ref);
    else if (spot.type === 'commission') openCommissions(island, spot.ref);
    else if (spot.type === 'shop') openShop(island, null, [spot.ref], spot.label);
    else if (spot.type === 'gamble') openGamble(island, null);
    else if (spot.type === 'dungeon') confirmDungeon(island, spot);
    else if (spot.type === 'scout') scoutIsland(island);
    else if (spot.type === 'special') doSpecialSpot(island, spot);
  }

  function doSpecialSpot(island, spot) {
    var s = App.save;
    var r = JC.doSpecial(s, island.id, spot);
    if (r.already) { toast(r.already); return; }
    save(); renderScene();
    showResultSheet('此间小事', r.title || spot.label, r.text, r.deltas, r.notes, '继 续', closeOverlay);
  }

  function handleTideTrigger(island, tideRes) {
    if (tideRes.forced) { toast('潮退尽了——潮像现出身形！'); startBossFromHub(island, true); return true; }
    if (tideRes.surge) { toast('潮声忽然翻涌——潮像提前现身！'); startBossFromHub(island, false); return true; }
    return false;
  }

  function startBossFromHub(island, forced) {
    var s = App.save;
    var opts = { tideLeft: island.id === 'jingxin' ? null : JC.getHub(s, island.id).tide };
    App.battleIsland = island;
    App.battleKind = island.id === 'jingxin' ? 'jingxin' : 'boss';
    App.mobCtx = null;
    App.battle = JC.Battle.create(s, island, opts);
    save();
    go('battle');
  }

  function challengeJingxin() {
    var s = App.save;
    if (!JC.canChallengeJingxin(s)) { toast('镜心还没浮出来。还差：' + (JC.trueGaps(s).join('、') || '走通镜桥')); return; }
    openOverlay('<div class="sheet dialog">' + sheetHead('镜心 · 第七岛') +
      '<p class="ev-text">六座镜岛都钉完了，六条线索齐了，镜桥上的五波潮影也散了。<br>海面上浮出一座没有灯、没有声音的「自己家」——镜塔底下坐着一个老头，攥着总钉。<br><br>他等了你很久。</p>' +
      '<div class="btn-row"><button class="btn ghost" data-ovx="1">再等等</button><button class="btn primary" id="btn-jx-go">上 岛</button></div></div>', true);
    $('#btn-jx-go').onclick = function () { closeOverlay(); startBossFromHub(D.islandMap.jingxin, false); };
  }

  /* ---------- v6 隐藏关卡：镜桥（5 波潮影 → 镜心） ---------- */
  function bridgeWaves(s) {
    var mb = D.mirrorBridge, sc = 1 + Math.min(s.meta.loops || 0, 6) * 0.025, ac = 1 + Math.min(s.meta.loops || 0, 6) * 0.015;
    return mb.waves.map(function (w, i) {
      return { name: w.name, glyph: w.glyph, title: '镜桥 · 第 ' + (i + 1) + ' / ' + mb.waves.length + ' 波', hp: Math.round(w.hp * sc), atk: Math.round(w.atk * ac), attacks: (w.attacks || ['潮涌']).slice() };
    });
  }
  function confirmBridge() {
    var s = App.save;
    if (!JC.bridgeUnlocked(s)) { toast('镜桥还没显形。还差：' + JC.trueGaps(s).join('、')); return; }
    var mb = D.mirrorBridge, waves = bridgeWaves(s);
    var list = waves.map(function (w, i) { return '<div class="wave-row"><span class="wave-no">' + (i + 1) + '</span><b>' + esc(w.name) + '</b><small>' + w.hp + ' 血 · 攻 ' + w.atk + '</small></div>'; }).join('');
    openOverlay('<div class="sheet dialog">' + sheetHead('镜桥 · 隐藏关卡') +
      '<p class="ev-text">' + esc(mb.desc) + '</p>' +
      '<div class="wave-list">' + list + '</div>' +
      '<p class="ev-text" style="font-size:12.5px;">共 ' + waves.length + ' 波，每清一波回复 ' + Math.round((C.battle.waveHealPct || 0.12) * 100) + '% 生命并进入新回合（重新抽牌、回满潮力）。中途倒下会入回潮。</p>' +
      '<div class="btn-row"><button class="btn ghost" data-ovx="1">再等等</button><button class="btn primary" id="btn-jq-go">上 桥</button></div></div>', true);
    $('#btn-jq-go').onclick = function () { closeOverlay(); startBridge(); };
  }
  function startBridge() {
    var s = App.save, mb = D.mirrorBridge, waves = bridgeWaves(s);
    var pseudo = { id: 'jingqiao', name: '镜桥', accent: mb.accent, glyph: mb.glyph, order: 0,
      boss: { name: waves[0].name, title: waves[0].title, hp: waves[0].hp, atk: waves[0].atk, mechId: 'none', mechName: '潮影', mechHint: '碎镜拼成的影子，没有花招。', attacks: waves[0].attacks } };
    App.battleIsland = pseudo; App.battleKind = 'bridge'; App.mobCtx = null;
    App.battle = JC.Battle.create(s, pseudo, { waves: waves, bridge: true, noWeather: true });
    save();
    go('battle');
  }
  function finishBridgeWin() {
    var s = App.save, b = App.battle;
    s.run.mirrorBridgeCleared = true;
    var hpNow = b ? b.player.hp : s.run.hp;
    s.run.hp = Math.max(1, Math.min(hpNow, JC.derived(s).maxHp));
    s.run.coins += 40;
    var ge = JC.gainExp(s, 30);
    var notes = ['走通镜桥（5 波潮影）', '镜心已可挑战', '镜贝 +40', '经验 +30'].concat(ge.notes);
    save();
    App.battle = null;
    App.tab = 'sea'; App.route = 'life';
    renderLife();
    pushFeed({ kicker: '镜桥 · 走通', text: '五波潮影散在桥板上。桥那头，镜心浮了出来。', deltas: [], notes: notes });
    showResultSheet('镜桥 · 走通', '桥那头是镜心', '最后一波潮影散成碎镜片，桥板一块块接下去，通向那座没有灯、没有声音的岛。', [], notes, '回 镜 海', closeOverlay);
  }

  /* ---------- 委托（在某处地点里遇到的事） ---------- */
  function openCommissions(island, onlyId) {
    var s = App.save, run = s.run, data = D.islandLife[island.id], h = JC.getHub(s, island.id);
    var mult = JC.commissionMul(s, island.id);
    var list = data.commissions.filter(function (c) { return !onlyId || c.id === onlyId; });
    var html = list.map(function (c) {
      var done = h.doneComms.indexOf(c.id) >= 0;
      var coins = Math.round(c.coins * mult);
      var attrVal = run.attrs[c.attr] || 0;
      return '<div class="card"><h4>' + esc(c.title) + (done ? ' <span class="tag">已完成</span>' : '') + '</h4><p>' + esc(c.desc) + '</p>' +
        '<div class="tag-row" style="margin-top:6px;"><span class="tag">' + esc(C.attrNames[c.attr]) + ' ' + attrVal + (attrVal >= 10 ? ' · 大成功线' : '（≥10 大成功）') + '</span><span class="tag">镜贝 ~' + coins + '</span><span class="tag">经验 ' + c.exp + '</span><span class="tag">好感 +' + c.aff + '</span></div>' +
        (done ? '' : '<button class="btn ghost sm" style="margin-top:8px;" data-comm="' + c.id + '">接 下（耗 1 潮）</button>') + '</div>';
    }).join('');
    openOverlay('<div class="sheet">' + sheetHead('手 头 的 事', island.name + ' · 耗 1 潮') + '<div class="list">' + html + '</div>' +
      '<div class="hint">每座岛 4 件委托，每世只能各做一次。不会失败；相关属性 ≥10 会「大成功」（镜贝 ×1.5、经验 +3、好感 +2）。</div></div>');
    overlayRoot().querySelectorAll('[data-comm]').forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute('data-comm');
        var r = JC.doCommission(s, island.id, cid);
        if (!r) { toast('这活已经接过了。'); return; }
        var tide = JC.spendTide(s, island.id);
        save(); renderScene();
        showResultSheet('委托 · ' + (r.big ? '大成功' : '完成'), r.comm.title, r.text, r.deltas, r.notes, '回 去', function () {
          if (!handleTideTrigger(island, tide)) closeOverlay();
        });
      };
    });
  }

  /* ---------- 摊子 / 铺子（集市主题随岛不同） ---------- */
  function openShop(island, lastMsg, keys, title) {
    var s = App.save, run = s.run, data = D.islandLife[island.id], h = JC.getHub(s, island.id);
    var mul = JC.shopMul(s, island.id);
    var shop = (D.islandPlaces[island.id] && D.islandPlaces[island.id].shop) || {};
    var salve = shop.salve || { name: '金创药', desc: '立刻回复 40% 生命' };
    var frag = shop.frag || { name: '模组碎片（随机）', desc: '一枚随机碎片，粗胚或精良' };
    var only = keys && keys.length ? keys : null;
    function row(key, name, desc, price, bought, stock) {
      var left = stock ? (stock - bought) : (bought ? 0 : 1);
      return '<div class="card"><h4>' + esc(name) + (left <= 0 ? ' <span class="tag">已售罄</span>' : '') + '</h4><p>' + esc(desc) + '</p>' +
        '<div class="tag-row" style="margin-top:6px;"><span class="tag">' + price + ' 镜贝</span>' + (stock ? '<span class="tag">余 ' + left + ' 份</span>' : '') + '</div>' +
        (left > 0 ? '<button class="btn ghost sm" style="margin-top:8px;" data-buy="' + key + '">买 下</button>' : '') + '</div>';
    }
    var accId = data.accessory, acc = D.accessories[accId];
    var rows = [];
    if (!only || only.indexOf('salve') >= 0) rows.push(row('salve', salve.name, salve.desc, Math.round(D.shopExtras.salve.price * mul), h.bought.salve || 0, D.shopExtras.salve.stock));
    if (!only || only.indexOf('frag') >= 0) rows.push(row('frag', frag.name, frag.desc, Math.round(D.shopExtras.frag.price * mul), h.bought.frag || 0, 1));
    if (!only || only.indexOf(accId) >= 0) rows.push(row(accId, '护符 · ' + acc.name, acc.desc + '（每岛限一件，可装 2 个护符槽）', Math.round(JC.accPrice(accId) * mul), h.bought[accId] || 0, 1));
    var html = '';
    if (lastMsg) html += '<div class="result-box">' + esc(lastMsg) + '</div>';
    html += '<div class="list">' + rows.join('') + '</div>';
    openOverlay('<div class="sheet">' + sheetHead(esc(title || '摊 子'), island.name + ' · 你的镜贝 ' + run.coins) + html +
      '<div class="hint">本地人出身（' + esc(island.name) + '）在这里买东西 85 折。买护符会自动装进空槽。</div></div>');
    overlayRoot().querySelectorAll('[data-buy]').forEach(function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute('data-buy');
        var r = JC.buyItem(s, island.id, key);
        if (r.err) { toast(r.err); return; }
        save(); renderScene();
        openShop(island, r.text + '（-' + r.price + ' 镜贝）', keys, title);
      };
    });
  }

  /* ---------- 赌局（骰桌 / 戏文 / 鲸 / 铜钱） ---------- */
  function gambleTheme(islandId) {
    var p = D.islandPlaces[islandId];
    if (!p) return null;
    for (var i = 0; i < p.locations.length; i++) {
      var spots = p.locations[i].spots;
      for (var j = 0; j < spots.length; j++) if (spots[j].type === 'gamble') return spots[j];
    }
    return null;
  }
  function openGamble(island, last) {
    var s = App.save, run = s.run, h = JC.getHub(s, island.id);
    var left = Math.max(0, 3 - h.gambles);
    var theme = gambleTheme(island.id) || { title: '赌 局', desc: '押中双倍返还，今日只开三把。', oddLabel: '押单', evenLabel: '押双', oddDesc: '1 / 3 / 5', evenDesc: '2 / 4 / 6', dice: true };
    var lastHtml = '';
    if (last) {
      var face = theme.dice === false ? ((last.die % 2 === 1) ? (theme.faceOdd || '吉') : (theme.faceEven || '否')) : last.die;
      lastHtml = '<div class="result-box"><div class="dice-face' + (theme.dice === false ? ' face-word' : '') + '">' + esc(face) + '</div><b class="' + (last.win ? 'gold' : 'red') + '">' + (last.win ? '你押中了！+' : '押偏了。-') + last.stake + ' 镜贝</b></div>';
    }
    openOverlay('<div class="sheet">' + sheetHead(esc(theme.title || '赌 局'), island.name + ' · 今日余 ' + left + ' 把') + lastHtml +
      '<div class="hint" style="margin:0 0 8px;">' + esc(theme.desc || '') + ' 当前镜贝：<b class="gold">' + run.coins + '</b></div>' +
      '<div class="gamble-grid">' +
        '<div class="card"><h4>' + esc(theme.oddLabel || '押单') + '</h4><p>' + esc(theme.oddDesc || '') + '</p><div class="btn-row" style="margin-top:8px;">' +
          [5, 10, 20].map(function (st) { return '<button class="btn ghost xs" ' + (left <= 0 ? 'disabled' : '') + ' data-gamble="odd:' + st + '">押 ' + st + '</button>'; }).join('') + '</div></div>' +
        '<div class="card"><h4>' + esc(theme.evenLabel || '押双') + '</h4><p>' + esc(theme.evenDesc || '') + '</p><div class="btn-row" style="margin-top:8px;">' +
          [5, 10, 20].map(function (st) { return '<button class="btn ghost xs" ' + (left <= 0 ? 'disabled' : '') + ' data-gamble="even:' + st + '">押 ' + st + '</button>'; }).join('') + '</div></div>' +
      '</div>' +
      '<div class="hint" style="margin-top:8px;">押中双倍返还（净赚同等押注）；每处赌桌今日只开三把。</div></div>');
    overlayRoot().querySelectorAll('[data-gamble]').forEach(function (btn) {
      btn.onclick = function () {
        var p = btn.getAttribute('data-gamble').split(':');
        var r = JC.gamble(s, island.id, p[0], parseInt(p[1], 10), { odd: theme.oddLabel || '单', even: theme.evenLabel || '双' });
        if (r.err) { toast(r.err); return; }
        save(); renderScene();
        openGamble(island, r);
      };
    });
  }

  /* ---------- 对话 ---------- */
  function openDialogue(island, npcId) {
    var s = App.save, run = s.run, data = D.islandLife[island.id];
    var npcRaw = data.npcs.filter(function (n) { return (n.companionId || n.id) === npcId; })[0];
    if (!npcRaw) return;
    var v = JC.npcView(island.id, npcRaw);
    var h = JC.getHub(s, island.id);
    var T = (h.talked || {})[npcId] || {};
    var localOk = run.originId === island.id && !!npcRaw.local;
    var isLocal = run.originId === island.id;
    openOverlay('<div class="sheet dlg-sheet">' +
      '<div class="sheet-head"><div class="sheet-title">' + esc(v.name) + '<small>' + esc(v.role) + '</small></div><button class="sheet-x" data-ovx="1">×</button></div>' +
      '<div class="dlg-hero">' +
        '<div class="cc-avatar md" id="dlg-avatar">' + avatarHtml(npcId, 'smile') + '<span class="emote-slot"></span></div>' +
        '<div class="dlg-hero-main">' +
          '<div class="quote-line" style="margin-top:0;">' + esc(npcRaw.greet) + '</div>' +
          '<button class="btn ghost xs" id="dlg-card" style="margin-top:7px;">看人物卡</button>' +
        '</div>' +
      '</div>' +
      '<div class="list" style="margin-top:10px;">' +
        '<button class="choice" ' + (T.chat ? 'disabled style="opacity:.45;"' : '') + ' data-topic="chat">闲 聊' + (T.chat ? '（聊过了）' : ' <span class="gamble-tag">好感 +4 / 经验</span>') + '</button>' +
        '<button class="choice" ' + (T.ask ? 'disabled style="opacity:.45;"' : '') + ' data-topic="ask">打 听' + (T.ask ? '（问过了）' : ' <span class="gamble-tag">线索 / 情报</span>') + '</button>' +
        (localOk ? '<button class="choice" ' + (T.local ? 'disabled style="opacity:.45;"' : '') + ' data-topic="local">【本地人】' + esc(npcRaw.local.q) + (T.local ? '（聊过了）' : '') + '</button>' : '') +
      '</div>' +
      '<div class="hint">' + (isLocal ? '你是这里的本地人——这座岛的人对你说本地话。' : '（本地话只有本岛出身才说得出口；换一世落在这里试试。）') + ' 对话不耗潮位。</div>' +
    '</div>');
    var cardBtn = document.getElementById('dlg-card');
    if (cardBtn) cardBtn.onclick = function () { openCharacterCard(npcId, island.id); };
    overlayRoot().querySelectorAll('[data-topic]').forEach(function (btn) {
      btn.onclick = function () {
        var topic = btn.getAttribute('data-topic');
        var r = JC.talkNpc(s, island.id, npcId, topic);
        if (!r) return;
        if (r.err) { toast(r.err); return; }
        if (r.already) { toast(r.already); return; }
        save(); renderScene();
        var expr = CA().exprOf(topic);
        var gotClue = r.notes && r.notes.some(function (n) { return /线索/.test(String(n)); });
        var em = topic === 'chat' ? 'note' : (topic === 'ask' ? (gotClue ? 'sparkle' : 'question') : 'heart');
        var reactTxt = topic === 'chat' ? 'TA 说着说着，神色松快下来。' : (topic === 'ask' ? (gotClue ? 'TA 压低声音，把知道的都告诉了你。' : 'TA 认真想了一会儿才开口。') : 'TA 听到乡音，笑得眼睛都弯了。');
        openOverlay('<div class="sheet dlg-sheet">' +
          '<div class="ev-kicker"><span>' + esc(v.name) + ' · ' + ({ chat: '闲聊', ask: '打听', local: '本地话' }[topic]) + '</span><small>' + esc(island.name) + '</small></div>' +
          '<div class="dlg-hero">' +
            '<div class="cc-avatar md">' + avatarHtml(npcId, expr) + '<span class="emote-slot"><span class="emote-bubble">' + CA().emote(em) + '</span></span></div>' +
            '<div class="dlg-hero-main"><div class="dlg-react">' + esc(reactTxt) + '</div><div class="result-text" style="margin:4px 0 0;">' + esc(r.text) + '</div></div>' +
          '</div>' +
          deltaChips(r.deltas) + notesHtml(r.notes) +
          '<div style="height:12px;"></div><div class="btn-row">' +
            '<button class="btn primary" id="btn-dlg-more">再说两句</button>' +
            '<button class="btn ghost" id="btn-dlg-card2">人物卡</button>' +
            '<button class="btn ghost" data-ovx="1">先走了</button>' +
          '</div></div>');
        var c2 = document.getElementById('btn-dlg-card2'); if (c2) c2.onclick = function () { openCharacterCard(npcId, island.id); };
        $('#btn-dlg-more').onclick = function () { openDialogue(island, npcId); };
      };
    });
  }

  /* ---------- 巡岛 / 地洞 ---------- */
  function scoutIsland(island) {
    var s = App.save;
    var r = JC.scoutIsland(s, island.id);
    var tide = JC.spendTide(s, island.id);
    save(); renderScene();
    showResultSheet('细看此处', r.clue ? ('线索 · ' + r.clue.name) : '小有收获', r.text, r.deltas, r.notes, '回 去', function () {
      if (!handleTideTrigger(island, tide)) closeOverlay();
    });
  }

  // v6 地洞波次：3 波，气血/攻击逐波上调，清一波回 12% 生命并进入新回合
  function dungeonWaves(s, mob, depth) {
    var cfg = C.battle, nW = cfg.dungeonWaves || 3;
    var baseHp = (mob.hp + depth * 3 + Math.min(s.meta.loops || 0, 6)) * (cfg.mobHpMul || 2.4);
    var baseAtk = mob.atk + Math.floor(depth * 0.5);
    var hpM = cfg.waveHpMul || [1.0, 1.45, 2.05], atkM = cfg.waveAtkMul || [0.95, 1.1, 1.3];
    var expM = cfg.waveExpMul || [0.8, 1.0, 1.5], coinM = cfg.waveCoinMul || [0.8, 1.0, 1.5];
    var waves = [], exp = 0, coins = 0;
    for (var i = 0; i < nW; i++) {
      var last = i === nW - 1;
      var wn = i === 0 ? mob.name : (last ? '巢主·' + mob.name : '凶·' + mob.name);
      waves.push({
        name: wn, glyph: last ? '王' : (mob.glyph || '洞'), title: '地洞第 ' + (depth + 1) + ' 层 · 第 ' + (i + 1) + ' / ' + nW + ' 波',
        hp: Math.round(baseHp * hpM[Math.min(i, hpM.length - 1)]),
        atk: Math.max(3, Math.round(baseAtk * atkM[Math.min(i, atkM.length - 1)])),
        attacks: (mob.attacks || ['扑咬']).slice()
      });
      exp += Math.round((mob.exp + depth * 2) * expM[Math.min(i, expM.length - 1)]);
      coins += Math.round((mob.coins + depth) * coinM[Math.min(i, coinM.length - 1)]);
    }
    return { waves: waves, exp: exp, coins: coins };
  }

  function confirmDungeon(island, spot) {
    var data = D.islandLife[island.id], h = JC.getHub(App.save, island.id), mob = data.dungeon.mob;
    var dw = dungeonWaves(App.save, mob, h.dungeonDepth || 0);
    var list = dw.waves.map(function (w, i) { return '<div class="wave-row"><span class="wave-no">' + (i + 1) + '</span><b>' + esc(w.name) + '</b><small>' + w.hp + ' 血 · 攻 ' + w.atk + '</small></div>'; }).join('');
    openOverlay('<div class="sheet dialog">' + sheetHead(spot.label || '下地洞') +
      '<p class="ev-text">' + esc(spot.enter || data.dungeon.desc) + '<br>第 ' + ((h.dungeonDepth || 0) + 1) + ' 层，共 ' + dw.waves.length + ' 波，耗 1 潮：</p>' +
      '<div class="wave-list">' + list + '</div>' +
      '<p class="ev-text" style="font-size:12.5px;">每清一波回复 ' + Math.round((C.battle.waveHealPct || 0.12) * 100) + '% 生命，并立刻进入新回合（重新抽牌、回满潮力）。三波全清才有奖励；输了丢几枚镜贝、不丢命。</p>' +
      '<div class="btn-row"><button class="btn ghost" data-ovx="1">再等等</button><button class="btn primary" id="btn-dungeon-yes">下 去</button></div></div>', true);
    $('#btn-dungeon-yes').onclick = function () { closeOverlay(); enterDungeon(island, spot); };
  }

  function enterDungeon(island, spot) {
    var s = App.save, run = s.run;
    App.sceneReturn = { islandId: island.id, route: App.route, locId: App.placeLocId };
    var tide = JC.spendTide(s, island.id);
    save();
    if (handleTideTrigger(island, tide)) return;
    var data = D.islandLife[island.id], h = JC.getHub(s, island.id), mob = data.dungeon.mob;
    var depth = h.dungeonDepth || 0;
    var dw = dungeonWaves(s, mob, depth);
    var w0 = dw.waves[0];
    var pseudo = {
      id: 'mob', name: data.dungeon.name, accent: '#3f7fd0', glyph: mob.glyph || '洞',
      boss: { name: w0.name, title: w0.title, hp: w0.hp, atk: w0.atk, mechId: 'none', mechName: '野性', mechHint: '没有花招，硬碰硬。', attacks: w0.attacks }
    };
    App.battleIsland = pseudo;
    App.battleKind = 'mob';
    App.mobCtx = { islandId: island.id, exp: dw.exp, coins: dw.coins, depth: depth, mobName: mob.name, waves: dw.waves.length };
    App.battle = JC.Battle.create(s, pseudo, { mob: true, waves: dw.waves });
    save();
    go('battle');
  }

  /* ================= 战斗 v5：牌组制 + 动效 ================= */
  function cardTypeName(t) { return t === 'attack' ? '攻击' : t === 'power' ? '能力' : t === 'skill' ? '技能' : '令牌'; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, App.fxFast ? Math.min(16, Math.max(3, ms * 0.05)) : ms); }); }

  function deckOverlay(rigId) {
    var deck = D.decks[rigId], rig = rigOf(rigId);
    if (!deck) return;
    var counts = {};
    deck.cards.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    var order = { attack: 0, skill: 1, power: 2 };
    var list = Object.keys(counts).map(function (id) { return { def: D.cards[id], n: counts[id] }; }).filter(function (x) { return x.def; })
      .sort(function (a, b) { return (a.def.cost - b.def.cost) || (order[a.def.type] - order[b.def.type]) || a.def.name.localeCompare(b.def.name); });
    var html = list.map(function (x) {
      var d = x.def;
      return '<div class="deck-row t-' + d.type + '"><div class="dr-cost">' + d.cost + '</div><div class="dr-main"><b>' + esc(d.name) + ' <em>×' + x.n + '</em><span class="dr-type">' + cardTypeName(d.type) + (d.retain ? ' · 保留' : '') + '</span></b><p>' + esc(d.desc) + '</p></div></div>';
    }).join('');
    var tokList = Object.keys(D.tokenCards).map(function (k) { var t = D.tokenCards[k]; return '<div class="deck-row t-token"><div class="dr-cost">' + (t.cost || 0) + '</div><div class="dr-main"><b>' + esc(t.name) + '<span class="dr-type">令牌</span></b><p>' + esc(t.desc) + '</p></div></div>'; }).join('');
    openOverlay('<div class="sheet">' + sheetHead('牌组 · ' + esc(deck.name), esc(rig.name) + ' · ' + deck.cards.length + ' 张') +
      '<div class="hint" style="margin:0 0 8px;">' + esc(deck.guide) + '</div>' +
      '<div class="deck-list">' + html + '</div>' +
      '<div class="sec-label" style="margin-top:10px;">战况令牌 <small>不入牌组、不占手牌上限</small></div>' +
      '<div class="deck-list">' + tokList + '</div>' +
      '<div class="hint">规则：每回合 +3 潮力、抽 2 张（首回合抽 5 张）；手牌跨回合保留，上限 = 6 + 已装配模组数（最多 9 张）。</div></div>');
  }

  /* ---------- 战斗界面小工具 ---------- */
  function layerEl() { return document.getElementById('bfx-layer'); }
  function rectOf(el) {
    var l = layerEl(); if (!el || !l) return null;
    var r = el.getBoundingClientRect(), lr = l.getBoundingClientRect();
    return { cx: r.left - lr.left + r.width / 2, cy: r.top - lr.top + r.height / 2, x: r.left - lr.left, y: r.top - lr.top, w: r.width, h: r.height };
  }
  function floatText(text, x, y, cls) {
    if (App.fxFast) return;
    var l = layerEl(); if (!l) return;
    var f = document.createElement('div');
    f.className = 'fx-float ' + (cls || '');
    f.textContent = text;
    f.style.left = x + 'px'; f.style.top = y + 'px';
    l.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1000);
  }
  function burst(x, y, color, count) {
    if (App.fxFast) return;
    var l = layerEl(); if (!l) return;
    for (var i = 0; i < count; i++) {
      var p = document.createElement('i');
      p.className = 'fx-p';
      var ang = Math.random() * Math.PI * 2, dist = rnd(26, 78);
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * dist - 12 + 'px');
      p.style.setProperty('--c', color || '#f0cf8e');
      p.style.setProperty('--s', rnd(3, 7).toFixed(1) + 'px');
      l.appendChild(p);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 680); })(p);
    }
  }
  function slashFx(x, y, variant, color) {
    if (App.fxFast) return;
    var l = layerEl(); if (!l) return;
    var d = document.createElement('div');
    d.className = 'fx-slash v-' + (variant || 'slash');
    d.style.left = x + 'px'; d.style.top = y + 'px';
    d.style.color = color || '#f6e7c8';
    var svg = '';
    if (variant === 'bite') {
      svg = '<svg viewBox="0 0 100 100"><path d="M6 30 L18 46 L26 24 L38 44 L48 22 L58 44 L70 26 L80 46 L94 30 L92 42 L8 42 Z"/><path d="M6 70 L18 54 L26 76 L38 56 L48 78 L58 56 L70 74 L80 54 L94 70 L92 58 L8 58 Z"/></svg>';
    } else if (variant === 'heavy') {
      svg = '<svg viewBox="0 0 100 100"><path d="M4 62 C 26 24, 64 16, 96 40"/><path d="M12 80 C 40 44, 70 38, 98 60"/><circle cx="50" cy="50" r="34"/></svg>';
    } else if (variant === 'pulse') {
      svg = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="18"/><path d="M50 4 L50 22 M50 78 L50 96 M4 50 L22 50 M78 50 L96 50"/></svg>';
    } else {
      svg = '<svg viewBox="0 0 100 100"><path d="M8 14 C 36 34, 64 60, 94 88"/><path d="M22 4 C 48 26, 72 52, 98 70"/><path d="M2 36 C 24 54, 44 76, 58 96"/></svg>';
    }
    d.innerHTML = svg;
    l.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 560);
  }
  function ringFx(x, y, color) {
    if (App.fxFast) return;
    var l = layerEl(); if (!l) return;
    for (var i = 0; i < 2; i++) {
      var d = document.createElement('i');
      d.className = 'fx-ring';
      d.style.left = x + 'px'; d.style.top = y + 'px';
      d.style.borderColor = color || '#cfc4ff';
      d.style.animationDelay = (i * 100) + 'ms';
      l.appendChild(d);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 800); })(d);
    }
  }
  function flashOverlay(cls) {
    if (App.fxFast) return;
    var l = layerEl(); if (!l) return;
    var d = document.createElement('div');
    d.className = 'fx-flash ' + (cls || 'red');
    l.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 420);
  }
  function classFor(el, cls, ms) {
    if (!el || App.fxFast) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms || 420);
  }
  function banner(text, sub, cls) {
    if (App.fxFast) return;
    var l = layerEl(); if (!l) return;
    var d = document.createElement('div');
    d.className = 'fx-banner ' + (cls || '');
    d.innerHTML = '<b>' + esc(text) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '');
    l.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1150);
  }
  function setBar(el, after, max) {
    if (!el) return;
    var pct = Math.max(0, Math.min(100, (after / max) * 100));
    var fill = el.querySelector('.fill'), ghost = el.querySelector('.ghost'), span = el.querySelector('span');
    if (fill) fill.style.width = pct + '%';
    if (ghost) ghost.style.width = pct + '%';
    if (span) span.textContent = Math.max(0, Math.round(after)) + ' / ' + max;
  }
  function updateBossHp(after, max) { setBar(document.getElementById('boss-hp'), after, max); }
  function updateEliteHp(after, max) { setBar(document.getElementById('elite-hp'), after, max); }
  function updatePlayerHp(after, max) { setBar(document.getElementById('player-hp'), after, max); }
  function updateBlockBadge(v) {
    var el = document.getElementById('player-block'); if (!el) return;
    el.style.display = v > 0 ? '' : 'none';
    var bEl = el.querySelector('b'); if (bEl) bEl.textContent = v;
  }
  function updateEnergy(v, max) {
    var el = document.getElementById('b-energy'); if (!el) return;
    var bEl = el.querySelector('b'); if (bEl) bEl.textContent = v;
    el.classList.toggle('zero', v <= 0);
    classFor(el, 'pulse', 420);
  }
  function updateCoins(v) { var el = document.getElementById('b-coins'); if (el) el.textContent = v; }

  function bindHoldAction(el, needMs, onDone, onEarly) {
    var start = 0, raf = null, done = false, fill = el.querySelector('.fill');
    function tick() {
      var p = Math.min(1, (Date.now() - start) / needMs);
      if (fill) fill.style.width = (p * 100) + '%';
      if (p >= 1) { done = true; cleanup(); onDone(); return; }
      raf = requestAnimationFrame(tick);
    }
    function cleanup() { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel); el.removeEventListener('pointerleave', cancel); if (raf) cancelAnimationFrame(raf); raf = null; }
    function down(e) { e.preventDefault(); if (el.hasAttribute('disabled')) return; start = Date.now(); done = false; try { el.setPointerCapture(e.pointerId); } catch (err) {} raf = requestAnimationFrame(tick); }
    function up(e) {
      if (!start) return;
      start = 0;
      if (raf) cancelAnimationFrame(raf); raf = null;
      cleanup();
      if (!done) { if (fill) fill.style.width = '0%'; onEarly(); rebind(); }
    }
    function cancel() { start = 0; if (raf) cancelAnimationFrame(raf); raf = null; cleanup(); if (fill) fill.style.width = '0%'; rebind(); }
    function rebind() { setTimeout(function () { bindHoldAction(el, needMs, onDone, onEarly); }, 0); }
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel); el.addEventListener('pointerleave', cancel);
  }

  function castFx(def, el) {
    if (App.fxFast || !el) return;
    var r = rectOf(el), l = layerEl(); if (!r || !l) return;
    var d = document.createElement('div');
    d.className = 'fx-cast t-' + (def.type || 'skill');
    d.style.left = r.cx + 'px'; d.style.top = (r.cy - 10) + 'px';
    d.innerHTML = '<i class="ring"></i><i class="ring r2"></i><b>' + esc(def.glyph || def.name.charAt(0)) + '</b>';
    l.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 720);
  }
  function bossSkillFx(b, rb, rp, name, big) {
    if (App.fxFast || !rb || !rp) return;
    var l = layerEl(); if (!l) return;
    var islandId = b.islandId;
    var glyphMap = { yongzhou: '灯', huiyin: '钟', daoxuan: '镜', zhiyue: '光', tingfeng: '潮', yiwang: '名', jingxin: '守', mob: '咬', jingqiao: '镜' };
    var colorMap = { yongzhou: '#ffb45e', huiyin: '#9fb6ff', daoxuan: '#9fe0ff', zhiyue: '#ffe2a0', tingfeng: '#7fd3e6', yiwang: '#c3b0ff', jingxin: '#f0cf8e', mob: '#f0b56a', jingqiao: '#cfe3ff' };
    var g = glyphMap[islandId] || '潮';
    var col = (b.islandId === 'jingxin' && b.scripted) ? '#c9c2b0' : (colorMap[islandId] || '#f0cf8e');
    if (islandId === 'jingxin' && !b.scripted) g = b.mech.guardianPhase === 3 ? '潮' : b.mech.guardianPhase === 2 ? '失' : '推';
    var dx = rp.cx - rb.cx, dy = rp.cy - rb.cy, dist = Math.max(60, Math.sqrt(dx * dx + dy * dy)), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    // 光束
    var st = document.createElement('div');
    st.className = 'fx-streak' + (big ? ' big' : '');
    st.style.left = rb.cx + 'px'; st.style.top = rb.cy + 'px';
    st.style.width = dist + 'px'; st.style.transform = 'rotate(' + ang + 'deg)';
    st.style.setProperty('--c', col);
    l.appendChild(st);
    setTimeout(function () { if (st.parentNode) st.parentNode.removeChild(st); }, 460);
    // 技能字印飞向玩家
    var ch = document.createElement('div');
    ch.className = 'fx-skillchar' + (big ? ' big' : '');
    ch.textContent = g;
    ch.style.left = rb.cx + 'px'; ch.style.top = rb.cy + 'px';
    ch.style.color = col;
    ch.style.setProperty('--tx', dx + 'px'); ch.style.setProperty('--ty', dy + 'px');
    l.appendChild(ch);
    setTimeout(function () { if (ch.parentNode) ch.parentNode.removeChild(ch); }, 560);
    // 镜心：镜海倒灌 / 失名潮涌 —— 整屏潮水
    if (islandId === 'jingxin') {
      var tide = document.createElement('div');
      tide.className = 'fx-tide' + (b.mech.guardianPhase >= 3 ? ' deep' : '');
      l.appendChild(tide);
      setTimeout(function () { if (tide.parentNode) tide.parentNode.removeChild(tide); }, 780);
    }
  }

  function flyCard(srcEl, def, targetEl, isAttack) {
    if (App.fxFast || !srcEl) return;
    var r = srcEl.getBoundingClientRect();
    var t = targetEl ? targetEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: 240, width: 0, height: 0 };
    var clone = document.createElement('div');
    clone.className = 'fly-card t-' + def.type;
    clone.innerHTML = srcEl.innerHTML;
    clone.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;margin:0;pointer-events:none;z-index:99;transition:transform .2s cubic-bezier(.2,.7,.3,1),opacity .22s ease;transform-origin:center;';
    document.body.appendChild(clone);
    var dx = (t.left + t.width / 2) - (r.left + r.width / 2);
    var dy = (t.top + t.height / 2) - (r.top + r.height / 2);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        clone.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + (isAttack ? 1.3 : 0.55) + ') rotate(' + (isAttack ? 8 : -6) + 'deg)';
        clone.style.opacity = isAttack ? '0.95' : '0';
      });
    });
    setTimeout(function () { if (clone.parentNode) clone.parentNode.removeChild(clone); }, 330);
  }

  /* ---------- 手牌渲染 ---------- */
  function estimateCard(b, def) {
    if (!def || def.type !== 'attack') return '';
    var p = b.player, atk = p.atk, h = 1 + (p.hunger || 0) * 0.08, sum = 0, segs = 0;
    (def.fx || []).forEach(function (f) {
      if (f.t === 'dmg' && JC.Battle._cond(b, f.when, { atkBefore: b.turn.attacks })) { sum += f.mult * (f.hits || 1) * h; segs += (f.hits || 1); }
    });
    if (def.sp === 'chongzou') { sum = Math.max(sum, 0.8 * h); segs = Math.max(segs, 1); }
    if (!sum) return '';
    var total = Math.round(atk * sum + (p.str || 0) * segs);
    var red = JC.Battle._bossReduce ? JC.Battle._bossReduce(b) : { mul: 1 };
    if (red.parts && red.parts.length) total = Math.round(total * red.mul);
    return '≈' + Math.max(1, total);
  }

  function handCardHtml(b, card, idx, n, innerW, selUid, deal) {
    var def = card.def;
    var chk = JC.Battle.cardPlayable(b, card);
    var cls = 'hcard t-' + def.type + (chk.ok ? '' : ' dis') + (selUid === card.uid ? ' sel' : '') + (def.retain ? ' retain' : '') + (deal ? ' deal' : '');
    var step = n > 1 ? Math.min(72, (innerW - 102) / (n - 1)) : 0;
    var overlap = n > 1 ? Math.max(0, 102 - step) : 0;
    var mid = (n - 1) / 2;
    var rot = (idx - mid) * 2.0;
    var ty = Math.abs(idx - mid) * 2.2;
    var est = estimateCard(b, def);
    var style = '--i:' + idx + ';--rot:' + rot.toFixed(2) + 'deg;--ty:' + ty.toFixed(1) + 'px;margin-left:' + (idx > 0 ? (-overlap).toFixed(1) + 'px' : '0') + ';z-index:' + (idx + 1) + ';';
    return '<div class="' + cls + '" data-card="' + card.uid + '" style="' + style + '">' +
      '<div class="hc-cost">' + (def.cost || 0) + '</div>' +
      '<div class="hc-name">' + esc(def.name) + '</div>' +
      '<div class="hc-art"><i class="hc-ring"></i><span class="hc-glyph">' + esc(def.glyph || def.name.charAt(0)) + '</span></div>' +
      '<div class="hc-type">' + cardTypeName(def.type) + (def.retain ? '·保留' : '') + (est ? ' · ' + est : '') + '</div>' +
      '<div class="hc-desc">' + esc(def.desc) + '</div>' +
    '</div>';
  }

  function renderBattle() {
    var b = App.battle, island = App.battleIsland || D.islandMap[b.islandId];
    if (!b) { go('hub'); return; }
    setBg('bg-dark');
    var isMob = !!b.isMob;
    var bossPct = b.scripted ? 100 : Math.max(0, b.boss.hp / b.boss.maxHp * 100);
    var pHpct = Math.max(0, b.player.hp / b.player.maxHp * 100);
    var bossHpText = b.scripted ? '∞' : (Math.max(0, b.boss.hp) + ' / ' + b.boss.maxHp);
    var intent = JC.Battle.intent(b);
    var statusAll = JC.Battle.status(b);
    var bossChips = [], rigChips = [];
    statusAll.forEach(function (t) {
      if (/^(改写值|余响·|触发槽|精英·|精英已|腹袋)/.test(t)) rigChips.push(t); else bossChips.push(t);
    });
    var p = b.player;
    if (p.str > 0) rigChips.unshift('力 +' + p.str);
    if (p.hunger > 0) rigChips.unshift('馋 ×' + p.hunger + '（攻击 +' + (p.hunger * 8) + '%）');
    if (b.mech.expose) bossChips.unshift('破绽！你的伤害 +25%');
    if (b.mech.surge) bossChips.unshift('潮涌！它的力道 +30%');
    if (b.boss.marked > 0) bossChips.push('标记 ' + b.boss.marked + ' 回合（受伤 +30%）');
    if (b.boss.weakTurns > 0) bossChips.push('虚弱 ' + b.boss.weakTurns + ' 回合（力道 -25%）');
    var bossChipsHtml = bossChips.filter(Boolean).map(function (t) {
      var cls = 'b-chip';
      if (/破绽/.test(t)) cls += ' gold';
      else if (/潮涌/.test(t)) cls += ' red';
      else if (/灯灭|场黑/.test(t)) cls += ' dim';
      else if (/拍子|追光/.test(t)) cls += ' warm';
      else if (/被收走/.test(t)) cls += ' red';
      return '<span class="' + cls + '">' + esc(t) + '</span>';
    }).join('');
    var rigChipsHtml = rigChips.filter(Boolean).map(function (t) {
      var cls = 'b-chip';
      if (/^改写值/.test(t)) cls += ' gold';
      else if (/^余响|^触发槽/.test(t)) cls += ' violet';
      else if (/^精英|^腹袋/.test(t)) cls += ' warm';
      else if (/^力/.test(t)) cls += ' red';
      else if (/^馋/.test(t)) cls += ' warm';
      return '<span class="' + cls + '">' + esc(t) + '</span>';
    }).join('');

    var elite = (b.rigId === 'glutton' && b.rigState.elite) ? b.rigState.elite : null;
    var hand = b.hand || [];
    var n = hand.length;
    var innerW = Math.min(window.innerWidth || 430, 460) - 58;
    var deal = !!App.dealPending; App.dealPending = false;
    var selUid = App.selCard;
    var handHtml = hand.map(function (c, i) { return handCardHtml(b, c, i, n, innerW, selUid, deal); }).join('');
    if (!n) handHtml = '<div class="hand-empty">手里没牌了——结束回合，下回合抽 2 张。</div>';

    var tokensHtml = (b.tokens || []).map(function (t) {
      var dis = b.status !== 'active' || b.energy < (t.cost || 0) || (t.id === 'wager' && (p.wagerUsed || p.coins < 6));
      return '<button class="tok-chip' + (t.id === 'wager' ? ' wager' : '') + '" data-token="' + t.id + '" ' + (dis ? 'disabled' : '') + ' title="' + esc(t.desc) + '"><i>' + (t.cost || 0) + '</i><b>' + esc(t.name) + '</b></button>';
    }).join('');
    if (b.trueBattle && b.mech.guardianPhase === 3) {
      tokensHtml += '<button class="tok-chip pull" id="btn-pull" data-act="pull"><span class="fill"></span><i>钉</i><b>起钉</b><small>按住再松开</small></button>';
    }

    var eliteHtml = '';
    if (elite) {
      var epct = elite.alive ? Math.max(0, elite.hp / elite.maxHp * 100) : 0;
      eliteHtml = '<div class="enemy elite' + (elite.alive ? '' : ' dead') + '" id="elite-sprite">' +
        (elite.alive ? '<div class="intent mini"><i>咬</i><b>' + elite.atk + '</b><small>' + esc(elite.name) + '</small></div>' : '<div class="intent mini stun"><i>空</i><small>已被吞掉</small></div>') +
        '<div class="enemy-avatar sm"><b>' + esc(elite.name.replace('精英·', '').charAt(0)) + '</b></div>' +
        '<div class="hpbar elite-hp" id="elite-hp"><i class="ghost" style="width:' + epct + '%"></i><i class="fill" style="width:' + epct + '%"></i><span>' + (elite.alive ? Math.max(0, elite.hp) + ' / ' + elite.maxHp : '已被吞掉') + '</span></div>' +
      '</div>';
    }
    if (b.islandId === 'yongzhou' && !b.mech.lit) b._stageDark = true;

    var hintLine = '';
    if (b.trueBattle && b.mech.guardianPhase === 3) hintLine = T.trueBattle.pullHold + '——长按，再松开。';
    else if (b.scripted) hintLine = '他只是在送你回去。';
    else if (b.trueBattle && b.mech.guardianPhase === 1) hintLine = T.trueBattle.phase1Hint;
    else if (b.trueBattle && b.mech.guardianPhase === 2) hintLine = T.trueBattle.phase2Hint;
    else if (isMob) hintLine = '地洞共 ' + (b.waveTotal || 1) + ' 波：清一波回 ' + Math.round((C.battle.waveHealPct || 0.12) * 100) + '% 生命并进入新回合；全清才有奖励。';
    else if (b.bridge) hintLine = '镜桥 ' + b.waveTotal + ' 波潮影——全部击败，镜心就在桥那头。';
    else if (b.islandId === 'zhiyue' && b.mech.demand) hintLine = '追光要你这一回合打出「' + (b.mech.demand === 'attack' ? '攻击牌' : '守势牌（技能/能力）') + '」，演对班主顿一下并掉 10 血。';
    else if (b.islandId === 'huiyin' && b.round % 8 === 0) hintLine = '第八拍——破拍！这一回合攻击牌伤害 +50%，还能打断它一拍。';
    else if (b.islandId === 'yiwang' && b.mech.stolen && b.mech.stolen.length) hintLine = '「' + b.mech.stolenName + '」这个名字被收走了——用令牌「喊回」抢回来。';
    if (!hintLine) {
      if (b.rigId === 'undecided') hintLine = '攒改写值到 2/4/6/9/12：局内解锁槽位、提升槽位品质（每枚模组还 +1 手牌上限）。';
      else if (b.rigId === 'echo') hintLine = '每 3 次命中复现上次命中（40%）；每 3 次受击复现上次受击（35% 并回 2 血）；增益让下次复现更狠。';
      else if (b.rigId === 'glutton') hintLine = '用「吞噬」咬死精英潮兽：掉 1 枚随机模组碎片、回血、腹袋扩容。';
    }
    var lastLog = b.log.length ? b.log[b.log.length - 1] : null;
    var waveTag = b.waveTotal > 1 ? ' · 第 ' + (b.waveIndex + 1) + '/' + b.waveTotal + ' 波' : '';
    var placeName = isMob ? ('地洞 · 野怪' + waveTag) : (b.bridge ? ('镜桥 · 隐藏关卡' + waveTag) : (island.name + ' · 潮像' + waveTag));

    viewRoot().innerHTML =
      '<div class="screen screen-battle' + (b.islandId === 'yongzhou' && !b.mech.lit ? ' light-off' : '') + '" style="--accent:' + island.accent + ';" id="b-screen">' +
        '<div class="bfx-layer" id="bfx-layer"></div>' +
        '<div class="b-top">' +
          '<span class="b-place">' + esc(placeName) + '</span>' +
          '<span class="b-round">第 ' + b.round + ' 回合' + (b.weather ? ' · 天象 ' + esc(b.weather.name) : '') + '</span>' +
          '<button class="b-logbtn" id="btn-blog">战报</button>' +
        '</div>' +
        '<div class="b-ticker"><i class="tk-dot"></i><span id="tk-text">' + esc(lastLog ? lastLog.text : '') + '</span></div>' +
        '<div class="b-stage" id="b-stage">' +
          '<div class="stage-moon"></div>' +
          '<div class="stage-motes"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
          '<div class="stage-water"></div>' +
          '<div class="stage-fog f1"></div><div class="stage-fog f2"></div>' +
          '<div class="stage-spot" id="stage-spot"></div>' +
          '<div class="stage-darkmask" id="stage-darkmask"></div>' +
          eliteHtml +
          '<div class="enemy boss" id="boss-sprite">' +
            '<div class="intent' + (intent.stun ? ' stun' : '') + '" id="boss-intent"><i>' + (intent.stun ? '停' : (b.scripted ? '推' : '攻')) + '</i>' + (intent.stun ? '' : '<b>' + intent.dmg + '</b>') + '<small>' + esc(intent.name) + '</small></div>' +
            '<div class="enemy-avatar"><b>' + esc(b.glyph || island.glyph) + '</b></div>' +
            '<div class="enemy-name"><b>' + esc(b.bossName) + '</b><small>' + esc(b.bossTitle) + '</small></div>' +
            '<div class="hpbar enemy-hp" id="boss-hp"><i class="ghost" style="width:' + bossPct + '%"></i><i class="fill" style="width:' + bossPct + '%"></i><span>' + bossHpText + '</span></div>' +
            '<div class="enemy-status">' + bossChipsHtml + '</div>' +
          '</div>' +
          '<div class="b-hero" id="player-sprite">' +
            '<div class="block-badge" id="player-block" style="display:' + (p.block > 0 ? '' : 'none') + ';"><b>' + (p.block || 0) + '</b><small>护盾</small></div>' +
            '<div class="hero-seal avatar">' + CA().avatar('me', 'smile') + '</div>' +
            '<div class="hero-info">' +
              '<div class="hero-name"><b>' + esc(p.rig.name) + '</b><small id="hero-guard"></small></div>' +
              '<div class="hpbar player" id="player-hp"><i class="ghost" style="width:' + pHpct + '%"></i><i class="fill" style="width:' + pHpct + '%"></i><span>' + Math.max(0, Math.round(p.hp)) + ' / ' + p.maxHp + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="stage-hint" id="stage-hint">' + esc(hintLine) + '</div>' +
        '</div>' +
        '<div class="b-rigbar" id="b-rigbar">' + (rigChipsHtml || '<span class="b-chip dim">' + esc(b.player.rig.sub) + '</span>') + (b.helpers && b.helpers.length ? '<span class="b-chip gold">撑锚：' + b.helpers.map(function (h) { return esc(h.name); }).join('、') + '</span>' : '') + '</div>' +
        '<div class="b-tokens" id="b-tokens">' + tokensHtml + '</div>' +
        '<div class="b-hand-wrap">' +
          '<div class="sel-tip" id="sel-tip">' + (selUid ? '已选中——再点一次，或向上拖，打出' : '点牌选中 · 再点或上拖打出 · 令牌在牌列上方') + '</div>' +
          '<div class="hand-fan" id="b-hand">' + handHtml + '</div>' +
        '</div>' +
        '<div class="b-controls">' +
          '<div class="energy-orb' + (b.energy <= 0 ? ' zero' : '') + '" id="b-energy"><b>' + b.energy + '</b><small>/' + b.maxEnergy + ' 潮力</small></div>' +
          '<div class="pile-info">' +
            '<div class="row"><span>摸牌 <b id="pile-draw">' + b.drawPile.length + '</b></span><span>弃牌 <b id="pile-discard">' + b.discardPile.length + '</b></span><span>手牌 <b>' + n + '</b>/' + JC.Battle.handCap(b) + '</span></div>' +
            '<div class="row"><span>镜贝 <b id="b-coins">' + p.coins + '</b></span><span>基础 6 + 模组 ' + JC.Battle.handBonus(b) + ' 张</span></div>' +
          '</div>' +
          '<button class="btn-endturn" id="btn-endturn">结束回合</button>' +
        '</div>' +
      '</div>';

    // 绑定
    var logBtn = $('#btn-blog'); if (logBtn) logBtn.onclick = openBattleLog;
    var st = $('#b-stage'); if (st) { var t = $('#tk-text'); }
    viewRoot().querySelectorAll('.hcard').forEach(bindHandCard);
    viewRoot().querySelectorAll('.tok-chip[data-token]').forEach(function (btn) {
      btn.onclick = function () { doUseToken(btn.getAttribute('data-token')); };
    });
    var eb = $('#btn-endturn'); if (eb) eb.onclick = doEndTurn;
    var pb = $('#btn-pull'); if (pb) bindHoldAction(pb, 700, doPull, function () { toast('握住总钉，别急——再久一点。'); });
  }

  function openBattleLog() {
    var b = App.battle; if (!b) return;
    var lines = b.log.slice(-90).map(function (l) { return '<div class="log-line ' + l.kind + '">' + esc(l.text) + '</div>'; }).join('');
    openOverlay('<div class="sheet">' + sheetHead('战 报', esc(b.bossName) + ' · 第 ' + b.round + ' 回合') + '<div class="battle-log-full">' + lines + '</div></div>');
    var el = overlayRoot().querySelector('.battle-log-full'); if (el) el.scrollTop = el.scrollHeight;
  }

  function selectCard(uid) {
    App.selCard = uid || null;
    viewRoot().querySelectorAll('.hcard').forEach(function (el) {
      el.classList.toggle('sel', !!App.selCard && el.getAttribute('data-card') === App.selCard);
    });
    var tip = $('#sel-tip');
    if (tip) tip.textContent = App.selCard ? '已选中「' + (function () { var b = App.battle; var c = b && b.hand.filter(function (x) { return x.uid === App.selCard; })[0]; return c ? c.def.name : ''; })() + '」——再点一次，或向上拖，打出' : '点牌选中 · 再点或上拖打出 · 令牌在牌列上方';
  }

  function bindHandCard(el) {
    var uid = el.getAttribute('data-card');
    var sx = 0, sy = 0, moved = false, pid = null, dragging = false;
    el.addEventListener('pointerdown', function (e) {
      if (App.busy || (App.battle && App.battle.status !== 'active')) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; dragging = true;
      try { el.setPointerCapture(pid); } catch (err) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (moved) {
        el.classList.add('dragging');
        el.style.transform = 'translate(' + dx + 'px,' + (dy < 0 ? dy : dy * 0.25) + 'px) rotate(0deg) scale(1.08)';
        el.classList.toggle('willplay', dy < -44);
      }
    });
    function finish(e, cancel) {
      if (!dragging) return;
      dragging = false;
      var dy = e.clientY - sy;
      var wasMoved = moved;
      el.classList.remove('dragging', 'willplay');
      el.style.transform = '';
      el._pHandled = true; App._lastPointerTs = Date.now(); setTimeout(function () { el._pHandled = false; }, 60);
      if (cancel) { return; }
      if (wasMoved && dy < -44) { doPlayCard(uid); return; }
      if (!wasMoved) {
        if (App.selCard === uid) doPlayCard(uid); else selectCard(uid);
      }
    }
    el.addEventListener('pointerup', function (e) { if (e.pointerId === pid) finish(e, false); });
    el.addEventListener('pointercancel', function (e) { if (e.pointerId === pid) finish(e, true); });
    el.addEventListener('click', function () {
      if (el._pHandled) { el._pHandled = false; return; }
      if (Date.now() - (App._lastPointerTs || 0) < 500) return; // 触屏 pointer 之后浏览器补发的 click，忽略
      if (App.busy) return;
      if (App.selCard === uid) doPlayCard(uid); else selectCard(uid);
    });
  }

  /* ---------- 事件 → 动效 ---------- */
  async function handleEvent(e) {
    var b = App.battle; if (!b) return;
    var bossEl = document.getElementById('boss-sprite'), eliteEl = document.getElementById('elite-sprite'),
      playerEl = document.getElementById('player-sprite'), stageEl = document.getElementById('b-stage');
    var rp = rectOf(playerEl), rb = rectOf(bossEl), re = rectOf(eliteEl);
    switch (e.t) {
      case 'card': case 'token': return;
      case 'waveClear':
        banner('第 ' + (e.index + 1) + ' 波 · 清 空', '下一波潮影正在浮上来', 'warm');
        if (rb) { burst(rb.cx, rb.cy, '#f0cf8e', 20, 100); ringFx(rb.cx, rb.cy, '#f0cf8e'); }
        classFor(bossEl, 'shake-lg', 360);
        return wait(560);
      case 'waveStart': {
        banner('第 ' + (e.index + 1) + ' / ' + e.total + ' 波', e.name, 'phase');
        var bNameEl = document.querySelector('#boss-sprite .enemy-name b');
        if (bNameEl) bNameEl.textContent = e.name;
        var bTitleEl = document.querySelector('#boss-sprite .enemy-name small');
        if (bTitleEl) bTitleEl.textContent = '第 ' + (e.index + 1) + ' / ' + e.total + ' 波';
        var avEl = document.querySelector('#boss-sprite .enemy-avatar b');
        if (avEl && e.glyph) avEl.textContent = e.glyph;
        var plEl = document.querySelector('.b-place');
        if (plEl) plEl.textContent = plEl.textContent.replace(/第 \d+\/\d+ 波/, '第 ' + (e.index + 1) + '/' + e.total + ' 波');
        var rgEl = document.getElementById('b-rigbar');
        var hpEl = document.getElementById('boss-hp');
        if (hpEl) { var spEl = hpEl.querySelector('span'); if (spEl) spEl.textContent = e.hp + ' / ' + e.hp; setBar(hpEl, e.hp, e.hp); }
        if (rb) { burst(rb.cx, rb.cy, '#cfe3ff', 16, 90); flashOverlay('blue'); }
        if (e.heal > 0 && rp) { floatText('+' + e.heal + ' 生命', rp.cx, rp.cy - 36, 'heal'); updatePlayerHp(e.hpAfter, e.hpMax); }
        return wait(680);
      }
      case 'hit': {
        if (e.target === 'boss') {
          var c1 = rb || { cx: 250, cy: 160 };
          if (e.blockedAll) {
            floatText('被按住了', c1.cx, c1.cy - 34, 'blocked');
            slashFx(c1.cx, c1.cy, 'heavy', '#f0cf8e'); classFor(bossEl, 'shake-sm', 280);
            return wait(170);
          }
          var kind = e.kind || 'attack';
          var v = kind === 'echo' ? 'echo' : (kind === 'bite' || kind === 'devour') ? 'bite' : (kind === 'reflect' || kind === 'counter') ? 'pulse' : (e.crit ? 'heavy' : 'slash');
          var col = kind === 'echo' ? '#c6bdf6' : (kind === 'reflect' || kind === 'counter') ? '#9fc4ff' : (kind === 'bite' || kind === 'devour') ? '#f0b56a' : '#f6e7c8';
          if (v === 'echo') ringFx(c1.cx, c1.cy, '#c6bdf6'); else slashFx(c1.cx + rnd(-14, 14), c1.cy + rnd(-12, 12), v, col);
          burst(c1.cx, c1.cy, col, e.crit ? 16 : 9);
          classFor(bossEl, e.crit ? 'shake-lg' : 'shake-sm', e.crit ? 380 : 280);
          classFor(bossEl, 'hit-flash', 150);
          var dc = 'dmg-boss' + (e.crit ? ' crit' : '') + (kind === 'echo' ? ' echo' : '') + (kind === 'reflect' || kind === 'counter' ? ' blue' : '') + (kind === 'stage' ? ' gold' : '');
          floatText('-' + e.dmg, c1.cx + rnd(-18, 18), c1.cy - 24, dc);
          if (e.label && kind !== 'attack') floatText(e.label, c1.cx, c1.cy - 62, 'tag ' + (kind === 'echo' ? 'echo' : ''));
          if (e.crit) { floatText('会 心', c1.cx + rnd(-10, 10), c1.cy - 96, 'crit-tag'); flashOverlay('gold'); }
          updateBossHp(e.hpAfter, e.hpMax);
          return wait(e.crit ? 360 : kind === 'echo' ? 250 : 215);
        }
        if (e.target === 'elite' && re) {
          var ve = e.kind === 'devour' ? 'bite' : 'slash';
          var ce = e.kind === 'devour' ? '#f6cf8e' : '#e6a23c';
          slashFx(re.cx + rnd(-8, 8), re.cy + rnd(-8, 8), ve, ce);
          burst(re.cx, re.cy, ce, e.kind === 'devour' ? 12 : 7);
          classFor(eliteEl, 'shake-sm', 260); classFor(eliteEl, 'hit-flash', 140);
          if (e.dmg > 0) floatText('-' + e.dmg, re.cx + rnd(-8, 8), re.cy - 22, 'dmg-elite');
          updateEliteHp(e.hpAfter, e.hpMax);
          return wait(e.kind === 'devour' ? 260 : 200);
        }
        if (e.target === 'player' && rp) {
          if (e.absorbed > 0) {
            slashFx(rp.cx, rp.cy, 'pulse', '#8fc6ff'); burst(rp.cx, rp.cy, '#8fc6ff', 7);
            floatText('挡 ' + e.absorbed, rp.cx - 18, rp.cy - 38, 'block');
            updateBlockBadge(e.blockAfter);
          }
          if (e.dmg > 0) {
            flashOverlay('red'); classFor(stageEl, 'hit-shake', 320); classFor(playerEl, 'flinch', 340);
            slashFx(rp.cx, rp.cy, 'slash', '#e06a5a'); burst(rp.cx, rp.cy, '#e06a5a', 9);
            floatText('-' + e.dmg, rp.cx + rnd(-10, 10), rp.cy - 34, 'dmg-player');
          }
          updatePlayerHp(e.hpAfter, e.hpMax);
          return wait(e.dmg > 0 ? 300 : 190);
        }
        return wait(100);
      }
      case 'dodge':
        floatText('闪 开', rp.cx, rp.cy - 34, 'block'); classFor(playerEl, 'dodge-fx', 280); return wait(190);
      case 'block':
        if (rp) { floatText('+' + e.val + ' 护盾', rp.cx - 6, rp.cy - 40, 'block'); slashFx(rp.cx, rp.cy, 'pulse', '#8fc6ff'); burst(rp.cx, rp.cy, '#8fc6ff', 6, 40); }
        updateBlockBadge(e.blockAfter);
        return wait(180);
      case 'heal':
        if (rp) { floatText('+' + e.val + (e.tag === 'echo' ? ' 复现回血' : e.tag === 'helper' ? ' 撑锚' : ''), rp.cx, rp.cy - 36, 'heal'); burst(rp.cx, rp.cy - 8, '#8fe3a8', 7, 40); }
        updatePlayerHp(e.hpAfter, e.hpMax);
        return wait(210);
      case 'healBoss':
        if (rb) { floatText('+' + e.val, rb.cx, rb.cy - 30, 'heal-soft'); burst(rb.cx, rb.cy, '#e06a5a', 6, 30); }
        updateBossHp(e.hpAfter, e.hpMax);
        return wait(180);
      case 'revive':
        floatText('留住了 1 点命', rp.cx, rp.cy - 46, 'gold big-tag'); burst(rp.cx, rp.cy, '#f0cf8e', 14); updatePlayerHp(e.hpAfter, e.hpMax);
        return wait(340);
      case 'buff':
        if (rp) { floatText(e.label || '增益', rp.cx, rp.cy - 42, /rewrite|wager|str/.test(e.key) ? 'buff gold' : 'buff'); classFor(playerEl, 'gain-fx', 320); }
        return wait(170);
      case 'debuff':
        if (rb) floatText(e.label || '减益', rb.cx, rb.cy - 58, 'debuff');
        return wait(160);
      case 'draw':
        return wait(36);
      case 'shuffle':
        floatText('洗 牌', rp.cx + 40, rp.cy - 10, 'tag'); return wait(150);
      case 'handfull':
        floatText('手牌满了（' + e.cap + '）', rp.cx + 60, rp.cy - 40, 'tag'); return wait(150);
      case 'energy':
        updateEnergy(e.energyAfter, e.max); return wait(60);
      case 'coins':
        updateCoins(e.coinsAfter); floatText('镜贝 +' + e.val, rp.cx, rp.cy - 42, 'gold small'); return wait(120);
      case 'wager':
        updateCoins(e.coinsAfter);
        floatText(e.text, rp.cx, rp.cy - 46, e.win ? 'buff gold' : 'dmg-player small');
        if (e.win) flashOverlay('gold');
        return wait(260);
      case 'echoBurst':
        if (rb) {
          ringFx(rb.cx, rb.cy, e.effect === 'chain' ? '#ffd76a' : '#c6bdf6');
          floatText(e.effect === 'chain' ? '连锁触发！' : (e.effect === 'hurt' ? '余响·受击' : '余 响'), rb.cx + rnd(-12, 12), rb.cy - 70, 'echo big-tag');
          burst(rb.cx, rb.cy, '#c6bdf6', 10);
        }
        return wait(230);
      case 'breakBeat':
        banner('破 拍', '打断了它的第八拍'); if (rb) ringFx(rb.cx, rb.cy, '#f0cf8e');
        return wait(360);
      case 'bossAttack':
        classFor(bossEl, 'lunge', 360); if (e.big) classFor(stageEl, 'hit-shake', 320);
        bossSkillFx(b, rb, rp, e.name, e.big || (e.phase && e.phase >= 2));
        return wait(230);
      case 'eliteAttack':
        classFor(eliteEl, 'lunge-elite', 320); bossSkillFx(b, re, rp, e.name, false);
        return wait(190);
      case 'stun':
        if (rb) floatText('停了一拍', rb.cx, rb.cy - 50, 'tag'); return wait(180);
      case 'mechanic': {
        if (e.id === 'dark') {
          banner('灯 灭 了', '伤害减半 · 用令牌「点灯」', 'dark');
          if (stageEl) { stageEl.classList.add('stage-dark'); }
          return wait(440);
        }
        if (e.id === 'lightOn') {
          banner('灯 亮 了', '', 'warm'); if (stageEl) stageEl.classList.remove('stage-dark');
          if (rb) burst(rb.cx, rb.cy, '#ffe6a8', 12);
          flashOverlay('gold'); return wait(340);
        }
        if (e.id === 'mirror') { banner('镜 像 重 聚', '伤害 -30% · 用令牌「换位」', 'cool'); return wait(340); }
        if (e.id === 'mirrorBreak') { banner('换 位', '三面镜子照空了'); if (rb) { burst(rb.cx, rb.cy, '#bfe6ff', 16); slashFx(rb.cx, rb.cy, 'heavy', '#bfe6ff'); } flashOverlay('blue'); return wait(340); }
        if (e.id === 'spotlight') {
          banner('追 光', e.text, 'spot');
          var sp = document.getElementById('stage-spot'); if (sp) classFor(sp, 'on', 900);
          return wait(380);
        }
        if (e.id === 'actRight') { if (rb) floatText('演对了', rb.cx, rb.cy - 66, 'tag gold'); return wait(160); }
        if (e.id === 'steal') { banner('名 字 被 收 走', e.name, 'dark'); if (rp) ringFx(rp.cx, rp.cy, '#b7a6e0'); return wait(380); }
        if (e.id === 'nameBack') { banner('喊 回', e.name, 'gold'); if (rp) ringFx(rp.cx, rp.cy, '#f0cf8e'); return wait(300); }
        if (e.id === 'anchorBreak') { banner('锚 断 了', '', 'warm'); classFor(stageEl, 'hit-shake', 320); return wait(300); }
        if (e.id === 'expose') { if (rb) floatText('破 绽！', rb.cx, rb.cy - 64, 'gold big-tag'); return wait(200); }
        if (e.id === 'surge') { if (rb) floatText('潮 涌！', rb.cx, rb.cy - 64, 'dmg-player big-tag'); return wait(200); }
        if (e.id === 'rewrite') { if (rp) floatText(e.text, rp.cx, rp.cy - 46, 'buff gold'); return wait(170); }
        return wait(60);
      }
      case 'anchorHit':
        if (rb) { floatText('-' + e.dmg, rb.cx + rnd(-10, 10), rb.cy + 20, 'dmg-boss'); slashFx(rb.cx, rb.cy + 10, 'heavy', '#f0b56a'); }
        classFor(stageEl, 'hit-shake', 280);
        return wait(240);
      case 'replay':
        if (e.id && e.id !== 'none') floatText('复奏「' + e.name + '」', rp.cx, rp.cy - 52, 'buff'); return wait(200);
      case 'fx':
        if (e.name === 'reflect' || e.name === 'counter') { if (rp) ringFx(rp.cx, rp.cy, '#9fc4ff'); return wait(120); }
        return wait(60);
      case 'killElite':
        banner('吞 掉 了', e.frag, 'warm'); if (rp) floatText('+' + e.heal, rp.cx, rp.cy - 36, 'heal');
        updatePlayerHp(e.hpAfter, e.hpMax); if (eliteEl) eliteEl.classList.add('dead');
        if (re) burst(re.cx, re.cy, '#f0cf8e', 18);
        return wait(420);
      case 'phase':
        banner(e.text, '', 'phase'); flashOverlay('dark'); classFor(stageEl, 'hit-shake', 420); return wait(620);
      case 'helper':
        banner(e.name + ' 撑住了锚点', e.bond === 'lover' ? '恋人' : e.bond === 'brother' ? '兄弟' : '', 'gold');
        if (rp) burst(rp.cx, rp.cy, '#f0cf8e', 14);
        return wait(430);
      case 'enemyTurn': banner('敌 方 回 合', '', 'turn'); return wait(300);
      case 'playerTurn': banner('你 的 回 合', '', 'turn2'); return wait(260);
      case 'pull': banner('起 钉', '三个人一起松了手', 'phase'); flashOverlay('white'); return wait(520);
      case 'win': if (rb) burst(rb.cx, rb.cy, (App.battleIsland && App.battleIsland.accent) || '#f0cf8e', 24, 100); return wait(260);
      case 'lose': flashOverlay('red'); return wait(260);
      default: return wait(20);
    }
  }

  async function runEvents(events) {
    if (!events) return;
    for (var i = 0; i < events.length; i++) {
      if (!App.battle) break;
      await handleEvent(events[i]);
    }
  }

  function afterBattleAction() {
    App.busy = false;
    var b = App.battle, s = App.save;
    if (!b) return;
    if (b.status !== 'active') {
      JC.Battle.syncToSave(b, s); save();
      App.shake = true;
      renderBattleAfterOver();
      return;
    }
    renderBattle();
  }

  function doPlayCard(uid) {
    var b = App.battle, s = App.save;
    if (!b || b.status !== 'active' || App.busy) return;
    var card = b.hand.filter(function (c) { return c.uid === uid; })[0];
    if (!card) return;
    var chk = JC.Battle.cardPlayable(b, card);
    if (!chk.ok) {
      toast(chk.reason);
      var el0 = viewRoot().querySelector('.hcard[data-card="' + uid + '"]');
      if (el0) classFor(el0, 'deny', 300);
      return;
    }
    var srcEl = viewRoot().querySelector('.hcard[data-card="' + uid + '"]');
    var isAtk = card.def.type === 'attack';
    var targetEl = isAtk ? document.getElementById('boss-sprite') : document.getElementById('player-sprite');
    var res = JC.Battle.playCard(b, s, uid);
    if (!res.ok) { toast(res.err || '打不出'); return; }
    App.selCard = null;
    if (srcEl) { srcEl.classList.remove('sel'); srcEl.classList.add('played'); }
    updateEnergy(b.energy, b.maxEnergy);
    var tipEl = document.getElementById('sel-tip'); if (tipEl) tipEl.textContent = '「' + card.def.name + '」打出……';
    JC.Battle.syncToSave(b, s); save();
    if (isAtk) classFor(document.getElementById('boss-sprite'), 'zap', 140);
    flyCard(srcEl, card.def, targetEl, isAtk);
    if (!isAtk) { castFx(card.def, document.getElementById('player-sprite')); classFor(document.getElementById('player-sprite'), 'gain-fx', 420); }
    App.busy = true;
    setTimeout(function () {
      runEvents(res.events).then(afterBattleAction);
    }, App.fxFast ? 0 : 150);
  }

  function doUseToken(id) {
    var b = App.battle, s = App.save;
    if (!b || b.status !== 'active' || App.busy) return;
    var res = JC.Battle.useToken(b, s, id);
    if (!res.ok) { if (res.err) toast(res.err); return; }
    App.selCard = null;
    JC.Battle.syncToSave(b, s); save();
    App.busy = true;
    runEvents(res.events).then(afterBattleAction);
  }

  function doEndTurn() {
    var b = App.battle, s = App.save;
    if (!b || b.status !== 'active' || App.busy) return;
    var res = JC.Battle.endTurn(b, s);
    if (!res.ok) return;
    App.selCard = null;
    JC.Battle.syncToSave(b, s); save();
    App.busy = true; App.dealPending = true;
    runEvents(res.events).then(afterBattleAction);
  }

  function doPull() {
    var b = App.battle, s = App.save;
    if (!b || b.status !== 'active' || App.busy) return;
    var res = JC.Battle.pull(b, s);
    if (!res.ok) return;
    App.busy = true;
    runEvents(res.events).then(afterBattleAction);
  }

  App.battleDeckOverlay = deckOverlay;
  App.doPlayCard = doPlayCard; App.doUseToken = doUseToken; App.doEndTurn = doEndTurn; App.doPull = doPull;

  function renderBattleAfterOver() {
    var b = App.battle, s = App.save, island = App.battleIsland;
    if (!b) return;
    if (b.status === 'win') {
      if (b.over && b.over.type === 'trueEnding') { finishTrueEnding(); return; }
      if (b.over && b.over.type === 'bridgeWin') { finishBridgeWin(); return; }
      if (b.isMob) { finishMobWin(); return; }
      App.nail = { island: island, phase: 'hold', out: null };
      go('nail');
      return;
    }
    if (b.status === 'lose') {
      if (b.isMob) { retreatMob(); return; }
      var isJx = island && island.id === 'jingxin';
      var isBridge = island && island.id === 'jingqiao';
      var lines = isJx ? ['潮从四面八方漫上来，把你推回了船上。', '镜心这一次……还差一点。']
        : isBridge ? ['镜桥上的潮影把你推了下去。', '碎镜片扎进水里，你听见桥那头的钟响了一声。']
        : ['你倒在 ' + island.name + ' 上。', '潮从脚边一点一点漫上来，盖过了你的眼睛。'];
      enterReincarnation('battle', lines, b);
    }
  }

  function returnToScene(islandId) {
    var sr = App.sceneReturn || {};
    App.sceneReturn = null;
    App.hubIslandId = islandId;
    App.placeLocId = sr.locId || null;
    if (sr.route === 'place' && App.placeLocId && JC.getHub(App.save, islandId).tide > -1) { App.route = 'place'; renderPlace(); }
    else { App.route = 'hub'; renderHub(); }
  }

  function finishMobWin() {
    var s = App.save, ctx = App.mobCtx;
    if (!ctx) { closeOverlay(); go('hub'); return; }
    s.run.coins += ctx.coins;
    var ge = JC.gainExp(s, ctx.exp);
    var h = JC.getHub(s, ctx.islandId);
    h.dungeonDepth = (h.dungeonDepth || 0) + 1;
    var wcount = ctx.waves || 3;
    var notes = ['连破 ' + wcount + ' 波', '镜贝 +' + ctx.coins, '经验 +' + ctx.exp].concat(ge.notes);
    var dropP = Math.min(0.95, 0.32 * (JC.difficulty(s).fragRateMul || 1));
    if (JC.rand() < dropP) {
      var mod = JC.rollFragment(s, {});
      notes.push('掉了一枚碎片：' + JC.moduleName(mod) + ' —— ' + JC.moduleDesc(mod));
      JC._autoPlaceHint(s, mod.uid);
    }
    JC.hubLog(s, ctx.islandId, '地洞：走通' + wcount + ' 波，击败' + ctx.mobName + '（第 ' + (h.dungeonDepth) + ' 层）');
    pushFeed({ kicker: '地洞 · 第 ' + (ctx.depth + 1) + ' 层', text: '连破 ' + wcount + ' 波，你走通了' + ctx.mobName + '的洞。', deltas: [], notes: notes });
    save();
    App.battle = null;
    returnToScene(ctx.islandId);
    showResultSheet('地洞 · 胜', '连破 ' + wcount + ' 波', '最后一波的巢主也软了下去。你在它窝里翻了翻。', [], notes, '回 去', closeOverlay);
  }

  function retreatMob() {
    var s = App.save, ctx = App.mobCtx;
    var run = s.run;
    if (ctx) {
      var lost = Math.min(4, run.coins);
      run.coins -= lost;
      run.hp = 1;
      JC.hubLog(s, ctx.islandId, '地洞：第 ' + ((App.battle && App.battle.waveIndex) || 1) + ' 波被' + ctx.mobName + '打了出来');
      save();
      App.battle = null;
      returnToScene(ctx.islandId);
      showResultSheet('地洞 · 退', '被打出来了', '洞里的潮兽一爪子把你拍出了洞口，丢了 ' + lost + ' 枚镜贝，捡回一条命。', [], ['生命只剩 1，回刚才的地方缓一缓，或者去找点吃的。'], '回 去', closeOverlay);
    } else { closeOverlay(); go('hub'); }
  }

  /* ================= 下钉 ================= */
  function renderNail() {
    setBg('bg-dark');
    var n = App.nail;
    if (!n) { go('life'); return; }
    var island = n.island;
    if (n.phase === 'hold') {
      viewRoot().innerHTML =
        '<div class="screen screen-nail" style="--accent:' + island.accent + ';">' +
          '<div class="seal lg" style="margin-bottom:18px;">' + esc(island.glyph) + '</div>' +
          '<div class="nail-text">' + esc(island.nailText) + '</div>' +
          '<div class="hold-wrap" id="hold-wrap"><div class="hold-ring" id="hold-ring"></div>' +
            '<div class="hold-btn">按住 · 下钉<small>把它送进眼里</small></div></div>' +
          '<div class="nail-hint">长按不放，直到钉没入镜中</div>' +
        '</div>';
      var wrap = $('#hold-wrap'), ring = $('#hold-ring');
      var start = 0, raf = null, finished = false, need = 2000;
      function tick() {
        var p = Math.min(1, (Date.now() - start) / need);
        ring.style.setProperty('--p', (p * 100) + '%');
        if (p >= 1) { finished = true; wrap.classList.remove('holding'); if (raf) cancelAnimationFrame(raf); completeNail(island); return; }
        raf = requestAnimationFrame(tick);
      }
      function down(e) { e.preventDefault(); if (finished) return; start = Date.now(); wrap.classList.add('holding'); try { wrap.setPointerCapture(e.pointerId); } catch (err) {} raf = requestAnimationFrame(tick); }
      function stop() { if (finished) return; start = 0; if (raf) cancelAnimationFrame(raf); raf = null; wrap.classList.remove('holding'); ring.style.setProperty('--p', '0%'); }
      wrap.addEventListener('pointerdown', down); wrap.addEventListener('pointerup', stop); wrap.addEventListener('pointercancel', stop); wrap.addEventListener('pointerleave', stop);
    } else {
      var out = n.out || { newModule: null, newTruth: null, aff: null, notes: [] };
      var comp = JC.companionOf(island);
      var rewards = '';
      if (out.newModule) rewards += '<div class="reward-item"><div class="seal sm">模</div><div><b>模组 · ' + esc(JC.moduleName(out.newModule)) + '</b><p>' + esc(JC.moduleDesc(out.newModule)) + '</p></div></div>';
      if (out.gateKey) rewards += '<div class="reward-item"><div class="seal sm" style="border-color:var(--gold-b);color:var(--gold-b);">钥</div><div><b>关键道具 · ' + esc(out.gateKey.name) + '</b><p>' + esc(out.gateKey.desc) + '</p></div></div>';
      if (out.mirrorFix) rewards += '<div class="reward-item"><div class="seal sm" style="border-color:#4b8ff0;color:#4b8ff0;">圆</div><div><b>关键道具 · ' + esc(out.mirrorFix.name) + '</b><p>' + esc(out.mirrorFix.desc) + '</p></div></div>';
      if (out.newTruth) rewards += '<div class="reward-item"><div class="seal sm">真</div><div><b>真相 · ' + esc(out.newTruth.name) + '</b><p>' + esc(out.newTruth.text) + '</p></div></div>';
      if (out.aff) rewards += '<div class="reward-item"><div class="seal sm">缘</div><div><b>' + esc(out.aff.name) + ' · 好感 +' + out.aff.gain + '</b><p>你们一起熬过了这一岛。</p></div></div>';
      if (!rewards) rewards = '<div class="reward-item"><div class="seal sm">钉</div><div><b>这一世，你已经钉过这座岛</b><p>钉还是那颗钉。少了几分新鲜，多了几分熟悉。</p></div></div>';
      var notes = (out.notes || []).map(function (t) { return '<div class="result-extra">◆ ' + esc(t) + '</div>'; }).join('');
      viewRoot().innerHTML =
        '<div class="screen screen-nail nail-result">' +
          '<div class="ev-kicker"><span>' + esc(island.name) + ' · 钉后</span><small>' + esc(island.themeLine) + '</small></div>' +
          '<div class="nail-text">' + esc(island.afterText) + '</div>' +
          '<div class="reward-box"><div class="reward-kicker">这 一 岛 留 给 你 的</div>' + rewards + notes + '</div>' +
          (comp ? '<div class="hint">「' + esc(comp.name) + '」在岸边看着你。回岛上还能再找 TA 说说话。</div>' : '') +
          '<div class="nail-foot"><button class="btn primary block" id="btn-nail-back">收帆回海</button></div>' +
        '</div>';
      $('#btn-nail-back').onclick = function () {
        var s = App.save;
        pushFeed({ kicker: island.name + ' · 钉后', text: island.afterText.split('\n')[0], deltas: [], notes: out.notes });
        save(); App.nail = null; App.tab = 'sea'; App.route = 'life';
        renderLife();
        if (out.mirrorFix) toast('获得关键道具「破镜重圆」：此后入世可自选六岛之一出生。');
        else if (JC.allSixCleared(s)) {
          if (JC.bridgeCleared(s)) toast('镜心已经浮出来了。');
          else if (JC.bridgeUnlocked(s)) toast('镜海中央浮起一座镜桥——隐藏关卡「镜桥」出现了。');
          else toast('六岛都钉完了。把六条线索凑齐（' + JC.clueCount(s.meta) + '/6），镜桥才会显形。');
        } else {
          var nid = JC.currentIslandId(s);
          if (nid) {
            var nidx = JC.islandChain(s).indexOf(nid);
            if (JC.visibleIslandCount(s) <= nidx) toast('海雾里还看不清下一座岛——多攒些线索与真相，它的位置才会显形。');
            else toast('水路已通：下一站「' + D.islandMap[nid].name + '」已显形，回镜海就能出发。');
          }
        }
      };
    }
  }

  function completeNail(island) {
    var out = JC.finishIsland(App.save, island);
    save();
    App.nail = { island: island, phase: 'result', out: out };
    renderNail();
  }

  /* ================= 回潮 / 结局 ================= */
  function enterReincarnation(cause, extraLines, b) {
    var s = App.save;
    var info = JC.reincarnate(s, cause);
    info.extra = extraLines || [];
    if (b) info.helperCount = (b.helpers || []).length;
    save();
    App.lastReinc = info;
    go('reinc');
  }

  function renderReinc() {
    setBg('bg-dark');
    var s = App.save, meta = s.meta;
    var info = App.lastReinc || { loopNo: meta.loops + 1, newRules: [], loops: meta.loops, extra: [] };
    var rules = C.reincarnation.rules;
    var ruleBlocks = (info.newRules || []).map(function (r) {
      var isZero = r.id === 'r7';
      return '<div class="rule-paper"><div class="rule-kicker">守则 · 空白页上的新字' + (isZero ? ' · 第 0 条' : '') + '</div><div class="rule-line hand">' + esc(r.text) + '</div></div>';
    }).join('');
    var extraBlock = info.extra && info.extra.length ? '<div class="reinc-quote">' + info.extra.map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>' : '';
    var contracts = Object.keys(meta.contracts || {}).map(function (cid) {
      var c = D.companionMap[cid], con = meta.contracts[cid];
      return c ? (c.name + (con.bonded ? '（' + (con.bond === 'lover' ? '恋人' : '兄弟') + '·残温' + con.base + '）' : '（残温 ' + (con.base || 0) + '）')) : '';
    }).filter(Boolean);
    var kept = meta.keptTalent ? JC.talentById(meta.keptTalent) : null;
    var loops = meta.loops;
    var guide = '';
    if (loops === 1) guide = '第二世：随机投生六岛之一（不必再当本岛钉镜班）。在出生岛击败潮像（本岛章节最终 Boss），可得关键道具「破镜重圆」——此后入世可自选六岛之一出生。' + (meta.mirrorFix ? '（破镜重圆已在手。）' : '');
    else if (!meta.mirrorFix) guide = '第 ' + (loops + 1) + ' 世：仍随机投生六岛之一——击败出生岛的潮像，就能拿到「破镜重圆」。';
    else guide = '第 ' + (loops + 1) + ' 世：破镜重圆在手，入世可自选六岛之一出生。每世沿岛链推进：击败当前岛潮像拿过路钥才能去下一座；线索+真相够多，下一座岛的位置才会显形；六岛皆钉+六线索→镜桥→镜心（第一世也能达成）。';

    viewRoot().innerHTML =
      '<div class="screen screen-reinc">' +
        '<div class="reinc-orb"><b>回</b></div>' +
        '<h2 class="reinc-title">' + esc(T.reincarnate.title) + '</h2>' +
        '<div class="reinc-sub">第 ' + loops + ' 世 → 第 ' + (loops + 1) + ' 世 · 已回潮 ' + loops + ' 次</div>' +
        '<div class="reinc-lead">' + esc(T.reincarnate.lead) + '\n' + esc(T.reincarnate.sub) + '</div>' +
        extraBlock + ruleBlocks +
        '<div class="sec-label" style="margin-top:18px;">带得走的东西</div>' +
        '<div class="keep-grid">' +
          '<div class="keep"><small>潮记</small><b>' + meta.memory.length + ' 条记得的事</b></div>' +
          '<div class="keep"><small>模组</small><b>' + moduleSummary(meta) + '</b></div>' +
          '<div class="keep"><small>守则</small><b>' + meta.rules.length + ' / 7 条留言</b></div>' +
          '<div class="keep"><small>残温</small><b>' + (contracts.length ? contracts.join('、') : '还没有人记得你') + '</b></div>' +
          '<div class="keep"><small>线索 / 真相</small><b>' + JC.clueCount(meta) + ' / 6 · ' + JC.truthCount(meta) + ' / 6</b></div>' +
          '<div class="keep"><small>关键道具</small><b>' + (meta.mirrorFix ? '破镜重圆 ✓' : '还没有破镜重圆') + '</b></div>' +
          (kept ? '<div class="keep"><small>继承天赋</small><b>' + esc(kept.name) + '</b></div>' : '') +
        '</div>' +
        (guide ? '<div class="hint">' + esc(guide) + '</div>' : '') +
        '<div class="reinc-foot"><button class="btn primary block" id="btn-wake">醒 来</button></div>' +
      '</div>';
    $('#btn-wake').onclick = function () { openCreate(); };
  }

  function renderLifeEnding() {
    setBg('bg-dark');
    var s = App.save, e = App.pendingEnding || { id: 'anwen', data: T.lifeEndings.anwen };
    var run = s.run, meta = s.meta;
    var hasBond = run ? Object.keys(run.bonds).filter(function (cid) { return run.bonds[cid].bond; }).length : 0;
    var lines = e.data.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
    viewRoot().innerHTML =
      '<div class="screen screen-ending">' +
        '<span class="end-grade">' + esc(e.data.grade) + ' · 第 ' + (run ? run.loopNo : meta.loops) + ' 世</span>' +
        '<h2 class="end-title">' + esc(e.data.title) + '</h2>' +
        '<div class="end-lines">' + lines + '</div>' +
        '<div class="end-stats">' +
          '<div class="end-stat"><small>享年</small><b>' + (run ? JC.age(run) + ' 岁' : '—') + '</b></div>' +
          '<div class="end-stat"><small>已钉镜岛</small><b>' + (run ? run.islandsCleared.length : 0) + ' / 6</b></div>' +
          '<div class="end-stat"><small>结契</small><b>' + hasBond + ' 人</b></div>' +
          '<div class="end-stat"><small>等级</small><b>Lv.' + (run ? (run.level || 1) : 1) + '</b></div>' +
          '<div class="end-stat"><small>线索</small><b>' + JC.clueCount(meta) + ' / 6</b></div>' +
          '<div class="end-stat"><small>模组</small><b>' + meta.modules.length + ' 枚</b></div>' +
        '</div>' +
        '<div class="end-foot"><button class="btn primary block" id="btn-life-reinc">入回潮</button></div>' +
      '</div>';
    $('#btn-life-reinc').onclick = function () { enterReincarnation('lifeEnd', null, null); };
  }

  function finishTrueEnding() {
    var s = App.save, meta = s.meta, run = s.run, b = App.battle;
    var helperNames = (b && b.helpers) ? b.helpers.map(function (h) { return h.name + (h.bond === 'lover' ? '（恋人）' : h.bond === 'brother' ? '（兄弟）' : ''); }) : [];
    App.trueSummary = {
      loopNo: run ? run.loopNo : meta.loops + 1,
      helpers: helperNames,
      bonds: run ? Object.keys(run.bonds).filter(function (cid) { return run.bonds[cid].bond; }).map(function (cid) { return D.companionMap[cid].name + (run.bonds[cid].bond === 'lover' ? '·恋人' : '·兄弟'); }) : [],
      mods: meta.modules.length, truths: JC.truthCount(meta), rules: meta.rules.length, clues: JC.clueCount(meta)
    };
    meta.trueEnded = true;
    meta.diffCleared = meta.diffCleared || {};
    if (run) meta.diffCleared[run.difficulty || 'hard'] = true;
    JC.recordEnding(s, 'trueEnding');
    meta.loops = (meta.loops || 0) + 1;   // 真结局后若还想入世：进入下一世（第二世起随机投生 / 破镜重圆后自选）
    s.run = null;
    save();
    App.battle = null;
    go('trueEnding');
  }

  function renderTrueEnding() {
    setBg('bg-rain');
    var s = App.save, meta = s.meta;
    var sum = App.trueSummary || { loopNo: 7, helpers: [], bonds: [], mods: meta.modules.length, truths: JC.truthCount(meta), rules: meta.rules.length, clues: JC.clueCount(meta) };
    var lines = T.trueEnding.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
    var helperLine = sum.helpers && sum.helpers.length ? '撑锚的人：' + sum.helpers.join('、') : '没有一只手伸过来。你们仨自己撑到了最后。';
    viewRoot().innerHTML =
      '<div class="screen screen-ending true-end">' +
        '<span class="end-grade">' + esc(T.trueEnding.grade) + ' · 第 ' + sum.loopNo + ' 世</span>' +
        '<h2 class="end-title">' + esc(T.trueEnding.title) + '</h2>' +
        '<div class="end-lines fade-seq">' + lines + '</div>' +
        '<div class="end-theme">' + esc(T.trueEnding.theme) + '</div>' +
        '<div class="end-after">' + esc(T.trueEnding.after) + '</div>' +
        '<div class="end-stats">' +
          '<div class="end-stat"><small>回潮</small><b>' + meta.loops + ' 次</b></div>' +
          '<div class="end-stat"><small>真相</small><b>' + sum.truths + ' / 6</b></div>' +
          '<div class="end-stat"><small>线索</small><b>' + sum.clues + ' / 6</b></div>' +
          '<div class="end-stat"><small>守则</small><b>' + sum.rules + ' / 7</b></div>' +
          '<div class="end-stat"><small>模组</small><b>' + sum.mods + ' 枚</b></div>' +
          '<div class="end-stat"><small>撑锚</small><b>' + sum.helpers.length + ' 人</b></div>' +
        '</div>' +
        '<div class="hint">' + esc(helperLine) + '</div>' +
        '<div class="end-foot"><button class="btn primary block" id="btn-true-title">回 到 标 题</button><button class="btn ghost block" id="btn-true-codex">轮 回 记 录</button></div>' +
      '</div>';
    $('#btn-true-title').onclick = function () { go('title'); };
    $('#btn-true-codex').onclick = function () { openCodex('endings'); };
  }

  /* ================= 装配 / 提纯 ================= */
  function doPurify() {
    var res = JC.purify(App.save);
    if (!res) { toast('提纯需要 3 枚同品质、未装配的碎片。'); return; }
    save();
    toast('提纯成功：' + JC.moduleName(res.got));
    openEquip(null);
  }

  function openEquip(sel) {
    var s = App.save, run = s.run;
    if (!run) return;
    var spec = JC.equipSpec(s);
    App.equipSel = (sel !== undefined) ? sel : (App.equipSel || null);
    var rig = rigOf(run.rigId);
    var html = '<div class="sheet">' + sheetHead('装 配', esc(rig.name) + ' · 第 ' + run.loopNo + ' 世') +
      '<div class="hint" style="margin:0 0 10px;">' + esc(rig.passive) + '</div>';
    spec.groups.forEach(function (g) {
      html += '<div class="sec-label">' + g.label + ' <small>' + g.max + ' 个 · ' + g.hint + '</small></div>';
      for (var i = 0; i < g.max; i++) {
        var uid = run.equip[g.key][i], mod = uid ? JC.getModule(s, uid) : null;
        var open = App.equipSel && App.equipSel.group === g.key && App.equipSel.index === i;
        html += '<div class="card eq-row"><div class="comp-head"><div class="seal sm">' + (i + 1) + '</div><div class="comp-info">' +
          '<div class="comp-name"><b>' + g.label + ' ' + (i + 1) + '</b>' +
            (mod ? '<span class="tag">' + esc(JC.moduleQName(mod.quality)) + '</span><span class="tag" style="border-color:rgba(75,95,214,.5);color:#3a48b8;">' + esc(D.modules.kindNames[JC.moduleBase(mod).kind]) + '</span>' : '<span class="tag" style="opacity:.5">空</span>') +
          '</div><p>' + (mod ? esc(JC.moduleName(mod)) + ' — ' + esc(JC.moduleDesc(mod)) : '空槽。点「装入」选一枚模组。') + '</p></div></div>' +
          '<div class="bond-row"><button class="btn ghost xs" data-eqslot="' + g.key + ':' + i + '">' + (mod ? '更换 / 卸下' : '装入') + '</button></div>';
        if (open) {
          var cands = JC.modulesForGroup(s, g.key);
          html += '<div class="eq-cand">';
          if (!cands.length) html += '<div class="hint">仓里没有能放进这个槽的模组。' + (g.accept === 'trigger' ? '（触发模组来自初始模组、潮像模组，以及贪食之匣掉落的碎片）' : '') + '</div>';
          cands.forEach(function (cm) {
            var on = uid === cm.uid, base = JC.moduleBase(cm);
            html += '<button class="choice eq-choice' + (on ? ' on' : '') + '" data-equip="' + g.key + ':' + i + ':' + cm.uid + '">' +
              esc(JC.moduleName(cm)) + ' <span class="gamble-tag">' + esc(D.modules.kindNames[base.kind]) + '</span>' +
              (cm.source === 'boss' ? '<span class="gamble-tag" style="border-color:rgba(47,111,228,.45);color:var(--gold-b);">潮像</span>' : '') +
              (on ? '<span class="gamble-tag" style="border-color:var(--gold);color:var(--gold-b);">已装</span>' : '') +
              '<span class="req">' + esc(JC.moduleDesc(cm)) + '</span></button>';
          });
          html += '<button class="btn ghost sm" data-equip="' + g.key + ':' + i + ':null">卸下这个槽</button></div>';
        }
        html += '</div>';
      }
    });
    if (run.rigId === 'glutton') {
      var eaten = s.meta.fragmentsEaten || 0;
      var nextCapIn = 3 - (eaten % 3);
      html += '<div class="sec-label">碎片仓 <small>已吞 ' + eaten + ' 只 · 再吞 ' + nextCapIn + ' 只扩容</small></div>' +
        '<div class="hint" style="margin:0 0 8px;">每吞 3 只精英，腹袋容量 +1（上限 5）。3 枚同品质、未装配的碎片可提纯成 1 枚高一品随机碎片（粗胚→精良→稀有→传说）。</div>' +
        '<button class="btn ghost block sm" id="btn-purify2">提 纯 碎 片</button>';
    }
    html += '<div style="height:12px;"></div><button class="btn primary block" id="btn-equip-done">好 了</button></div>';
    openOverlay(html);
    overlayRoot().querySelectorAll('[data-eqslot]').forEach(function (btn) {
      btn.onclick = function () {
        var pp = btn.getAttribute('data-eqslot').split(':');
        var cur = App.equipSel;
        if (cur && cur.group === pp[0] && String(cur.index) === pp[1]) App.equipSel = null;
        else App.equipSel = { group: pp[0], index: parseInt(pp[1], 10) };
        openEquip();
      };
    });
    overlayRoot().querySelectorAll('[data-equip]').forEach(function (btn) {
      btn.onclick = function () {
        var pp = btn.getAttribute('data-equip').split(':');
        var nid = pp[2] === 'null' ? null : pp[2];
        if (JC.setEquip(s, pp[0], parseInt(pp[1], 10), nid)) {
          save();
          if (nid) { var m = JC.getModule(s, nid); if (m) toast('已装配：' + JC.moduleName(m)); } else toast('已卸下。');
        }
        App.equipSel = null;
        openEquip();
        if (App.route === 'life') renderLife();
      };
    });
    var pur = $('#btn-purify2'); if (pur) pur.onclick = doPurify;
    $('#btn-equip-done').onclick = function () { App.equipSel = null; closeOverlay(); if (App.route === 'life') renderLife(); };
  }

  /* ================= 图鉴（轮回记录） ================= */
  function openCodex(tab) {
    var s = App.save, meta = s.meta;
    App.codexTab = tab || App.codexTab || 'endings';
    var tabs = [['endings', '结局'], ['rules', '守则'], ['truths', '真相'], ['chips', '模组'], ['bonds', '残温'], ['memory', '潮记']];
    var tabHtml = '<div class="modal-tabs">' + tabs.map(function (t) {
      return '<button class="tab-btn ' + (App.codexTab === t[0] ? 'on' : '') + '" data-codex="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';
    var body = '';
    if (App.codexTab === 'endings') {
      var list = [
        { id: 'anwen', name: '安稳的钉镜人', grade: '活法结局' }, { id: 'family', name: '某岛的家人', grade: '活法结局' },
        { id: 'beichao', name: '背潮人', grade: '活法结局' }, { id: 'duwan', name: '读完守则的人', grade: '活法结局' },
        { id: 'shouheng', name: '第二个守衡人', grade: '坏结局' }, { id: 'trueEnding', name: '不再重来', grade: '真结局' }
      ];
      body = '<div class="list">' + list.map(function (e) {
        var got = meta.endings.indexOf(e.id) >= 0;
        return '<div class="card ' + (got ? '' : 'locked') + '"><h4>' + (got ? e.name : '？？？') + ' <span class="tag">' + e.grade + '</span></h4><p>' + (got ? (e.id === 'trueEnding' ? '七十年来的第一场雨，落下来了。' : T.lifeEndings[e.id].lines[0]) : '还没有走到这一种活法。') + '</p></div>';
      }).join('') + '</div><div class="hint">已收集 ' + meta.endings.length + ' / 6 · 共回潮 ' + meta.loops + ' 次</div>';
    } else if (App.codexTab === 'rules') {
      body = '<div>' + C.reincarnation.rules.map(function (r, i) {
        var owned = meta.rules.indexOf(r.id) >= 0, no = r.id === 'r7' ? '第 0 条' : '第 ' + (i + 1) + ' 条';
        return '<div class="rule-item ' + (owned ? '' : 'lock') + '"><span class="no">' + no + '</span><span>' + (owned ? esc(r.text) : '（还没读到的字）') + '</span></div>';
      }).join('') + '</div><div class="hint">每回潮一次，守则空白页上会多一行字；回潮满 6 次后，第 0 条会自己出现（守则不再是真结局门槛，只是留给下一个自己的话）。</div>';
    } else if (App.codexTab === 'truths') {
      var tids = ['t_yz', 't_hy', 't_dx', 't_zy', 't_tf', 't_yw'];
      var tmap = {}; D.islands.forEach(function (i) { if (i.truth) tmap[i.truth.id] = i; });
      body = '<div class="list">' + tids.map(function (id) {
        var isl = tmap[id], owned = !!meta.truths[id];
        return '<div class="card ' + (owned ? '' : 'locked') + '"><h4>' + (owned ? esc(isl.truth.name) : '？？？') + ' <span class="tag">' + esc(isl.name) + '</span></h4><p>' + (owned ? esc(isl.truth.text) : '还没有钉下这座岛的潮像。') + '</p></div>';
      }).join('') + '</div><div class="hint">六岛皆钉 + 六条线索 → 镜桥（5 波）→ 镜心现身（第一世也可达成）。</div>';
    } else if (App.codexTab === 'chips') {
      var byBase = {};
      meta.modules.forEach(function (m) { var b = byBase[m.baseId] || (byBase[m.baseId] = { best: 0, count: 0 }); b.best = Math.max(b.best, m.quality); b.count++; });
      body = '<div class="list">' + Object.keys(D.modules.bases).map(function (id) {
        var base = D.modules.bases[id], got = byBase[id];
        var nm = got ? (base.name + ' · ' + JC.moduleQName(got.best) + (got.count > 1 ? ' ×' + got.count : '')) : '？？？';
        return '<div class="card ' + (got ? '' : 'locked') + '"><h4>' + esc(nm) + ' <span class="tag">' + esc(D.modules.kindNames[base.kind]) + '</span>' + (base.boss ? '<span class="tag">潮像</span>' : '<span class="tag">碎片</span>') + '</h4><p>' + (got ? esc(JC.moduleDesc({ baseId: id, quality: got.best })) : (base.boss ? '钉下对应潮像可得。' : '贪食之匣吞噬精英掉落 / 集市可买。')) + '</p></div>';
      }).join('') + '</div><div class="hint">品质：粗胚 ×1.0 / 精良 ×1.25 / 稀有 ×1.5 / 传说 ×1.75；未定之器的「槽位品质」还能再叠一层。</div>';
    } else if (App.codexTab === 'bonds') {
      var cs = D.companions.filter(function (c) { return meta.contracts[c.id]; });
      body = cs.length ? '<div class="list">' + cs.map(function (c) {
        var con = meta.contracts[c.id];
        return '<div class="card"><div class="comp-head"><div class="seal" style="border-color:' + c.color + ';color:' + c.color + ';">' + esc(c.glyph) + '</div><div class="comp-info"><div class="comp-name"><b>' + esc(c.name) + '</b><small>' + esc(c.islandName) + '</small></div><p>残温 ' + con.base + (con.bonded ? ' · 曾结契（' + (con.bond === 'lover' ? '恋人' : '兄弟') + '）' : '') + (con.gift ? ' · 信物已给出' : '') + '</p></div></div></div>';
      }).join('') + '</div><div class="hint">残温：下一世见到 TA 时，好感的起点。TA 不记得你，但会更快地信你。</div>'
        : '<div class="empty-note">还没有留下残温。<br>上岛跟人吃顿饭、说句话。</div>';
    } else {
      body = meta.memory.length ? '<div>' + meta.memory.map(function (m) { return '<div class="mem-item">' + esc(m) + '</div>'; }).join('') + '</div>' : '<div class="empty-note">还没有潮记。<br>有些事，你记住了就带得走。</div>';
    }
    openOverlay('<div class="sheet">' + sheetHead('轮回记录', meta.loops > 0 ? '已回潮 ' + meta.loops + ' 次' : '尚未回潮') + tabHtml + body + '</div>');
    overlayRoot().querySelectorAll('[data-codex]').forEach(function (b) {
      b.onclick = function () { openCodex(b.getAttribute('data-codex')); };
    });
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    var s = JC.loadGame();
    App.save = s || JC.newSave();
    App.route = 'title';
    renderTitle();
  }
  window.addEventListener('resize', function () { if (App.route === 'hub' || App.route === 'place') fitScenes(); });
  window.addEventListener('orientationchange', function () { setTimeout(fitScenes, 120); });
  window.addEventListener('DOMContentLoaded', boot);
  if (document.readyState === 'complete' || document.readyState === 'interactive') { setTimeout(function () { if (App.save === null) boot(); }, 0); }

})();
