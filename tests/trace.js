/* 把纯规则玩家的选择交给浏览器逐个点击。这里不写玩家的存档。 */
'use strict';
const { plan, run } = require('./pilot');
const { direct,story } = require('./balance');
require('../js/storage');
function trace(start, choose = plan) {
  const initial = Tide.storage.initial(start).record;
  const steps = [], views = {};
  const keep = (key,i) => { if (!(key in views)) views[key] = i; };
  const {s} = run(start,(s,a)=>{
    const i = steps.length, b = s.fight;
    let name = s.page;
    if (b) name = b.kind + '-' + b.stage;
    keep(s.page,i);
    if (s.page === 'intro' || s.page === 'puzzle') keep(s.page + s.scene + '-' + s.puzzle,i);
    if (s.page === 'area') keep('zone'+s.chapter+'-'+s.place,i);
    if (s.page === 'home') keep('home'+s.chapter,i);
    if (b) {
      keep('battle-' + b.kind,i);
      if (b.kind === 'boss') keep('boss' + b.w + '-' + b.stage,i);
      if (b.kind === 'last') keep('last' + b.stage,i);
      if (b.ready) keep('ready' + b.w,i);
      if (b.w >= 0 && b.hand.length === 6) keep('full' + b.w,i);
    }
    steps.push([name,[a[0],a[1] ?? null]]);
  },choose);
  if (s.end !== 'true') throw new Error('trace incomplete ' + JSON.stringify(start));
  views.ending = steps.length;
  let state = s;
  while (state.page !== 'credits') {
    keep(state.page,steps.length);
    steps.push([state.page,['next',null]]);
    state = Tide.step(state,'next',null);
  }
  views.credits = steps.length;
  return { initial,steps,views };
}
if (require.main === module) {
  const [, ,seed=7,rig=0,level=1,player='plan'] = process.argv;
  process.stdout.write(JSON.stringify(trace({ seed:+seed,rig:+rig,level:+level }, player === 'direct' ? direct : player==='story' ? story : plan)));
}
module.exports = trace;
