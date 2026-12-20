/* Compare a player who collects upgrades with one who just follows the main objective.
 * Both use the same combat rules and the same policy for dealing with special mechanics.
 */
'use strict';
const {run,plan} = require('./pilot');
const T = global.Tide;
function direct(s) {
  if (s.page === 'training' && s.training === 0) return ['skip'];
  if (s.page === 'chart') return ['enter'];
  if (s.page === 'award') {
    if (s.module == null) return ['module',0];
    if (s.talent == null) return ['talent',s.talentList[0]];
    return ['accept'];
  }
  if (s.page === 'area') {
    const z = T.zone(s);
    if (z.tide === 100) return ['restartChapter'];
    if (z.surge) return ['surge'];
    if (!T.canFight(s)) return ['fight'];
    if (s.chapter === 0 || s.chapter === 1) return ['task',0];
    if (s.chapter === 2) return ['answer',2];
    if (s.chapter === 6) return ['rope',[1,0,2][z.task]];
  }
  return plan(s);
}
// 只完成通行必需的任务。普通区域先听、清除、随行，保留前篇与首领战。
function story(s) {
  if(s.page==='area') {
    const z=T.zone(s);
    if(z.tide===100) return ['restartChapter'];
    if(!z.left && !z.surge && (!z.asked || !z.clear || T.canFight(s))) return ['regroup'];
    if(!z.asked) return ['ask'];
    if(!z.clear) return ['rift'];
    if(!z.fought && !T.canFight(s)) return ['passage'];
    if(s.chapter===1 && s.world.oath==null && !z.fought) return ['task',2];
    if(s.chapter===2 && s.place===3 && !z.puzzled) return ['answer',T.puzzles[2][3]];
    if(s.chapter===6 && s.place===1 && z.task<3) return ['rope',[1,0,2][z.task]];
    return ['fight'];
  }
  return plan(s);
}
const areaStats=()=>Array.from({length:8},()=>({attempts:0,first:0,wins:0,rounds:0,start:0,before:0,after:0}));
const avg=(value,n)=>n?(value/n).toFixed(1):'—';
const percent=(value,n)=>n?(value*100/n).toFixed(1)+'%':'—';
function evaluate(decide,level,rig,seeds,stats=areaStats()) {
  let endings=0,lost=0,danger=0,turns=0,bossTurns=0,cards=0,deathless=0,battles=0;
  for(let seed=1;seed<=seeds;seed++){
    let min=1,active=null,round=0;
    const attempts=Array(8).fill(0);
    const {s,actions}=run({seed,level,rig},(state,[act])=>{
      const b=state.fight;
      const here=b?.kind==='boss'?b.w:b?.kind==='last'?7:null;
      if(active!==null&&here!==active){
        const record=stats[active];
        record.rounds+=round;
        if(['anchor','choice'].includes(state.page)){
          record.wins++;
          if(attempts[active]===1)record.first++;
        }
      }
      if(here!==null&&active!==here){
        stats[here].attempts++;
        attempts[here]++;
      }
      active=here;
      if(here!==null)round=b.round;
      if(state.page==='chart'&&act==='enter')stats[state.chapter].start+=state.tidal;
      if(state.page==='anchor')stats[state.chapter].before+=state.tidal;
      if(state.page==='home')stats[state.chapter-1].after+=state.tidal;
      if(state.page==='choice')stats[7].before+=state.tidal;
      if(b && state.module!==null){
        min=Math.min(min,state.hp/state.maxHp);
        if(act==='end'){
          turns++;
          if(here!==null)bossTurns++;
        }
      }
    },decide);
    if(s.page!=='ending'||s.end!=='true'||(decide===story&&s.profile.paths!==35))
      throw Error(JSON.stringify([decide.name,level,rig,seed,s.end,s.page,s.chapter,s.place,actions.slice(-5)]));
    endings++;
    const deaths=s.loops-(s.cleaned.length?3:2);
    if(!deaths)deathless++;
    lost+=Math.max(deaths,0);
    cards+=s.stats.cards;battles+=s.stats.battles;
    danger+=min;
  }
  return [T.decks[rig].name,endings+'/'+seeds,deathless,avg(lost,seeds),avg(100*danger,seeds)+'%',avg(turns,seeds),avg(bossTurns,seeds),avg(cards,seeds),avg(battles,seeds)].join('\t');
}
if(require.main===module){
  const n=+(process.argv[2]||3);
  if(!Number.isInteger(n)||n<1)throw Error('请传入每组种子数，例如 node tests/balance.js 5');
  const start=Date.now(),out=['# 七界逐档模拟记录','','每个组合使用种子 1 至 '+n+'。共 '+(n*45)+' 局，每个世界与难度按三套牌平均。每条路线用相同的战斗决策，能预知谜底和首领机制。此表用来发现流程死锁与资源失衡，不能估算真人胜率。','',
    '剧情随行只处理拦路的机关，以对话与清除走过 35 区。探索出战会补给、解谜、提升能力并出战。直闯跳过教学，优先战斗且不主动消费。三条路线都允许回潮后重试。','',
    '首胜为第一次尝试即通过的比例。场胜为该首领所有尝试的胜率。平均回合包括失败场。表中潮位依次为入界、归位前、归位后，均为终末潮位的百分数。终章最后一栏记录交还世界线后的潮位。'];
  for(const [label,decide] of [['剧情随行',story],['探索出战',plan],['直闯',direct]]) {
    out.push('','## '+label,'','| 难度 | 世界 | 尝试 | 首胜 | 场胜 | 平均回合 | 潮位变化（%） |','|---|---|---:|---:|---:|---:|---|');
    console.log(label,'牌组\t通关数\t无额外回潮\t回潮均值\t最低血量\t主动结束\t首领结束\t出牌\t战斗场数');
    for(let level=0;level<5;level++){
      const stats=areaStats(),mode=T.modes[level][0];
      for(let i=0;i<3;i++)console.log(mode,evaluate(decide,level,i,n,stats));
      stats.forEach((a,i)=>{
        if(a.wins!==n*3)throw Error('首领结算遗漏 '+i);
        const tide=[a.start,a.before,a.after].map(v=>avg(v,n*3)).join(' → ');
        out.push('| '+[mode,T.realms[i]?.name||'终章',a.attempts,percent(a.first,n*3),percent(a.wins,a.attempts),avg(a.rounds,a.attempts),tide].join(' | ')+' |');
      });
    }
  }
  if(process.argv.includes('--report')){
    const path=require('node:path'),fs=require('node:fs'),dest=path.resolve(__dirname,'../docs');
    fs.mkdirSync(dest,{recursive:true});
    fs.writeFileSync(path.join(dest,'逐界平衡记录.md'),out.join('\n')+'\n');
  }
  console.log('完成',n*45,'局，耗时',Math.round((Date.now()-start)/1000),'秒');
}
module.exports = {direct,evaluate,story};
