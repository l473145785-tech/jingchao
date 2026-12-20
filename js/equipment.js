/* 三组原字牌的 V9 适配。保留旧名字、字印、费用和牌序；七界逐波交战，将「精英」映射到当前守关者。 */
'use strict';
(function(T) {
  const H=T.heirlooms;
  const glyphs = {
    shiren:[12,0,0],luobi:[17,0,0], fuxie:[0,6,1], zhanmo:[0,0,1], tugai:[24,0,2], dinggao:[31,0,2], bijiao:[0,4,2], kongye:[0,8,2],
    kouxiang:[10,0,0], fudiao:[9,0,1], yun:[0,5,1], dieyin:[0,0,2], chanyin:[9,0,2],gongming:[0,0,2],shengdiao:[0,0,0],chongzou:[17,0,2],xiuzhifu:[0,3,1],
    siyao:[17,0,0], boshi:[10,0,1], yingke:[0,6,1],jujue:[14,0,0],tunshi:[0,4,2],jie:[0,0,2],chushi:[0,5,2],fanchu:[0,0,1],xuekou:[22,0,2]
  };
  const notes = {
    luobi:'改写 +1',fuxie:'改写 +2',zhanmo:'抽 1 张，改写 +1',tugai:'改写达 6 时追击',dinggao:'改写达 9 时追击',
    bijiao:'改写 +3',kongye:'下回合潮力 +1',yun:'本回合反伤 30%，叠 1 层增益',dieyin:'抽 2 张，叠 1 层增益',
    chanyin:'本回合已进攻时再击一次',gongming:'本场复现倍率 +15%',shengdiao:'本场每段攻击 +2',chongzou:'复奏上一次攻击的每段伤害',
    xiuzhifu:'下回合多抽一张',boshi:'对守关者额外撕咬',yingke:'受击时反击 7',jujue:'守关时咬击，其余波次强化',
    tunshi:'吞噬守关者，击破时回血并获得碎片。平时恢复 5 生命并加盾',jie:'本场攻击 +8%，抽 1 张',
    chushi:'下回合潮力 +1',fanchu:'恢复 6 生命，抽 1 张',xuekou:'当前无守关者时追击'
  };
  for (const [id,c] of Object.entries(H.cards)) {
    const [damage,block,beat]=glyphs[id];
    T.cards[id]={id,glyph:c.glyph,name:c.name,damage,block,beat,art:0,extra:notes[id]||'',
      cost:c.cost,type:['attack','skill','power'].indexOf(c.type),family:c.rig,flavor:c.flavor||''};
  }
  T.decks=Object.values(H.decks).map(({name,sub,cards,style},i)=>({
    name,element:sub.split(' ')[0],deck:cards,art:[6,8,11][i],trait:[
      '用笔墨累加改写，达 6 或 9 后强化涂改和定稿。',
      '每三段命中复现一次伤害。增益和升调能强化连击。',
      '遇到守关者用吞噬斩杀，饥饿感使攻击逐步增强。'
    ][i], style
  }));
  T.rigOf=s=>(s.profile?T.decks:T.rigs)[s.rig];
  T.modes=H.difficulties.map((d,i)=>[d.name,d.enemyHp,d.enemyAtk,T.levels[i][3]]);
  T.modeOf=s=>(s.profile?T.modes:T.levels)[s.level];
  const elite=b => b.kind==='boss'||b.kind==='last'||b.stage===b.waves.length-1;
  const roll=(s,pct) => pct>0&&T.rand(s.profile.rng,100)<pct;
  T.loadGear=(s,b)=>{
    if(!s.profile)return;
    const stat=T.attrs(s),f=T.effects(s);
    b.gear={ ink:0,amp:0,hunger:0,str:0,layers:0,reflect:0,counter:0,extraDraw:0,extraEnergy:0,
      repeat:null,recovered:false,mod:f,stat,first:true,crit:false };
    if (b.w===4)b.fuel++;
    if (b.w===5)b.recipes++;
  };
  T.renewGear=(s,b)=>{
    const g=b.gear;
    if(!g)return;
    g.repeat=null;g.reflect=0;g.counter=0;
    b.energy+=g.extraEnergy;g.extraEnergy=0;
    if(s.rig===0&&b.total>0)g.ink=Math.min(12,g.ink+2);
    b.block+=Math.floor(Math.max(0,g.stat.body)/4);
    if(g.mod.regenFlat&&b.total)T.heal(s,g.mod.regenFlat);
  };
  T.extraDraw=b=>{
    if(!b.gear)return 0;
    const g=b.gear,n=g.extraDraw;
    g.extraDraw=0;
    return n;
  };
  T.letterCard=(s,id,card)=>{
    const b=s.fight,g=b.gear,final=elite(b);
    const result={count:1,damage:card.damage,block:card.block};
    switch(id) {
      case 'tugai': if(g.ink>=6){result.damage=17;result.count=2;}break;
      case 'dinggao': if(g.ink>=9){result.damage=22;result.count=2;}break;
      case 'fudiao': result.count=2;break;
      case 'chanyin': result.count=b.attacks?3:2;break;
      case 'chongzou': if(g.repeat)Object.assign(result,g.repeat);break;
      case 'boshi': if(final){result.damage=13;result.count=2;}break;
      case 'jujue': if(final)result.damage=10;break;
      case 'tunshi': if(final){result.damage=23;result.block=0;}break;
      case 'xuekou': if(!final){result.damage=16;result.count=2;}break;
    }
    return result;
  };
  T.gearDamage=(s,n,count)=>{
    const g=s.fight.gear, f=g.mod;
    let scale=1+(f.atkPct||0)/100 + g.hunger*.08;
    if(g.first)scale+=(f.firstHitPct||0)/100;
    if(f.lowHpRage && s.hp<.3*s.maxHp)scale+=f.lowHpRage;
    return (n+g.str+(Math.floor(g.stat.brave*.75)+Math.floor(g.stat.intel/4))/count)*scale;
  };
  T.strikeGear=(s,id,amount,count,rawHit)=>{
    const b=s.fight,g=b.gear,f=g.mod;
    const initialHp=b.enemyHp;
    g.first=false;
    g.crit=roll(s,(f.critAddPct||0)+Math.max(0,g.stat.dex));
    const n=g.crit?Math.round(amount*1.5):amount;
    if(id!=='chongzou')g.repeat={damage:amount,count};
    if(g.crit)b.log.push('会心一击');
    for(let i=0;i<count;i++){
      b.hits++; rawHit(b,n);
      if(s.rig===1&&b.hits%3===0) {
        const echo=Math.round(n*(.40+(g.amp+(f.yuyin||0)+(f.echoBoostPct||0)+g.layers*(f.buffCopyPct||0))/100));
        rawHit(b,echo);
        if (roll(s,f.chainChancePct)) rawHit(b,Math.round(echo/2));
        g.layers=0;
      }
      if (b.w===6&&!b.giant)b.gauge=Math.min(10,b.gauge+2);
    }
    if(roll(s,f.echoHitChance))rawHit(b,Math.round(n*.5));
    if(roll(s,f.comboChancePct))rawHit(b,Math.round(n*.6));
    g.lastDamage=initialHp-b.enemyHp;
    g.crit=false;
    if(!b.enemyHp && (!b.goal||b.step>=b.goal) && !(b.kind==='boss'&&b.w===5&&b.stage===2)){
      if(id==='tunshi') {T.heal(s,8);s.shards++;}
      if(f.killHeal)T.heal(s,f.killHeal);
    }
  };
  T.applyLetter=(s,id,draw)=>{
    const b=s.fight,g=b.gear;
    if(!g)return;
    g.ink=Math.min(12,g.ink+({luobi:1,fuxie:2,zhanmo:1,bijiao:3}[id]||0));
    if(['zhanmo','jie','fanchu'].includes(id))draw(s,1);
    if(['kongye','chushi'].includes(id))g.extraEnergy++;
    if(id==='yun'||id==='dieyin')g.layers=Math.min(3,g.layers+1);
    if(id==='yun')g.reflect+=.3;
    if(id==='dieyin')draw(s,2);
    if(id==='gongming')g.amp+=15;
    if(id==='shengdiao')g.str+=2;
    if(id==='xiuzhifu')g.extraDraw++;
    if(id==='yingke')g.counter+=7;
    if(id==='jie')g.hunger++;
    if(id==='fanchu'&&s.hp)T.heal(s,6);
    if(id==='tunshi'&&!elite(b)&&s.hp)T.heal(s,5);
  };
  T.reduceHit=(b,n)=>{
    const f=b.gear.mod;
    return Math.max(1, Math.round(n*(f.dmgTaken||1)*(1-(f.dmgReducePct||0)/100)*(1-(b.round===1?(f.firstCutPct||0)/100:0))));
  };
  T.dodge=(s,b)=>roll(s,Math.max(0,(b.gear.mod.dodgeAddPct||0)+(b.gear.mod.dodgeFlat||0)+Math.floor(b.gear.stat.dex/3)));
  T.retaliate=(s,b,taken,rawHit)=>{
    const g=b.gear,f=g.mod;
    if(!s.hp && f.reviveOnce && !g.recovered) { s.hp=1;g.recovered=true;T.notify(s,'纸月护身 · 留下最后 1 生命'); }
    if(!s.hp||!taken||b.ready||b.w===6&&b.stage===3&&b.kind==='boss')return false;
    const total=g.counter+Math.round(taken*(g.reflect+(f.reflectPct||0)/100));
    if(total>0){rawHit(b,total);return true;}
    return false;
  };
})(Tide);
