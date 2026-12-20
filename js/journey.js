/* 无 DOM 的旅程状态机。唯一输入为玩家选择和开局种子。 */
'use strict';
(function (T) {
  const { need, notify, realm, area, zone, bound, heal, insight } = T;
  const series = n => Array.from({ length: n }, (_, i) => i);
  const idx = (n, len) => Number.isInteger(n) && n >= 0 && n < len;
  const goto = (s, page) => { s.page = page; };
  const deckTalents = s => T.shuffle(s, series(6)).slice(0, s.level + 2);

  T.start = ({ seed, rig = 0, level = 1, cycle = 1, collection = [], revision = 2, inherit = null }) => {
    need(idx(rig, 3) && idx(level, 5) && idx(seed, 4294967296) && Number.isInteger(cycle) && idx(cycle - 1, 999));
    need(Array.isArray(collection) && collection.every(id => typeof id === 'string' && Object.hasOwn(T.endings, id)));
    const s = {
      seed, rig, level, cycle, collection: [...new Set(collection)], page: 'preface', scene: 0,
      tidal: cycle > 1 ? 70 : 77, debt: 0, lost: [], loops: 0, insight: 3,
      hp: 96, maxHp: 96, power: 0, coins: 0, shards: revision===2 ? T.heirlooms.difficulties[level].startFrag : Math.max(0, level - 1),
      talent: null, talentList: [], rerolled: false, module: null, supply: false,
      training: 0, cleaned: [], fled: 0, puzzle: 0, angle: 0, errors: [], tried: false,
      heats: [], ambush: false, bonus: false, exam: 0,
      chapter: 0, place: 0, anchors: [], world: null, bonds: Array(7).fill(0),
      used: [], stash: [], loadout: [], clues: Array(7).fill(0), checkpoint: null, fight: null, result: '', notice: '', turns: 0,
      stats: { battles: 0, cards: 0, rifts: 0, rewinds: 0, creatures: 0 }, end: null
    };
    if (revision === 2) T.profile(s,inherit);
    else need(revision === 1);
    s.talentList = deckTalents(s);
    recordHome(s);
    return s;
  };

  function loseMemory(s) {
    const loss = T.losses[s.loops] || '第 ' + (s.loops + 1) + ' 段旧日的梦';
    s.lost.push(loss);
    s.loops++;
    s.tidal = Math.min(100, s.tidal + 1);
    return loss;
  }
  function endStory(s, end) {
    if (!s.collection.includes(end)) s.collection.push(end);
    s.end = end;
    s.tidal = { true: 0, restart: 100, stop: 40, flood: 100 }[end];
    s.fight = null;
    goto(s, 'ending');
  }
  function recordHome(s) {
    s.checkpoint = T.copy({ ...s, checkpoint: null, notice: '' });
  }
  function retryChapter(s) {
    const { collection, checkpoint } = s;
    const flooded = s.end === 'flood';
    T.carryWarmth(s);
    const kept=s.profile?.contracts;
    need(checkpoint);
    for (const key of Object.keys(s)) delete s[key];
    Object.assign(s, T.copy(checkpoint), { checkpoint, collection });
    if (s.profile && kept) {
      Object.assign(s.profile.contracts,kept);
      for(const name of Object.keys(s.profile.affinity)){
        s.profile.affinity[name]=Math.max(s.profile.affinity[name],kept[name]||0);
      }
      if(s.world&&s.world.profession!=null) s.bonds[s.chapter]=s.profile.affinity[T.contacts[s.chapter][0]];
    }
    // 若前篇已积累足以让首章必然溢界的回潮次数，读章首时留下至少一条可通的路线。
    if (flooded && s.world) {
      const excess = Math.max(0, realm(s).tide[1] + s.debt - (s.cycle > 1 ? 7 : 0) - 99);
      s.debt -= excess;
      s.tidal -= excess;
    }
    notify(s, '界镜保留了本章开始时的倒影。');
  }
  function rewind(s, kind, reason) {
    s.fight = null;
    s.stats.rewinds++;
    T.carryWarmth(s);
    s.retry = kind;
    s.result = reason;
    s.hp = s.maxHp;
    loseMemory(s);
    if (s.world) {
      s.debt++;
      s.world.zones.forEach(z => changeTide(z, 3));
    }
    if (s.tidal >= 100) endStory(s, 'flood');
    else goto(s, 'rewind');
  }

  function enterRealm(s) {
    s.place = 0;
    s.hp = s.maxHp;
    s.world = {
      zones: series(5).map(i => ({
        tide: 10 + 3 * s.chapter + i, rank: 1, time: 0, pressed: 0,
        clear: false, asked: false, surge: 0, fought: false, puzzled: false, task: 0, read: false, reward: false
      })),
      rings: [], outside: false, wheeze: false, oath: null, rank: 1, path: 0,
      wanted: 0, names: 0, pets: [], heat: 0, growth: 0, memories: 0, strains: 0,
      shortcut: false, mistakes: 0, gift: false
    };
    s.failures = 0;
    s.bonds[s.chapter] = 20;
    if (s.profile) T.prepareCrossing(s);
    else goto(s, 'arrival');
    recordHome(s);
  }
  function changeTide(z, delta) {
    if (z.tide === 100) return;
    const from = z.tide;
    z.tide = bound(z.tide + delta, 0, 100);
    if (z.tide === 100) z.surge = 0;
    else if (from < 25 && z.tide >= 25 && !z.clear) z.surge = 1;
  }
  function passTime(s, duration = 1) {
    const z = zone(s);
    for (let n = 0; n < duration; n++) {
      z.time++;
      s.turns++;
      if (s.profile) T.timeEvent(s);
      if (!z.clear && z.time % 3 === 0) z.rank = Math.min(3, z.rank + 1);
      if (!z.clear && (s.profile || z.time % 2 === 0)) {
        changeTide(z, z.rank * 4);
        for (const adj of [s.place - 1, s.place + 1]) {
          const next = s.world.zones[adj];
          if (next && !next.clear) changeTide(next, 2);
        }
      }
    }
  }
  function clearRift(s, bonus = 1) {
    const z = zone(s);
    need(!z.clear && z.tide < 100);
    const before = z.tide;
    z.clear = true;
    z.surge = 0;
    changeTide(z, -5 * z.rank);
    s.shards += bonus;
    s.stats.rifts++;
    const all = s.world.zones.every(x => x.clear);
    if (all) insight(s, 1);
    notify(s, '错位消除 · 区域潮位 −' + (before - z.tide) + '% · 碎片 +' + bonus + (all ? ' · 五区全清，认知 +1' : ''));
  }
  function ask(s) {
    const z = zone(s);
    need(!z.asked && z.tide < 100 && s.insight >= 4);
    z.asked = true;
    deepenBond(s,16);
    passTime(s);
  }
  function deepenBond(s, amount) {
    if(s.profile) return T.friends(s,amount);
    s.bonds[s.chapter] = Math.min(100, s.bonds[s.chapter] + amount);
    if (s.bonds[s.chapter] >= 90 && !s.world.gift) {
      s.world.gift = true;
      notify(s, realm(s).friend + ' 交给你「' + realm(s).keepsake + '」');
    } else notify(s, realm(s).friend + ' · 羁绊 +' + amount);
  }
  function chapterTask(s, value) {
    const w = s.world, z = zone(s);
    need(z.tide < 100);
    switch (s.chapter) {
      case 0: {
        need(idx(value, 6));
        const capacity = Math.min(6, (s.profile ? 4 : 3) + s.place);
        need(w.rings.length < capacity, '环位已满，先解一环。');
        w.rings.push(value);
        const count = w.rings.filter(r => r === value).length;
        notify(s, T.rings[value][0] + '环已嵌入' + (count === 3 ? ' · 环鸣！' : ''));
        break;
      }
      case 1:
        need(idx(value, 3) && !z.fought);
        w.oath = value;
        notify(s, '立誓 · ' + T.oaths[value][0]);
        break;
      case 2:
        need(idx(value, 2) && !z.task && !z.fought);
        if (value === 0) {
          need(s.shards > 0, '潜行需要一枚错位碎片。');
          s.shards--;
          z.task = 1;
          passTime(s, s.profile ? 1 : 2);
          notify(s, '潜过岗哨，略过一波敌人。');
        } else {
          z.task = 2;
          if (w.freeWanted) w.freeWanted=false;
          else w.wanted = Math.min(5, w.wanted + 1);
          s.coins += 12;
          notify(s, '通缉度 ' + w.wanted + ' · 镜贝 +12');
        }
        break;
      case 3: {
        need(w.names < Math.min(12, 3 * (s.place + 1)), '本地能辨认的名字已经刻完。');
        const name = T.names[w.names++];
        changeTide(z, -8);
        if(s.profile)s.coins+=2;
        notify(s, '为「' + name + '」刻名' + (w.names === 12 ? ' · 获得传说牌「万家灯」' : ' · 定纹 −8%'));
        break;
      }
      case 4:
        need(!z.task);
        z.task++;
        w.growth++;
        notify(s, '匣灵吞下了残咒，棘咬变得更有力了。');
        break;
      case 5:
        need(!w.pets.includes(s.place) && w.pets.length < 3 && s.shards > 0, '题名需要一枚碎片，最多三只。');
        w.pets.push(s.place);
        s.shards--;
        notify(s, '题名 · ' + T.pets[s.place][0] + ' 会在战斗中帮你。');
        break;
      case 6:
        need(!z.read);
        z.read = true;
        w.memories++;
        insight(s, w.memory?2:1);
        notify(s, '壁脉读忆 · 认知 +'+(w.memory?2:1));
        if(s.profile)w.memory=false;
        break;
    }
  }
  T.canFight = s => {
    const z = zone(s);
    if (z.surge) return '白骸潮正在逼近';
    if (s.chapter === 0 && !s.world.rings.length) return '先在环盘嵌一枚环';
    if (s.chapter === 1 && s.world.oath == null && !z.fought) return '先选择一道冕誓';
    if (s.chapter === 2 && s.place === 3 && !z.puzzled) return '先辨认漏路';
    if (s.chapter === 6 && s.place === 1 && z.task < 3) return '先完成锚索速降';
    return '';
  };
  function areaAction(s, action, value) {
    const w = s.world, z = zone(s);
    if (z.tide === 100) {
      need(action === 'restartChapter', '此地沉白，回到本章开头。');
      retryChapter(s);
      return;
    }
    if(s.profile){
      if(action==='regroup'){
        need(!z.left && !z.surge);
        passTime(s);
        z.left=z.cap;
        notify(s,'潮回一线 · 余潮已补足');
        return;
      }
      if(action==='papers'){
        need(s.chapter===1&&w.pass&&z.surge);
        z.surge=0;w.pass=false;changeTide(z,-10);
        notify(s,'录事通行印 · 避过一次盘查');return;
      }
      if(action==='passage'){
        need(!z.fought && z.clear && z.asked && !T.canFight(s),'先听当地人讲完，清掉错位，再与同伴同行。');
        s.profile.paths++;
        passTime(s);
        travel(s,true);
        return;
      }
      if(['ask','listen','rift','answer'].includes(action)){
        need(z.left>0,'余潮用尽，请先等潮。');
        z.left--;
        z.explored++;
      }
    }
    switch (action) {
      case 'ask': ask(s); return;
      case 'listen': {
        const seen = s.clues[s.chapter];
        need(z.asked && seen < 2 && s.insight >= (seen ? 12 : 8));
        s.clues[s.chapter]++;
        deepenBond(s,8);
        z.clue = s.clues[s.chapter];
        s.shards++;
        passTime(s);
        notify(s,'手记新增线索 · 碎片 +1 · ' + s.notice);
        return;
      }
      case 'rift':
        need(T.known(s) >= z.rank || z.asked, '先向当地人追问裂缝的位置。');
        clearRift(s); passTime(s); return;
      case 'answer':
        need(s.place === (s.chapter === 2 ? 3 : 1) && !z.puzzled && idx(value, 3));
        if (value !== T.puzzles[s.chapter][3]) {
          if(s.chapter===1 && w.freeMiss) { w.freeMiss=false;z.left++;notify(s,'录事校勘 · 可重选一次，不耗时。');return; }
          passTime(s, 2);
          if (s.chapter === 2 && s.place === 3) { z.puzzled = true; T.begin(s, 'detour'); }
          else notify(s, '映像碎了。耗时两段，重新辨认。');
          return;
        }
        z.puzzled = true;
        if (!z.clear) clearRift(s, 2);
        else { s.shards++; notify(s, '看破改写 · 碎片 +1'); }
        if (s.profile) passTime(s);
        return;
      case 'press':
        need(z.pressed < 2 && z.tide > 0 && s.shards >= 1);
        z.pressed++;
        s.shards--;
        changeTide(z, -6);
        notify(s, '压潮 · 潮位降至 ' + z.tide + '%'); return;
      case 'rest':
        need(s.hp < s.maxHp && s.coins >= 10 && z.tide < 75);
        s.coins -= 10;
        heal(s, 32);
        passTime(s, s.profile?1:2);
        notify(s, '界站歇脚 · 生命恢复至 ' + s.hp); return;
      case 'boost':
        need(!z.reward && s.shards >= 2 && z.tide < 75);
        z.reward = true; s.shards -= 2;
        w.strains++;
        notify(s, '强化能印 · 本界攻击 +1'); return;
      case 'task': chapterTask(s, value); return;
      case 'unring':
        need(s.chapter === 0 && idx(value, w.rings.length));
        w.rings.splice(value, 1); w.wheeze = true;
        notify(s, '解环 · 下场战斗首回合潮力 −1'); return;
      case 'outside':
        need(s.chapter === 0);
        w.outside = !w.outside; return;
      case 'path':
        need(s.chapter === 1 && idx(value, 12) && !z.fought);
        w.path = value; return;
      case 'pardon':
        need(s.chapter === 2 && w.wanted && s.coins >= 15);
        w.wanted = 0; s.coins -= 15; notify(s, '换籍成功。'); return;
      case 'rope':
        need(s.chapter === 6 && s.place === 1 && z.task < 3 && idx(value, 3));
        if (value !== [1, 0, 2][z.task]) {
          if(w.cord){w.cord=false;notify(s,'备用锚绳接住了你，重新瞄准。');}
          else {passTime(s);notify(s,'锚索落空，观察发亮的索点。');}
        }
        else { z.task++; notify(s, '抵达第 ' + z.task + ' 段平台。'); }
        return;
      case 'surge': need(z.surge); T.begin(s, 'surge'); return;
      case 'fight': {
        const why = T.canFight(s);
        need(!why, why);
        if (!z.clear && z.tide >= 50 && !z.fought && !z.rerouted) {
          z.rerouted = true;
          T.begin(s, 'detour');
          notify(s, '白潮淹了近路，先打穿侧翼。');
          return;
        }
        // 只在第一次主动闯关时补选路线。随行已通关的界站可直接再战首领。
        if (s.chapter === 2 && !z.fought && !z.task) chapterTask(s, 1);
        T.begin(s, z.fought ? 'boss' : 'road');
        return;
      }
      default: need(false);
    }
  }

  function travel(s, peace) {
    const z = zone(s);
    z.fought = true;
    s.world.wheeze = false;
    changeTide(z, -2);
    s.failures = 0;
    const coins=T.income(s,peace ? 8 : (s.profile && s.chapter===4 ? 15 : 12),true);
    s.coins += coins;
    if (!peace) s.shards++;
    heal(s, 12);
    T.experience(s,peace ? 10 : 14);
    if (s.chapter === 4) s.world.growth++;
    if (s.place === 4) {
      s.tidal = bound(realm(s).tide[1] + s.debt - (s.cycle > 1 ? 7 : 0), 0, 100);
      if (s.tidal >= 100) { endStory(s, 'flood'); return; }
      goto(s, 'warning');
    } else {
      s.place++;
      s.world.oath = null;
      s.tidal = bound(s.tidal + Math.floor((realm(s).tide[1] - realm(s).tide[0]) / 5), 0, 100);
      if (s.tidal >= 100) { endStory(s, 'flood'); return; }
      if (s.profile) T.beginReading(s);
      else goto(s, 'area');
    }
    notify(s, (peace?'同伴引路':'穿过防线 · 碎片 +1')+' · 镜贝 +'+coins+' · 生命 +12');
  }

  // 战斗只负责本场牌局。改变章节、写入奖励、决定回潮均在这里完成一次。
  T.finish = (s, won, reason) => {
    const { kind, round } = s.fight;
    s.fight = null;
    s.stats.battles++;
    if (kind === 'duel') {
      s.heats.push({ won, round, hp: s.hp });
      s.hp = s.maxHp;
      if (s.heats.filter(h => h.won).length >= 2) {
        s.coins += 80;
        goto(s, 'award');
      } else if (s.heats.filter(h => !h.won).length >= 2) {
        s.heats = [];
        rewind(s, kind, '镜台落败。回到终试第一局，重新争取席位。');
      } else goto(s, 'duels');
      return;
    }
    if (!won) {
      if (kind === 'simulation' && s.training === 2) s.training = 3;
      if (s.world || kind === 'last') s.failures++;
      rewind(s, kind, reason || '你倒在镜面上。锚仍记得出发的那一刻。');
      return;
    }
    if (kind === 'dummy' || kind === 'simulation') {
      s.training = kind === 'dummy' ? 1 : 4;
      s.coins += 20;
      s.hp = s.maxHp;
      notify(s, '训练通过 · 镜贝 +20');
      goto(s, s.training === 4 ? 'exam' : 'training');
    } else if (kind === 'qualify') {
      s.exam = round;
      s.hp = s.maxHp;
      goto(s, 'puzzle');
    } else if (kind === 'surge' || kind === 'detour') {
      const z = zone(s);
      z.surge = 0;
      changeTide(z, -10);
      s.shards += 2;
      goto(s, 'area');
      notify(s, '潮影已散 · 区域潮位 −10% · 碎片 +2');
    } else if (kind === 'road') {
      travel(s, false);
    } else if (kind === 'boss') {
      s.world.zones.forEach(z => { z.tide = 0; z.clear = true; z.surge = 0; });
      goto(s, 'anchor');
    } else if (kind === 'last') {
      s.tidal = 100;
      s.paper = 0;
      goto(s, 'choice');
    } else need(false);
  };

  function prologue(s, a, v) {
    switch (s.page) {
      case 'preface': need(a === 'next'); goto(s,'intro'); break;
      case 'intro':
        if (s.scene === 1) {
          need(a === 'flee' && idx(v, 3));
          if (v !== [0, 2, 1][s.fled]) {
            s.fled = 0;
            notify(s, '白潮封了路！跟着倒影再跑一次。');
            break;
          }
          if (++s.fled < 3) break;
        } else need(a === 'next');
        if (s.scene === 2) loseMemory(s);
        if (s.scene === 6) { insight(s, 2); notify(s,'认知 +2 · 可以看见一级错位点了'); }
        if (++s.scene === T.opening.length) goto(s, 'training');
        break;
      case 'training':
        if (a === 'skip') {
          need(s.training === 0);
          s.training = 4;
          goto(s, 'exam');
        } else if (s.training === 1) {
          need(a === 'clean' && idx(v, 3) && !s.cleaned.includes(v));
          s.cleaned.push(v);
          if (s.cleaned.length === 3) {
            s.shards++; s.tidal--; insight(s, 1); s.training = 2;
            notify(s, '镜廊回色 · 认知 +1 · 碎片 +1 · 主界潮位 −1%');
          }
        } else {
          need(a === 'fight');
          T.begin(s, s.training ? 'simulation' : 'dummy');
        }
        break;
      case 'exam':
        if (a === 'bonus') {
          need(!s.bonus); s.bonus = true; s.shards++;
          notify(s, '清除错位 · 试分 +5 · 碎片 +1');
        } else { need(a === 'fight'); T.begin(s, 'qualify'); }
        break;
      case 'puzzle':
        if (s.puzzle === 0) {
          if (a === 'rotate') {
            need(v === 1 || v === -1);
            s.angle = (s.angle + v + 8) % 8;
          } else {
            need(a === 'solve' && s.angle === 3, '还差一点。让反光指向右下方的镜心。');
            s.puzzle++;
          }
        } else if (s.puzzle === 1) {
          if (a === 'word') {
            need(idx(v, 6));
            if (s.errors.includes(v)) s.errors = s.errors.filter(n => n !== v);
            else { need(s.errors.length < 2, '先取消一处标记。'); s.errors.push(v); }
          } else {
            need(a === 'solve' && s.errors.includes(1) && s.errors.includes(4), '薇拉说的是「渡七界，取七锚，归其位」。');
            s.puzzle++;
          }
        } else {
          need(a === 'mirror');
          if (!s.tried) {
            s.tried = true;
            rewind(s, 'mirror', '刻在镜背的答案，只有在它碎裂时才能看见。你记住了那个字。');
          } else {
            insight(s, 1); s.coins += 30;
            goto(s, 'duels');
            notify(s, '复试全解 · 认知 +1 · 镜贝 +30');
          }
        }
        break;
      case 'duels':
        need(a === 'fight'); T.begin(s, 'duel'); break;
      case 'award':
        if (a === 'reroll') {
          need(!s.rerolled);
          s.rerolled = true;
          s.talentList = deckTalents(s);
          s.talent = null;
        } else if (a === 'talent') {
          need(s.talentList.includes(v)); s.talent = v;
        } else if (a === 'module') {
          need(idx(v, 3)); s.module = v;
        } else {
          need(a === 'accept' && s.talent !== null && s.module !== null, '挑选一枚模组和一项天赋。');
          // 事故至授印的剧情推进补到年表起点。非剧情回潮另外累计。
          s.debt = Math.max(0, s.loops - (s.cleaned.length ? 3 : 2));
          s.tidal = Math.min(100, 82 + s.debt - (s.cycle > 1 ? 7 : 0));
          goto(s, 'chart');
        }
        break;
      default: need(false);
    }
  }

  function anchor(s) {
    const r = realm(s);
    need(s.anchors.length === s.chapter);
    s.anchors.push(r.id);
    if(s.profile) T.visitWorld(s);
    s.before = s.tidal;
    s.tidal = Math.max(0, r.tide[2] + s.debt - (s.cycle > 1 ? 7 : 0));
    insight(s, 2);
    s.maxHp += 8;
    s.hp = s.maxHp;
    s.power += 2;
    s.coins += 30;
    s.world = null;
    if(s.profile)T.departWorld(s);
    s.chapter++;
    s.used = [];
    goto(s, 'home');
    recordHome(s);
  }

  function journey(s, a, v) {
    if(s.profile && ['gear','wear','salve','fragment','medicate'].includes(a)) return T.gearAction(s,a,v);
    if(s.page==='origin'){
      T.selectBirth(s,a,v);
      if(s.page==='arrival')recordHome(s);
      return;
    }
    if(s.page==='folio')return T.turnPage(s,a);
    // 已归位的界门每章只提供一次支援；不在战斗、结算或回潮中改变背包。
    if (a === 'trade' || a === 'equip') {
      need(['area','warning','chart','arrival'].includes(s.page) && idx(v, s.anchors.length));
      const name = T.cards[T.gifts[v]].name;
      if (a === 'trade') {
        need(!s.stash.includes(v) && s.coins >= T.price(s,60));
        s.coins -= T.price(s,60);
        s.stash.push(v);
        const wear = s.loadout.length < 3;
        if (wear) s.loadout.push(v);
        notify(s,'获得「' + name + '」' + (wear ? ' · 已加入牌组' : ' · 暂存行囊'));
      } else {
        need(s.stash.includes(v));
        if (s.loadout.includes(v)) s.loadout = s.loadout.filter(k => k !== v);
        else {
          need(s.loadout.length < 3,'只可携带三张界门牌，请先换下一张。');
          s.loadout.push(v);
        }
        notify(s,'已调整牌组。');
      }
      return;
    }
    if (a === 'visit') {
      need(['area', 'warning', 'chart', 'arrival'].includes(s.page) && idx(v, s.anchors.length) && !s.used.includes(v));
      s.used.push(v);
      heal(s, 30);
      s.shards++;
      notify(s, T.realms[v].friend + ' 送来补给 · 生命 +30 · 碎片 +1');
      return;
    }
    if (a === 'supply') {
      need(s.page === 'chart' && !s.supply && s.coins >= 60);
      s.supply = true; s.coins -= 60; s.maxHp += 15; s.hp = s.maxHp; s.shards += 3;
      notify(s, '第七席补给 · 生命上限 +15 · 碎片 +3');
      return;
    }
    switch (s.page) {
      case 'chart':
        need(a === 'enter');
        if (s.chapter === 7) { s.failures = 0; s.scene = 0; goto(s, 'finale'); recordHome(s); }
        else enterRealm(s);
        break;
      case 'arrival': need(a === 'next'); if(s.profile)T.beginReading(s);else goto(s,'area');break;
      case 'area': areaAction(s, a, v); break;
      case 'warning':
        if (a === 'back') goto(s, 'area');
        else { need(a === 'fight'); T.begin(s, 'boss'); }
        break;
      case 'anchor': need(a === 'anchor'); anchor(s); break;
      case 'home': need(a === 'next'); goto(s, 'chart'); break;
      case 'finale':
        need(a === 'next' || a === 'skip');
        if (a === 'skip' || ++s.scene >= T.finale.length) T.begin(s, 'last');
        break;
      case 'choice':
        if (a === 'hesitate') {
          s.paper++;
          if (s.paper >= 6) endStory(s, 'stop');
        } else {
          need(a === 'write' && ['true','stop','restart'].includes(v) && s.anchors.length === 7);
          endStory(s, v);
        }
        break;
      case 'ending':
        if (a === 'retry') retryChapter(s);
        else if (a === 'next' && s.end === 'true') { s.scene = 0; goto(s, 'after'); }
        else need(false);
        break;
      case 'after':
        need(a === 'next');
        if (++s.scene >= 7) goto(s, 'credits');
        break;
      case 'rewind': {
        need(a === 'retry');
        const kind = s.retry;
        if (kind === 'mirror') goto(s, 'puzzle');
        else if (s.world && zone(s).tide === 100) goto(s, 'area');
        else if (kind === 'road' || kind === 'boss') goto(s, 'area');
        else T.begin(s, kind);
        break;
      }
      case 'battle': T.battleAction(s, a, v); break;
      default: prologue(s, a, v);
    }
  }
  T.step = (state, action, value, impacts) => {
    // 失败的指令既不写入半个回合，也不消耗随机数。
    const s = T.copy(state);
    s.notice = '';
    const oldEvent=s.profile?.events.at(-1);
    if(s.fight && impacts) Object.defineProperty(s.fight,'impact',{value:impacts,configurable:true});
    journey(s, action, value);
    if(s.fight && impacts) delete s.fight.impact;
    const event=s.profile?.events.at(-1);
    if (event && event !== oldEvent && action!=='retry' && action!=='restartChapter')
      s.notice=T.eventLine(event)+' '+event[4]+(s.notice?' · '+s.notice:'');
    if (s.page !== 'ending' && !['choice','after','credits'].includes(s.page) && s.tidal >= 100) endStory(s, 'flood');
    return s;
  };
})(Tide);
