/* Isolated old-save fixtures. No real browser data or previous project is opened. */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
require('./pilot');
for(const f of ['storage','views','duel','ledger'])require('../js/'+f);
const T=global.Tide,S=T.storage;
const old={meta:{loops:12,endings:['again','true'],diffCleared:{easy:true,hard:true},lastDifficulty:'hard',keptTalent:'chao',
  origins:['home'],contracts:{oldFriend:{base:100}},modules:[{name:'past'}]},run:{stage:2,tide:5,coins:5200}};
const raw=JSON.stringify(old,null,2);
function fixture(record,fail=false){
  const map=new Map(record==null?[]:[[S.legacyKey,record]]);
  const disk={getItem:k=>map.get(k)??null,key:i=>[...map.keys()][i],get length(){return map.size},
    setItem(k,v){if(fail&&k.startsWith(S.legacyBackup))throw Error('full');map.set(k,v)}};
  return {map,connect:()=>S.connect(()=>disk)};
}
const {map,connect}=fixture(raw);
const store=connect();
assert.equal(store.load(),null);
assert.equal(map.get(S.legacyBackup),raw);
assert.equal(map.get(S.legacyKey),raw);
assert.match(store.archiveNote,/已归档/);
assert.deepEqual(store.legacy,{loops:12,endings:['again','true'],diffCleared:['easy','hard'],lastDifficulty:'hard',keptTalent:'chao'});
const memorial=S.initial({seed:34,inherit:{legacy:store.legacy}});
assert.equal(memorial.record.schema,2);
assert.equal(memorial.state.page,'preface');
assert.equal(memorial.state.coins,0);
assert.deepEqual(memorial.state.profile.contracts,{});
assert.equal(memorial.state.profile.keptTalent,null);
assert.equal(memorial.state.profile.legacy.loops,12);
assert(store.write(memorial,true));
assert.equal(map.get(S.legacyKey),raw);
assert.equal(map.get(S.legacyBackup),raw);
const again=connect();
assert.deepEqual(again.load(),memorial);
assert(!again.archiveNote);
const changed=fixture(raw);
changed.connect().load();
changed.map.set(S.legacyKey,JSON.stringify({...old,meta:{...old.meta,loops:18}}));
const recent=changed.connect();
recent.load();
assert.equal(recent.legacy.loops,18);
assert.equal(changed.map.get(S.legacyBackup),raw);
assert([...changed.map].some(([key,v])=>key.startsWith(S.legacyBackup+'_')&&v===changed.map.get(S.legacyKey)));
const diskSize=changed.map.size;
for(let n=0;n<4;n++){
  const again=changed.connect();
  again.load();
  assert.equal(again.legacy.loops,18);
  assert.equal(again.archiveNote,'');
  assert.equal(changed.map.size,diskSize,'same legacy data should only be archived once');
}
for(const value of ['{no','null','12','{}','{"meta":[]}','{"schema":32,"meta":{"loops":2}}']){
  const f=fixture(value),conn=f.connect();assert.equal(conn.load(),null);
  assert.equal(conn.legacy,null);
  assert.equal(f.map.get(S.legacyKey),value);
  assert.equal(f.map.size,1);
}
const blocked=fixture(raw,true),conn=blocked.connect();
assert.equal(conn.load(),null);
assert.equal(conn.legacy,null);
assert.equal(blocked.map.get(S.legacyKey),raw);
assert.equal(blocked.map.size,1);
const unsafe='<img src=x onerror=bad()>',legacy=S.readLegacy(JSON.stringify({meta:{lastDifficulty:unsafe,endings:[unsafe]}}));
const data=S.initial({seed:7,inherit:{legacy}});
const html=T.sheet('journal',data.state,{});
assert(!html.includes(unsafe));
assert(html.includes('&lt;img'));
const sample=JSON.stringify(S.initial({seed:5,revision:1}).record);
assert(!S.decode(sample).state.profile);
const legacyFile=JSON.parse(sample);
legacyFile.start.revision=2;
assert(!S.decode(JSON.stringify(legacyFile)).state.profile);
assert.throws(()=>S.initial({seed:0,inherit:{diffs:[0,7]}}));
assert.throws(()=>S.initial({seed:5,inherit:{contracts:{砚:999}}}));
const previous=path.resolve(process.argv[2]||'release/镜潮-V9-开发交接/阶段存档');
let checked=0;
if(process.argv[2]||fs.existsSync(previous)){
  for(const filename of fs.readdirSync(previous).filter(n=>n.endsWith('.json'))){
    const game=S.decode(fs.readFileSync(path.join(previous,filename),'utf8'));
    assert(!game.state.profile,filename);
    assert(!T.screen(game.state).includes('undefined'),filename);
    assert.deepEqual(S.decode(S.encode(game)),game);
    checked++;
  }
  assert(checked>0);
}
console.log('✓ V8 backup/declined write/future version, V9 isolated start, escaped memorial, classic replay;',checked,'external V9.0 snapshots');
