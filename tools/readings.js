/* Reading copy and reproducible acceptance saves drawn from the game data and legal decisions. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const trace=require('../tests/trace');
const {story}=require('../tests/balance');
const T=global.Tide;
const root=path.join(__dirname,'..');
const text=[],numeral=i=>'一二三四五六七'[i];
const add=(...paragraphs)=>text.push(...paragraphs);
add('# 镜潮 · 七界救世｜七界故事全稿',
  'V9.1　剧情校读本　·　含终章、三种选择与溢界失败的剧透',
  '本稿汇集游戏中的序章、七界主线和卷尾、归位来信、终章与后日谈。七篇手记从归的视角出发。战斗说明、时段小事和谜题留在游戏中。修订时请改 data/chronicle.js、data/realms.js 或 data/story.js，再运行 node tools/readings.js。',
  '> '+T.motto,'## 目录');
add(T.books.map((b,i)=>'- 卷'+numeral(i)+'　'+T.realms[i].name+'《'+b.title+'》　'+b.form).join('\n'));
add('## 前篇　镜廊事故');
for(const [,when,title,prose,who,words] of T.opening){
  add('### '+title,'*'+when+'*',prose);
  if(words)add('> '+who+'　'+words);
}
add('## 司界台灾年录');
for(const [year,title,news] of T.history)add('**'+year+'　'+title+'**　'+news);
for(const [i,b] of T.books.entries()){
  const r=T.realms[i];
  add('## 卷'+numeral(i)+'　'+r.name+'《'+b.title+'》','*'+r.year+'　·　'+b.form+'　·　'+T.origins[i].name+'*',r.intro,'> '+r.guide+'　'+r.note);
  for(const [j,c] of b.chapters.entries()){
    add('### '+(j+1)+'　'+c.heading+'　·　'+r.areas[j].name,...c.pages.map(p=>p.text));
  }
  add('### '+b.coda.heading,'*'+r.crisis+'　·　'+r.boss+'*',r.threat,'> '+r.taunt,r.parting,b.coda.text,
       '**'+r.anchor+'　·　'+r.future+'**',r.outcome,'### 来信','> '+b.correspondence,'**瑟尔卡**　'+r.news);
}
add('## 终章　七界同潮');
for(const [,title,prose,quote] of T.finale)add('### '+title,prose,'> '+quote);
for(const [key,[title,prose,quote,outro]] of Object.entries(T.endings)){
  add('### '+({true:'交还',restart:'重写',stop:'停笔',flood:'失败'})[key]+'　·　'+title,prose,'> '+quote,outro);
}
add('## 借来的明天　后日谈');
for(const r of T.realms)add('### '+r.name,r.after);
add('### 回到观星城',T.lastEntry,'> '+T.motto,'**—— 明天由他们自己写。**',T.lastLight);
add('## 二周目　洛泽的手记');
for(const [title,words] of T.lozeNotes)add('### '+title,words);
fs.mkdirSync(path.join(root,'docs'),{recursive:true});
const manuscript=text.join('\n\n')+'\n';
assert(!/undefined|\[object Object\]/.test(manuscript));
fs.writeFileSync(path.join(root,'docs','七界故事全稿.md'),manuscript);
console.log('Reading copy',manuscript.length);
const dest=path.join(root,'release','V9.1阶段存档');
fs.mkdirSync(dest,{recursive:true});
let counter=0;
const index=['# V9.1 阶段存档','每份文件都是一条可重新演算的模拟旅程。导入会替换当前游戏进度。请先用「存档管理 → 下载存档」保留自己的旅程。点击「选取 V9 存档文件」，选中 JSON 后确认。','前篇和首领存档使用种子 7、困难、空白稿。正文存档使用种子 8、简易、回音谱和同伴随行。','| 文件 | 指令步数 | 位置 |','|---|---:|---|'];
const standard=trace({seed:7,level:1,rig:0}),reader=trace({seed:8,level:0,rig:1},story);
function checkpoint(name,k,route=standard) {
  const limit=typeof k==='number'?k:route.views[k];
  assert(Number.isInteger(limit)&&limit>0,name+' '+k);
  const record={...route.initial,actions:route.steps.slice(0,limit).map(item=>item[1])};
  const json=JSON.stringify(record),game=T.storage.decode(json);
  assert.deepEqual(game.record,record);
  const filename=String(++counter).padStart(2,'0')+'-'+name+'.json';
  fs.writeFileSync(path.join(dest,filename),json+'\n');
  const s=game.state;
  index.push('| '+filename+' | '+limit+' | '+(s.fight?T.foe(s.fight).name+' · 第 '+s.fight.round+' 回合':s.page)+' |');
}
for(const [name,k] of [['初次训练','training'],['第一次出牌','battle-dummy'],['解镜复试','puzzle'],['授印','award'],['七界星图','chart'],['入界选行当','origin']])checkpoint(name,k);
for(let i=0;i<7;i++){
  const r=T.realms[i];
  checkpoint(r.name+'·开卷',reader.views['zone'+i+'-0']-4,reader);
  checkpoint(r.name+'·'+r.boss,'boss'+i+'-0');
  checkpoint(r.name+'·'+r.anchor,i===6?'boss6-3':'ready'+i);
  checkpoint(r.name+'·来信','home'+(i+1),reader);
}
for(const [name,k] of [['终章·七界倒影','last0'],['终章·删改','last1'],['终章·七界共鸣','last2'],['世界线卷·落笔','choice'],['七界后日谈','after'],['二周目入口','credits']])checkpoint(name,k);
fs.writeFileSync(path.join(dest,'读我.md'),index.join('\n')+'\n');
console.log(counter,'V9.1 checkpoints roundtripped');
