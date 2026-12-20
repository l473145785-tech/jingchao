/* 手记、星图、各界工具与存档面板。所有交互沿用同一组旅程指令。 */
'use strict';
(function (T) {
  const { esc, btn, tool, primary, group, note, head, line, label, row, meter, art, face, dialogue, pick, number, tide, chart } = T.ui;
  const { realm, zone } = T;
  const menu = (s, ctx) => ['旅程菜单', note(T.summary(s)) + tide(s) +
    group([btn('角色与牌组','#profile'),btn('旅程手记','#journal'),btn('玩法','#help'),
      ...(s.page !== 'preface' && (s.page !== 'intro' || s.scene >= 7) ? [btn('七界星图','#map'),btn('界锚图鉴','#anchors')] : []),
      btn('存档管理','#storage'),btn('设置','#settings')]) +
    note(ctx.message || '每步自动保存，战斗中也可以安全回到标题。') +
    group([btn('回到标题','#title'),primary('继续','#close')])];
  function growth(s){
    const p=s.profile,w=s.world,H=T.heirlooms;
    if(!p)return note('初版旅程 · 沿用 V9.0 规则与装备。');
    const attrs=T.attrs(s);
    return row('等级 '+p.lvl+' · '+(17+Math.min(7,s.anchors.length+Number(!!w)))+' 岁','经验 '+p.xp+' / '+T.xpNeeded(p))+meter(p.xp,T.xpNeeded(p))+
      '<div class="attr-grid">'+Object.entries(attrs).map(([k,n])=>'<span>'+T.attrLabels[k]+' <b>'+n+'</b></span>').join('')+'</div>'+
      note('体魄增加生命和格挡，力量与智力增加伤害，迅捷影响会心与闪避。魅力影响好感，体力增加余潮，家境影响入界镜贝。')+
      (w?.profession!=null?head(T.origins[s.chapter].trades[w.profession][0]+' · 本界')+
        row(H.skills[w.talent].name,esc(T.skillText(w.talent)))+row(H.fates[w.fate].name,esc(T.fateText(w.fate)))+
        note(esc(T.origins[s.chapter].perk)):'')+
      group([btn('装备与药包','#gearbox'),btn('旅程手记','#journal'),btn('残温契约','#companions')]);
  }
  function gearbox(s) {
    const p=s.profile,station=['area','arrival','chart','warning'].includes(s.page);
    const section=(items,category,prop,action)=>items.map((k,i)=>{
      const item=T.heirlooms[category][k],on=p[prop]===k;
      const desc=(gearNotes[k]||item.desc).replace(/\{(\w+)\}/g,(_,id)=>String(item.fx[id]));
      return btn('<i class="relic">'+esc(item.glyph||item.name.slice(0,1))+'</i><span><b>'+esc(item.name)+(on?' · 已装配':'')+'</b><small>'+esc(desc)+'</small></span>',action,i,'pick'+(on?' on':''),!station);
    }).join('');
    const gearNotes={killHeal:'击败敌人恢复 8 点生命。',tunshi:'击败一名守关者或小怪后恢复 8 生命。',liansuo:'回音谱复现时，50% 概率追加半段复现。',fuzhi:'每层增益使下次复现额外提高 50%。',yuyin:'回音谱复现倍率 +25%。',zhiyue:'每场战斗，首次受致命一击会保留 1 点生命。'};
    return ['装备与药包',row('生命 '+s.hp+' / '+s.maxHp,'金创药 ×'+p.salve)+
      btn('服药 · 恢复 40% 生命','medicate',null,'',!p.salve||!station||s.hp===s.maxHp)+
      note(station?'模组和护符各佩戴一件。点已装配的物件可卸下。':'在星图、抵达、地区探索或首领战前可更换装备。')+
      head('跨界模组　'+p.bag.length+' / '+T.modIds.length)+(section(p.bag,'mods','equipped','gear')||note('界站有模组碎片袋。每界归位也有机会带回模组。'))+
      head('护符　'+p.trinkets.length+' / '+T.relics.length)+(section(p.trinkets,'accessories','charm','wear')||note('归位第一枚界锚后将获得灯芯护符。'))];
  }
  function companions(s){
    const p=s.profile;
    return ['残温契约',note('与当地人交谈，前席和同伴的好感一起提高。达到 90 可获得信物。回潮或归位时，好感会留下残温，成为下次相逢的起点。')+
      T.contacts.map((all,i)=>{
        const r=T.realms[i];
        if(!all.some(n=>p.affinity[n]||p.contracts[n]))return '';
        return head(r.name+(p.gifts.includes(i)?' · '+r.keepsake:''))+all.map(n=>
          '<div class="companion">'+T.ui.portrait(n,(p.affinity[n]||0)>=90?2:1)+'<div>'+
          row(esc(n)+' · '+(p.affinity[n]||0)+'/100','残温 '+(p.contracts[n]||0))+meter(p.affinity[n]||0)+'</div></div>').join('');
      }).join('')+(!p.history.length?note('过了第一道界门，才有人在这里等你。'):'')];
  }
  function available(s,i){
    if(i<s.chapter||s.cycle>1&&s.collection.includes('true'))return 5;
    if(i===s.chapter&&s.world&&!['arrival','origin'].includes(s.page))return s.place+1;
    return 0;
  }
  const completeBook=(s,i)=>i<s.chapter||s.cycle>1&&s.collection.includes('true');
  const seenOpening=s=>!['intro','preface','escape'].includes(s.page)||s.cycle>1;
  const seenCredits=s=>s.page==='credits'||s.cycle>1&&s.collection.includes('true');
  function journal(s,{value}){
    const p=s.profile,H=T.heirlooms,legacy=p?.legacy;
    const vols=T.books.map((_,i)=>available(s,i));
    const active=value??vols.reduce((a,n,i)=>n&&i<=s.chapter?i:a,-1);
    const shelf=T.books.map((book,i)=>{
      const n=vols[i],r=T.realms[i];
      if(!n)return '';
      const h=p?.history[i],data=h?T.origins[i].trades[h.job][0]+' · '+H.skills[h.talent].name+' · '+H.fates[h.fate].name+' · '+T.decks[h.rig].name:'';
      return '<details class="shelf" name="volumes"'+(active===i?' open':'')+'><summary><span>卷'+number(i)+'　'+esc(book.title)+'</span><small>'+esc(r.name)+'　'+n+'/5</small></summary>'+
        label(esc(book.form))+(data?note(esc(data)):'')+
        book.chapters.slice(0,n).map((c,j)=>btn(art(r.id,j,'','page-thumb')+'<span><b>'+esc(c.heading)+'</b><small>'+esc(r.areas[j].name)+'</small></span>','#reread',[i,j],'pick')).join('')+
        (completeBook(s,i)?'<blockquote class="letter">'+esc(book.correspondence)+'</blockquote>':'')+'</details>';
    }).join('');
    const log=p?.events?.length?'<details class="shelf"><summary>遇见的小事　'+p.events.length+'</summary>'+p.events.slice().reverse().map(event=>{
      const [i,j,hour]=event;
      return '<div class="entry">'+label(esc(T.realms[i].areas[j].name)+' · 时段 '+hour)+line(esc(T.eventLine(event)))+note(esc(event[4]))+'</div>';
    }).join('')+'</details>':'';
    const memorial=legacy?head('旧世界线 · 纪念')+row('回潮 '+legacy.loops+' 次','旧结局 '+legacy.endings.length)+
      note(esc('上次难度 '+(legacy.lastDifficulty||'—')+' · 天赋 '+(legacy.keptTalent||'—')))+
      line(esc([...legacy.endings,...legacy.diffCleared].join('　'))):'';
    const ends=[...(seenOpening(s)?[btn('前篇 · 三号镜廊','#revisit',0)]:[]),...(seenCredits(s)?[btn('终章与后日谈','#revisit',1)]:[])];
    return ['旅程手记',group([btn('灾年录','#history'),btn('界锚图鉴','#anchors'),...(p?[btn('同伴','#companions')]:[])])+
      (ends.length?group(ends):'')+
      (shelf||note('从第一界起，走过的地方和听过的故事都会留在这里。'))+log+memorial];
  }
  function revisit(s,{value}){
    T.need(value===0?seenOpening(s):value===1&&seenCredits(s));
    const opening=()=>T.opening.map(([,date,title,body,who,quote])=>head(esc(title))+label(esc(date))+line(esc(body))+
      (quote?'<blockquote>'+esc(who+'　'+quote)+'</blockquote>':'')).join('');
    const epilogue=()=>T.finale.map(([,title,body,words])=>head(esc(title))+line(esc(body))+'<blockquote>'+esc(words)+'</blockquote>').join('')+
      head(esc(T.endings.true[0]))+T.endings.true.slice(1).map(msg=>line(esc(msg))).join('')+
      T.realms.map(r=>head(esc(r.name))+line(esc(r.after))).join('')+head('回到观星城')+line(esc(T.lastEntry))+line(esc(T.lastLight));
    return [value?'终章与后日谈':'前篇 · 三号镜廊',art(value?'finale':'serca',value?4:0,'','postcard')+
      (value?epilogue():opening())+group([btn('返回目录','#back'),btn('回到旅程','#close')])];
  }
  function reread(s,{value:[i,j]}){
    T.need(j>=0&&j<available(s,i));
    const b=T.books[i],c=b.chapters[j],r=T.realms[i];
    const coda=j===4&&(completeBook(s,i)||i===s.chapter&&s.page==='anchor');
    const prev=j?[btn('上一节','#reread',[i,j-1])]:i&&available(s,i-1)===5?[btn('上一卷','#reread',[i-1,4])]:[];
    const next=j+1<available(s,i)?[btn('下一节','#reread',[i,j+1])]:i<6&&available(s,i+1)?[btn('下一卷','#reread',[i+1,0])]:[];
    return [esc(c.heading),label(esc(r.name+' · '+b.title)+'　'+(j+1)+'/5')+art(r.id,j,'','postcard')+
      (j===0?line(esc(r.intro))+'<blockquote>'+esc(r.guide+'　'+r.note)+'</blockquote>':'')+
      c.pages.map(p=>'<article class="read-back">'+T.ui.portrait(p.who,p.expression)+'<div><b>'+esc(p.who==='归'?'归的手记':'记 · '+p.who)+'</b>'+line(esc(p.text))+'</div></article>').join('')+
      (coda?head(esc(b.coda.heading))+line(esc(r.parting))+line(esc(b.coda.text))+row(esc(r.anchor),esc(r.future))+line(esc(r.outcome)):'')+
      (coda&&completeBook(s,i)?head('归位来信')+'<blockquote class="letter">'+esc(b.correspondence)+'</blockquote>'+note(esc(r.news)):'')+
      group([...prev,btn('返回目录','#back'),...next])];
  }
  function liberate(s){
    const b=s.fight,possible=T.skills(s).filter(k=>k.id==='release');
    return ['解放界锚',note('每枚只可解放一次，支援持续四轮。')+T.realms.map((r,i)=>
      btn(face(i+1)+'<span><b>'+r.mark+' · '+r.friend+'</b><small>'+r.buff+(b.released.includes(i)?' · 已解放':'')+'</small></span>',
        'skill',['release',i],'pick',!possible.some(k=>k.value===i))).join('')];
  }
  function practice(s,ctx){
    const rig=ctx.value??(s?.practice?s.rig:1);
    return ['试招 · 训练镜',note('直接体验首领战。试招不会写入旅程存档。可点牌或上划出牌，结束回合看对方还击。')+
      group(T.decks.map((r,i)=>btn(esc(r.name),'#sample',i,i===rig?'on':'')))+
      [...T.realms,{name:'终章',boss:'改笔人 · 洛泽',id:'finale'}].map((r,i)=>
       btn(art(r.id,i===7?1:4,'','page-thumb')+'<span><b>'+esc(r.boss)+'</b><small>'+esc(r.name)+'</small></span>','#spar',[i,rig],'pick')).join('')];
  }
  function profile(s) {
    const rig = T.rigOf(s);
    const pieces = [
      dialogue(s.module === null ? '拾镜学徒' : '第七席 · 归', rig.name + ' · ' + rig.trait,0),
      row(T.modeOf(s)[0] + ' · 第 ' + s.cycle + ' 周目','生命 ' + s.hp + ' / ' + s.maxHp),
      row('镜贝 ' + s.coins + ' · 错位碎片 ' + s.shards,'攻击 +' + (s.power + (s.world?.strains || 0))),
      row('认知 ' + s.insight + ' / 20','识别 ' + T.known(s) + ' 级错位'),
      meter(s.insight,20),
      note(s.insight >= 12 ? '战斗首击看破弱点，伤害增加 30%。' : s.insight >= 8 ? '每战携带看破。认知达到 12 时，首击伤害增加 30%。' : '认知达到 4 可以追问，达到 8 可以看见扩散时间并获得「看破」。'),
      group([btn('查看牌组','#deck',-1),btn('残温 · ' + s.lost.length,'#lost'),...(s.anchors.length ? [btn('界门换牌','#shop')] : [])])
    ];
    if (s.module !== null) pieces.push(head('模组 · ' + T.modules[s.module][0]),line(T.modules[s.module][1]));
    if (s.talent !== null) pieces.push(head('天赋 · ' + T.talents[s.talent][0]),line(T.talents[s.talent][1]));
    pieces.push(growth(s),tide(s), row('清除错位 ' + s.stats.rifts, '战斗 ' + s.stats.battles + ' 场 · 出牌 ' + s.stats.cards + ' 张'));
    return ['行囊',pieces.join('')];
  }
  const cardText = c => [c.damage ? '攻击 ' + c.damage : '',c.block ? '护盾 ' + c.block : '',c.extra].filter(Boolean).join(' · ');
  function deck(s,{ value }) {
    const current = value === -1;
    const rig = current?T.rigOf(s):T.decks[value];
    const cards = current ? T.deck(s) : rig.deck;
    return [rig.name + (current ? ' · 常备牌组' : ' · 起始牌组'),note('共 20 张。这里显示基础数值，牌桌上会计入加成。') +
      [...new Set(cards)].map(id => {
        const c = T.cards[id];
        return '<div class="deck-row">' + T.cardFace(c) + '<div><b>' + c.name + ' ×' +
          cards.filter(k => k === id).length + '　' + c.cost + ' 潮力</b><small>' + cardText(c) + '</small></div></div>';
      }).join('')];
  }
  function shop(s) {
    const travel = ['area','chart','warning','arrival'].includes(s.page);
    const baseCard = T.cards[T.rigOf(s).deck[0]].name;
    return ['界门换牌',row('携带 ' + s.loadout.length + ' / 3', '镜贝 ' + s.coins) +
      note('一张界门牌换下一张「' + baseCard + '」。每张仅需兑换一次，可随时卸下再装上。' + (travel ? '' : '请在星图或探索期间调整。')) +
      s.anchors.map((id,i) => {
        const c = T.cards[T.gifts[i]], own = s.stash.includes(i), equipped = s.loadout.includes(i);
        const title = T.realms[i].name + ' · ' + c.name + '　' + c.cost + ' 潮力';
        const action = own ? equipped ? '已携带 · 取下' : '携带' : '兑换 · '+T.price(s,60)+' 镜贝';
        return btn(T.cardFace(c) + '<span><b>' + title + '</b><small>' + cardText(c) + '</small><small>' + action + '</small></span>',
          own ? 'equip' : 'trade',i,'pick' + (equipped ? ' on' : ''),!travel || !own && s.coins < T.price(s,60));
      }).join('') + btn('查看当前牌组','#deck',-1,'link')];
  }
  function map(s) {
    return ['七界星图',tide(s) + (s.world ? row(realm(s).name + ' · ' + T.area(s).name,'区域潮位 ' + zone(s).tide + '%') : '') +
      chart(s,true) + T.ui.districts(s) + note('点选界门查看详情。界锚归位后，每章能去该界领取一次补给。') +
      group([btn('灾年录','#history'),btn('界锚图鉴','#anchors')])];
  }
  function doorway(s, { value:i }) {
    const r = T.realms[i], saved = i < s.anchors.length;
    const open = s.module !== null && i === s.anchors.length;
    const travel = ['chart','arrival','area','warning'].includes(s.page);
    const visited = s.used.includes(i);
    let body = art(r.id,0,r.name,'postcard') + label('第' + number(i) + '界 · ' + (saved ? '已归位' : open ? '当前界门' : '界门未开'));
    if (saved || s.cycle > 1 && s.collection.includes('true')) {
      body += row('原定未来 · ' + r.future,'伪锚已碎 · 潮位 0%') + dialogue(r.guide, s.end === 'true' || s.cycle > 1 ? r.after : r.outcome, i + 1) +
        '<div class="anchor-detail">'+T.ui.treasure(i)+'<div>'+head('界锚 · '+esc(r.anchor))+note(esc(r.buff))+'</div></div>'+ line(esc(r.relic)) +
        row('羁绊 ' + s.bonds[i] + ' / 100', s.bonds[i] >= 90 ? r.keepsake : '追问能增进羁绊');
      if (saved && travel) body += btn('界门换牌 · ' + T.cards[T.gifts[i]].name,'#shop',null,'link') + primary(visited ? '本章已领补给' : '串门 · 生命 +30，碎片 +1','visit',i,visited);
    } else if (open) {
      body += line(r.threat) + row(r.boss,r.anchor) + head(r.kit) + line(r.rule);
      if (s.world) body += btn('本界行程','#route');
    } else body += line('镜面上只能看清「' + r.mark + '」的轮廓。等前一枚界锚归位，这道痕就能亮起来了。');
    if (s.clues[i]) body += head(r.friend + '的手记') + line(T.secrets[i][1]);
    if (s.clues[i] === 2) body += line(T.secrets[i][2]);
    return [r.name, body];
  }
  function anchors(s) {
    const all = s.cycle > 1 && s.collection.includes('true');
    return ['界锚图鉴',note('归位 ' + s.anchors.length + ' / 7 · 终章勘误、解放与共鸣') +
      T.realms.map((r,i) => {
        const show = all || i < s.anchors.length;
        return pick(r.name + (show ? ' · ' + r.anchor : ''), show ? r.buff : '尚未归位', '#realm',i,false,
          '<b class="emblem" style="--realm:' + r.color + '">' + (show?T.ui.treasure(i):T.ui.seal(i)) + '</b>');
      }).join('') + head('见过的结局') + note(s.collection.map(k => T.endings[k][0]).join(' · ') || '还没有人知道明天。')];
  }
  function history(s) {
    const count = s.cycle===1 && (s.page==='preface'||s.scene<6 && s.page==='intro') ? 7 : 8;
    let out = T.history.slice(0,count).map(([date,title,event]) => head(date + ' · ' + title) + line(event)).join('');
    for (const i of s.anchors.keys()) out += head(T.realms[i].year + ' · ' + T.realms[i].name) + line(T.realms[i].news);
    if (s.end === 'true' || s.cycle > 1) out += head('1049 年冬 · 终末潮位 0%') + line('观星城上环重开。那一天，镜讯报的是雨。');
    if (s.cycle > 1) out += head('洛泽的手记 · 二十一年前') +
      T.lozeNotes.map(([date,text])=>label(esc(date))+line(esc(text))).join('');
    return ['灾年录',out];
  }
  function route(s) {
    const r = realm(s);
    return [r.name + ' · 行程',s.world.zones.map((z,i) => {
      const place = r.areas[i];
      return head((i + 1) + '　' + place.name) + row(i === s.place ? '当前 · ' + place.goal : i < s.place ? '已走过' : '未抵达',
        z.tide === 100 ? '已沉白' : z.tide + '% · ' + (z.clear ? '已清除' : '错位 ' + z.rank + ' 级')) + meter(z.tide);
    }).join('') + head('扭曲未来 · ' + r.crisis) + line(r.threat) + tide(s)];
  }
  function camp(s) {
    const z = zone(s), w = s.world;
    const actions = [
      btn('歇脚 · 10 镜贝 / 恢复 32 生命','rest',null,'',s.hp === s.maxHp || s.coins < 10 || z.tide >= 75),
      btn(z.reward ? '本区已强化' : '强化 · 2 碎片 / 本界攻击 +1','boost',null,'',z.reward || s.shards < 2 || z.tide >= 75),
      btn('压潮 · 1 碎片 / 潮位 −6%　' + z.pressed + '/2','press',null,'',!z.tide || z.pressed >= 2 || !s.shards)
    ];
    if(s.profile){
      for (const [a,name,price,limited] of [['salve','金创药',12,z.bought>=2],['fragment','模组碎片袋',26,z.picked>=1]]){
        const n=T.price(s,price);
        actions.push(btn(name+(limited?' · 本区售罄':' · '+n+' 镜贝'),a,null,'',limited||z.tide>=75||s.coins<n));
      }
      actions.push(btn('装备与药包 · '+s.profile.salve+' 份药','#gearbox'));
    }
    return ['界站 · ' + T.area(s).name, row('生命 ' + s.hp + ' / ' + s.maxHp,'本界攻击 +' + w.strains) +
      row('镜贝 ' + s.coins + ' · 碎片 ' + s.shards, '区域潮位 ' + z.tide + '%') + meter(z.tide) +
      note(z.tide >= 75 ? '潮位达到 75%，暂时只能压潮。' : '休息消耗'+(s.profile?'一个':'两个')+'时段。强化每区一次，压潮每区两次。') +
      '<div class="stack">' + actions.join('') + '</div>' +
      (s.anchors.length ? group([btn('七界串门','#map'),btn('界门换牌','#shop')]) : '') + tide(s)];
  }

  function kit(s) {
    const r = realm(s), w = s.world, z = zone(s);
    let body = note(r.rule);
    if (s.chapter === 0) {
      const n = Math.min(6,(s.profile?4:3) + s.place);
      body += row('环盘 ' + w.rings.length + ' / ' + n,'点已嵌入的环可取下') +
        group(w.rings.map((v,i) => btn(T.rings[v][0] + ' ×','unring',i,'on'))) +
        group(T.rings.map(([name],i) => btn(name,'task',i,'', w.rings.length >= n))) +
        T.rings.map(([key,text],i) => row(key + ' ' + w.rings.filter(k => k === i).length + ' / 3',text)).join('') +
        btn(w.outside ? '卸下外挂环' : '外挂一环 · 攻击 +7，每回合生命 −2','outside',null,'link');
    }
    if (s.chapter === 1) {
      body += head('第 ' + w.rank + ' 冕阶 · 本幕誓约') +
        (z.fought ? note('本幕已立「' + T.oaths[w.oath][0] + '」誓。') :
          T.oaths.map(([t,d],i) => pick(t,d,'task',i,w.oath === i)).join('')) +
        head('随身冕路 · ' + T.paths[w.path] + '路') +
        group(T.paths.map((name,i) => btn(name,'path',i,w.path === i ? 'on' : '',z.fought))) +
        note('每场战斗加入一张「' + T.cards[T.pathCards[w.path]].name + '」。');
    }
    if (s.chapter === 2) {
      body += row('通缉度 ' + w.wanted + '/5','碎片 ' + s.shards + ' · 镜贝 ' + s.coins) +
        note('通缉度达到 3，每次遭遇将多一波猎队。未选路线直接迎战视为强闯。') +
        (z.fought && !z.task ? head('同伴引路，已到达界站') : z.task ? head(z.task === 1 ? '本区已潜行' : '本区已强闯') :
          '<div class="stack">' + btn('潜行 · 1 碎片，耗'+(s.profile?'一':'两')+'时段，少一波敌人','task',0,'',!s.shards) +
          btn('强闯 · 镜贝 +12，'+(w.freeWanted?'豁免通缉':'通缉度 +1'),'task',1) + '</div>') +
        btn('换籍 · 15 镜贝，清空通缉度','pardon',null,'link',s.coins < 15 || !w.wanted);
    }
    if (s.chapter === 3) {
      const full = w.names >= Math.min(12,3 * (s.place + 1));
      body += row('刻名 ' + w.names + ' / 12','定纹 ' + z.tide + '%') + meter(w.names,12) +
        line(T.names.slice(0,w.names).join('　') || '碑面空空，像一块刚刚落下的雪。') +
        note('焰纹让攻击 +4，名纹在受击后使下一击 +5，守纹每回合增加 5 护盾。刻满十二人可得「万家灯」。') +
        primary(full ? '本地碑文已齐' : '刻下「' + T.names[w.names] + '」','task',null,full);
    }
    if (s.chapter === 4) body += dialogue('匣灵 · 棘','咕。今天的残咒，有点像麦芽糖。') +
      row('成长 ' + w.growth,'棘咬伤害 ' + (9 + w.growth * 3)) +
      note('跟上咏序可以省下 1 潮力。蚀能打断大招并清掉一层缠绕。近身后施放蚀无需潮力。') +
      primary(z.task ? '本地残咒已吃完' : '喂棘一口残咒','task',null,!!z.task);
    if (s.chapter === 5) {
      const pet = T.pets[s.place], owned = w.pets.includes(s.place);
      body += head('题名 ' + w.pets.length + ' / 3') + row('本地炉兽 · ' + pet[0],pet[1]) +
        note('题名后，每回合开始时帮忙。碎片剩 ' + s.shards + ' 枚。') +
        w.pets.map(i => row(...T.pets[i])).join('') +
        primary(owned ? '已题名' : '题名 · 1 碎片','task',null,owned || !s.shards || w.pets.length >= 3);
    }
    if (s.chapter === 6) {
      if (s.place === 1) body += head('锚索速降 ' + z.task + ' / 3') + note('指向亮起的索点。'+(w.cord?'有一条备用锚绳，第一次失误不耗时。':'选错会耗去一个时段。')) +
        group(['左','中','右'].map((v,i) => btn(v,'rope',i,i === [1,0,2][z.task] ? 'on signal' : '',z.task === 3)));
      body += head('壁脉读忆 ' + w.memories + ' / 5') +
        (z.read ? dialogue('壁脉中传来的声音', T.echoes[s.place]) : primary('听石头说话 · 认知 +'+(w.memory?2:1),'task'));
    }
    return [r.name + ' · ' + r.kit,body + btn('回到行程','#close',null,'link')];
  }
  function riddle(s) {
    const [title,text,options] = T.puzzles[s.chapter];
    return [title,line(text) + '<div class="stack">' + options.map((v,i) => btn(v,'answer',i)).join('') + '</div>' +
      note(s.chapter === 2 ? '走错会惊动漏劫怪。' : '答对可清除错位点，答错消耗两时段。')];
  }
  function forge(s,{ materials }) {
    const b = s.fight;
    return ['投炉炼牌',note('选两张手牌作炉料，再选一种炉纹。炉料本战移除，剩余 ' + b.recipes + ' 次。') +
      group(b.hand.map((id,i) => btn(T.cards[id].name,'#material',i,materials.includes(i) ? 'on' : ''))) +
      head('选择炉纹') + ['blast','shell','cinder'].map((key,i) => {
        const c = T.cards[key];
        return btn(T.cardFace(c) + '<span><b>' + c.name + ' · ' + c.cost + ' 潮力</b><small>' + cardText(c) + '</small></span>',
          'skill',['forge',[...materials,i]],'pick',materials.length !== 2);
      }).join('')];
  }
  function log(s) {
    const b = s.fight;
    return ['战报 · ' + T.phase(s),line(esc(T.guide(s)))+note(esc(T.stateText(s)))+
      (b.w >= 0 ? note(realm(s).rule) : '') +
      (b.kind === 'boss' ? note((b.gear?'':'每轮改写使攻击 +8%。')+'断锚每轮一次，出两张牌后免费。断锚三次，敌人五回合内受伤 +25%。') : '') +
      row('潮力 ' + b.energy + ' · 护盾 ' + b.block, '手牌 ' + b.hand.length + ' / ' + T.limit(b)) +
      (b.kind === 'last' ? T.realms.map((r,i) => row(r.mark + ' · ' + (b.stage === 0 ? r.boss : r.friend),r.buff + (b.buffs[i] ? '　生效中' : ''))).join('') : '') +
      head('最新行动') + ([...b.log].reverse().map(e => note(e)).join('') || note('等你打出第一张牌。')) +
      head('抽牌堆 · 不显示顺序') + line(b.draw.map(k => T.cards[k].name).sort().join('　') || '空') +
      head('弃牌堆') + line(b.discard.map(k => T.cards[k].name).join('　') || '空')];
  }

  function help() {
    return ['渡界手记', label(T.motto) +
      head('和同伴走一段') + line('每个地方都有一节故事。追问当地人、清除错位，完成当地的通行条件后，可以随同伴前往下一处。沿途也可直接出战。旅程手记能重读已到达的章节。')+
      head('余潮和时间')+line('追问、寻找线索、辨伪、清除错位各消耗一点余潮。余潮耗尽可等潮。每两时段遇一件小事，每三时段错位升级，别让白潮占满所在地。')+
      head('镜面上的白光') + line('点图中的错位点就能压潮。找不到时，问问当地人。追问能培养羁绊，休息和追问也会让时间流逝。各区的行程键可以查看潮位。') +
      head('打出第一张牌') + line('点牌看效果，再点一次、上划或按「打出」。左上角是费用。首回合抽 5 张，普通回合补 2 张。潮力和护盾在回合刷新，未打出的牌会留下。') +
      line('看清敌人的意图，再决定先攻或防守。换波时刷新潮力、恢复 12% 生命。若满手牌都不能用，直接结束回合会让出一个牌位。') +
      head('每一界都有自己的办法') + line('打开区域页第一个按钮，使用当地的力量。每回合打两张牌后可以免费断锚。断锚三次，首领虚弱五回合。最后按住按钮，等它亮起后松开。亮起前移开或松手都能取消。') +
      head('回潮与残温') + line('倒下后生命回满，留在当前关卡。每次回潮失去一段记忆，主世界潮位 +1%，所在世界各区 +3%。主世界到达 100% 会溢界。') +
      head('键盘与存档') + line('方向键逃生，数字 1 至 6 选牌，再按相同数字出牌。开启单击出牌后，数字键也会直接打出。E 结束回合，Esc 返回。长按也可用键盘确认。进度只在本机保存，换设备请先导出存档。')];
  }
  function storage(s, ctx) {
    return ['存档管理',line(s ? T.summary(s) : '还没有本次旅程的进度。') +
      (ctx.message ? note(esc(ctx.message)) : note('自动保存在当前浏览器。新开旅程或导入前，会备份上一次已保存的进度。')) +
      (ctx.broken ? note('发现读不出的旧记录，已保留原文。') + btn('下载原始记录','#raw') : '') +
      (s ? group([btn('下载存档','#download'),btn('显示存档码','#export')]) : '') +
      head('从别处恢复') + '<label class="file">选取 V9 存档文件<input type="file" id="save-file" accept=".json,.txt,application/json,text/plain"></label>' +
      '<textarea id="save-in" rows="3" maxlength="3000000" spellcheck="false" aria-label="存档码" placeholder="或在此粘贴 JC9. 开头的存档码"></textarea>' +
      group([btn('预览导入','#import'),btn('读取上次备份','#recover')]) + '<p class="inline-error" role="alert"></p>'];
  }
  const dialogs = {
    allSkills:s=>['本回合招式',line(esc(T.guide(s)))+note(esc(T.stateText(s)))+T.battleTools(s)],
    menu, journal, reread, revisit, companions,gearbox,practice,liberate,profile, deck, shop, map, realm: doorway, anchors, history, route, camp, kit, riddle, forge, log, help, storage,
    lost: s => ['残温',note('回潮会借走一段记忆。') + (s.lost.map((text,i) => row('第 ' + (i+1) + ' 次',text)).join('') || line('记忆完好。'))],
    settings: (s,c) => ['设置', '<div class="stack">' +
      btn('音效　' + (c.sound ? '开' : '关'),'#audio') + btn('减少动态效果　' + (c.reduce ? '开' : '关'),'#motion') +
      btn('大号正文　' + (c.large ? '开' : '关'),'#font') + btn('单击出牌　' + (c.quick ? '开' : '关'),'#quick') + '</div>' +
      note('单击出牌时，按住牌面查看详情。长按确认与其它剧情操作保持原样。') +
      note('设置仅影响本机。系统启用减少动态效果时，游戏也会遵循。') +
      label('镜潮 · 七界救世　V' + T.version)],
    skip: s => ['确认跳过',line(s.page === 'training' ? '直接进入初试，将错过训练的镜贝、认知与碎片。' : '略过剩下的对话，直接迎战洛泽。') +
      group([btn('继续阅读','#close'),primary('跳过','skip')])],
    export: (s,c) => ['导出存档码',note('完整复制到其他设备上的「存档管理」。') +
      '<textarea id="save-out" readonly spellcheck="false" aria-label="导出存档码" rows="6">' + esc(T.storage.encode(c.game)) + '</textarea>' +
      group([btn('复制','#copy'),btn('下载文件','#download')])],
    confirm: (s,c) => ['恢复旅程',line(T.summary(c.pending.state)) + note('该记录含 ' + c.pending.record.actions.length +
      ' 步。确认后替换当前进度，保存失败时将维持原状。') +
      group([btn('取消','#back'),primary('确认恢复','#replace')]) + '<p class="inline-error" role="alert"></p>'],
    hold: (s,c) => [c.decision.a==='write'?'落定这一笔':'请确认',line(esc(c.decision.title)) + note(c.decision.a==='write'?'确认后进入结局。手记会记下这一笔。':'确认执行这一步。') +
      group([btn('返回','#close'),primary('确认','#commit')])]
  };
  T.sheet = (id,s,ctx) => {
    const [title,body] = dialogs[id](s,ctx);
    return '<div class="sheet-top">' + (ctx.depth ? tool('back','返回','#back') : '') +
      '<h2 id="sheet-title">' + title + '</h2>' + tool('close','关闭','#close') + '</div>' +
      '<div class="sheet-body">' + body + '</div>';
  };
})(Tide);
