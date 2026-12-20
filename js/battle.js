/* 牌组战。状态全部可序列化；特效不参与抽牌、结算或推进。 */
'use strict';
(function (T) {
  const { need, realm, zone, heal, bound, cards, notify } = T;
  const last = b => b.kind === 'last';
  const boss = b => b.kind === 'boss';
  const is = (b, id, phase) => boss(b) && b.w === id && b.stage === phase;
  const withBuff = (b, id) => b.buffs[id] > 0;
  const eligible = (b, id) => b.w === 0 && !b.melt && b.rings.filter(r => r === id).length >= 3;
  const forgeCards = ['blast', 'shell', 'cinder'];
  const scribe = ['七界倒影', '删改', '旧瑟尔卡'];
  const chants = ['起', '承', '结'];
  const edits = ['潮力 −1', '抽牌 −1', '手牌上限 −1', '手牌错位', '封锁首张牌'];
  const glyphs = ['焰纹', '名纹', '守纹'];
  const reflections = [
    '征环 · 攻势 +6','夺誓 · 锁住第一张牌','抽息 · 每回合失去 3 生命',
    '定纹 · 每回合增加 8 护甲','焚冠 · 首张攻击多耗 1 潮力','吞牌 · 额外丢一张牌','壁压 · 攻势 +10'
  ];
  const echo = (b,i) => last(b) && b.stage === 0 && b.correct === i;
  const anomaly = b => T.foe(b).name.startsWith('错位·');
  const enemy = (name, hp, hit, shield = 0) => ({ name, hp, hit, shield });
  function lineup(s, kind) {
    const realmN = s.chapter;
    switch (kind) {
      case 'dummy': return [enemy('试印木傀', 40, 6), enemy('铜甲木傀', 60, 9)];
      case 'simulation': return [enemy('训练镜·潮影', 46, 9)];
      case 'qualify':
        return ['巡廊傀','碎镜鼠','空面傀','断梁影','回廊兽','噬灯影','裂镜傀','白痕卫','错位·影傀'].map(
          (n, i) => enemy(n, i === 8 ? 38 : 11 + i, 4 + i));
      case 'duel': return [enemy(['试印官·逐浪','试印官·磐石','试印官·乱影'][s.heats.length],
        70 + s.heats.length * 12, 10 + s.heats.length * 2, s.heats.length === 1 ? 22 : 0)];
      case 'surge': return [enemy('白骸·前潮', 22, 8), enemy('白骸·中潮', 26, 9), enemy('白骸·后潮', 32, 10)];
      case 'detour': return [enemy(realmN === 2 ? '漏劫怪' : '白潮守卫', 38 + realmN * 3, 12)];
      case 'road': {
        let waves = T.area(s).waves;
        if (realmN === 2) {
          if (zone(s).task === 1) waves = waves.slice(1);
          if (s.world.wanted >= 3) waves = [...waves, '澄霄猎队'];
        }
        return waves.map((name, i) => {
          const elite = i === waves.length - 1;
          const hp = 22 + 4 * realmN + 2 * s.place + (elite ? 18 : 0);
          const shell = name === '错位·二重壁躯' ? 16 : name.includes('卫') ? 5 : 0;
          return enemy(name, name === '错位·无纹兽' ? hp + 18 : hp,7 + realmN + s.place + (elite ? 3 : 0),shell);
        });
      }
      case 'boss':
        return realm(s).phases.map((p, i) => enemy(
          i === 2 && realmN === 4 ? '万棘冠' : i === 2 && realmN === 5 ? '万噬母炉' : realm(s).boss,
          70 + realmN * 8 + i * 10, 13 + realmN + i * 2));
      case 'last': return [enemy('改笔人·洛泽', 100, 12), enemy('洛泽·抄本', 120, 19), enemy('洛泽·界笔', 120, 23)];
      default: need(false);
    }
  }
  T.begin = (s, kind) => {
    const w = s.world ? s.chapter : -1;
    const [, hpRate, atkRate] = T.modeOf(s);
    const scale = w >= 0 || kind === 'last';
    const waves = lineup(s, kind).map(e => ({
      ...e, hp: Math.round(e.hp * (scale ? hpRate : 1)), hit: Math.round(e.hit * (scale ? atkRate : 1))
    }));
    const deck = T.deck(s);
    if (w === 3 && s.world.names >= 12) deck.push('record');
    if (w === 1) deck.push(T.pathCards[s.world.path]);
    const b = s.fight = {
      kind, waves, w, round: 1, stage: 0, age: 1, block: 0, energy: 3, drawn: 0,
      hand: [], draw: T.shuffle(s, deck), discard: [], log: [],
      extra: 0, total: 0, hits: 0, count: 0, guard: 0, attacks: 0, penalty: 0,
      locks: 0, cover: 0, weak: s.insight >= 12, used: [],
      rewrite: 0, cracks: 0, vulnerable: 0, proofs: [], ink: 1, reinforcements: [],
      rings: w === 0 ? [...s.world.rings] : [], melt: 0,
      pure: 0, murk: 0, sigils: [], core: false, beats: 0, fuel: 3, near: false,
      thorn: false, cut: false, stomach: [], recipes: 2, heat: 0, cool: false,
      gauge: 0, giant: 0, shell: 0, tired: 0, rope: false, step: 0, pressure: 0,
      correct: 0, released: [], buffs: Array(7).fill(0), edit: -1, free: true, resonance: 0,
      ready: false, goal: 0, hero: -1, replay: s.failures || 0
    };
    s.page = 'battle';
    T.loadGear(s,b);
    if (s.module === 0) heal(s, 8);
    if (s.insight >= 8) b.hand.push('sight');
    stage(s);
    if (kind === 'simulation' && s.training === 2) notify(s, '训练镜会让你倒下一次。先出一张牌，再结束回合。');
  };

  function log(b, line) {
    b.log.push(line);
    if (b.log.length > 24) b.log.shift();
  }
  T.limit = b => Math.max(3, 6 - (b.edit === 2 ? 1 : 0) - b.cover - (b.fog ? 1 : 0));
  function draw(s, count) {
    const b = s.fight;
    while (b.hand.length < T.limit(b) && count-- > 0) {
      if (!b.draw.length) { b.draw = T.shuffle(s, b.discard); b.discard = []; }
      if (!b.draw.length) break;
      b.hand.push(b.draw.pop());
    }
  }
  function trash(b, index) {
    const [id] = b.hand.splice(index, 1);
    if (id && !['ash','stain','sight','wall','stomp','strike'].includes(id)) b.discard.push(id);
    return id;
  }
  function deal(s) {
    const b = s.fight, w = s.world;
    b.count = b.guard = b.attacks = 0;
    b.cut = b.rope = b.cool = false;
    b.used = [];
    b.energy = 3 + Number(s.talent === 2 && b.round === 1) + Number(withBuff(b, 5));
    b.energy -= (b.penalty + Number(b.w === 0 && b.round === 1 && w.wheeze) + Number(b.tired > 0));
    b.penalty = 0;
    b.block = (s.module === 2 ? 5 : 0) + (eligible(b, 5) ? 5 : 0) + (withBuff(b, 3) ? 6 : 0);
    b.block += b.sigils.includes(2) ? 5 : 0;
    T.renewGear(s,b);
    b.fog = b.w === 1 && s.place === 2 && !zone(s).clear;
    if (withBuff(b, 2)) heal(s, 5);
    if (b.w === 5) {
      for (const pet of w.pets) {
        if (pet === 0) heal(s, 3);
        if (pet === 1 || pet === 3) b.block += pet === 1 ? 5 : 6;
        if (pet === 2 || pet === 4) b.enemyHp = Math.max(1, b.enemyHp - (pet === 2 ? 5 : 6));
      }
    }
    if (is(b, 4, 1)) b.cover = Math.min(3, b.cover + 1);
    while (b.hand.length > T.limit(b)) trash(b, b.hand.length - 1);
    const amount = (b.round === 1 ? 5 : 2) + Number(eligible(b, 4)) + Number(withBuff(b, 1));
    if (b.giant) b.hand = ['strike', 'wall', 'stomp', 'strike', 'wall'];
    else draw(s, amount+T.extraDraw(b));
    if (b.w === 2 && b.murk >= 6 && b.hand.length && !is(b, 2, 2)) {
      const i = T.rand(s, b.hand.length);
      trash(b, i); b.hand.push('stain');
    }
    if (is(b, 0, 0) && b.age % 2 === 0 && b.rings.length) { b.rings.pop(); log(b, '无相征走一环。'); }
    if (is(b, 1, 1)) b.locks = Math.min(3, b.locks + 1);
    if (is(b, 2, 0)) {
      b.pure = Math.max(0, b.pure - 2);
      if (!b.pure) b.murk = Math.min(9, b.murk + 2);
    }
    if (is(b, 3, 1)) b.locks = Math.min(2, b.age);
    if (is(b, 5, 0)) b.stomach.push(...b.draw.splice(-2));
    if (b.kind === 'duel' && s.heats.length === 2) b.locks = 1;
    if (echo(b,1)) b.locks = 1;
    if (T.foe(b).name === '错位·双胃兽' && b.age === 2 && b.hand.length) {
      trash(b,0); b.hand.push('ash');
      log(b,'双胃兽吐回一张炉渣。');
    }
    if (T.foe(b).name === '错位·无面信使' && b.age === 2) {
      const mouse = enemy('雾鼠',Math.ceil(T.foe(b).hp * .45),Math.ceil(T.foe(b).hit * .6));
      b.waves.splice(b.stage+1,0,mouse,{...mouse});
      log(b,'信使唤来两只雾鼠。');
    }
    if (last(b) && b.stage === 1) {
      b.edit = T.rand(s, edits.length);
      if (b.edit === 0) b.energy--;
      if (b.edit === 1 && b.hand.length) b.draw.push(b.hand.pop());
      if (b.edit === 2 && b.hand.length > T.limit(b)) b.draw.push(b.hand.pop());
      if (b.edit === 3 && b.hand.length) { b.original = b.hand[0]; b.hand[0] = 'stain'; }
      if (b.edit === 4) b.locks = 1;
    }
    if (is(b, 4, 2)) {
      // 先保护已有的低费咏序，再补缺口，避免后补的牌挤掉先前找到的牌。
      const keep = new Set();
      for (const [beat, id] of ['slash', 'guard', 'sea'].entries()) {
        let i = b.hand.findIndex(k => cards[k].beat === beat && cards[k].cost <= 1);
        if (i < 0) {
          if (b.hand.length >= T.limit(b)) {
            i = b.hand.findIndex((_, j) => !keep.has(j));
            trash(b,i);
            b.hand.splice(i,0,id);
          } else { i = b.hand.length; b.hand.push(id); }
        }
        keep.add(i);
      }
    }
    b.energy = Math.max(1, b.energy);
    b.buffs = b.buffs.map(n => Math.max(0, n - 1));
  }
  function stage(s) {
    const b = s.fight, e = b.waves[b.stage];
    b.enemyHp = e.hp; b.armor = e.shield;
    b.age = 1; b.goal = b.step = b.locks = b.cover = 0;
    b.edit = -1; b.ready = false; b.core = false;
    if (is(b, 0, 1)) { b.rings = []; b.melt = 2; }
    if (is(b, 0, 2)) b.goal = 4;
    if (is(b, 1, 2)) b.goal = 4;
    if (is(b, 1, 3)) { b.ready = true; b.enemyHp = 0; }
    if (is(b, 2, 1)) b.goal = 3;
    if (is(b, 2, 2)) { b.goal = 2; b.murk = 4; }
    if (is(b, 3, 0)) b.sigils = [];
    if (is(b, 4, 2)) { b.goal = 3; b.beats = 0; }
    if (is(b, 5, 1)) {
      const n = Math.min(2, b.stomach.length);
      b.discard.push(...b.stomach.splice(0));
      b.hand.unshift(...Array(n).fill('ash'));
    }
    if (is(b, 6, 0)) b.goal = 3;
    if (is(b, 6, 3)) { b.giant = b.shell = b.gauge = 0; b.hand = ['wall', 'guard']; }
    if (last(b) && b.stage === 0) {
      b.goal = 7;
      b.order = T.shuffle(s,[0,1,2,3,4,5,6]);
      b.correct = b.order[0];
    }
    if (last(b) && b.stage === 2) b.goal = 7;
    if (b.stage) {
      heal(s, Math.round(s.maxHp * 0.12) + (s.module === 0 ? 8 : 0));
      if (!b.giant && b.hand.length < 3) draw(s, 3 - b.hand.length);
      log(b, '进入「' + T.phase(s) + '」 · 恢复生命');
    }
    deal(s);
  }
  T.phase = s => {
    const b = s.fight;
    if (last(b)) return scribe[b.stage];
    if (boss(b)) return realm(s).phases[b.stage];
    return '第 ' + (b.stage + 1) + ' / ' + b.waves.length + ' 波';
  };
  T.foe = b => b.waves[b.stage];
  T.intent = s => {
    const b = s.fight;
    if (b.kind === 'simulation' && s.training === 2) return 999;
    if (b.ready || (last(b) && b.stage === 2 && b.resonance === 7)) return 0;
    let n = T.foe(b).hit + (b.age % 3 === 0 ? 6 : 0);
    if (b.kind === 'duel') n += 2 * (b.round - 1);
    if (!b.gear && boss(b)) n = Math.round(n * (1 + b.rewrite * .08));
    if (echo(b,0)) n += 6;
    if (echo(b,6)) n += 10;
    if (T.foe(b).name === '错位·双匣者') n += b.age % 2 ? 6 : 0;
    if (is(b, 0, 1) && !b.melt) n += 6;
    if (is(b, 0, 2)) n += b.age * 3;
    if (is(b, 4, 2)) n += 4;
    if (b.w === 4 && b.age % 2 === 0) n += 12;
    if (b.w === 5 && b.heat >= 6) n += 5;
    if (b.w !== -1 && zone(s).tide >= 50) n += 4;
    if (b.rope) return 0;
    if (b.cut) return 5;
    const net=Math.max(1, n - (withBuff(b, 6) ? 6 : 0) - Math.min(8, b.replay * 2));
    return b.gear ? T.reduceHit(b,net) : net;
  };

  // 反噬和场地伤害穿过护盾。为演出单独注明来源，避免播放成首领挥击。
  function backlash(s,n,cause) {
    const before=s.hp;
    heal(s,-n);
    if(before>s.hp)s.fight.impact?.push({target:'gui',cause,n:before-s.hp,blocked:0,hp:s.hp});
  }
  function rawHit(b, n, cause) {
    const shield = Math.min(b.armor, n);
    if (b.impact && b.enemyHp > 0) {
      const dealt=Math.min(b.enemyHp,Math.max(0,n-shield));
      b.impact.push({target:'foe',cause,n:dealt,blocked:shield,armorAfter:b.armor-shield,critical:!!b.gear?.crit,hp:b.enemyHp-dealt});
    }
    b.armor -= shield;
    b.enemyHp = Math.max(0, b.enemyHp - n + shield);
  }
  function advance(s) {
    const b = s.fight;
    if (!s.hp) { T.finish(s, false); return; }
    if (last(b) && b.stage === 2) {
      // 旧瑟尔卡阶段对应洛泽总血量 45% → 15%。两次援军不受连击跨阈值影响。
      for (const [threshold, who] of [[.5,0],[0,6]]) {
        if (b.enemyHp <= T.foe(b).hp * threshold && !b.reinforcements.includes(who)) {
          b.reinforcements.push(who);
          aid(s,who);
          b.energy++;
          log(b,'援军到场 · 潮力 +1');
        }
      }
    }
    if (b.kind === 'simulation' && s.training === 2) { b.enemyHp = Math.max(1, b.enemyHp); return; }
    if (b.goal && b.step < b.goal) {
      b.enemyHp = Math.max(1, b.enemyHp);
      return;
    }
    if (is(b, 0, 2) || is(b, 2, 2) || is(b, 4, 2)) b.enemyHp = 0;
    if (is(b, 5, 2) && !b.ready) b.enemyHp = Math.max(1, b.enemyHp);
    if (b.enemyHp > 0) return;
    if (boss(b) && b.stage === b.waves.length - 1) {
      b.ready = true;
      return;
    }
    s.stats.creatures++;
    if (anomaly(b)) {
      s.shards++;
      if (s.world && zone(s).tide < 100) zone(s).tide = Math.max(0,zone(s).tide - 2);
      log(b, '错位碎片 +1');
    }
    if (b.stage + 1 === b.waves.length) { T.finish(s, true); return; }
    b.stage++;
    if (b.kind === 'qualify' || b.kind === 'road' || boss(b) || last(b)) b.round++;
    if (b.kind === 'qualify' && b.round > 12) {
      T.finish(s, false, '初试超时，要在十二回合内突围。');
      return;
    }
    stage(s);
    if (last(b) && b.stage === 2) {
      s.tidal = 99;
      b.sequence = T.shuffle(s, [0,1,2,3,4,5,6]);
      log(b, '终笔将在四回合后写成。依次唤醒七枚界徽！');
    }
    notify(s, T.phase(s) + ' · ' + T.foe(b).name);
  }
  T.cardInfo = (s, index) => {
    const b = s.fight, id = b.hand[index], card = cards[id];
    need(card);
    let cost = card.cost, reason = '';
    if (index < b.locks) reason = '此牌被锁';
    if (b.ready || (is(b, 6, 3) && card.type !== 1)) reason = '此时请收手';
    if (s.talent === 1 && card.type === 1 && !b.guard) cost = 0;
    if (b.w === 1 && s.world.oath === 2 && !b.count && !is(b, 1, 0)) cost = Math.max(0, cost - 1);
    if (b.w === 4 && card.beat !== b.beats && !is(b, 4, 2)) cost++;
    if (echo(b,4) && card.type === 0 && !b.attacks) cost++;
    if (is(b, 4, 0) && card.type === b.age % 3 && !b.cut) reason = '本系咒式被焚';
    if (cost > b.energy && !reason) reason = '潮力不足';
    const shape=card.glyph ? T.letterCard(s,id,card) : card;
    const count=shape.count || (id === 'pair' || id === 'hundred' ? 2 : id === 'knives' || id === 'crown' ? 3 : 1);
    let damage=shape.damage;
    if (damage) {
      damage += s.power + (s.world?.strains || 0) + Math.min(15, b.replay * 3);
      if (s.talent === 5) damage += 3;
      if (s.talent === 3 && s.hp * 2 < s.maxHp) damage += 6;
      if (b.w === 1) damage += Math.floor(s.world.rank / 3);
      if (b.w === 2) damage += 4;
      if (b.w === 3) damage += Math.floor(s.world.names / 3);
      if (id === 'meteor') damage += Math.min(16, b.discard.length * 2);
      if (b.sigils.includes(0)) damage += 4;
      if (eligible(b, 0)) damage += 5;
      if (b.w === 0 && s.world.outside) damage += 7;
      if (withBuff(b, 0)) damage += 4;
      if (!b.attacks) {
        if (eligible(b, 2)) damage += 9;
        if (s.module === 1) damage += 6;
        if (withBuff(b, 4)) damage += 9;
      }
      damage += b.extra;
      // 固定加成每张牌只取一份。多段牌分摊后再乘入破绽等倍率。
      if (count > 1) damage = shape.damage + (damage - shape.damage) / count;
      if(b.gear) damage=T.gearDamage(s,damage,count);
      if (b.weak) damage *= 1.3;
      if (b.vulnerable) damage *= 1.25;
      if (b.w === 4 && b.beats === 2 && card.beat === 2) damage *= 1.5;
      if (b.w === 2) damage *= 1 + b.pure * 0.05;
      if (last(b) && b.resonance === 7) damage *= 1.5;
      if (is(b, 1, 2) && b.step < 4) damage *= 0.3;
      if (b.age % 3 === 0 && s.insight >= 4) damage *= 1.2;
    }
    if (id==='chongzou' && b.gear.repeat) damage=shape.damage;
    const block = Math.round(shape.block * (1 + b.pure * 0.05));
    return { card, reason, cost, damage: Math.round(damage), count, block };
  };
  function addMurk(s, amount) {
    const b = s.fight;
    b.murk += amount;
    if (b.murk >= (is(b, 2, 1) ? 12 : 10)) {
      backlash(s,18,'浊爆');
      b.murk = 0;
      log(b, '浊爆 · 生命 −18');
    }
  }
  function play(s, index) {
    const b = s.fight;
    need(Number.isInteger(index) && index >= 0 && index < b.hand.length);
    const { card, reason, cost, damage, count, block } = T.cardInfo(s, index);
    need(!reason, reason);
    const id = trash(b, index);
    s.stats.cards++;
    b.energy -= cost;
    b.total++;
    b.count++;
    if (last(b) && b.stage === 0) b.ink = Math.min(2,b.ink + 1);
    if (damage) {
      b.weak = false;
      b.extra = 0;
      b.attacks++;
      b.near = true;
      if(b.gear) T.strikeGear(s,id,damage,count,rawHit);
      else for (let i = 0; i < count; i++) {
        b.hits++;
        rawHit(b, damage);
        if (s.rig === 1 && b.hits % 3 === 0) { rawHit(b, 9); log(b, '余韵追击 9'); }
        if (b.w === 6 && !b.giant) b.gauge = Math.min(10, b.gauge + 2);
      }
      if (!b.gear && s.rig === 2) heal(s, 2);
      if (b.w === 2) addMurk(s, 2);
      if (b.w === 3 && T.foe(b).name !== '错位·无纹兽' && b.enemyHp <= T.foe(b).hp / 2 && b.sigils.length < 3) b.core = true;
      if (is(b, 0, 2) || is(b, 2, 1) || is(b, 6, 0)) b.step = Math.min(b.goal, b.step + count);
    } else if (b.w === 2) b.pure = Math.min(10, b.pure + 1);
    if (card.type === 1) b.guard++;
    b.block += block;
    if (s.hp > 0 && (id === 'bloom' || id === 'shell')) heal(s, 8);
    if (id === 'quill') { draw(s, 2); b.extra += 5; }
    if (id === 'time') { draw(s, 1); b.energy++; }
    if (id === 'bell') { draw(s, 1); b.extra += 9; }
    if (id === 'seal') b.extra += 6;
    if (id === 'wolf' && s.hp > 0) heal(s, 3);
    if (id === 'crucible') { if (b.hand.length) trash(b, 0); draw(s, 2); }
    if (id === 'sight') { b.extra += 10; draw(s, 1); }
    if (id === 'vow') draw(s, 1);
    if (id === 'well' && s.hp > 0) heal(s,12);
    if (id === 'carve') b.extra += 8;
    if (id === 'spark') { draw(s,1); b.extra += 5; }
    if (id === 'cinder') draw(s, 1);
    if (id === 'stain') { backlash(s,2,'涤浊'); b.murk = Math.max(0, b.murk - 3); }
    T.applyLetter(s,id,draw);
    if (!b.gear && s.rig === 0 && b.total % 3 === 0) b.extra += 10;
    if (s.talent === 0 && b.total % 3 === 0) draw(s, 1);
    if (b.w === 4) {
      if (b.beats === card.beat) b.beats++;
      else b.beats = card.beat === 0 ? 1 : 0;
      if (b.beats === 3) {
        if (is(b, 4, 2)) b.step++;
        b.energy++; b.beats = 0;
        log(b, '连咏完成 · 潮力 +1');
      }
    }
    if (last(b) && b.edit === 3 && index === 0) b.original = null;
    const parts = [card.name];
    if(b.impact&&block) b.impact.push({target:'guard',n:block});
    if (damage) parts.push('命中 ' + (b.gear ? b.gear.lastDamage : damage*count));
    if (block) parts.push('护盾 +' + block);
    log(b, parts.join(' · '));
    advance(s);
  }

  function nextRound(s) {
    const b = s.fight, w = s.world;
    need(!b.ready);
    if (b.kind === 'simulation' && s.training === 2) {
      need(b.total > 0, '先出一张牌。');
      b.impact?.push({target:'gui',n:s.hp,hp:0,blocked:0,finisher:true});
      T.finish(s, false, '潮影打碎了训练镜。它这一次抬手的角度，你会记得。');
      return;
    }
    if (b.kind === 'qualify' && b.round >= 12) { T.finish(s, false, '初试超时，要在十二回合内突围。'); return; }
    if (b.w === 0 && s.place === 2 && b.age >= 8) { T.finish(s, false, '环塔的钟响了。每层限八回合。'); return; }
    if (is(b, 2, 1) && b.age >= 3 && b.step < 3) { T.finish(s, false, '九柱倒转。三回合内攻破三根柱芯。'); return; }
    if (boss(b) && b.w === 6 && b.round >= 12 && b.stage !== 3) { T.finish(s, false, '十二声壁鸣，三壁站起。'); return; }
    if (last(b) && b.stage === 2 && b.age >= 4 && b.resonance < 7) { T.finish(s, false, '终笔写成。依次点亮七枚界徽，四回合内打断它。'); return; }
    if (echo(b,2)) backlash(s,3,'倒影 · 抽息');
    if (echo(b,3)) b.armor += 8;
    if (echo(b,5) && b.hand.length) trash(b,0);
    if (b.w === 1 && w.oath !== null && !is(b, 1, 0)) {
      const kept = [b.guard || b.count > b.attacks, !b.attacks, b.count >= 2][w.oath];
      if (kept) {
        w.rank = Math.min(12, w.rank + 1);
        if (w.oath === 0) b.block += 6;
        if (w.oath === 1) { b.block += 12; rawHit(b, 18); }
        if (w.oath === 2 && b.hand.length) trash(b, b.hand.length - 1);
        log(b, '践誓 · 冕阶 ' + w.rank);
      } else { b.penalty = 1; log(b, '违誓 · 下回合潮力 −1'); }
    }
    if (eligible(b, 1)) heal(s, 4);
    if (eligible(b, 3)) rawHit(b, 8);
    if (s.talent === 4) heal(s, 3);
    if (b.w === 0 && w.outside) backlash(s,2,'外挂环 · 反噬');
    if (b.w === 5) {
      b.heat += is(b, 5, 2) ? 2 : 1;
      if (b.heat >= 9) {
        b.heat = 0;
        backlash(s,12,'炸炉');
        rawHit(b,12,'炸炉');
        for (let i = 0; i < 2 && b.hand.length; i++) trash(b, T.rand(s, b.hand.length));
        log(b, '炸炉 · 双方受创 12 · 弃两张牌');
      }
    }
    if (b.enemyHp <= 0 || !s.hp) {
      const previousStage = b.stage;
      advance(s);
      if (!s.fight || b.ready || b.stage !== previousStage) return;
    }
    const incoming = T.intent(s);
    const dodge=!!(incoming && b.gear && T.dodge(s,b));
    const taken=dodge ? 0 : Math.max(0, incoming-b.block-b.shell);
    if(incoming) b.impact?.push({target:'gui',n:Math.min(taken,s.hp),blocked:dodge?0:incoming-taken,
      shieldAfter:Math.max(0,b.block+b.shell-(dodge?0:incoming)),dodge,hp:Math.max(0,s.hp-taken)});
    if (!dodge) b.shell = Math.max(0, b.shell - Math.max(0, incoming - b.block));
    heal(s, -taken);
    if (taken && b.sigils.includes(1)) b.extra += 5;
    if (taken && b.w === 6 && !b.giant) b.gauge = Math.min(10, b.gauge + 3);
    log(b, '第 ' + b.round + ' 回合 · ' + (dodge ? '闪避 ' + incoming : '承受 ' + taken + ' · 挡下 ' + (incoming - taken)));
    if (taken) notify(s, '生命 −' + taken + (incoming > taken ? ' · 格挡 ' + (incoming - taken) : ''));
    if (dodge) notify(s,'踏浪 · 避开了攻势');
    if (b.gear && T.retaliate(s,b,taken,rawHit) && !b.enemyHp) {
      const was=b.stage;
      advance(s);
      if (!s.fight||b.ready||b.stage!==was)return;
    }
    if (s.hp <= 0) { T.finish(s, false); return; }
    if (is(b, 6, 3)) { T.finish(s, true); return; }
    if (is(b, 6, 1) && !b.rope) {
      for (let i = 0; i < 2 && b.hand.length; i++) trash(b, b.hand.length - 1);
    }
    if (is(b, 6, 2) && b.age >= 3) { b.shell = 0; b.giant = Math.min(1, b.giant); }
    if (b.tired > 0) b.tired--;
    if (b.giant > 0 && --b.giant === 0) {
      b.hand = b.savedHand;
      b.tired = 1;
      b.shell = 0;
    }
    if (b.melt > 0) b.melt--;
    if (boss(b)) {
      if (b.vulnerable > 0) b.vulnerable--;
      else if (!b.gear && !b.used.includes('break') && b.cracks < 3) b.rewrite = Math.min(8,b.rewrite + 1);
    }
    if (is(b, 3, 2)) b.pressure += 4;
    if (b.pressure > 0) s.hp = Math.min(s.hp, Math.max(1, s.maxHp - b.pressure));
    if (!b.count && b.hand.length >= T.limit(b)) trash(b, b.hand.length - 1);
    b.round++; b.age++;
    if (last(b)) { b.locks = 0; b.edit = -1; b.original = null; }
    deal(s);
  }

  const phaseTips = [
    ['每两回合被征走一环。趁环鸣尚在，集中出击。', '嵌环熔尽，两回合后环傀加入攻击。', '每段命中击破一只锁环。击破四只后长按解环。'],
    ['空冠偷走誓约，暂时不必守誓。', '白面封住手牌，花 2 潮力揭录。', '四轮空壳，打出对面的相反冕路。钟对歌，刃对书，门对夜，影对镜。', '在冕册上留下自己的名字。'],
    ['每轮抽走 2 点澄，澄空时积浊。', '三回合内以三次命中打碎柱芯，浊上限提高至 12。', '借浊至 8 或 9，再涤浊引发反爆。重复两次。'],
    ['夺回纹侍的纹，补上空掉的纹匣。', '刻刀能解封被定住的牌。', '每回合压低生命上限。击败后，刻回自己的名字。'],
    ['每轮焚去一系咒式，近身用蚀可解除。', '灰棘每回合缠去一个牌位，蚀可清根。', '对冠芯完成三次「起、承、结」。每回合有一套可用的咒式。'],
    ['每轮吞掉牌堆顶两张。留一张炉纹牌到最后。', '死灰混入手牌。用滤炉清除两张。', '先炼牌，再把一张炉纹牌投入炉心。'],
    ['十二回合内遏止壁鸣。先击破三颗壁心。', '壁压每回合弃两张牌。锚索能避开。', '三次碾压后会强制解除壁化。', '砺已经举刀。只需掩护她，撑住这一回合。']
  ];
  T.guide = s => {
    const b = s.fight;
    if (b.ready) return '伪锚已经松动。' + realm(s).command + '，让原定未来重现。';
    if (last(b)) {
      if (b.stage === 0) return b.correct < 7 ? '倒影 · ' + T.realms[b.correct].boss + '（' + reflections[b.correct] + '）。' +
        (b.ink ? '选对应界锚勘误。' : '先出一张牌，为界锚充能。') : '七道倒影已碎，攻击洛泽。';
      if (b.stage === 1) return b.edit < 0 ? '规则已恢复。趁他重新蘸墨时进攻。' : '涂改 · ' + edits[b.edit] + '。可解放界锚或借笔。';
      return b.resonance < 7 ? '终笔还剩 ' + (5 - b.age) + ' 回合 · 共鸣顺序 ' + b.sequence.map(i => T.realms[i].mark).join('→') : '七界共鸣 · 终笔已断！伤害 +50%。';
    }
    if (boss(b)) {
      let tip = phaseTips[b.w][b.stage];
      if (is(b, 1, 2) && b.step < 4) tip = '空壳出「' + T.paths[b.step] + '」。' + tip;
      if (is(b, 4, 0) && !b.cut) tip = '焚去「' + ['攻','守','术'][b.age % 3] + '」。' + tip;
      return tip;
    }
    if (T.foe(b).name === '错位·无面信使') return '信使将在第二回合召来两只雾鼠，优先击破它。';
    if (T.foe(b).name === '错位·无纹兽') return '没有花纹的天兽，无法夺纹。它的生命比同类多 18 点。';
    if (T.foe(b).name === '错位·双胃兽') return '双胃兽会在第二回合吞下最左一张牌，吐出炉渣。';
    if (T.foe(b).name === '错位·双匣者') return '双匣者交替念咒。奇数回合攻击更高。';
    if (b.kind === 'dummy') return '数字是费用。护盾只保留一回合，潮力用完就结束回合。也可以上划出牌。';
    if (b.kind === 'simulation') return s.training === 2 ? '先打一张牌，再让潮影击倒你。这是训练镜里的一次回潮。' : '先前的倒影还在。这次你能赶在它出手前打碎它。';
    if (b.kind === 'qualify') return '初试 · 第 ' + Math.min(4, 1 + Math.floor(b.stage / 2)) + ' 层 · 在 12 回合内突围，每过一波恢复潮力。';
    if (b.kind === 'duel') return '终试 · 第 ' + (s.heats.length + 1) + ' 局 · 拖得越久，试印官出手越重。';
    return realm(s).rule;
  };

  T.skills = s => {
    const b = s.fight, w = s.world, list = [];
    function add(id, title, cost = 0, value = null) {
      list.push({ id, title, cost, value, blocked: cost > b.energy });
    }
    if (b.ready) { add('complete', realm(s).command); return list; }
    if (is(b, 6, 3)) return list;
    if (last(b)) {
      if (b.stage === 1 && b.edit >= 0 && b.count === 0) {
        if (b.free && s.insight >= 10) add('reveal', '看破涂改');
        add('borrow', '借笔 · 结束回合');
      }
      for (const [i, r] of T.realms.entries()) {
        if (b.stage === 0 && !b.proofs.includes(i)) {
          add('proof', r.mark, 0, i);
          if (!b.ink) list.at(-1).blocked = true;
        }
        if (b.stage === 2 && !b.sequence.slice(0, b.resonance).includes(i)) add('resonate', r.mark, 0, i);
        if ((b.stage === 2 || b.stage === 1 && b.edit >= 0 && !b.count) && !b.released.includes(i)) add('release', '解放·' + r.mark, 0, i);
      }
      return list;
    }
    if (boss(b) && b.cracks < 3 && !b.used.includes('break')) add('break','断锚',b.count >= 2 ? 0 : 1);
    if (b.w === 1 && b.locks) add('unmask', '揭录', 2);
    if (is(b, 1, 2) && b.step < 4) {
      for (const i of [6,7,8,9]) add('oppose', T.paths[i] + '路', 1, i);
    }
    if (b.w === 2) {
      if (!b.used.includes('dark')) add('dark', '借浊 +4');
      if (b.murk) add('wash', b.murk >= 8 && b.stage === 2 && boss(b) ? '反爆' : '涤浊 −3', 1);
    }
    if (b.w === 3) {
      if (b.locks) add('unlock', '刻刀·改纹', 1);
      if (b.core || is(b, 3, 0)) glyphs.forEach((name, i) => {
        if (!b.sigils.includes(i)) add('take', '夺' + name, 1, i);
      });
    }
    if (b.w === 4) {
      if (b.fuel && !b.cut) add('cut', '蚀 ×' + b.fuel, b.near ? 0 : 1);
      if (!b.thorn) add('bite', '棘咬');
    }
    if (b.w === 5) {
      if (b.recipes && b.hand.length >= 2) add('forge', '投炉 ×' + b.recipes);
      if (b.hand.includes('ash')) add('sift', '滤炉');
      if (!b.cool && b.heat) add('cool', '降温', 1);
      if (is(b, 5, 2)) {
        if (b.hand.some(id => forgeCards.includes(id))) add('heart', '投入炉心');
        else if (!b.recipes && !b.used.includes('ember')) add('ember', '拾回火种', 2);
      }
    }
    if (b.w === 6) {
      if (b.gauge >= 10 && !b.tired && !b.giant) add('rise', '壁化');
      if (!b.rope) add('rope', '壁锚索', 1);
    }
    return list;
  };

  function undoEdit(s) {
    const b = s.fight, edit = b.edit;
    b.edit = -1;
    if (edit === 0) b.energy++;
    if (edit === 1 || edit === 2) draw(s, 1);
    if (edit === 3 && b.original) { b.hand[0] = b.original; b.original = null; }
    if (edit === 4) b.locks = 0;
  }
  function aid(s, i) {
    const b = s.fight, r = T.realms[i], close = s.bonds[i] >= 90;
    b.hero = i;
    b.buffs[i] = 4;
    heal(s, close ? 10 : 3);
    b.block += close ? 10 : 3;
    log(b, r.friend + ' · ' + r.buff);
    notify(s, r.friend + '「' + r.help + '」');
  }
  function skill(s, value) {
    const b = s.fight;
    need(Array.isArray(value));
    const [id, v] = value;
    const action = T.skills(s).find(a => a.id === id && (a.value === v || (a.id === 'forge' && Array.isArray(v))));
    need(action && !action.blocked, '此刻无法施展。');
    b.energy -= action.cost;
    b.used.push(id);
    log(b, action.title);
    switch (id) {
      case 'complete': T.finish(s, true); return;
      case 'break':
        b.cracks++;
        b.rewrite = 0;
        if (b.cracks === 3) {
          b.vulnerable = 5;
          notify(s,'伪锚已碎 · 五回合内伤害 +25%');
        } else notify(s,'断锚 ' + b.cracks + ' / 3');
        break;
      case 'unmask': case 'unlock': b.locks = 0; break;
      case 'dark': addMurk(s, 4); b.extra += 6; break;
      case 'wash':
        if (is(b, 2, 2) && b.murk >= 8) {
          b.step++; b.murk = 0;
          rawHit(b, Math.round(T.foe(b).hp * 0.3));
          notify(s, '反爆 · ' + b.step + ' / 2');
        } else b.murk = Math.max(0, b.murk - 3);
        break;
      case 'oppose':
        if (v === b.step + 6) { b.step++; rawHit(b, Math.ceil(T.foe(b).hp / 4)); }
        else notify(s, '冕路不相克，空壳仍在。');
        break;
      case 'take': b.sigils.push(v); b.core = false; break;
      case 'bite': b.armor = 0; rawHit(b, 9 + s.world.growth * 3); b.thorn = true; b.near = true; break;
      case 'cut': b.fuel--; b.near = true; b.cut = true; b.cover = Math.max(0, b.cover - 1); break;
      case 'forge': {
        const [i, j, recipe] = v;
        need([i, j, recipe].every(Number.isInteger) && i >= 0 && j > i && j < b.hand.length && forgeCards[recipe]);
        b.hand.splice(j, 1); b.hand.splice(i, 1);
        b.hand.push(forgeCards[recipe]);
        b.recipes--;
        if(b.gear)b.heat=Math.max(0,b.heat-1);
        break;
      }
      case 'cool': b.heat = Math.max(0, b.heat - 2); b.cool = true; break;
      case 'sift': {
        for (let i = 0; i < 2 && b.hand.includes('ash'); i++) trash(b, b.hand.indexOf('ash'));
        draw(s, 2); break;
      }
      case 'heart':
        b.hand.splice(b.hand.findIndex(k => forgeCards.includes(k)), 1);
        b.ready = true; b.enemyHp = 0; break;
      case 'ember':
        if (b.hand.length >= T.limit(b)) trash(b, 0);
        b.hand.push('cinder'); break;
      case 'rise':
        b.gauge = 0; b.giant = 3; b.shell = Math.round(s.maxHp * 0.8);
        b.savedHand = b.hand; b.hand = ['strike', 'wall', 'stomp', 'strike', 'wall'];
        break;
      case 'rope': b.rope = true; break;
      case 'proof':
        need(v === b.correct, '界锚与倒影不合，请核对星图。');
        b.ink--;
        b.proofs.push(v);
        b.step++;
        b.correct = b.order[b.step] ?? 7;
        b.locks = echo(b,1) ? 1 : 0;
        aid(s, v);
        rawHit(b, Math.ceil(T.foe(b).hp / 12));
        break;
      case 'borrow':
        undoEdit(s); b.block += 16; nextRound(s); return;
      case 'reveal': b.free = false; undoEdit(s); break;
      case 'release':
        if (b.stage === 1) undoEdit(s);
        b.released.push(v); aid(s, v); b.energy++; break;
      case 'resonate':
        need(b.sequence[b.resonance] === v, '这道光还没有亮起，按提示次序共鸣。');
        aid(s, v);
        b.resonance++; b.step++;
        if (b.resonance === 7) notify(s, '七界共鸣 · 终笔中断 · 攻击强化 50%');
        break;
      default: need(false);
    }
    advance(s);
  }
  T.battleAction = (s, action, value) => {
    if (action === 'card') play(s, value);
    else if (action === 'end') nextRound(s);
    else if (action === 'skill') skill(s, value);
    else need(false);
  };
})(Tide);
