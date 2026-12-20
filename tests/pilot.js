'use strict';
for (const path of ['data/realms','data/story','data/rules','data/heirlooms','data/chronicle','data/crossings','js/crossing','js/equipment','js/journey','js/battle']) require('../' + path);
const T = global.Tide;
function planBattle(s) {
  const b = s.fight;
  const pick = (id, v = null) => ['skill', [id, v]];
  const list = T.skills(s).filter(a => !a.blocked);
  const has = id => list.some(a => a.id === id);
  if (has('complete')) return pick('complete');
  if (list.some(a => a.id === 'break' && !a.cost)) return pick('break');
  if (has('proof')) return pick('proof', b.correct);
  if (has('resonate')) return pick('resonate', b.sequence[b.resonance]);
  if (has('reveal')) return pick('reveal');
  if (has('release') && b.stage === 1) return pick('release', list.find(a => a.id === 'release').value);
  if (has('oppose')) return pick('oppose', b.step + 6);
  if (has('heart')) return pick('heart');
  if (has('ember')) return pick('ember');
  if (has('sift')) return pick('sift');
  if (has('forge') && b.stage === 2 && b.kind === 'boss') return pick('forge', [0,1,0]);
  if (has('rise')) return pick('rise');
  if (has('bite')) return pick('bite');
  if (has('cut') && b.near && b.age % 2 === 0) return pick('cut');
  if (has('wash') && b.murk >= (b.kind === 'boss' && b.stage === 2 ? 8 : 6)) return pick('wash');
  if (b.w === 2 && b.kind === 'boss' && b.stage === 2 && b.murk < 8) {
    if (has('dark') && b.murk < 6) return pick('dark');
    if (b.murk <= 4) return ['end'];
  }
  if (has('unlock') && b.locks > 1) return pick('unlock');
  if (has('unmask') && b.locks >= 2) return pick('unmask');
  if (has('rope') && T.intent(s) > b.block + 10 && (b.energy >= 3 || b.giant)) return pick('rope');
  const hand = b.hand.map((id, i) => {
    const { damage, block, cost, count, card, reason } = T.cardInfo(s, i);
    if (reason) return null;
    let score = damage * count + Math.min(Math.max(0, T.intent(s) - b.block), block) * .8;
    if (id === 'quill' || id === 'time' || id === 'sight') score += 33;
    if (damage * count >= b.enemyHp + b.armor) score += 75;
    if (b.w === 4 && b.kind === 'boss' && b.stage === 2) {
      if (card.beat !== b.beats || cost > 1) return null;
      score += 100;
    }
    if (id === 'bloom' && s.hp < s.maxHp - 6) score += 8;
    return { i, score: score / Math.max(cost, 0.5) };
  }).filter(Boolean).sort((x, y) => y.score - x.score);
  if (b.kind === 'simulation' && s.training === 2 && b.total) return ['end'];
  return hand.length ? ['card', hand[0].i] : ['end'];
}
function plan(s) {
  switch (s.page) {
    case 'preface': return ['next'];
    case 'intro': return s.scene === 1 ? ['flee',[0,2,1][s.fled]] : ['next'];
    case 'training': return s.training === 1 ? ['clean', s.cleaned.length] : ['fight'];
    case 'exam': return s.bonus ? ['fight'] : ['bonus'];
    case 'puzzle':
      if (s.puzzle === 0) return s.angle === 3 ? ['solve'] : ['rotate',1];
      if (s.puzzle === 1) return s.errors.length < 2 ? ['word',s.errors.length ? 4 : 1] : ['solve'];
      return ['mirror'];
    case 'duels': case 'warning': return ['fight'];
    case 'award':
      if (s.module === null) return ['module',1];
      if (s.talent === null) return ['talent',[5,1,2,4,0,3].find(t => s.talentList.includes(t))];
      return ['accept'];
    case 'chart': return !s.supply ? ['supply'] : ['enter'];
    case 'origin': return ['choose',[0,0,0,s.rig][s.world.draft.length]];
    case 'folio': return ['read'];
    case 'arrival': case 'home': case 'finale': case 'after': return ['next'];
    case 'area': {
      const z = T.zone(s), w = s.world;
      if (!z.asked) return ['ask'];
      if (s.place === (s.chapter === 2 ? 3 : 1) && !z.puzzled) return ['answer', T.puzzles[s.chapter][3]];
      if (!z.clear) return ['rift'];
      if (z.surge) return ['surge'];
      if (!z.reward && s.shards >= 3) return ['boost'];
      if (s.chapter === 0 && w.rings.length < 3) return ['task',0];
      if (s.chapter === 1 && w.oath == null) return ['task',2];
      if (s.chapter === 2 && !z.task) return ['task',0];
      if (s.chapter === 3 && w.names < Math.min(12, (s.place + 1)*3)) return ['task'];
      if (s.chapter === 4 && !z.task) return ['task'];
      if (s.chapter === 5 && !w.pets.includes(s.place) && w.pets.length < 3) return ['task'];
      if (s.chapter === 6 && !z.read) return ['task'];
      if (s.chapter === 6 && s.place === 1 && z.task < 3) return ['rope',[1,0,2][z.task]];
      if (s.hp < s.maxHp * .8 && s.coins >= 10) return ['rest'];
      return ['fight'];
    }
    case 'anchor': return ['anchor'];
    case 'battle': return planBattle(s);
    case 'rewind': return ['retry'];
    case 'choice': return ['write','true'];
    default: throw Error('no plan for ' + s.page);
  }
}

function run(start = {seed: 7}, callback = () => {}, decide = plan) {
  let s = T.start(start);
  const actions = [];
  try {
    while (s.page !== 'ending' && actions.length < 3500) {
      const a = decide(s);
      actions.push(a);
      callback(s, a);
      s = T.step(s, ...a);
    }
  } catch (err) {
    console.error(start, s.chapter, s.place, s.page, actions.slice(-5), s.fight);
    throw err;
  }
  return { s, actions };
}
if (require.main === module) {
  for (let rig = 0; rig < 3; rig++) {
    const { s, actions } = run({seed:7, rig});
    console.log(rig, s.page, s.end, s.chapter, s.place, actions.length, s.loops, s.stats);
    if (s.end !== 'true') console.log(s.fight);
  }
}
module.exports = { plan, planBattle, run };
