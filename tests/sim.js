/* Run with Node 18+ from the V9 directory. No DOM, account or localStorage needed. */
'use strict';
const assert = require('node:assert/strict');
const { run:pilot, plan } = require('./pilot');
// 旧版存档和新旅程分别回放同一套断言。
const revision=process.argv.includes('--classic') ? 1 : 2;
const current=revision===2;
const run=(start,...args)=>pilot({...start,revision},...args);
const { direct } = require('./balance');
for (const path of ['storage','views','duel','ledger']) require('../js/' + path);
const T = global.Tide;
const step = T.step;
const start = { seed:7, rig:0, level:1 };
const saves = new Map();
const chapters = new Set();
const cards = new Set();
const phases = new Set();
const checkUI = html => {
  assert(!/undefined|NaN|\[object Object\]/.test(html),html.slice(0,150));
  assert.match(html,/<button/);
};
const save = (name,s) => { if (!saves.has(name)) saves.set(name,s); };
const get = name => {
  assert(saves.has(name),'no fixture ' + name);
  return T.copy(saves.get(name));
};
function attempt(s, a, v) {
  const before = T.copy(s);
  assert.throws(()=>step(s,a,v),T.RuleError,a);
  assert.deepEqual(s,before);
}
function walk(s,until,limit=200,choose=plan) {
  let n = 0;
  while (!until(s) && n++ < limit) s=step(s,...choose(s));
  assert(until(s),'did not reach target from ' + s.page);
  return s;
}
function check(s) {
  const b=s.fight;
  assert(s.hp>0 && s.hp<=s.maxHp);
  assert(s.tidal>=0 && s.tidal<=100);
  assert(s.coins>=0 && s.shards>=0);
  assert.equal(s.anchors.length,s.chapter);
  assert.equal(new Set(s.anchors).size,s.anchors.length);
  assert.equal(!!b,s.page==='battle');
  assert.equal(T.deck(s).length,20);
  if (s.world) {
    assert.equal(s.world.zones.length,5);
    for (const z of s.world.zones) assert(z.tide>=0 && z.tide<=100);
  }
  if (b) {
    assert(Number.isInteger(b.energy) && b.energy>=0);
    assert(b.enemyHp>=0 && b.enemyHp<=T.foe(b).hp);
    assert(b.hand.length<=T.limit(b));
    for (const id of b.hand) { cards.add(id); assert(T.cards[id]); }
    assert(b.cracks>=0 && b.cracks<=3);
    assert(Number.isInteger(T.intent(s)) && T.intent(s)>=0);
    if (b.kind==='boss') phases.add(b.w+':'+b.stage);
  }
  checkUI(T.screen(s));
  assert(!T.summary(s).includes('undefined'));
}
const result=run(start,(s,a)=>{
  check(s);
  save(s.page,s);
  if (s.page==='area') {
    save('zone'+s.chapter+'-'+s.place,s);
    chapters.add(s.chapter+'-'+s.place);
  }
  if (s.page==='chart') save('chart'+s.chapter,s);
  if (s.page==='home') {
    save('home'+s.chapter,s);
    const r=T.realms[s.chapter-1];
    assert.equal(s.before,r.tide[1]);
    assert.equal(s.tidal,r.tide[2]);
  }
  if (s.fight) {
    const b=s.fight;
    save('battle-'+b.kind,s);
    if (b.kind==='boss') save('boss'+b.w+'-'+b.stage,s);
    if (b.kind==='last') save('last'+b.stage,s);
    if (b.ready) save('ready'+b.w,s);
    if (a[0]==='skill' && a[1][0]==='forge') save('forge',s);
  }
});
assert.equal(result.s.end,'true');
assert.equal(result.s.tidal,0);
assert.equal(result.s.stats.rifts,35);
assert.equal(result.s.stats.battles,49);
assert.equal(chapters.size,35);
assert.equal(phases.size,T.realms.reduce((n,r)=>n+r.phases.length,0));
assert.deepEqual(run(start),result,'same seed and commands');
assert.deepEqual(result.s.anchors,T.realms.map(r=>r.id));
assert.equal(result.s.bonds.filter(n=>n===100).length,7);
assert.equal(get('training').insight,5);
assert.equal(get('training').lost[0],'母亲的声音');
assert.equal(get('chart').tidal,82);
assert.equal(get('chart7').tidal,14);
assert.equal(get('last2').tidal,99);
assert.equal(get('choice').tidal,100);
assert.equal(get('boss6-3').fight.stage,3);
console.log('✓ full route',chapters.size,'areas,',phases.size,'boss phases,',result.actions.length,'commands,',cards.size,'distinct cards seen');
for (let rig=0;rig<3;rig++) {
  assert.equal((current?T.decks:T.rigs)[rig].deck.length,20);
  for (const level of [0,1,2,3,4]) {
    const start={seed:31,rig,level};
    const {s}=run(start);
    assert.equal(s.end,'true',JSON.stringify(start));
    assert.equal(s.stats.rifts,35);
    const directRun=run(start,()=>{},direct);
    assert.equal(directRun.s.end,'true',JSON.stringify(start));
    assert.equal(directRun.s.stats.rifts,1);
  }
}
console.log('✓ three decks × five difficulties × two routes');
{
  const p=get('puzzle');
  attempt(p,'solve');
  assert.equal(step(p,'rotate',-1).angle,7);
  let x=step(step(step(step(p,'rotate',1),'rotate',1),'rotate',1),'solve');
  attempt(step(step(x,'word',0),'word',1),'solve');
  x=step(step(x,'word',1),'word',4);
  assert.equal(step(x,'word',4).errors.length,1);
  x=step(step(x,'solve'),'mirror');
  assert.equal(x.page,'rewind');
  assert.equal(step(step(x,'retry'),'mirror').page,'duels');
  const failed=step(get('award'),'reroll');
  assert.equal(failed.talent,null);
  attempt(failed,'reroll');
  attempt(failed,'accept');
  const sim=get('battle-simulation');
  attempt(sim,'end');
  const duel=get('battle-duel');
  const loss=s=>walk(s,x=>!x.fight,30,()=>['end']);
  const one=loss(duel);
  assert.equal(one.page,'duels');
  assert.equal(one.heats[0].won,false);
  const two=loss(step(one,'fight'));
  assert.equal(two.page,'rewind');
  assert.equal(two.heats.length,0);
  assert.equal(step(two,'retry').fight.kind,'duel');
}
{
  const original=get('choice');
  for (const [end,tide] of [['restart',100],['true',0],['stop',40]]) {
    const ending=step(original,'write',end);
    assert.equal(ending.end,end);
    assert.equal(ending.tidal,tide);
    check(ending);
    if (end==='true') {
      let after=step(ending,'next');
      for(let i=0;i<7;i++) {
        assert.equal(after.page,'after');
        assert.equal(after.scene,i);
        check(after);
        after=step(after,'next');
      }
      assert.equal(after.page,'credits');
      check(after);
      const opts={seed:13,cycle:2,collection:after.collection};
      assert.equal(T.start(opts).tidal,70);
      assert.equal(run(opts).s.end,'true');
    } else {
      const retry=step(ending,'retry');
      assert.equal(retry.page,'finale');
      assert.equal(retry.tidal,14);
      assert(retry.collection.includes(end));
      assert.equal(retry.end,null);
      assert.equal(retry.paper,undefined);
      assert.equal(walk(retry,s=>s.page==='ending').end,'true');
    }
  }
  let t=original;
  for(let i=0;i<6;i++) t=step(t,'hesitate');
  assert.equal(t.end,'stop');
  attempt(original,'write','other');
  attempt(original,'retry');
  let f=get('exam');
  while (f.page!=='ending') {
    f=step(f, f.page==='exam' ? 'fight' : f.page==='rewind' ? 'retry' : 'end');
  }
  assert.equal(f.end,'flood');
  assert.equal(step(f,'retry').page,'preface');
  const boss=get('boss0-0');
  boss.tidal=99;
  const flood=walk(boss,s=>s.page==='ending',25,()=>['end']);
  assert.equal(flood.end,'flood');
  assert.equal(step(flood,'retry').page,'arrival');
}
console.log('✓ trial, oath, prologue flood, all endings, six hesitations, chapter retry, epilogue and second cycle');

