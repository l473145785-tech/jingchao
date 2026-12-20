/* 渡界、职业成长和关系。时间事件使用独立的确定性牌袋，阅读不会偷走战斗随机数。 */
'use strict';
(function (T) {
  const { need, bound, heal, notify } = T;
  const { skills, fates, mods, accessories } = T.heirlooms;
  const keys = Object.keys(T.attrLabels).filter(k => k !== 'cognition');
  const ids = [...new Set(T.contacts.flat())];
  const list = (values, n, rng) => T.shuffle(rng,values.map((_,i) => i)).slice(0,n);
  const index = (x,n) => Number.isInteger(x) && x >= 0 && x < n;
  const none = () => Object.fromEntries(keys.map(k => [k,0]));
  T.relics = Object.keys(accessories);
  T.modIds = Object.keys(mods);
  T.skillText = k => skills[k].id === 'duyun' ? '每次时段事件多得 2 镜贝，机遇概率 +15%。' : skills[k].desc;
  T.fateText = k => ({
    guideng:'本界每区余潮上限 +1，至多 7 点。', guiren:'本界一位相识好感 +12。', chaoji:'智力 +2，读出一条旧日的潮记。',
    modao:'获得一枚随机粗胚模组。', egui:'体力 +2，界站与界门换牌折价 15%。'
  }[fates[k].id] || fates[k].desc);
  T.avatars = ['归','洛泽','薇拉','岑重明','砚','灯','粟','霜','钉','纸','砺','阿砾','茶','老罗','石三','守陵老人','逆纹盟主','黎戈','棘','咕噜','炉牙','炭尾','玄炉','师傅','衡渊','阿煤','厄缇','调查队考官'];
  T.bequests = (s) => {
    const p=s.profile;
    return p && { contracts:{...p.contracts}, keptTalent:p.lastTalent, loops:p.loops+s.loops,
      legacy:p.legacy, diffs:[...new Set([...p.diffs,s.level])] };
  };
  T.profile = (s, prior) => {
    const c = prior || {};
    need(typeof c==='object' && !Array.isArray(c));
    const contracts={};
    for (const id of ids) {
      const n=c.contracts?.[id] || 0;
      need(index(n,66)); if(n) contracts[id]=n;
    }
    const kept=c.keptTalent ?? null, loops=c.loops ?? 0;
    need((kept===null || index(kept,skills.length)) && index(loops,1e9));
    const diffs=c.diffs||[];
    need(Array.isArray(diffs) && diffs.length<=5 && diffs.every(v=>index(v,5)));
    s.profile = { attrs:none(), lvl:1, xp:0, contracts, affinity:{}, keptTalent:kept, lastTalent:kept,
      loops,diffs:[...new Set(diffs)], legacy:T.cleanMemorial(c.legacy), days:{seed:(s.seed^0x20bd8dab)>>>0}, history:[], gifts:[], salve:0,
      bag:[], equipped:null, trinkets:[], charm:null, paths:0, edition:2, events:[], rng:{seed:(s.seed ^ 0x67198345)>>>0} };
  };
  // 仅承接纪念字段。任何传入的文本都以纯文本输出。
  T.cleanMemorial = raw => {
    if (raw == null) return null;
    need(typeof raw==='object' && !Array.isArray(raw));
    const names = a => (Array.isArray(a) ? a : Object.keys(a || {})).filter(x=>typeof x==='string').slice(0,40).map(x=>x.slice(0,40));
    const short = x => typeof x==='string' ? x.slice(0,32) : null;
    return {loops:index(raw.loops,1e8)?raw.loops:0, endings:names(raw.endings),diffCleared:names(raw.diffCleared),
      lastDifficulty:short(raw.lastDifficulty), keptTalent:short(raw.keptTalent)};
  };
  T.attrs = s => {
    const a=none();
    if (!s.profile) return a;
    for (const k of keys) a[k]=s.profile.attrs[k]+(s.world?.local?.[k]||0);
    return a;
  };
  T.effects = s => {
    const p=s.profile;
    if (!p) return {};
    const result={};
    for (const fx of [mods[p.equipped]?.fx,accessories[p.charm]?.fx,skills[s.world?.talent]?.fx,fates[s.world?.fate]?.fx]) {
      for (const [k,n] of Object.entries(fx||{})) if (typeof n==='number') result[k]=(result[k]||0)+n;
    }
    return result;
  };
  const adjustHealth = s => {
    const p=s.profile,a=T.attrs(s),f=T.effects(s);
    const cap = a.body*3+(f.hpBonus||0)+(f.hpFlat||0);
    const delta=cap-(p.equipmentHp||0);
    s.maxHp+=delta;
    s.hp=bound(s.hp+Math.max(0,delta),1,s.maxHp);
    p.equipmentHp=cap;
  };
  T.affect = (s, changes, local=false) => {
    const p=s.profile;
    for(const [k,v] of Object.entries(changes)) {
      if(keys.includes(k)) (local?s.world.local:p.attrs)[k]+=v;
      else if(k==='cognition') T.insight(s,v);
      else if(k==='hp') heal(s,v);
      else if(k==='coins') s.coins+=T.income(s,v);
      else if(k==='shards') s.shards+=v;
    }
    adjustHealth(s);
  };
  T.income=(s,n,commission=false)=>{
    const f=T.effects(s);
    return Math.round(n*(f.coinMul||1)*(commission?(f.commissionMul||1):1)*(1+(f.coinMulPct||0)/100));
  };
  T.price=(s,n)=>Math.ceil(n*(T.effects(s).shopMul||1));
  T.xpNeeded=p=>16+p.lvl*12;
  T.experience=(s,n)=>{
    const p=s.profile;
    if(!p) return;
    p.xp+=n;
    while(p.xp>=T.xpNeeded(p)){
      p.xp-=T.xpNeeded(p);p.lvl++;s.maxHp+=3;heal(s,3);
      if(p.lvl%2===0) s.power++;
    }
  };
  function warm(s,name,amount) {
    const p=s.profile;
    p.affinity[name]=Math.min(100,Math.max(20,p.affinity[name]||0,p.contracts[name]||0)+amount);
  }
  T.friends=(s,n)=>{
    if(!s.profile||!s.world) return;
    const group=T.contacts[s.chapter];
    const rate=(T.effects(s).affMul||1)+T.attrs(s).charm*.03;
    const bonus=Math.round(n*rate);
    for(const name of group) warm(s,name,bonus);
    s.bonds[s.chapter]=s.profile.affinity[group[0]];
    if (s.bonds[s.chapter]>=90&&!s.world.gift) {
      s.world.gift=true;
      if(!s.profile.gifts.includes(s.chapter)) s.profile.gifts.push(s.chapter);
      notify(s,T.realm(s).friend+' 交给你「'+T.realm(s).keepsake+'」');
    } else notify(s,group.join('、')+' · 好感 +'+bonus);
  };
  T.carryWarmth = s => {
    const p=s.profile;
    if(!p) return;
    for (const [id,n] of Object.entries(p.affinity)) {
      const base=n>=100?65:n>=90?50:n>=60?42:n>=30?35:30;
      p.contracts[id]=Math.max(p.contracts[id]||0,base);
      p.affinity[id]=Math.max(p.contracts[id],n);
    }
    if (s.world && s.world.profession!=null) s.bonds[s.chapter]=p.affinity[T.contacts[s.chapter][0]];
  };
  function fragment(s,stream=s.profile.rng) {
    const remaining=T.modIds.filter(k=>mods[k].frag&&!s.profile.bag.includes(k));
    if(!remaining.length){s.shards+=2;return '碎片 +2';}
    const mod=remaining[T.rand(stream,remaining.length)];
    s.profile.bag.push(mod);
    if(!s.profile.equipped) s.profile.equipped=mod;
    adjustHealth(s);return mods[mod].name;
  }
  T.prepareCrossing = s => {
    const p=s.profile,w=s.world;
    const talents=list(skills,3,p.rng);
    if(p.keptTalent!=null&&!talents.includes(p.keptTalent)) talents[0]=p.keptTalent;
    Object.assign(w,{hour:0,talent:null,fate:null,profession:null,local:none(),eventBag:[],
      draft:[],talents,fates:list(fates,2,p.rng), freeMiss:true, freeWanted:true, cord:true, pass:true, memory:true });
    s.page='origin';
  };
  T.selectBirth = (s,a,v) => {
    const w=s.world,p=s.profile,i=s.chapter;
    if(a==='undo'){need(w.draft.length);w.draft.pop();return;}
    need(a==='choose' && index(v,[3,3,2,3][w.draft.length]));
    w.draft.push(v);
    if(w.draft.length!==4)return;
    const [job,t,d,rig]=w.draft;
    w.talent=w.talents[t];w.fate=w.fates[d];w.profession=job;
    s.rig=rig;p.lastTalent=w.talent;
    const skill=skills[w.talent].fx, fate=fates[w.fate].fx;
    T.affect(s,T.origins[i].attrs,true);
    T.affect(s,skill.attrMod||{},true);T.affect(s,fate.attrs||{},true);
    if(job===0)s.shards++;
    else if(job===1)p.salve++;
    else s.coins+=15;
    s.coins+=(skill.coins||0)+(fate.coins||0)+Math.max(0,T.attrs(s).family)*3;
    if(fate.startFrag)fragment(s);
    const group=T.contacts[i];
    if(fate.affRandom)warm(s,group[T.rand(p.rng,group.length)],fate.affRandom);
    T.friends(s,0);
    const cap=bound(5+Math.floor(T.attrs(s).stamina/2)+(fate.tideBonus||0),5,7);
    for(const z of w.zones)Object.assign(z,{left:cap,cap,explored:0});
    if(i===0)w.rings.push(1);
    if(i===3)w.names=1;
    p.history.push({job,talent:w.talent,fate:w.fate,rig});
    adjustHealth(s);
    s.hp=s.maxHp;s.page='arrival';
    notify(s, fate.mem||T.origins[i].trades[job][2]);
  };
  T.pageOf = s => T.books[s.chapter].chapters[s.place];
  T.beginReading = s => {s.page='folio';s.leaf=0;};
  T.turnPage = (s,a) => {
    const last=T.pageOf(s).pages.length-1;
    if(a==='previous'){need(s.leaf>0);s.leaf--;return;}
    need(a==='read'||a==='toArea');
    if(a==='read' && s.leaf<last){s.leaf++;return;}
    s.page='area';s.leaf=0;
  };
  T.timeEvent = s => {
    const w=s.world,p=s.profile;
    w.hour++;
    s.coins+=T.effects(s).turnCoin||0;
    if(w.hour%2)return;
    const pool=T.events[s.chapter];
    if(!w.eventBag.length)w.eventBag=list(pool,pool.length,p.days);
    const ix=w.eventBag.pop(),ev=pool[ix];
    const [key,n]=Object.entries(ev.fx)[0];
    const reward=(T.attrLabels[key]||{hp:'生命',coins:'镜贝',shards:'碎片'}[key]);
    const before=s.hp;
    T.affect(s,ev.fx);T.experience(s,4);
    const value=key==='coins'?T.income(s,n):key==='hp'?s.hp-before:n;
    const bonus=skills[w.talent].id==='duyun'?2:0;
    s.coins+=bonus;
    let msg=reward+' +'+value+' · 经验 +4'+(bonus?' · 镜贝 +2':'');
    // 每两个保底事件才检定一次额外机遇，独立序列不消耗洗牌或战斗判定的随机数。
    const d=T.heirlooms.difficulties[s.level];
    if (w.hour%4===0 && T.rand(p.days,100)<100*(d.oppChance+(T.effects(s).luck||0))) {
      const coins=T.income(s,Math.round((3+d.oppTier)*d.oppMul));
      s.coins+=coins;
      msg+=' · 机遇 +'+coins+' 镜贝';
      if (T.rand(p.days,100)<(18*d.fragRateMul+3*d.fragLuck)) msg+=' · '+fragment(s,p.days);
    }
    p.events.push([s.chapter,s.place,w.hour,ix,msg]);
    if(p.events.length>160)p.events.shift();
    w.event=p.events.at(-1);
  };
  T.eventLine = data=> T.events[data[0]][data[3]].text;
  T.visitWorld = s => {
    const p=s.profile;
    const relic=T.relics[s.chapter];
    const prize=['changming','huixiang','fanjing','zhiyue','feng','ming'][s.chapter];
    if(relic&&!p.trinkets.includes(relic)){
      p.trinkets.push(relic);
      if(!p.charm)p.charm=relic;
    }
    if(prize&&!p.bag.includes(prize)) {p.bag.push(prize);if(!p.equipped)p.equipped=prize;}
    const bonus=T.heirlooms.difficulties[s.level].bossQuality;
    s.shards+=bonus;
    T.experience(s,28);T.carryWarmth(s);
    p.history.at(-1).hour=s.world.hour;
  };
  T.departWorld = s => {adjustHealth(s);s.hp=s.maxHp;};
  T.gearAction = (s,a,v) => {
    const p=s.profile;
    need(['chart','arrival','area','warning'].includes(s.page));
    if(a==='gear'||a==='wear'){
      const [list,prop]=a==='gear'?[p.bag,'equipped']:[p.trinkets,'charm'];
      need(index(v,list.length));
      const id=list[v];
      p[prop]=p[prop]===id?null:id;
      const prev=s.maxHp;
      adjustHealth(s);
      // 换装不会凭空刷血，保留当前生命，超出新上限的部分舍去。
      if(s.maxHp>prev)s.hp-=s.maxHp-prev;
      notify(s,p[prop]?'已装配 · '+(mods[id]||accessories[id]).name:'已卸下');
    }else if(a==='medicate'){
      need(p.salve>0&&s.hp<s.maxHp);p.salve--;heal(s,Math.ceil(s.maxHp*.4));notify(s,'服下金创药');
    }else{
      need(s.page==='area');
      const z=T.zone(s),pot=a==='salve';
      need(s.page==='area'&&z.tide<75&&(pot||a==='fragment'));
      const price=T.price(s,pot?12:26),key=pot?'bought':'picked';
      need((z[key]||0)<(pot?2:1)&&s.coins>=price);
      z[key]=(z[key]||0)+1;s.coins-=price;
      if(pot)p.salve++;
      notify(s,'购得 · '+(pot?'金创药':fragment(s)));
    }
  };
})(Tide);
