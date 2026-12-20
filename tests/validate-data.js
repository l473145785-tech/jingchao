/* Run from any directory. Check the public story, runtime data, pictures, and offline manifest. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./pilot');
require('../js/views');require('../js/duel');
const T=global.Tide,H=T.heirlooms;
const root=path.join(__dirname,'..');
const check=(x,n)=>{assert(Array.isArray(x));assert.equal(x.length,n);};
const unique=(x,n,label)=>{check(x,n);assert.equal(new Set(x).size,n,label)};
const text=(s,name)=>assert(typeof s==='string'&&s.trim(),name);
for(const k of ['name','id','anchor','boss','mark','friend'])unique(T.realms.map(r=>r[k]),7,k);
for(const k of ['title','form','correspondence'])unique(T.books.map(b=>b[k]),7,k);
for(const arr of [T.contacts,T.origins,T.passages,T.events,T.books,T.secrets,T.puzzles])check(arr,7);
unique(T.avatars,28,'avatars');
const areas=[],titles=[],pages=[],events=[];
for(let i=0;i<7;i++){
  const r=T.realms[i],book=T.books[i],o=T.origins[i];
  assert.equal(r.id,o.worldId);
  text(book.coda.heading,'coda');text(book.coda.text,'coda');
  assert.equal(r.friend,T.contacts[i][0]);
  assert(T.contacts[i].includes(book.witness));
  assert(T.contacts[i].every(v=>T.avatars.includes(v)));
  for (const k of ['name','desc','perk'])text(o[k],k);
  check(o.trades,3);
  check(T.passages[i],5);
  check(book.chapters,5);
  check(r.areas,5);
  check(r.phases,[3,4,3,3,3,3,4][i]);
  check(r.tide,3);
  assert.equal(r.tide[0],i?T.realms[i-1].tide[2]:82);
  assert(r.tide[0]<r.tide[1]&&r.tide[0]>r.tide[2]);
  for(const k of ['intro','threat','crisis','news','outcome','after','command','buff','relic','future','help'])text(r[k],k);
  for(const [j,a] of r.areas.entries()){
    for(const k of ['name','goal','prose','speaker','line','question','answer'])text(a[k],k);
    assert(a.waves.length>=2);
    text(T.passages[i][j],'guide');
    const c=book.chapters[j];
    text(c.heading,'heading');
    areas.push(a.name);titles.push(c.heading);check(c.pages,4);
    for(const p of c.pages){
      assert(T.avatars.includes(p.who),p.who);
      assert(Number.isInteger(p.expression)&&p.expression>=0&&p.expression<8);
      assert(p.text.length>=55&&p.text.length<=160,c.heading);
      pages.push(p.text);
    }
  }
  check(T.events[i],8);
  for(const e of T.events[i]){
    assert.equal(e.world,r.id);
    text(e.text,'event');
    check(Object.keys(e.fx),1);
    for(const [k,n] of Object.entries(e.fx)){
      assert(Object.hasOwn(T.attrLabels,k)||['hp','coins','shards'].includes(k));
      assert(Number.isInteger(n)&&n>0);
    }
    events.push(e.id);
  }
}
unique(areas,35,'areas');unique(titles,35,'headings');unique(pages,140,'pages');unique(events,56,'events');
for(const [arr,n] of [[H.skills,14],[H.fates,12],[H.difficulties,5]])unique(arr.map(k=>k.id),n,'ids');
for(const [source,n] of [[H.mods,18],[H.cards,26],[H.accessories,6]]){
  assert.equal(Object.keys(source).length,n);
  for (const [k,v] of Object.entries(source)){
    if(source===H.mods){
      assert(T.modIds.includes(k)&&Object.keys(v.fx).length);
      text(v.name,k);
    } else assert.equal(v.id,k,k);
  }
}
check(T.decks,3);
for(const d of T.decks){
  check(d.deck,20);
  for(const k of d.deck){
    assert(Object.hasOwn(H.cards,k));
    assert.equal(T.cards[k].glyph,H.cards[k].glyph);
    assert.equal(T.cards[k].cost,H.cards[k].cost);
  }
}
assert.equal(new Set(T.decks.flatMap(d=>d.deck)).size,26);
assert.deepEqual(Object.keys(T.endings).sort(),['flood','restart','stop','true']);
const bad=[
  '斗罗大陆','唐三','小舞','史莱克','诺丁城','蓝银草','武魂殿','天斗帝国','武魂','魂环','魂力','魂技','魂兽','魂师',
  '诡秘之主','贝克兰德','克莱恩','阿蒙','灰雾之上','塔罗会','值夜者','非凡者','魔药','扮演法','廷根市',
  '凡人修仙传','韩立','七玄门','黄枫谷','墨大夫','掌天瓶','南宫婉','乱星海','掩月宗',
  '仙逆','王林','李慕婉','天逆珠','赵国','天运子','恒岳派','朱雀星','司徒南',
  '黑色五叶草','阿斯塔','尤诺','亚斯塔','魔法帝','魔法骑士团','黑色暴牛','魔道书','三叶草王国',
  '史莱姆','利姆鲁','莉姆露','维鲁德拉','特恩佩斯特','鸠拉','大贤者','魔素','暴风龙',
  '进击的巨人','艾伦','三笠','利威尔','埃尔迪亚','帕拉迪岛','阿尔敏','玛利亚之墙','调查兵团','立体机动','地鸣','超大型巨人'
];
const source=Object.values(T).filter(k=>typeof k==='object').map(k=>JSON.stringify(k)).join('\n');
const render=['views','duel','ledger','app','journey','battle','equipment','crossing'].map(k=>fs.readFileSync(path.join(root,'js',k+'.js'),'utf8')
  .replace(/^\s*\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'')).join('\n');
for(const term of bad)assert(!(source+render).includes(term),'请复核原典专名 '+term);
const css=['art.css','style.css'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const files=new Set([...css.matchAll(/url\((assets\/[\w/-]+\.webp)\)/g)].map(m=>m[1]));
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
for(const name of files){
  const file=fs.readFileSync(path.join(root,name));
  assert.equal(file.subarray(8,12).toString(),'WEBP');
  assert(sw.includes('"'+name+'"'),name);
}
for(const dir of ['scenes','scenes-hd']){
  for (const id of ['serca','finale',...T.realms.map(r=>r.id)]){
    let total=0;
    for(let j=0;j<6;j++){
      const name='assets/'+dir+'/'+id+j+'.webp';
      assert(files.has(name),name);
      const size=fs.statSync(path.join(root,name)).size;
      assert(size<=150000,name);
      if(j<5)total+=size;
    }
    assert(total<=700000,id+' '+total);
  }
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(!html.includes('user-scalable=no'));
for(const [,file] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  assert(fs.existsSync(path.join(root,file))&&sw.includes('"'+file+'"'),file);
}
assert(sw.includes('jingchao-v10:')&&sw.includes(T.version+'-'));
console.log('✓ 7 volumes, 35 regions,',pages.length,'pages,',pages.join('').length,'characters incl. punctuation, 23 boss phases, 56 events');
console.log('✓ 3 decks of 20 cards, 26 distinct glyphs, 18 imported modules, 28 expression rows,',files.size,'images,',bad.length,'screened terms');