{
  const first=get('zone0-0');
  if(current) {
    assert.deepEqual(first.world.rings,[1]);
    assert.equal(step(first,'fight').fight.kind,'road');
    attempt(step(first,'unring',0),'fight');
  }else attempt(first,'fight');
  attempt(first,'answer',1);
  let r=step(step(step(first,'task',0),'task',0),'task',0);
  attempt(r,'task',1);
  r=step(r,'unring',0);
  assert.equal(r.world.rings.length,current?3:2);
  assert.equal(step(r,'outside').world.outside,true);
  const z=step(get('zone0-1'),'answer',0);
  assert.equal(T.zone(z).time,2);
  assert.equal(T.zone(z).rank,1);
  const z2=step(z,'answer',0);
  assert.equal(T.zone(z2).rank,2);
  const storm=step(z2,'answer',0);
  assert(T.zone(storm).surge);
  const before=storm.shards;
  const after=walk(step(storm,'surge'),s=>s.page==='area');
  assert.equal(after.shards,before+2);
  assert(!T.zone(after).surge);
  let sunk=storm;
  while(T.zone(sunk).tide<100){
    const z=T.zone(sunk);
    if(z.left===0&&z.surge)sunk=walk(step(sunk,'surge'),s=>s.page==='area');
    else if(z.left===0)sunk=step(sunk,'regroup');
    else sunk=step(sunk,'answer',0);
  }
  attempt(sunk,'ask');
  const restarted=step(sunk,'restartChapter');
  assert.equal(restarted.page,'arrival');
  assert.equal(restarted.place,0);
  assert.equal(restarted.world.zones[1].time,0);
  let tide=step(step(first,'press'),'press');
  assert.equal(T.zone(tide).tide,0);
  attempt(tide,'press');
  let bad=get('zone2-3');
  bad=step(bad,'answer',0);
  assert.equal(bad.fight.kind,'detour');
  const detour=walk(bad,s=>s.page==='area');
  assert(T.zone(detour).puzzled);
  assert.equal(T.canFight(detour),'');
  const mist=get('zone1-0');
  attempt(mist,'fight');
  for(let i=0;i<12;i++) {
    const play=step(step(step(mist,'path',i),'task',i%3),'fight');
    assert([...play.fight.draw,...play.fight.hand].includes(T.pathCards[i]));
  }
  const directRoute=step(get('zone2-0'),'task',1);
  assert.equal(directRoute.world.wanted,current?0:1);
  const second=current?step(walk(directRoute,s=>s.page==='area'&&s.place===1),'task',1):directRoute;
  assert.equal(second.world.wanted,1);
  assert.equal(step(second,'pardon').world.wanted,0);
  const s=step(get('zone3-0'),'ask');
  const found=step(step(s,'listen'),'listen');
  assert.equal(found.clues[3],2);
  attempt(found,'listen');
  assert.equal(step(found,'task').world.names,current?2:1);
  const w=get('zone6-1');
  const rope=s=>[1,0,2].reduce((x,i)=>step(x,'rope',i),s);
  const order1=rope(step(w,'task'));
  const order2=step(rope(w),'task');
  assert.equal(order1.world.memories,order2.world.memories);
  assert.deepEqual(T.zone(order1),T.zone(order2));
  assert.equal(T.zone(step(w,'task')).task,0);
  assert.equal(T.zone(step(w,'rope',0)).task,0);
  assert.equal(T.zone(order1).task,3);
  attempt(order1,'task');
  attempt(order1,'rope',2);
}
{
  const chart=get('chart1');
  const assisted=step(chart,'visit',0);
  assert.equal(assisted.shards,chart.shards+1);
  attempt(assisted,'visit',0);
  attempt(step(assisted,'enter'),'visit',0);
  attempt(chart,'visit',1);
  let shop=get('chart7');
  for (let i=0;i<7;i++) {
    const value=shop.coins;
    shop=step(shop,'trade',i);
    assert.equal(shop.coins,value-60);
    attempt(shop,'trade',i);
    if (i>=3) {
      attempt(shop,'equip',i);
      shop=step(step(shop,'equip',i-3),'equip',i);
    }
    assert.equal(T.deck(shop).length,20);
    assert(T.deck(shop).includes(T.gifts[i]));
    assert(shop.loadout.length<=3);
  }
  assert.deepEqual(shop.loadout,[4,5,6]);
  assert.equal(walk(shop,s=>s.page==='ending').end,'true');
  attempt(get('last0'),'equip',0);
  attempt(get('chart0'),'trade',0);
}
console.log('✓ rifts, spread, surge, detour, twelve paths, clues, ropes, once-per-chapter aid and seven card trades');
{
  const b=get('boss0-0');
  const first=step(b,'skill',['break',null]);
  assert.equal(first.fight.cracks,1);
  assert.equal(first.fight.energy,b.fight.energy-1);
  attempt(first,'skill',['break',null]);
  let partial=first;
  for(let i=0;i<2;i++) partial=step(step(partial,'end'),'skill',['break',null]);
  assert.equal(partial.fight.vulnerable,5);
  assert.equal(partial.fight.rewrite,0);
  const guarded=step(b,'end');
  assert.equal(guarded.fight.rewrite,current?0:1);
  if(current)assert.equal(T.intent(guarded),T.intent(b));else assert(T.intent(guarded)>T.intent(b));
  const dagger=get('boss6-3');
  assert(!T.skills(dagger).length);
  const index=dagger.fight.hand.findIndex(k=>T.cards[k].type!==1);
  if(index!==-1) attempt(dagger,'card',index);
  assert.equal(step(dagger,'end').page,'anchor');
  const ready=get('ready1');
  attempt(ready,'end');
  assert.equal(step(ready,'skill',['complete',null]).page,'anchor');
  const forged=get('forge');
  attempt(forged,'skill',['forge',[0,0,0]]);
  attempt(forged,'skill',['forge',[1,0,1]]);
  attempt(forged,'skill',['forge',[0,1,3]]);
  for (let recipe=0;recipe<3;recipe++) {
    const next=step(forged,'skill',['forge',[0,1,recipe]]);
    assert.equal(next.fight.hand.length,forged.fight.hand.length-1);
    assert.equal(next.fight.recipes,forged.fight.recipes-1);
    assert(step(next,'skill',['heart',null]).fight.ready);
  }
  const proof=get('last0');
  attempt(proof,'skill',['proof',(proof.fight.correct+1)%7]);
  const hit=step(proof,'skill',['proof',proof.fight.correct]);
  assert.equal(hit.fight.ink,0);
  attempt(hit,'skill',['proof',hit.fight.correct]);
  const last=get('last2');
  attempt(last,'skill',['resonate',(last.fight.sequence[0]+1)%7]);
  const interrupted=last.fight.sequence.reduce((s,i)=>step(s,'skill',['resonate',i]),last);
  assert.equal(interrupted.fight.resonance,7);
  assert.equal(T.intent(interrupted),0);
  const fail=walk(last,s=>s.page==='ending',5,()=>['end']);
  assert.equal(fail.end,'flood');
  assert.equal(step(fail,'retry').page,'finale');
}
console.log('✓ break, forge, ceremonial turns, reflection charges and timed final challenge');
{
  const runWithDamage=get('boss2-1');
  runWithDamage.hp=1;
  const lose=step(runWithDamage,'end');
  assert.equal(lose.page,'rewind');
  assert.equal(lose.tidal,runWithDamage.tidal+1);
  assert.equal(lose.hp,lose.maxHp);
  assert.equal(lose.world.zones[0].tide,runWithDamage.world.zones[0].tide+3);
  assert.equal(step(lose,'retry').page,'area');
  const sealed=get('zone1-0');
  T.zone(sealed).tide=75;
  sealed.hp=35;
  attempt(sealed,'rest');
  attempt(sealed,'boost');
  const clear=step(sealed,'press');
  assert(step(clear,'rest').hp>35);
  const flooded=get('boss0-0');
  flooded.tidal=99;
  flooded.checkpoint.debt=14;
  flooded.checkpoint.tidal=96;
  const rewind=step(walk(flooded,s=>s.page==='ending',20,()=>['end']),'retry');
  assert.equal(walk(rewind,s=>s.page==='warning',600).tidal,99);
}
console.log('✓ ×3 regional rise, health restore, station closure and recoverable chapter checkpoint');

