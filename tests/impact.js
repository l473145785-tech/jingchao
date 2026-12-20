'use strict';
const assert=require('node:assert/strict');
const {run,plan}=require('./pilot');
for(const name of ['views','duel','impact','synthesis'])require('../js/'+name);
const T=global.Tide;
const styles=new Set();
let actions=0,touches=0,enemy=0;
function inspect(s,[a,v=null]) {
  const hits=[],next=T.step(s,a,v,hits);
  const groups=T.impactPlan(s,next,a,v,hits);
  assert(groups.length);
  assert(!Object.hasOwn(next.fight||{},'impact'));
  const description=T.describeImpacts(groups);
  assert(!/undefined|NaN|Infinity/.test(description),description);
  for(const g of groups){
    assert(Number.isFinite(g.weight)&&g.weight>0&&g.weight<=1.25,description+' weight '+g.weight);
    assert(g.hits.length&&[-1,1].includes(g.dir));
    if(g.dir<0)enemy++;
    styles.add(g.style);
    for(const hit of g.hits){
      assert(Number.isFinite(hit.n)&&hit.n>=0);
      if(hit.hp!=null)assert(hit.hp>=0);
      for(const k of ['armorAfter','shieldAfter','energyAfter'])if(hit[k]!=null)assert(Number.isFinite(hit[k])&&hit[k]>=0);
      touches++;
    }
  }
  actions++;
  return {groups,hits,next};
}
for(let i=0;i<8;i++)for(let rig=0;rig<3;rig++){
  const s=T.practice(i,rig),prev=T.copy(s);
  const {groups,hits,next}=inspect(s,['end']);
  assert(hits.some(h=>h.target==='gui'),i+' '+rig);
  assert(groups.some(g=>g.dir===-1&&g.world===i&&g.style==='enemy'&&g.heavy));
  assert.deepEqual(s,prev);
  assert.deepEqual(next,T.step(s,'end',null));
  for(let k=0;k<s.fight.hand.length;k++)if(!T.cardInfo(s,k).reason)inspect(s,['card',k]);
}
const demo=T.practice(0,1);
const multi=inspect(demo,['card',0]);
assert.equal(multi.groups[0].hits.length,2);
const parry=inspect(demo,['card',1]).next;
assert(parry.fight.block>0);
assert(inspect(parry,['end']).hits.some(e=>e.target==='gui'&&e.blocked));
assert.equal(multi.groups[0].hits[0].energyAfter,multi.next.fight.energy);
const guarded=inspect(demo,['card',1]);
assert.equal(guarded.groups[0].hits[0].shieldAfter,guarded.next.fight.block);
assert.equal(inspect(parry,['end']).hits.find(e=>e.target==='gui').shieldAfter,0);
// 边界场景直接调整试招进度，演出事件不能改变随机序列、过场或重放结果。
const lastWall=T.practice(6,1);
lastWall.fight.round=12;
const limits=inspect(lastWall,['end']);
assert.equal(limits.groups[0].style,'timeout');
assert.equal(limits.groups[0].hits[0].n,0);
const furnace=T.practice(5,1);
furnace.fight.heat=8;
const fire=inspect(furnace,['end']);
assert.deepEqual(fire.groups.map(g=>g.style),['hazard','hazard','enemy']);
assert.deepEqual(fire.groups.slice(0,2).map(g=>g.hits[0].n),[12,12]);
assert.deepEqual(fire.next,T.step(furnace,'end'));
const water=T.practice(2,1);
water.fight.murk=9;
const burst=inspect(water,['card',water.fight.hand.indexOf('fudiao')]);
assert.equal(burst.groups.at(-1).name,'浊爆');
assert.equal(burst.groups.at(-1).hits[0].n,18);
assert.deepEqual(burst.next,T.step(water,'card',water.fight.hand.indexOf('fudiao')));
for(let rig=0;rig<3;rig++){
  const {s}=run({seed:7,rig},(s,a)=>{if(s.fight)inspect(s,a);},plan);
  assert.equal(s.end,'true');
}
for(const key of ['enemy','magic','shield','blade','echo','fang','seal','boon'])assert(styles.has(key),key);
assert(enemy>20);
for(const key of T.soundBank.names){
  const samples=T.soundBank.samples(key);
  assert(samples.length>2000&&samples.length<44101);
  assert(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=1.001));
  assert(samples.some(x=>Math.abs(x)>.9));
  assert.equal(T.soundBank.samples(key),samples);
}
assert.doesNotThrow(()=>T.voices(null)('hit',1,-1,2));
console.log('✓ 8 opponents × 3 decks,',actions,'combat commands,',touches,'impact events,',enemy,'enemy actions,',T.soundBank.names.length,'sound sources');
