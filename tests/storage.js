'use strict';
const assert = require('node:assert/strict');
const trace = require('./trace');
const path = trace({seed:27,rig:1,level:1});
const T = global.Tide;
const {key,initial,connect,encode,decode} = T.storage;
const {views,steps} = path;
const expected = (s,action) => T.step(s,...action);
const game = initial(path.initial.start);
const sample = new Set([0,1,views['battle-dummy']+1,views.rewind,views.chart,views['zone0-3'],
  views['boss2-2'],views['boss5-2'],views['boss6-3'],views.last0,views.last1,views.last2,views.choice,views.ending,views.after,views.credits]);
for (let i=0;i<=steps.length;i++) {
  if (sample.has(i)) {
    const json = JSON.stringify(game.record);
    assert.deepEqual(decode(json),game);
    assert.deepEqual(decode(encode(game)),game);
    assert.deepEqual(decode('  '+encode(game)+'\n'),game);
  }
  if (i<steps.length) {
    const action=steps[i][1];
    game.state=expected(game.state,action);
    game.record.actions.push(action);
  }
}
assert.equal(game.state.page,'credits');
assert.equal(game.record.start.seed,27);
assert.deepEqual(decode(JSON.stringify(initial({seed:0}).record)),initial({seed:0}));
console.log('✓',sample.size,'JSON and code roundtrips incl. mid-turn, rewind, chapter, final boss, credits');
for (const raw of [null,'','JC9.!','[]','{','null','{}','0','JC9./w==','x'.repeat(3000001)]) assert.throws(()=>decode(raw));
for (const start of [{seed:-1},{seed:2**32},{rig:3},{level:-1},{level:1.5},{cycle:0},{cycle:'1'},
  {collection:[[]]},{collection:['gone']},{collection:'true'},{collection:{}}]) {
  assert.throws(()=>decode(JSON.stringify({...path.initial,start:{...path.initial.start,...start}})));
}
for (const action of [['__proto__'],['visit',5],['write','true'],['card',-1],[],[1],['next',0,1],['next','a'.repeat(100)]]) {
  assert.throws(()=>decode(JSON.stringify({...path.initial,actions:[action]})));
}
assert.throws(()=>decode(JSON.stringify({...path.initial,actions:Array(30001).fill(['next'])})));
assert.throws(()=>decode(JSON.stringify({...path.initial,schemaVersion:8})));
const newer = JSON.stringify({...path.initial,revision:3});
assert.throws(()=>decode(newer),e=>e.newer);
console.log('✓ invalid formats, bounds, replay order, and future revision');
function memory() {
  const data=new Map([['jingchao_save_v3','untouched']]);
  return {
    data, get length(){ return data.size; },key(n){return [...data.keys()][n];},
    getItem(k){return data.get(k)??null;},
    setItem(k,v){data.set(k,v);}
  };
}
{
  const mem=memory(), a=connect(()=>mem), b=connect(()=>mem);
  assert.equal(a.load(),null);
  assert.equal(a.write(game),true);
  assert.deepEqual(b.load(),game);
  const other=initial({seed:505});
  assert(a.write(other,true));
  assert.deepEqual(a.recover(),game);
  assert(!b.write(game));
  assert.match(b.message,/另一页面/);
  assert.deepEqual(b.load(),other);
  assert(b.write(b.recover(),true));
  assert.deepEqual(b.recover(),other);
  assert.deepEqual(a.load(),game);
  assert.equal(mem.getItem('jingchao_save_v3'),'untouched');
}
{
  const mem=memory(),s=connect(()=>mem);
  mem.setItem(key,'xxx');
  assert.equal(s.load(),null);
  assert.equal(s.original(),'xxx');
  assert(s.broken);
  assert.equal(mem.length,3);
  s.load();
  assert.equal(mem.length,3,'does not duplicate backup');
  assert(s.write(game,true));
  assert(!s.broken);
  assert.deepEqual(s.load(),game);
  assert.equal([...mem.data.values()].filter(x=>x==='xxx').length,1);
  mem.setItem(key,newer);
  assert.equal(s.load(),null);
  assert(!s.write(game,true));
  assert.match(s.message,/较新/);
  assert.equal(mem.getItem(key),newer);
}
{
  const blocked=connect(()=>{throw new Error('denied');});
  assert.equal(blocked.load(),null);
  assert(!blocked.write(game));
  assert.match(blocked.message,/读取失败/);
  const mem=memory(),s=connect(()=>mem);
  const quota=()=>{throw Object.assign(Error('quota'),{name:'QuotaExceededError'});};
  const valid=mem.setItem;
  mem.setItem(key,'unreadable');
  mem.setItem=quota;
  assert.equal(s.load(),null);
  assert(!s.write(game,true));
  assert.equal(mem.getItem(key),'unreadable');
  mem.data.set(key,JSON.stringify(path.initial));
  assert(s.load());
  assert(!s.write(game,true));
  assert.equal(mem.getItem(key),JSON.stringify(path.initial),'failed backup preserves original');
  assert.match(s.message,/空间不足/);
  mem.setItem=valid;
  assert(s.write(game,true));
  assert.equal(s.message,'');
  const first=mem.getItem(key);
  mem.setItem=(k,v)=>k===key?quota():valid(k,v);
  assert(!s.write(initial({seed:9}),true));
  assert.equal(mem.getItem(key),first);
  assert.deepEqual(s.recover(),game);
}
console.log('✓ tab conflict, backup swaps, corruption recovery, quota errors, blocked reads, V8 isolation');
