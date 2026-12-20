/* 视图都是纯函数。所有导入内容要先通过规则重演，写入 DOM 的外部文本仍需转义。 */
'use strict';
(function (T) {
  const { realm, zone, area } = T;
  const esc = v => String(v).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  const icons = {
    arrow: 'M3 12H21M14 5L21 12 14 19',
    back: 'M21 12H3M10 5L3 12 10 19',
    book: 'M12 6Q6 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q18 3 12 6V20',
    menu: 'M3 6H21M3 12H21M3 18H21',
    close: 'M5 5L19 19M19 5L5 19',
    star: 'M12 1L14 9 22 12 14 14 12 23 10 14 2 12 10 9Z M5 5L7 7M17 17L19 19M17 7L19 5M5 19L7 17',
    compass: 'M12 2a10 10 0 1 0 .01 0 M16 7L14 14 8 17 10 10Z M12 2v2M12 20v2M2 12h2M20 12h2',
    coin: 'M12 3a9 9 0 1 0 .01 0 M12 8L16 12 12 16 8 12Z',
    shard: 'M15 2L4 12 8 22 19 12Z M15 2L8 22',
    eye: 'M1 12Q12 -2 23 12Q12 26 1 12Z M12 8a4 4 0 1 0 .01 0',
    sound: 'M3 9H7L13 4V20L7 15H3Z M16 9Q19 12 16 15M19 5Q25 12 19 19',
    mute: 'M3 9H7L13 4V20L7 15H3Z M17 9L22 15M22 9L17 15',
    save: 'M3 13V20H21V13M12 3V15M7 10L12 15 17 10',
    menu2: 'M3 7H8M12 7H21M3 17H12M16 17H21 M10 5A2 2 0 1 0 10.01 5M14 15A2 2 0 1 0 14.01 15',
    heart: 'M12 21L3 12C-2 4 7 0 12 7C17 0 26 4 21 12Z',
    shield: 'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6Z',
    fight: 'M3 3L8 4 19 16 16 19 4 8Z M14 21L21 14 M18 18L22 22 M15 8L20 3 21 7 18 10M3 21L9 15M3 14L10 21'
  };
  const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24" class="ico"><path d="' + icons[id] + '"/></svg>';
  const btn = (title, a, v = null, cls = '', disabled = false, label = '') =>
    '<button type="button" class="btn ' + cls + '" data-a="' + a + '" data-v="' + esc(JSON.stringify(v)) + '"' +
    (disabled ? ' disabled' : '') + (label ? ' aria-label="' + esc(label) + '"' : '') + '>' + title + '</button>';
  const tool = (ic, label, a, v = null) => btn(icon(ic), a, v, 'icon-btn', false, label);
  const primary = (t, a = 'next', v = null, disabled = false) => btn('<span>' + t + '</span>' + icon('arrow'), a, v, 'primary', disabled);
  const hold = (t,a,v=null)=>btn('<svg class="hold-ring" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" pathLength="1"/><circle cx="16" cy="16" r="13" pathLength="1"/></svg><span>'+t+'</span>',a,v,'primary hold');
  const group = items => '<div class="group">' + items.join('') + '</div>';
  const note = text => '<p class="hint">' + text + '</p>';
  const head = text => '<h3>' + text + '</h3>';
  const line = text => '<p class="prose">' + text + '</p>';
  const label = text => '<div class="overline">' + text + '</div>';
  const row = (key, val) => '<div class="row"><span>' + key + '</span><strong>' + val + '</strong></div>';
  const meter = (n, total = 100, cls = '') => '<div class="meter ' + cls + '"><i style="width:' + T.bound(100 * n / total, 0, 100) + '%"></i></div>';
  function art(name, frame, alt = '', cls = '') {
    if(name!=='cards')return '<div class="art landscape '+cls+'" data-scene="'+name+frame+'" '+
      (alt?'role="img" aria-label="'+esc(alt)+'"':'aria-hidden="true"')+'><i></i></div>';
    const cols=4;
    const rows=4;
    const x = frame % cols, y = Math.floor(frame / cols);
    return '<div class="art ' + cls + (cols === rows ? ' square' : '') + '" data-art="' + name + '" ' +
      (alt ? 'role="img" aria-label="' + esc(alt) + '"' : 'aria-hidden="true"') + '><i style="background-size:' +
      (cols * 100) + '% ' + (rows * 100) + '%;background-position:' +
      (x * 100 / (cols - 1)) + '% ' + (y * 100 / (rows - 1)) + '%"></i></div>';
  }
  function portrait(name,expression=0){
    if(!name)return '';
    const key=String(name).split('·').at(-1).trim();
    const id=T.avatars.indexOf(key==='镜里的你'?'归':key);
    if(id<0)return '<i aria-hidden="true" class="face cameo">'+icon('star')+'</i>';
    const e=T.bound(Number(expression)||0,0,7);
    return '<span class="face" data-portrait="'+Math.floor(id/4)+'" aria-hidden="true"><i style="background-position:'+
      (100*e/7)+'% '+(100*(id%4)/3)+'%"></i></span>';
  }
  const face=i=>portrait(['归','砚','灯','粟','霜','钉','纸','砺','薇拉'][i]);
  const dialogue = (speaker, text, portrait) => !text ? '' :
    '<div class="speech">' + (portrait == null ? '' : typeof portrait==='number'?face(portrait):T.ui.portrait(portrait)) + '<div><b>' + esc(speaker) + '</b><p>' + esc(text) + '</p></div></div>';
  const pick = (t, sub, a, v, on, img = '') => btn(img + '<span><b>' + t + '</b><small>' + sub + '</small></span>', a, v, 'pick' + (on ? ' on' : ''));
  const number = i => '一二三四五六七'[i];
  const badges=[
    '<circle cx="16" cy="16" r="13"/><path d="M24 16a8 8 0 1 1-3-6"/>',
    '<path d="M4 4h20v19H4z M8 9h12M10 13h8M8 17h12M12 26v2h16V11h-1M13 17v3m4-3v3"/>',
    '<path d="M16 2C13 8 6 13 6 19a10 10 0 0 0 20 0c0-6-7-11-10-17ZM7 17q4-3 9 0t9 0m-14 5 2 2"/>',
    '<circle cx="16" cy="16" r="13"/><circle cx="16" cy="16" r="2" fill="currentColor"/>'+
       Array.from({length:8},(_,j)=>'<path transform="rotate('+j*45+' 16 16)" d="M16 4v4"/>').join(''),
    '<path d="m3 8 7 6 6-10 6 10 7-6-3 16H6L3 8Zm4 12h18M7 27h18"/>',
    '<path d="M16 29C7 29 1 22 5 10q2 6 7 7C8 10 16 8 15 2q11 5 7 16 4-2 5-7c4 11-3 18-11 18ZM13 24l3-6 3 6-3 3Z"/>',
    '<path d="M3 25V16a13 13 0 0 1 26 0v9M8 25V16a8 8 0 0 1 16 0v9M13 25V16a3 3 0 0 1 6 0v9M3 27h26"/>'
  ];
  function seal(i){
    return '<svg class="world-seal" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+badges[i]+'</svg>';
  }
  function treasure(i){
    return '<i class="treasure" role="img" aria-label="'+esc(T.realms[i]?.anchor||'旧界镜')+'" style="background-position:'+(i%4*100/3)+'% '+(i<4?0:100)+'%"></i>';
  }
  const fadeLevel=n=>n>75?3:n>50?2:n>25?1:0;
  const top = s => '<header class="top">' +
    btn(face(0) + '<span><b>' + (s.module === null || s.page === 'award' ? '拾镜学徒' : '第七席 · 归') + '</b><small>' + icon('heart') + s.hp + ' / ' + s.maxHp + '</small></span>', '#profile', null, 'identity', false, '角色与牌组') +
    '<div class="wealth"><span>' + icon('eye') + s.insight + '</span><span>' + icon('coin') + s.coins + '</span><span>' + icon('shard') + s.shards + '</span></div>' +
    (s.scene >= 7 || s.page !== 'intro' ? tool('compass','七界星图','#map') : '') + tool('menu','旅程菜单','#menu') + '</header>';
  function page(s, picture, eyebrow, title, body, actions, cls = '') {
    return '<section class="screen ' + cls + '">' + (s ? top(s) : '') +
      '<div class="spread"><div class="picture">' + picture + '</div><section class="reader">' +
      '<div class="scroll"><div class="chapter">' + label(eyebrow) + '<h1>' + title + '</h1>' + body + '</div></div>' +
      (actions ? '<footer>' + actions + '</footer>' : '') + '</section></div></section>';
  }

  function title(s, sound) {
    const line1 = s ? T.summary(s) : '你救回来的每一个世界，都会回来救你。';
    return '<section class="title-screen"><div class="sky"></div><div class="dust"></div>' +
      '<div class="title-tools">' + tool(sound ? 'sound' : 'mute',sound ? '关闭声音' : '开启声音','#audio') + tool('menu2','设置','#settings') + '</div>' +
      '<div class="brand"><div class="wordmark" role="img" aria-label="镜潮"></div><h1>七界救世</h1>' +
      '<small>MIRROR TIDE</small></div><div class="opening"><p>' + line1 + '</p>' +
      btn('<i></i>' + (s ? '继续渡界' : '开启旅程') + '<i></i>', s ? '#continue' : '#create', null, 'enter') +
      '<nav>' + (s ? btn(icon('star') + '新旅程', '#create', null, 'link') : '') +
      btn(icon('fight') + '试招', '#practice', null, 'link') + btn(icon('book') + '玩法', '#help', null, 'link') + btn(icon('save') + '存档管理', '#storage', null, 'link') +
      '</nav></div><small class="version">V' + T.version + '</small></section>';
  }
  T.summary = s => {
    if (s.end) return T.endings[s.end][0] + ' · 第 ' + s.cycle + ' 周目';
    const part = s.module === null ? '前篇 · 观星城' : s.chapter === 7 ? '终章 · 七界同潮' :
      (s.page === 'home' || s.page === 'chart' ? '瑟尔卡 · 司界台' : realm(s).name + ' · ' + area(s).name);
    return part + '　' + (s.fight ? '战斗第 ' + s.fight.round + ' 回合' : '界锚 ' + s.anchors.length + ' / 7');
  };
  function create(setup, hasSave) {
    const {level,cycle}=setup,m=T.modes[level];
    return page(null,art('serca',0),'瑟尔卡历 1042 · 三月十七日','归，去开铺了',
      '<div class="bio">'+portrait('归',1)+'<div><b>归 · 十七岁</b>'+note('下环拾镜学徒。随身一块旧镜，腕上一只还没有刻痕的铜环。')+'</div></div>'+
      head('选择旅程难度')+group(T.modes.map((d,i)=>btn(d[0],'#level',i,i===level?'on':'')))+
      '<div class="mode-detail">'+line(m[3])+note('敌方生命 ×'+m[1]+'　攻击 ×'+m[2]+'　初始碎片 '+T.heirlooms.difficulties[level].startFrag)+'</div>'+
      note('先用「空白稿」在试印台练手。入界后，每一界都能重新选择行当、天赋、命签与牌组。')+
      (cycle>1?note('第 '+cycle+' 周目 · 潮位自 70% 开始，保留手记、契约和上一段旅程的天赋。'):'')+
      (setup.inherit?.legacy?note('旧世界线已归档，纪念记录可在「旅程手记」查看。'):'')+
      (hasSave?note('启程将替换当前进度，原进度会先备份到本机。'):''),
      group([btn('返回','#title'),primary(hasSave?'确认启程':'踏入镜廊','#begin')]),'create');
  }
  function origin(s) {
    const w=s.world, o=T.origins[s.chapter], r=realm(s), n=w.draft.length, d=['出身','天赋','命签','装配'];
    const attrs=Object.entries(o.attrs).map(([k,v])=>T.attrLabels[k]+' +'+v).join('　');
    const h=T.heirlooms;
    const chosen=[o.trades[w.draft[0]]?.[0],h.skills[w.talents[w.draft[1]]]?.name,h.fates[w.fates[w.draft[2]]]?.name];
    const title=[o.name,'带一门本领','从两张签里挑一张','这一次，用什么出手'][n];
    const desc=[attrs+'。'+o.perk,'天赋只随你走完这一界。','命签在入界时生效，可与天赋叠加。','二十张底牌。每界重新装配，模组、护符和界门牌照常随行。'][n];
    const options=[
      ()=>o.trades.map(([t,sub],i)=>pick(t+' · '+T.craftRewards[i],sub,'choose',i,false)),
      ()=>w.talents.map((k,i)=>pick(h.skills[k].name+(s.profile.keptTalent===k?' · 前尘':''),T.skillText(k),'choose',i,false)),
      ()=>w.fates.map((k,i)=>pick(h.fates[k].name,T.fateText(k),'choose',i,false)),
      ()=>T.decks.map((rig,i)=>'<div class="rig-choice">'+pick(rig.name,rig.trait,'choose',i,false,'<i class="stamp rig-'+i+'">'+['稿','谱','齿'][i]+'</i>')+btn('看牌','#deck',i,'peek')+'</div>')
    ][n]();
    const rail='<div class="crossing-rail">'+d.map((t,i)=>'<span class="'+(i===n?'here':i<n?'done':'')+'">'+esc(chosen[i]||t)+'</span>').join('')+'</div>';
    return page(s,art(r.id,0,r.name),'第'+number(s.chapter)+'界 · '+r.name+'　'+(n+1)+' / 4',title,
      rail+note(desc)+'<div class="picks">'+options.join('')+'</div>',
      n?btn(icon('back')+'上一步','undo',null,'link'):note('你依然是归。选一个行当，看看他们的日子。'),'origin');
  }
  function folio(s){
    const book=T.books[s.chapter], story=T.pageOf(s), n=s.leaf, p=story.pages[n];
    const dots='<span class="read-meter">'+story.pages.map((_,i)=>'<i class="'+(i===n?'here':i<n?'done':'')+'"></i>').join('')+'</span>';
    const heading='<div class="speaker">'+portrait(p.who,p.expression)+'<div><b>'+esc(p.who==='归'?'归的手记':'记 · '+p.who)+'</b><small>'+esc(area(s).name)+'</small></div>'+dots+'</div>';
    const txt=esc(p.text).split('\n').map(t=>'<p>'+t+'</p>').join('');
    return page(s,art(realm(s).id,s.place,area(s).name),
      '卷'+number(s.chapter)+'　'+esc(book.title)+'　·　'+(s.place+1)+'/5',esc(story.heading),
      heading+'<article class="narrative">'+txt+'</article>',
      group([n?btn(icon('back'),'previous',null,'icon-btn',false,'上一页'):tool('book','旅程手记','#journal'),
        primary(n===story.pages.length-1?'走进'+esc(area(s).name):'下一页　'+(n+1)+' / '+story.pages.length,'read'),
        n<story.pages.length-1?btn('跳读','toArea',null,'link','' , '跳至本区探索'):'']),'folio');
  }
  const homeArt = n => art('serca', n);
  function preface(s) {
    return '<section class="screen preface"><div class="dust"></div><div class="preface-tools">' + tool('menu','旅程菜单','#menu') + '</div>' +
      '<div class="preface-body"><div>' + icon('star') + '<h1>界海尽头，万物皆有倒影。</h1>' +
      '<p>十八年前，薇拉看见七十年后的那一天。<br>海上最后一座城，也将沉入白潮。</p>' +
      '<p>' + T.motto + '</p></div>' + btn('走进镜廊　' + icon('arrow'),'next',null,'link') + '</div></section>';
  }
  function intro(s) {
    const [frame, time, name, prose, who, words, action] = T.opening[s.scene];
    let body = line(prose) + dialogue(who, words, s.scene === 6 ? 8 : s.scene === 1 ? 0 : s.scene===0?'师傅':null);
    let controls = primary(action);
    if (s.scene === 1) {
      const target = [0,2,1][s.fled];
      body += note('追上倒影 · ' + s.fled + ' / 3　依次点亮方向，也可以用方向键。');
      controls = group(['← 左', '↑ 前', '右 →'].map((v,i) => btn(v, 'flee', i, i === target ? 'on signal' : '')));
    }
    if (s.scene === 2) controls = hold('按住片刻 · 松手回潮', 'next');
    if (s.scene === 3) body += note('主世界潮位 +1% · 手背上的印记 ' + s.loops);
    if (s.scene === 7) body += meter(s.insight, 20) + note('认知越高，越容易看穿错位点和扭曲体的破绽。');
    const glint = s.scene === 3 ? '<div class="crack"><button class="rift btn" data-a="next" data-v="null" aria-label="用镜子照向裂缝"><i></i><b>照镜</b></button></div>' : '';
    return page(s, homeArt(frame) + glint, time, name, body, controls, 'intro scene-' + s.scene);
  }
  function training(s) {
    const n = Math.min(s.training, 2);
    const practice = [
      ['试印台', '师傅用两枚铜钉拼好木傀。你手里的旧镜铺开，变成二十张牌。', '每回合有 3 点潮力。首回合摸 5 张，往后每回合摸 2 张。手里最多留 6 张，结束回合前别忘了防守。'],
      ['镜廊旧址', '你回到熟悉的铺子。三处白边沿着旧物浮动。让镜子照回原来的方向，给裂缝垫上布，敲碎多出来的那道影子。', '逐处清理错位。认知 +1，错位碎片 +1，主世界潮位 −1%。'],
      ['回潮模拟', '试印官关上了训练镜的门。门里面仍是三号镜廊。你看见有个人站在你倒下的地方，冲你招手。', '潮影的第一击无法抵挡。倒下后会回到锚点，失去一份残温。再战时，它已不再无敌。']
    ][n];
    const choices = ['照镜','垫布','敲碎'];
    const body = line(practice[1]) + dialogue('试印官', practice[2]) +
      (n === 1 ? group(choices.map((t,i) => btn(s.cleaned.includes(i) ? '已清除' : t, 'clean', i, '', s.cleaned.includes(i)))) : '') +
      (n === 0 ? btn('老兵模式 · 跳过训练', '#skip', null, 'link') : '');
    return page(s, homeArt(n === 0 ? 3 : n === 1 ? 1 : 2), '训练 · ' + (n + 1) + ' / 3', practice[0], body,
      n === 1 ? note('已清除 ' + s.cleaned.length + ' / 3') : primary(n === 0 ? '迎战两波木傀' : '进入训练镜', 'fight'));
  }

  function puzzle(s) {
    let title, body, controls;
    if (!s.puzzle) {
      title = '调镜';
      body = line('转动镜片，让反光落在右下方的金色镜心。') +
        '<div class="dial" style="--turn:' + (s.angle * 45) + 'deg"><i></i><b></b></div>' +
        group([btn('向左转', 'rotate', -1), btn('向右转', 'rotate', 1)]);
      controls = primary('让光落下', 'solve');
    } else if (s.puzzle === 1) {
      title = '辨伪';
      body = line('镜讯里的预言被人改了两处。点出被改写的字。') +
        group(['渡','六','取','七','夺','位'].map((t,i) => btn(t, 'word', i, s.errors.includes(i) ? 'on word' : 'word'))) +
        note('镜中公告　渡六界，取七锚，夺其位。') + note('已标记 ' + s.errors.length + ' / 2');
      controls = primary('校对预言', 'solve', null, s.errors.length !== 2);
    } else {
      title = '镜背的字';
      body = line(s.tried ? '碎片在空中拼回原样。这一回，你在镜子碎掉之前就说出了那个字。' : '试印官说，答案藏在镜背。你看过镜的两面，都是空白。只有碎裂那一瞬间，字才会显露。') +
        dialogue('试印官', s.tried ? '记住了？那就过关。' : '若能借来一瞬，你要怎么用？');
      controls = primary(s.tried ? '写下「归」' : '击碎镜子，回潮再解', 'mirror');
    }
    return page(s, homeArt(2), '七月六日 · 复试解镜 ' + (s.puzzle + 1) + ' / 3', title, body, controls);
  }
  function award(s) {
    return page(s, homeArt(5), '七月十日 · 授印礼', '第七席，归。',
      dialogue('台长 · 岑重明', '别死。','岑重明') + dialogue('你', '死了也会回来。', 0) +
      dialogue('岑重明', '那就别回来太多次。','岑重明') +
      head('选取初始模组') + T.modules.map(([t,d],i) => pick(t,d,'module',i,s.module === i)).join('') +
      head('选取天赋') + s.talentList.map(i => pick(...T.talents[i], 'talent', i, s.talent === i)).join('') +
      btn(s.rerolled ? '已重摇' : '重新抽取一次', 'reroll', null, 'link', s.rerolled),
      primary('别上席徽', 'accept', null, s.talent === null || s.module === null), 'award');
  }
  function tide(s) {
    return '<div class="tide">' + row('瑟尔卡 · 终末潮位', s.tidal + '%　' + T.tideName(s.tidal)) + meter(s.tidal,100,'white') + '</div>';
  }
  function chart(s, mini = false) {
    const count = s.anchors.length;
    return '<div class="star-map' + (mini ? ' mini' : '') + '"><div class="orbit"><i></i><i></i><i></i>' +
      '<div class="mirror"><span>界锚</span><strong>' + count + '<small> / 7</small></strong></div>' +
      T.realms.map((r,i) => {
        const angle = i * 2 * Math.PI / 7;
        const lit = i < count, open = s.module !== null && count === i;
        return '<div class="node" style="--realm:' + r.color + ';left:' + (50 + Math.sin(angle) * 46) +
          '%;top:' + (50 - Math.cos(angle) * 46) + '%">' + btn('<b>' + (lit?treasure(i):seal(i)) + '</b><span>' + esc(r.name) +
          '</span>', '#realm', i, 'node-link' + (lit ? ' lit' : open ? ' active' : ''), false, r.name + (lit ? ' 已归位' : open ? ' 当前界门' : ' 未开启')) + '</div>';
      }).join('') + '</div></div>';
  }
  function districts(s) {
    return '<div class="districts">' + T.districts.map(([name,unlocked,text]) => {
      const active = s.anchors.length >= unlocked;
      return '<span class="' + (active ? 'restored' : '') + '" title="' + (active ? text : '仍在白化') + '">' +
        '<i></i>' + name + '</span>';
    }).join('') + '</div>';
  }
  function atlas(s) {
    const r = realm(s);
    return page(s, chart(s), '观星城 · 司界台', r ? '七界星图' : '七界归位图',
      tide(s) + districts(s) + note('救一界，潮退一分。七锚归位，瑟尔卡得救。') +
      (r ? head('第' + number(s.chapter) + '界 · ' + r.name) + line(r.threat) + row('取回界锚', r.anchor) + row('守着伪锚的人',r.boss)
      : line('七枚界锚在界镜中连成一幅图。第七道金线落下的时候，星图深处，响起了一声纸裂。')) +
      group([btn('灾年录', '#history'), btn('界锚图鉴', '#anchors'),btn('旅程手记','#journal')]),
      (!s.supply ? btn('补给 · 60 镜贝　生命上限 +15，碎片 +3', 'supply', null, '', s.coins < 60) :
        s.anchors.length ? group([btn('界门换牌','#shop'),btn('七界串门','#map')]) : '') +
      primary(r ? '渡入' + r.name : '终章 · 七界同潮', 'enter'), 'map-page');
  }
  function school(s) {
    if (s.page === 'exam') return page(s, homeArt(1), '七月二日 · 初试　4,300 → 120', '镜廊突围',
      line('一声锣响，十人一组重返镜廊。出口共有四层，每层两波敌人，最后还站着一只不该出现在这里的影傀。') +
      row('突围时限','十二回合') + row('每波交替','恢复 12% 生命并补充潮力') +
      btn(s.bonus ? '错位已除 · 试分 +5' : '照亮墙角的错位点', 'bonus', null, 'link',s.bonus), primary('开始初试', 'fight'));
    const n = s.heats.length;
    return page(s, homeArt(4), '七月九日 · 终试　12 → 1', '镜台对弈',
      line('前面只有一张空椅。三局两胜，赢下它，成为第七席。试印官每过一回合就会加重攻势。') +
      [0,1,2].map(i => row('第' + number(i) + '局 · ' + ['逐浪','磐石','乱影'][i],
        i < n ? (s.heats[i].won ? '胜' : '负') + ' · ' + s.heats[i].round + ' 回合' : ['普通攻势','开场护盾','错位封牌'][i])).join(''), primary('迎战试印官', 'fight'));
  }
  function region(s) {
    const r = realm(s), z = zone(s), a = area(s), w = s.world;
    const steps = '<div class="steps">' + r.areas.map((place,i) => '<i class="' + (i < s.place ? 'done' : i === s.place ? 'now' : '') + '"></i>').join('') + '</div>';
    let picture = art(r.id, s.place, a.name,'fade-level-'+fadeLevel(z.tide));
    const visible = !z.clear && z.tide < 100 && (z.asked || T.known(s) >= z.rank);
    const pos = [[35, 55], [65, 48], [52, 40], [29, 43], [68, 53]][s.place];
    picture += '<div class="whiteout fade-level-'+fadeLevel(z.tide)+'" style="height:' + z.tide + '%">'+(z.tide>50?'<i></i>':'')+'</div>';
    if (visible && s.insight>=12) picture+='<svg class="course" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M5 96 Q15 75 '+pos.join(' ')+'"/></svg>';
    if (visible) picture += '<div class="crack" style="left:' + pos[0] + '%;top:' + pos[1] + '%">' +
      btn('<i></i><b>' + (s.insight >= 8 ? z.rank + ' 级' : '错位点') + '</b>', 'rift', null, 'rift', z.left===0, '清除错位点') + '</div>';
    picture += steps;
    const brow = '第' + number(s.chapter) + '界 · ' + r.name + '　' + (s.place + 1) + ' / 5';
    if (z.tide === 100) return page(s,picture,brow,'此地已沉白',line('最后一个人也褪成了白纸。界镜还记得你来时的样子。'),primary('回到本章开头','restartChapter'));
    const why = T.canFight(s);
    const goal = z.fought ? '直面' + r.boss : a.goal;
    const moves = [btn(r.kit,'#kit'), btn('界站','#camp'), btn('行程','#route')];
    const puzzleHere = s.place === (s.chapter === 2 ? 3 : 1);
    if (puzzleHere && !z.puzzled) moves.push(btn('辨伪','#riddle'));
    const hint = z.tide >= 75 ? '潮水封住界站，压潮后方能休息。' : z.clear ? '错位已除' :
      (s.insight >= 8 ? (3 - z.time % 3) + ' 时段后扩散' : '白潮在靠近');
    const clue = T.secrets[s.chapter], seen = s.clues[s.chapter];
    const follow = !z.asked ? '' : (z.clue ? dialogue(r.friend,clue[1],s.chapter + 1) : '') +
      (z.clue === 2 ? dialogue('被改写的真相',clue[2]) : seen < 2 && s.insight >= (seen ? 12 : 8) ?
        btn(seen ? '识破 · 被改写的真相' : '再问 · ' + clue[0],'listen',null,'ask') : '');
    const exhausted=z.left===0;
    const event=w.event && w.event[1]===s.place ? '<details class="daynote"><summary>第 '+w.event[2]+' 时段 · '+esc(w.event[4])+'</summary>'+line(esc(T.eventLine(w.event)))+'</details>':'';
    const info=s.profile?'<div class="dual">'+
      '<div>余潮 <b>'+z.left+' / '+z.cap+'</b>'+meter(z.left,z.cap,'pool')+'</div>'+
      '<div>终末潮位 <b>'+T.tideName(s.tidal)+' '+s.tidal+'%</b>'+meter(s.tidal,100,'white')+'</div></div>':'';
    const body = info+'<div class="zone">' + row((s.chapter === 3 ? '定纹' : '区域潮位') + ' ' + z.tide + '%'+(s.profile?' · '+T.tideName(z.tide):''), hint) + meter(z.tide) + '</div>' +
      (z.surge&&w.pass&&s.chapter===1?btn('出示录事通行印','papers'):'')+
      event+line(esc(a.prose)) + dialogue(a.speaker,a.line,a.speaker) +
      (z.asked ? dialogue(a.question, a.answer) : s.profile ? note('追问 · '+esc(a.question)+'　消耗 1 余潮') : btn('追问 · ' + esc(a.question), 'ask', null, 'ask')) +
      follow + (why ? note(why) : '') + (s.chapter === 1 && w.oath != null ? note('已立誓 · ' + T.oaths[w.oath][0]) : '');
    const walk=s.profile && z.asked && z.clear && !z.fought && !why;
    const detour = why ? primary(s.chapter === 2 ? '辨认漏路' : '打开' + esc(r.kit), s.chapter === 2 ? '#riddle' : '#kit') : primary(esc(goal), 'fight');
    const withBattle=step=>group([step,...(!why?[btn(icon('fight')+'出战','fight')]:
      z.surge?[btn(icon('fight')+'迎击','surge')]:[])]);
    let main;
    if (s.profile && !z.fought && exhausted && (!z.asked || !z.clear || why)) {
      main=z.surge?primary('迎击白骸潮','surge'):primary('等潮 · 补满余潮','regroup');
    } else if (s.profile && !z.fought && !z.asked) {
      main=withBattle(primary('追问 · '+esc(a.speaker.split('·').at(-1)),'ask'));
    } else if (s.profile && !z.fought && !z.clear) {
      main=withBattle(primary('清除错位 · 余潮 −1','rift'));
    } else if (walk) main=withBattle(primary(esc(T.passages[s.chapter][s.place]),'passage'));
    else main=z.surge?primary('迎击白骸潮','surge'):detour;
    return page(s,picture,brow+(s.profile?'　时段 '+w.hour:''),a.name,body+
      (s.profile?note(walk?'同伴已找到路。随行得经验 10，出战得经验 14 和碎片。':!z.fought&&!z.clear?'追问当地人，清除错位，跟随同伴继续故事。也可选择出战。':'')+btn(icon('book')+'重读 · '+esc(T.pageOf(s).heading),'#reread',[s.chapter,s.place],'link'):''),
      group(moves) + main,'area');
  }

  function threshold(s) {
    const r = realm(s);
    if (s.page === 'arrival') {
      return page(s, art(r.id, 0), '第' + number(s.chapter) + '界 · ' + r.year, r.name,
        line(r.intro) + row('你的身份', r.role)+
        (s.profile?line(esc(T.origins[s.chapter].trades[s.world.profession][1]))+note(esc(T.origins[s.chapter].trades[s.world.profession][2])):'') + dialogue(s.chapter === 6 ? '最后一页手记' : r.guide + ' · 留给后来者', r.note, s.chapter === 6 ? null : s.chapter + 1) +
        head('本界法则 · ' + r.kit) + line(r.rule) + note('可在各区打开「' + r.kit + '」。点亮画面里的错位点，阻止白潮上涨。'),
        primary('前往' + area(s).name));
    }
    if (s.page === 'warning') {
      return page(s, art(r.id,4)+T.encounter(s), '被改写的未来 · ' + r.crisis, r.boss,
        dialogue(r.boss, r.taunt) + line(r.threat) + head('解开伪锚') +
        '<div class="chips">' + r.phases.map(t => '<span>' + t + '</span>').join('') + '</div>' +
        note('生命 ' + s.hp + ' / ' + s.maxHp + '　·　' + r.phases.length + ' 阶段。最后一击后，按住再松手完成「' + r.command + '」。'),
        group([btn('回到界站','back'),primary('迎战','fight')]), 'warning');
    }
    const coda=T.books[s.chapter].coda;
    return page(s, art(r.id, 5) + '<div class="keystone" style="--realm:' + r.color + '">' + treasure(s.chapter) +seal(s.chapter)+'</div>',
      '原定未来 · ' + r.future, r.anchor, line(esc(r.parting)) + head(esc(coda.heading)) + line(esc(coda.text)) +dialogue('界锚',r.relic) +
      head(r.name + ' · 明天') + line(r.outcome) + row('本界潮位 0%','伪锚已碎 · 原定未来重现') + note('认知 +2 · 生命上限 +8 · 攻击 +2 · 镜贝 +30'),
      hold('按住归位 · ' + r.anchor, 'anchor'), 'anchor');
  }
  const ebb = (from, to) => '<div class="ebb">' + row('瑟尔卡 · 终末潮位', from + '%　→　<span data-ebb="' + from + '" data-to="' + to + '">' + to + '</span>%') +
    '<div class="meter white"><i style="--from:' + from + '%;width:' + to + '%"></i></div></div>';
  function home(s) {
    const r = T.realms[s.chapter - 1];
    return page(s, chart(s), '瑟尔卡 · 第' + number(s.chapter - 1) + '枚界锚归位', r.name + '来信',
      ebb(s.before,s.tidal) + districts(s) + row(r.name + ' · 伪锚已碎','本界潮位 0%') + line(r.news) + '<blockquote class="letter">'+esc(T.books[s.chapter-1].correspondence)+'</blockquote>'+ dialogue(r.guide,r.help,s.chapter) +
      row('羁绊 ' + s.bonds[s.chapter - 1] + ' / 100', s.bonds[s.chapter - 1] >= 90 ? r.keepsake : '来日再会') +
      note('从星图重访' + r.name + '可领补给。终章中解放「' + r.anchor + '」，' + r.buff + '。'),
      primary('返回司界台'), 'map-page home');
  }
  function rewind(s) {
    const r = realm(s);
    const img = s.world ? art(r.id,s.retry === 'boss' ? 4 : s.place) : s.retry === 'last' ? art('finale', 1) : homeArt(1);
    return page(s, img, '第 ' + s.loops + ' 次回潮 · 残温', '留在镜子那边的事',
      line(s.result) + dialogue('你再也想不起', s.lost.at(-1), 0) + tide(s) +
      note('主世界潮位 +1%' + (s.world ? ' · 本界各区 +3%。可在界站补给后再战。' : '') + ' 生命已回满。'),
      primary(s.retry === 'mirror' ? '回到镜背' : s.world && ['road','boss'].includes(s.retry) ? '返回当前区域' : '回到锚点', 'retry'), 'rewind');
  }
  function finale(s) {
    const [frame, title, text, quote] = T.finale[s.scene];
    return page(s, art('finale',frame), '终章 · 七界同潮', title, line(text) +
      dialogue(s.scene === 2 ? '归' : '改笔人',quote,s.scene === 2 ? 0 : '洛泽') +
      btn('跳至决战', '#skip', null, 'link'), primary(['看清来人','拿起那叠算稿','迎战改笔人'][s.scene]));
  }
  function choice(s) {
    return page(s, art('finale',3), '最后一笔 · 回潮已锁', '世界线卷',
      line('洛泽熔进了界笔。纸上只剩一行空白，握笔的人成了你。') +
      '<div class="paper-meter">' + Array.from({length:6},(_,i) => '<i class="' + (i < s.paper ? 'full' : '') + '"></i>').join('') + '</div>' +
      note('白化 ' + s.paper + ' / 6　按住一卷 1.5 秒，松手后确认。六格全白即停笔。') +
      '<div class="choices">' + hold('<b>重写</b>写下七锚，重开天地','write','restart') +
      hold('<b>交还</b>明天由他们自己写','write','true') + hold('<b>停笔</b>放下笔，保留现状','write','stop') + '</div>',
      btn(s.paper === 5 ? '再等一回合 · 停笔' : '等一回合','hesitate',null,'link'), 'paper');
  }
  function ending(s) {
    const [name, prose, quote, outro] = T.endings[s.end];
    const good = s.end === 'true', flood = s.end === 'flood';
    const picture = flood ? homeArt(1) : art('finale',good ? 4 : s.end==='stop' ? 5 : 3);
    return page(s, picture + (good ? '<div class="rain"></div>' : ''), '结局 · ' + (good ? '1049 年冬' : '界镜残页'), name,
      line(prose) + dialogue(good ? '洛泽' : '镜中的声音',quote) + (flood ? tide(s) : ebb(100,s.tidal)) + line(outro),
      good ? primary('七界后日谈') : group([btn('回到标题','#title'), s.checkpoint ? primary('回到本章开头','retry') : primary('重新启程','#create')]),
      'ending ' + (good ? 'good' : ''));
  }
  function after(s) {
    const r = T.realms[s.scene];
    return page(s, art(r.id,5), '七界后日谈 · ' + (s.scene + 1) + ' / 7', r.name + '的明天',
      dialogue(r.guide, r.after, s.scene + 1) + line(r.outcome) + row('界锚',r.anchor),
      primary(s.scene === 6 ? '回到观星城' : '下一封信'), 'after');
  }
  function credits(s) {
    return page(s, art('finale',4) + '<div class="rain"></div>', '瑟尔卡历 1049 · 上环重开', '借来的明天',
      line(esc(T.lastEntry)) + line(T.motto) + '<blockquote>—— 明天由他们自己写。</blockquote>' +
      row('回潮 ' + s.loops + ' 次 · 出牌 ' + s.stats.cards + ' 张', '界锚 7 / 7') +
      group([btn('七界串门','#map'),btn('界锚图鉴','#anchors'),btn('灾年录','#history')]) +
      note(esc(T.lastLight)),
      group([btn('回到标题','#title'),primary('开启下一周目','#cycle',null,s.cycle >= 999)]), 'credits');
  }
  const screens = { preface, intro, training, exam: school, puzzle, duels: school, award, chart: atlas,
    origin, folio, arrival: threshold, area: region, warning: threshold, anchor: threshold, home, finale,
    choice, ending, after, credits, rewind, battle: s => T.duel(s) };
  T.screen = s => screens[s.page](s);
  T.ui = { esc, icon, btn, tool, primary, hold, group, note, head, line, label, row, meter, art,
    face, portrait, dialogue, pick, seal, treasure, number, top, page, title, create, tide, chart, districts };
})(Tide);