// Exercise optional tools together, so changes to side activities also have a path to credits.
for(let i=0;i<21;i++) {
  const custom=s=>{
    if(s.page==='award') {
      if(!s.rerolled) return ['reroll'];
      if(s.module===null) return ['module',i%3];
      if(s.talent===null) return ['talent',s.talentList.at(-1)];
    }
    if(s.page==='chart' && s.anchors.length && s.coins>=60 && !s.stash.includes(s.chapter-1)) return ['trade',s.chapter-1];
    if(s.page==='arrival' && s.chapter && !s.used.includes(s.chapter-1)) return ['visit',s.chapter-1];
    if(s.page==='area') {
      const z=T.zone(s), found=s.clues[s.chapter];
      if(z.asked && ((s.insight>=8&&!found)||(s.insight>=12&&found===1))) return ['listen'];
      if(s.chapter===1 && s.world.oath==null) return ['task',i%3];
      if(s.chapter===0 && s.world.rings.length<3) return ['task',i%6];
    }
    return plan(s);
  };
  const {s}=run({seed:i,rig:i%3,level:i%4},()=>{},custom);
  assert.equal(s.end,'true');
  assert.equal(s.stash.length,7);
  assert.equal(s.clues[6],2);
}
console.log('✓ 21 complete routes mixing alternative modules, talents, oaths, rings, trades and support');
