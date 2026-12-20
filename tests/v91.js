'use strict';
const assert=require('node:assert/strict');
const {run}=require('./pilot');
const {story}=require('./balance');
const T=global.Tide;
const keyStates={};
function testTravel() {
  const states=[];
  const {s}=run({seed:5,level:3,rig:1},(s,action)=>{
    if(s.page==='warning'&&!states[s.chapter]){
      states[s.chapter]=s;
      const back=T.step(s,'back'),z=T.zone(back);
      assert(z.clear&&z.fought&&z.asked);
      const revisit=T.step(back,'fight');
      assert.equal(revisit.fight.kind,'boss');
      assert.equal(revisit.world.wanted,s.world.wanted);
    }
    if(s.page==='area')keyStates['area'+s.chapter+'-'+s.place]??=s;
    if(s.page==='origin')keyStates['entry'+s.chapter]??=s;
    if(s.page==='home')keyStates['home'+s.chapter]??=s;
  },story);
  assert.equal(states.length,7);
  assert.equal(s.profile.paths,35);
  assert.equal(s.end,'true');
  console.log('✓ 35 guided passages and seven back-to-camp boss retries, including the quiet road to 衡渊');
}
testTravel();

function testOrigin(){
  const H=T.heirlooms,all=[...T.realms.keys()];
  for (const i of all){
    const s=keyStates['entry'+i],w=s.world;
    assert.equal(w.talents.length,3);
    assert.equal(w.fates.length,2);
    assert.equal(new Set(w.talents).size,3);
    assert.equal(new Set(w.fates).size,2);
    assert.throws(()=>T.step(s,'choose',3));
    assert.deepEqual(T.step(T.step(s,'choose',1),'undo').world,w);
    for(let j=0;j<3;j++)for(let t=0;t<3;t++)for(let f=0;f<2;f++)for(let deck=0;deck<3;deck++){
      let target=s;
      for(const option of [j,t,f,deck])target=T.step(target,'choose',option);
      const p=target.profile,u=target.world;
      assert.equal(target.page,'arrival');
      assert.deepEqual(p.history.at(-1),{job:j,talent:w.talents[t],fate:w.fates[f],rig:deck});
      assert.equal(u.profession,j);
      assert.equal(T.deck(target).length,20);
      assert(u.zones.every(z=>z.cap>=5&&z.cap<=7&&z.left===z.cap));
      assert.equal(target.hp,target.maxHp);
      assert.equal(p.salve,s.profile.salve+Number(j===1));
      assert(Object.values(T.attrs(target)).every(n=>Number.isFinite(n)));
      for (let n=0;n<5;n++)assert.equal(u.zones[n].time,0);
    }
  }
  const clear=keyStates.home7,inherit=T.bequests(clear);
  assert.equal(inherit.keptTalent,clear.world?.talent??clear.profile.lastTalent);
  assert.equal(inherit.loops,clear.loops);
  assert.deepEqual(inherit.diffs,[3]);
  assert.equal(Object.keys(inherit.contracts).length,T.contacts.flat().length);
  const reborn=T.start({seed:71,level:1,cycle:2,inherit,collection:['true']});
  assert.equal(reborn.tidal,70);
  assert.equal(reborn.profile.keptTalent,inherit.keptTalent);
  assert.deepEqual(reborn.profile.contracts,inherit.contracts);
  const base=T.copy(keyStates.entry0);
  base.profile.keptTalent=H.skills.length-1;
  T.prepareCrossing(base);
  assert(base.world.talents.includes(base.profile.keptTalent));
  console.log('✓ 378 crossing choices, undo, inventory, inherited talent and 2nd journey');
}
function testTime(){
  let s=keyStates['area0-0'];
  const rng=s.seed;
  const z=T.zone(s),adj=s.world.zones[1].tide;
  const ask=T.step(s,'ask');
  assert.equal(ask.seed,rng);
  assert.equal(ask.world.hour,1);
  assert.equal(ask.profile.events.length,0);
  assert.equal(ask.world.zones[1].tide,adj+2);
  assert.equal(T.zone(ask).tide,z.tide+4);
  assert.equal(T.zone(ask).left,z.cap-1);
  const clear=T.step(ask,'rift');
  assert.equal(clear.profile.events.length,1);
  assert.equal(clear.world.hour,2);
  assert.equal(T.zone(clear).left,z.cap-2);
  assert.equal(clear.world.zones[1].tide,adj+2);
  assert.equal(T.zone(clear).tide,z.tide-1);
  const peace=T.step(clear,'passage');
  assert.equal(peace.page,'folio');
  assert.equal(peace.profile.paths,1);
  assert.equal(peace.world.hour,3);
  const skip=T.step(peace,'toArea');
  const read=T.step(T.step(peace,'read'),'previous');
  assert.deepEqual(read,{...peace,notice:''});
  assert.equal(skip.place,peace.place);
  assert.equal(skip.page,'area');
  assert.equal(skip.world.hour,peace.world.hour);
  const pool=T.copy(s);
  pool.level=4;pool.world.talent=T.heirlooms.skills.findIndex(k=>k.id==='duyun');
  for(let i=0;i<16;i++)T.timeEvent(pool);
  assert.equal(pool.seed,rng);
  assert.equal(pool.profile.events.length,8);
  assert.equal(new Set(pool.profile.events.map(e=>e[3])).size,8);
  assert.equal(pool.profile.events.filter(e=>e[4].includes('机遇')).length,4);
  assert(pool.profile.events.every(e=>e[4].includes('镜贝 +2')&&T.eventLine(e).length>7));
  assert.equal(pool.profile.rng.seed,s.profile.rng.seed);
  const retry=T.copy(clear);
  retry.profile.affinity.砚=98;T.zone(retry).tide=100;
  const fresh=T.step(retry,'restartChapter');
  assert.equal(fresh.page,'arrival');
  assert(fresh.profile.contracts.砚>=50 && fresh.profile.affinity.砚>=50);
  console.log('✓ tide vs. action points, guide/skip/reread, independent event bag, opportunity, warmth at retry');
}
function testGear(){
  const st=T.copy(keyStates['area0-0']);
  st.coins=200;st.hp-=30;
  const buy=T.step(st,'salve'),heal=T.step(buy,'medicate');
  assert.equal(buy.coins,st.coins-T.price(st,12));
  assert.equal(heal.hp,heal.maxHp);
  assert.equal(heal.profile.salve,st.profile.salve);
  const bag=T.step(st,'fragment');
  assert.equal(bag.profile.bag.length,st.profile.bag.length+1);
  assert.throws(()=>T.step(bag,'fragment'));
  st.profile.bag=['houjia','ruimu'];
  st.profile.equipped=null;st.profile.equipmentHp=undefined;
  T.affect(st,{});
  const old=st.hp,cap=st.maxHp;
  const armor=T.step(st,'gear',0);
  assert.equal(armor.maxHp,cap+28);assert.equal(armor.hp,old);
  assert.equal(T.step(armor,'gear',0).hp,old);
  const str=T.step(armor,'gear',1);
  assert.equal(str.hp,old);assert.equal(str.maxHp,cap);
  const first=T.step(T.step(st,'ask'),'fight');
  assert.throws(()=>T.step(first,'gear',0));
  assert.throws(()=>T.step(first,'medicate'));
  const last=keyStates.home7;
  assert.equal(last.profile.trinkets.length,6);
  assert(T.modIds.slice(0,6).every(k=>last.profile.bag.includes(k)));
  console.log('✓ medicines, fragments, HP caps, gear locked during fights and all six keepsakes');
}
testOrigin();
testTime();
testGear();
