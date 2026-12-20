/* 战场只消费规则层的结果。演出通过逐帧更换动作原画呈现，所有牌和战报也可直接用键盘操作。 */
'use strict';
(function (T) {
  const { art, btn, hold, group, icon, tool, esc, meter, note, face }=T.ui;
  const names={dummy:'试印台',simulation:'回潮模拟',qualify:'镜廊突围',duel:'镜台对弈',last:'七界同潮',road:'行路',boss:'扭曲未来',detour:'渡漏',surge:'白骸潮'};
  const types=['攻','守','术'],beats=['起','承','结'];
  const goals=['锁环','相克','反爆','','连咏','','壁心'];
  const mark=(id,text)=>'<span>'+icon(id)+text+'</span>';
  const masters=[[0,0],[0,1],[1,0],[1,1],[2,0],[3,0],[4,0],[4,1]];
  // 每行对应一种首领造型的待机、蓄势、出击和受击。第五、六界末阶段各有独立变身。
  function master(i,phase=0){
    const [id,row]=i===7&&phase?[5,0]:[4,5].includes(i)&&phase===2?[i-2,1]:masters[i];
    return ['master'+id,row*4,2];
  }
  const families=[
    [/潮|影|错位|空面/,/鼠/,/傀/,/兽|梁/,/官|卫/,/白骸/],
    [/鼠/,/渣兽|渣人/,/傀|阵眼/,/兽/,/环徒|环师|铁环/,/司祭|司事/],
    [/鼠/,/纸傀/,/雾傀|雾卫/,/信使/,/署|冕路/,/冕|面/],
    [/浊灵|药渣/,/泥|石兽/,/猎队|巡籍|柱守/,/柱|漏劫|倒行舟/,/衡天/,/兆涡/],
    [/天兽/,/铜纹/,/刀|纹卫|缉纹/,/纹侍|定纹|诵名/,/夺火/,/无纹/],
    [/押送|金冠|枪手/,/棘兽|棘根/,/鸦/,/银冠|咏|首席/,/匣|双/,/祭|棘兵/],
    [/鼠/,/渣人|卫|看火|傀/,/炉兽/,/双胃/,/初火|熔岩/,/炉主|祭|执火/],
    [/岩虫|壁虫/,/鼠/,/考官|试索|斥候/,/壁内|石髓/,/壁躯|失控/,/卫|守脊|负山|垣士|巡壁/]
  ];
  T.foeFrame=b=>{
    if(b.kind==='boss')return master(b.w,b.stage);
    if(b.kind==='last')return master(7,b.stage);
    if(b.kind==='dummy')return ['master5',4,2];
    if(b.kind==='surge'||T.foe(b).name==='白潮守卫')return ['beasts0',10,3];
    const family=b.w+1,choice=families[family].findIndex(r=>r.test(T.foe(b).name));
    return ['beasts'+family,2*Math.max(0,choice),3];
  };
  function sprite(role,[sheet,base,rows],name,flags=''){
    return '<div class="actor '+role+' '+flags+'" aria-label="'+esc(name)+'" role="img">'+
      '<i class="ground"></i><div class="pose" data-sprite="'+sheet+'" data-base="'+base+'" data-rows="'+rows+'" style="--rows:'+rows+';--sx:'+(base%4*100/3)+'%;--sy:'+(Math.floor(base/4)*100/(rows-1))+'%"></div></div>';
  }
  T.encounter=s=>'<div class="boss-intro">'+sprite('foe',master(s.chapter),T.realm(s).boss,'lord')+'</div>';
  T.cardFace=card=>card.glyph?
    '<span class="hc-art t-'+['attack','skill','power'][card.type]+'"><i class="hc-ring"></i><span class="hc-glyph">'+esc(card.glyph)+'</span></span>':art('cards',card.art);
  const brief={
    zhanmo:'抽 1',dieyin:'抽 2',gongming:'复现 ↑',shengdiao:'攻 +2',jie:'攻 +8%',fanchu:'疗 6',
    quill:'抽 2',time:'潮力 +1',crucible:'换牌',stain:'涤浊',ash:'移除',sight:'破绽',bell:'抽 1'
  };
  T.stateText=s=>{
    const b=s.fight,w=s.world,parts=[];
    if(b.goal)parts.push((b.kind==='last'?(b.stage===0?'勘误':'共鸣'):b.w===2&&b.stage===1?'柱芯':goals[b.w])+' '+b.step+'/'+b.goal);
    if(b.w===0)parts.push(b.rings.map(i=>T.rings[i][0]).join('')||'无环',w.outside?'外挂':'');
    if(b.w===1)parts.push(T.oaths[w.oath]?.[0],T.paths[w.path]+'路 '+w.rank+'阶');
    if(b.w===2)parts.push('澄 '+b.pure,'浊 '+b.murk+'/'+(b.kind==='boss'&&b.stage===1?12:10));
    if(b.w===3)parts.push('纹匣 '+(b.sigils.map(i=>['焰','名','守'][i]).join('')||'空'),b.pressure?'压制 −'+b.pressure:'');
    if(b.w===4)parts.push('下一式「'+beats[b.beats]+'」',w.growth?'棘 '+w.growth:'');
    if(b.w===5)parts.push('炉温 '+b.heat+'/9','题名 '+w.pets.length);
    if(b.w===6)parts.push(b.giant?'巨躯 '+b.giant+' · 壳 '+b.shell:b.tired?'虚脱':'壁化 '+b.gauge+'/10');
    if(b.kind==='boss'&&b.cracks<3&&!(b.w===6&&b.stage===3))parts.push(b.rewrite?'改写 +'+(b.rewrite*8)+'%':b.count<2?'两张后断锚免费':'断锚免费');
    if(b.vulnerable)parts.push('虚弱 '+b.vulnerable+' 回合');
    if(b.kind==='last'&&b.stage===0&&b.correct<7)parts.push('充能 '+b.ink+'/2');
    if(b.locks)parts.push('封牌 '+b.locks);
    if(b.extra)parts.push('下击 +'+b.extra);
    if(b.weak)parts.push('破绽 +30%');
    if(b.gear){
      const g=b.gear;
      parts.push(['改写 '+g.ink+'/12','复现 '+(b.hits%3)+'/3','饥饿 '+g.hunger][s.rig]);
      if(g.str)parts.push('升调 +'+g.str);
      if(g.reflect||g.counter)parts.push('反击');
    }
    return parts.filter(Boolean).join(' · ');
  };
  function handCard(s,i){
    const {card,cost,reason,damage,count,block}=T.cardInfo(s,i);
    const type=(s.fight.w===4?beats[card.beat]+'·':'')+types[card.type];
    const value=damage?mark('fight',damage+(count>1?'×'+count:'')):block?mark('shield',block):'<span>'+esc(brief[card.id]||type)+'</span>';
    const inside='<i class="cost">'+cost+'</i><small>'+type+'</small>'+T.cardFace(card)+
      '<b>'+esc(card.name)+'</b><span class="values">'+value+'</span><span class="desktop-card-info">'+esc(card.extra||({shiren:'试探对手的破绽',kouxiang:'叩击一段',fudiao:'两段连击',siyao:'猛烈一击'}[card.id]||''))+'</span>'+
      (reason&&reason!=='潮力不足'?'<span class="silence">'+esc(reason.includes('锁')?'锁':'禁')+'</span>':'');
    return btn(inside,'#inspect',i,'card type-'+card.type+(card.glyph?' hcard':'')+(reason?' faded':'')+
      (s.fight.w===4&&s.fight.beats===card.beat?' matches':''),false,(i+1)+' '+card.name+' 消耗'+cost+'潮力 '+
      (damage?'伤害 '+damage*count:'')+(block?'护盾 '+block:'')+' '+reason);
  }
  T.inspect=(s,i)=>{
    const {card,reason,cost,damage,count,block}=T.cardInfo(s,i);
    const desc=[damage?'伤害 '+damage+(count>1?'×'+count:''):'',block?'护盾 '+block:'',card.extra,s.fight.w===4?beats[card.beat]+'式':''].filter(Boolean).join(' · ');
    return '<div class="detail"><div><b>'+esc(card.name)+'　'+cost+' 潮力</b><p>'+esc(desc)+'</p></div>'+
      btn(reason||'打出','card',i,'play',!!reason)+'</div>';
  };
  function power(sk){
    return btn(esc(sk.title)+(sk.cost?'<i>'+sk.cost+'</i>':''),sk.id==='forge'?'#forge':'skill',
      sk.id==='forge'?null:[sk.id,sk.value],'power',sk.blocked);
  }
  T.battleTools=s=>'<div class="skill-grid">'+T.skills(s).map(power).join('')+'</div>';
  function powers(s){
    const b=s.fight,skills=T.skills(s);
    if(b.ready)return hold('按住 · '+esc(skills[0].title),'skill',['complete',null]);
    if(!skills.length)return '';
    const render=power;
    if(b.kind!=='last'){
      const full=skills.length>3;
      const small=full?skills.filter(k=>!['break','take','oppose'].includes(k.id)).slice(0,2):skills;
      return '<div class="tricks">'+skills.map(render).join('')+'</div>'+
        '<div class="touch-tricks">'+small.map(render).join('')+(full?btn('全部招式','#allSkills',null,'power'): '')+'</div>';
    }
    const regular=skills.filter(k=>k.id!=='release'),release=skills.filter(k=>k.id==='release');
    let html=b.stage===1?'<div class="tricks">'+regular.map(render).join('')+'</div>':'<div class="seals">'+T.realms.map((r,i)=>{
      const item=regular.find(k=>k.value===i),n=b.stage===2?b.sequence.indexOf(i)+1:null;
      const cue=n&&(n===b.resonance+1);
      const action=b.stage===2?'共鸣':'勘误';
      return btn((n?'<i>'+n+'</i>':'')+T.ui.seal(i)+r.mark,'skill',[b.stage===2?'resonate':'proof',i],
        'power'+(cue?' cue':''),!item||item.blocked,action+' · '+r.anchor+(n?' 第'+n+'位':''));
    }).join('')+'</div>';
    if(b.stage===1&&!regular.length)html='';
    return html?'<div class="anchor-powers">'+html+'</div>':'';
  }
  function scene(s){
    const b=s.fight;
    if(b.kind==='last')return art('finale',b.stage);
    if(b.w>=0)return art(T.realm(s).id,b.kind==='boss'?4:s.place);
    return art('serca',{dummy:3,simulation:2,duel:4,qualify:1}[b.kind]);
  }
  function falseSeal(b){
    const last=b.kind==='last';
    if(!last&&b.kind!=='boss')return '';
    const lit=b.ready||b.w===6&&b.stage===3;
    return '<div class="false-seal" aria-label="已断 '+(last?b.released.length:lit?3:b.cracks)+' 枚伪锚">'+
      (last?'七锚 '+(7-b.released.length)+'/7':'伪锚 '+(lit?0:3-b.cracks)+'/3')+Array.from({length:last?7:3},(_,i)=>'<i class="'+
      ((last?b.released.includes(i):i<b.cracks||lit)?'broken':'')+'"></i>').join('')+'</div>';
  }
  T.attackName=b=>b.kind==='last'?['倒影回击','墨线删改','界笔沉落'][b.stage]: b.kind==='boss'?
    ['坠环','钟鸣','倒悬','落印','蚀火','炉爆','壁压'][b.w]: ['震击','横扫','重击'][(b.age-1)%3];
  T.duel=s=>{
    const b=s.fight,e=T.foe(b),intent=T.intent(s),shield=b.block+b.shell;
    const status=T.stateText(s),lord=b.kind==='last'||b.kind==='boss';
    const reading=b.kind==='last'?'潮位 '+s.tidal+'%':b.kind==='boss'?T.realm(s).name:b.kind==='road'?T.area(s).name:names[b.kind];
    const threatening=intent>=shield+s.hp,odd=e.name.startsWith('错位·');
    const foePanel='<div class="opponent'+(b.kind==='last'?' final-foe':'')+'"><div class="enemy"><div class="foe-name"><h1>'+esc(e.name)+'</h1>'+falseSeal(b)+'</div>'+
      '<div class="health"><span class="foe-hp">'+b.enemyHp+' / '+e.hp+'</span>'+meter(b.enemyHp,e.hp,'foe')+
      (b.armor?mark('shield','<span class="foe-armor">'+b.armor+'</span>'):'')+'</div></div>'+
      '<div class="intent'+(threatening?' danger':'')+'">'+
      (intent?mark('fight',T.attackName(b)+' '+(intent===999?'必杀':intent)):mark('star','停手'))+
      '<small>'+(threatening?'致命':intent>shield?'预计受伤 '+(intent-shield):intent?'已抵挡':'无伤害')+'</small></div></div>';
    const output=s.world?'潮位 '+T.zone(s).tide+'%':'';
    const header='<header class="duel-head">'+
      btn(face(0)+'<span><b>归</b>'+mark('heart','<em class="gui-hp">'+s.hp+'</em> / '+s.maxHp)+'</span>','#profile',null,'identity',false,'角色与牌组')+
      '<div class="phase-name"><small>'+esc(reading+(output&&s.world?' · '+output:''))+'</small><b>'+esc(T.phase(s))+'</b></div>'+
      (s.practice?btn('退出试招','#title',null,'quit'):tool('menu','旅程菜单','#menu'))+'</header>';
    const support=b.kind==='boss'&&b.w===6&&b.stage===3;
    const end=btn(support?'掩护砺':'结束回合','end',null,(support?'finish support':'finish')+(b.hand.some((_,i)=>!T.cardInfo(s,i).reason)?'':' suggest'),b.kind==='simulation'&&s.training===2&&!b.total);
    const energy='<div class="energy">'+icon('star')+'潮力 <b>'+b.energy+'</b></div>';
    const powersHtml=powers(s);
    const commands=b.ready?'<div class="resolve">'+note(esc(T.guide(s)))+powersHtml+'</div>':
      (powersHtml?'<div class="powers">'+powersHtml+'</div>':'')+
      '<div class="play-area"><div class="peek"><span>点牌查看 · 再点或上划出牌</span></div>'+
      '<div class="hand" style="--size:'+Math.max(1,b.hand.length)+'">'+
      (b.hand.map((id,i)=>handCard(s,i)).join('')||note('手牌已用完。结束回合可重新抽牌。'))+'</div>'+
      '<div class="controls">'+energy+'<div class="piles">'+mark('shield','护盾 <span class="gui-shield">'+shield+'</span>')+'<small>抽 '+b.draw.length+' · 弃 '+b.discard.length+'</small></div>'+end+'</div></div>';
    const turn='第 '+b.round+' 回合'+(b.kind==='qualify'||b.kind==='boss'&&b.w===6?' / 12':'');
    const ally=b.hero>=0?face(b.hero+1):'';
    const practice=b.kind==='last'&&b.stage>0&&T.skills(s).some(k=>k.id==='release')?btn('解放','#liberate',null,'liberate'):s.practice?btn('换对手','#practice',null,'link'):'';
    const slim=(status.split(' · ').slice(0,2).join(' · ')||'战况').replace('两张后断锚免费','两牌免耗').replace('下一式','下式');
    const prompt=b.kind==='last'&&b.stage===0&&b.correct<7?'请点「'+T.realms[b.correct].mark+'」勘误。':'';
    const background=scene(s);
    const magic=lord?' nature-'+(b.kind==='last'?7:b.w):'';
    return '<section class="screen combat'+(s.practice?' practicing':'')+(b.ready?' ready':'')+'">'+header+
      '<div class="arena"><section class="field'+magic+'">'+foePanel+
      '<div class="stage"><div class="camera"><div class="scenery'+(b.kind==='boss'&&b.w===2&&b.stage===1?' inverted':'')+'">'+background+'</div>'+
      '<div class="floor"></div><div class="aura" aria-hidden="true"></div>'+
      sprite('gui',['gui',0,2],'归',b.giant?'giant':'')+
      sprite('foe',T.foeFrame(b),e.name,(lord?'lord ':'')+(odd?'anomaly ':'')+(b.ready||b.vulnerable?'broken':''))+
      (b.ready?'<div class="loosened">'+T.ui.treasure(b.w)+'</div>':'')+'<canvas class="effects" aria-hidden="true"></canvas></div><div class="announce" aria-hidden="true"></div>'+
      '<div class="score" role="status"></div></div></section>'+
      '<section class="table"><div class="desk"><div class="turn-line"><strong>'+turn+'</strong>'+
      btn(esc(slim),'#log',null,'compact-mechanism',false,'战报 · '+slim)+practice+
      tool('sound','切换声音','#audio')+btn('战报 '+icon('book'),'#log',null,'link full-log')+'</div>'+
      '<div class="guidance">'+ally+'<div><p>'+esc(prompt+T.guide(s))+'</p>'+
      (status?'<b>'+esc(status)+'</b>':'')+'</div></div>'+commands+'</div></section></div></section>';
  };
  // 试招只借用规则。入口不持有存储对象，也不写入主线记录。
  T.practice=(i=0,rig=1)=>{
    T.need(Number.isInteger(i)&&i>=0&&i<8&&Number.isInteger(rig)&&rig>=0&&rig<3);
    let s=T.start({seed:31021+i*67,rig,level:1});
    s.page='chart';s.chapter=i;s.anchors=T.realms.slice(0,i).map(r=>r.id);
    s.maxHp=s.hp=130+i*8;s.power=2+i*2;s.module=1;s.talent=2;s.insight=7+i;
    if(i<7){
      s=T.step(s,'enter');
      for(const choice of [0,0,0,rig])s=T.step(s,'choose',choice);
      s.page='warning';s.place=4;
      const w=s.world;
      if(i===0)w.rings=[0,1,2];
      if(i===1)w.oath=2;
      if(i===3)w.names=12;
      if(i===4)w.growth=5;
      if(i===5)w.pets=[0,1,2];
      T.begin(s,'boss');
    }else T.begin(s,'last');
    s.practice=true;s.notice='';
    return s;
  };
})(Tide);
