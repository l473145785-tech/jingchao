/* 浏览器适配层。状态变化只经 dispatch，计时器和音效没有推进剧情的权限。 */
'use strict';
(function (T) {
  const $ = sel => document.querySelector(sel);
  const main = $('#game'), dialog = $('#sheet'), banner = $('#alert'), tip = $('#toast');
  const store = T.storage.connect(() => localStorage);
  const settingsKey = 'jingchao_prefs_v9';
  const systemReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let game = store.load(), mode = 'title', setup = {}, modal = [], materials = [], selected = -1;
  let trial=null;
  let pending, decision, sound = true, reduce = false, large = false, quick = false;
  let unsaved = false, tipTimer, holdPointer, drag, soundscape, audio, preventClick;
  try {
    const p = JSON.parse(localStorage.getItem(settingsKey));
    if (p) { sound = !!p.sound; reduce = !!p.reduce; large = !!p.large; quick = !!p.quick; }
  } catch { /* 存档层会显示存储错误。 */ }
  function settings(persist) {
    document.documentElement.classList.toggle('still', reduce || systemReduce.matches);
    document.documentElement.classList.toggle('large', large);
    if (persist) {
      try { localStorage.setItem(settingsKey, JSON.stringify({ sound, reduce, large, quick })); }
      catch { toast('设置仅在本页生效。'); }
    }
  }
  function toast(message) {
    if (!message) return;
    clearTimeout(tipTimer);
    const parent = dialog.open ? dialog : document.body;
    if (tip.parentElement !== parent) parent.appendChild(tip);
    tip.textContent = message;
    tip.classList.add('show');
    tipTimer = setTimeout(() => tip.classList.remove('show'), Math.min(5000,1600 + message.length * 42));
  }
  function report() {
    banner.textContent = store.message || (store.broken ? '旧记录无法读取，已单独留存。可在存档管理中下载。' : '');
    banner.hidden = !banner.textContent;
  }
  function tone(kind) {
    if (!sound) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const notes = { page:[392,587], card:[294,440], hurt:[164,123], win:[330,494,587,740,988],
        rewind:[494,370,294,196], tap:[660], beat:[247,330,392] };
      (notes[kind] || notes.tap).forEach((freq,i) => {
        const at = audio.currentTime + i * (kind === 'card' ? 0.035 : 0.105);
        const osc = audio.createOscillator(), vol = audio.createGain();
        osc.type = kind === 'card' ? 'triangle' : 'sine';
        osc.frequency.value = freq;
        vol.gain.setValueAtTime(0, at);
        vol.gain.linearRampToValueAtTime(kind === 'tap' ? .027 : .048, at + .014);
        vol.gain.exponentialRampToValueAtTime(.0001, at + (kind === 'win' ? 1.9 : .48));
        osc.connect(vol); vol.connect(audio.destination);
        osc.start(at); osc.stop(at + 2);
      });
    } catch { /* 不支持 Web Audio 的设备仍可游玩。 */ }
  }
  function rain() {
    const want = sound && !trial && mode === 'play' && !document.hidden && ['ending','credits'].includes(game?.state?.page) && game.state.end === 'true';
    if (!want && soundscape) { soundscape.stop(); soundscape = null; }
    if (want && audio && !soundscape) {
      try {
        const buf = audio.createBuffer(1,audio.sampleRate * 3,audio.sampleRate), wave = buf.getChannelData(0);
        for (let i=0;i<wave.length;i++) wave[i] = (Math.random() * 2 - 1) * .025;
        const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 2100;
        const player = audio.createBufferSource(); player.buffer = buf; player.loop = true;
        player.connect(filter); filter.connect(audio.destination); player.start();
        soundscape = player;
      } catch { /* 可选环境声 */ }
    }
  }
  const sameView = (a,b) => a && b && a.page === b.page && a.scene === b.scene && a.place === b.place &&
    a.training === b.training && a.puzzle === b.puzzle && a.fight?.stage === b.fight?.stage;
  function focusLike(root,old) {
    if (!old?.dataset?.a) return;
    const el = [...root.querySelectorAll('button')].find(k => !k.disabled && k.dataset.a === old.dataset.a && k.dataset.v === old.dataset.v);
    el?.focus({ preventScroll:true });
  }
  function animateEbb() {
    const el = $('[data-ebb]');
    if (!el || reduce || systemReduce.matches) return;
    const at = performance.now(), from = +el.dataset.ebb, to = +el.dataset.to;
    const tick = time => {
      if (!el.isConnected) return;
      const t = T.bound((time - at) / 1750,0,1);
      el.textContent = Math.round(to + (from - to) * (1 - t) ** 3);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function render(keep = false) {
    const scroll = main.querySelector('.scroll,.arena');
    const tableTop = keep && main.querySelector('.table')?.scrollTop;
    const top = keep && scroll?.scrollTop;
    const old = document.activeElement.matches(':focus-visible') ? document.activeElement : null;
    const s = state();
    const page = mode === 'title' ? T.ui.title(s,sound) : mode === 'create' ? T.ui.create(setup,!!game) : T.screen(s);
    selected = -1;
    main.innerHTML = page;
    const speaker=main.querySelector('.duel-head [data-a="#audio"],.turn-line [data-a="#audio"]');
    if(speaker){
      speaker.innerHTML=T.ui.icon(sound?'sound':'mute');
      speaker.setAttribute('aria-label',sound?'关闭声音':'开启声音');
    }
    if (quick && main.querySelector('.peek')) main.querySelector('.peek').textContent = '单击出牌 · 按住牌面查看详情';
    if (keep) {
      main.firstElementChild.classList.add('same');
      if (top && s?.page!=='folio') main.querySelector('.scroll,.arena').scrollTop = top;
      if (tableTop) main.querySelector('.table').scrollTop = tableTop;
      focusLike(main,old);
    }
    const screen = main.querySelector('.screen');
    if (screen) screen.style.setProperty('--accent',mode === 'play' && s.world ? T.realm(s).color : '#84d5dc');
    animateEbb();
    report();
    rain();
  }
  const state = () => trial||game?.state;
  const panel = () => modal.at(-1);
  function drawPanel(keep = false) {
    const now = panel();
    if (!now) return;
    const old = document.activeElement.matches(':focus-visible') ? document.activeElement : null, scroll = keep ? dialog.querySelector('.sheet-body')?.scrollTop : now.scroll;
    if (tip.parentElement === dialog) document.body.appendChild(tip);
    dialog.innerHTML = T.sheet(now.id,state(),{ game, sound, reduce, large, quick, pending, decision, materials,
      depth: modal.length - 1, value: now.value, message: store.message, broken: store.broken });
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector('.sheet-top button:last-child').focus({ preventScroll:true });
    if (scroll) dialog.querySelector('.sheet-body').scrollTop = scroll;
    if(now.id==='journal' && now.value!=null && !keep) {
      const target=dialog.querySelector('details[name="volumes"][open] summary');
      if (target) target.scrollIntoView({block:'nearest'});
    }
    if (keep) focusLike(dialog,old);
  }
  function open(id, value = null) {
    if (panel()?.id==='reread' && id==='reread') {
      // 连续翻阅只占一层。返回目录时，定位到正在阅读的这一卷。
      const shelf=modal.at(-2);
      if(shelf?.id==='journal' && panel().value[0]!==value[0]){
        shelf.value=value[0];shelf.scroll=0;
      }
      modal.pop();
    } else if (panel()) panel().scroll = dialog.querySelector('.sheet-body').scrollTop;
    if (panel()?.id==='journal' && id==='reread') panel().value=value[0];
    if (id === 'forge') materials = [];
    modal.push({ id, value });
    drawPanel();
  }
  function close() {
    modal = [];
    pending = decision = null;
    if (dialog.open) dialog.close();
    if (tip.parentElement === dialog) document.body.appendChild(tip);
  }
  function back() {
    modal.pop();
    if (modal.length) drawPanel(); else close();
  }
  function changeMode(next) {
    close();
    mode = next;
    if(next!=='play')trial=null;
    render();
  }
  function preview(raw) {
    try {
      pending = T.storage.decode(raw);
      open('confirm');
    } catch (e) { inlineError(e.newer ? e.message : T.storage.formatError); }
  }
  function inlineError(msg) {
    const el = dialog.querySelector('.inline-error');
    if (el) { el.textContent = msg; el.scrollIntoView({ block:'nearest' }); }
    else toast(msg);
  }
  function download(raw, name) {
    const url = URL.createObjectURL(new Blob([raw], { type:'application/json' }));
    const a = document.createElement('a');
    a.download = name + '.json'; a.href = url;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url),30000);
  }
  function replace(next, importing) {
    if (!next) return;
    const saved = store.write(next,true);
    report();
    if (!saved && (importing || game)) { inlineError(store.message); return; }
    game = next;
    unsaved = !saved;
    changeMode('play');
    tone('page');
    if (importing) toast('已恢复 · ' + T.summary(game.state));
  }

  function inspect(i,previewOnly = false) {
    const s = state();
    if (mode !== 'play' || !s.fight || s.fight.ready || !s.fight.hand[i]) return;
    if (!previewOnly && (selected === i || quick && !T.cardInfo(s,i).reason)) { dispatch('card',i); return; }
    selected = i;
    tone('tap');
    main.querySelectorAll('.card').forEach((el,k) => {
      el.classList.toggle('selected',k === i);
      el.setAttribute('aria-pressed',k === i ? 'true' : 'false');
    });
    const peek = main.querySelector('.peek');
    peek.innerHTML = T.inspect(s,i);
    peek.setAttribute('aria-live','polite');
  }
  function local(a,v) {
    const s = state();
    switch (a) {
      case '#title': changeMode('title'); return;
      case '#sample': panel().value=v;drawPanel(true);return;
      case '#spar':
        trial=T.practice(...v);
        changeMode('play');tone('beat');return;
      case '#continue': changeMode('play'); return;
      case '#create': case '#cycle':
        {
          const resume=a==='#cycle'&&s?.page==='credits';
          const legacy=store.legacy||s?.profile?.legacy;
          setup={level:s?.level??0,rig:0,cycle:resume?s.cycle+1:1,
            inherit:resume?T.bequests(s):(legacy?{legacy}:null)};
        }
        changeMode('create'); return;
      case '#level': setup.level = v; render(true); return;
      case '#begin':
        if (mode !== 'create') return;
        replace(T.storage.initial({ ...setup, seed:crypto.getRandomValues(new Uint32Array(1))[0], collection:s?.collection || [] }),false);
        return;
      case '#inspect': inspect(v); return;
      case '#material':
        if (materials.includes(v)) materials = materials.filter(i => i !== v);
        else if (materials.length < 2) materials = [...materials,v].sort((x,y) => x-y);
        else { toast('已选两张，先点一张取消。'); return; }
        drawPanel(true); return;
      case '#commit': dispatch(decision.a,decision.v); return;
      case '#raw': download(store.original(), '镜潮-旧记录'); return;
      case '#download': download(JSON.stringify(game.record), '镜潮-V9-' + (s.end ? T.endings[s.end][0] : '界锚' + s.anchors.length) + '-' + game.record.actions.length); return;
      case '#copy': {
        const code = $('#save-out');
        code.focus(); code.select();
        const failure = () => toast('已选中存档码，请手动复制。');
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code.value).then(() => toast('已复制存档码。'),failure);
        else failure();
        return;
      }
      case '#import': preview($('#save-in').value); return;
      case '#recover':
        pending = store.recover();
        if (pending) open('confirm');
        else inlineError('还没有可读取的备份。');
        return;
      case '#replace': replace(pending,true); return;
      case '#audio': case '#motion': case '#font': case '#quick':
        if (a === '#audio') { sound = !sound; if (sound) tone('beat'); }
        if (a === '#motion') reduce = !reduce;
        if (a === '#font') large = !large;
        if (a === '#quick') quick = !quick;
        settings(true);
        if (mode === 'title' || a === '#quick' || a==='#audio' && s?.fight) render(true);
        rain();
        if (panel()) drawPanel(true);
        return;
      case '#close': close(); return;
      case '#back': back(); return;
      default: open(a.slice(1),v);
    }
  }
  let busy=false;
  function combatVoice(){
    if(!sound)return ()=>{};
    try{
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      return T.voices(audio);
    }catch{return ()=>{};}
  }
  function feedback(prev,next,a,played) {
    if(next.page==='rewind')tone('rewind');
    else if(['anchor','home','ending','award'].includes(next.page))tone('win');
    else if(played){if(next.fight?.stage>prev.fight?.stage)tone('beat');}
    else if(next.hp<prev.hp||next.tidal>prev.tidal)tone('hurt');
    else if(['read','previous'].includes(a))combatVoice()('draw');
    else tone(prev.page!==next.page||prev.scene!==next.scene?'page':'tap');
    rain();
  }
  function flashResult(groups){
    const node=main.querySelector('.score');
    if(!node||!groups.length)return;
    const text=T.describeImpacts(groups);
    node.textContent=text;
    node.classList.add('scored');
    setTimeout(()=>node.classList.remove('scored'),1750);
  }
  async function dispatch(a,v=null){
    if(busy)return;
    try{
      clearTimeout(tipTimer);
      tip.classList.remove('show');
      tip.textContent='';
      if(a.startsWith('#')){local(a,v);return;}
      if(mode!=='play')return;
      const prev=state(),hits=[];
      const next=T.step(prev,a,v,hits);
      const stay=panel()&&sameView(prev,next)&&(
        ['shop','gearbox'].includes(panel().id)||
        ['kit','camp'].includes(panel().id)&&next.world&&T.zone(next).tide<100);
      if(!stay)close();
      // 先完成唯一一次结算并保存，再在旧画面上间隔播放。试招没有任何存档写入口。
      if(trial)trial=next;
      else{
        game={state:next,record:{...game.record,actions:[...game.record.actions,[a,v]]}};
        unsaved=!store.write(game);
      }
      let groups=[];
      const still=reduce||systemReduce.matches;
      if(prev.fight){
        busy=true;main.classList.add('busy');main.setAttribute('aria-busy','true');
        try{
          groups=T.impactPlan(prev,next,a,v,hits);
          await T.illustrate(main,groups,a,v,combatVoice(),still);
        }catch(error){
          console.warn('本次战斗演出已跳过',error);
          T.stopImpacts();
        }finally{
          main.removeAttribute('aria-busy');main.classList.remove('busy');busy=false;
        }
      }
      if(trial&&!next.fight){
        const won=['anchor','choice'].includes(next.page);
        const saved=next.rig,world=prev.chapter;
        trial=T.practice(world,saved);render();
        tone(won?'win':'rewind');open('practice',saved);
        toast((won?'试招成功':'试招结束')+' · '+prev.fight.round+' 回合，未写入主线');
        return;
      }
      render(sameView(prev,next));
      if(stay)drawPanel(true);
      feedback(prev,next,a,groups.length);
      if(groups.length&&next.fight){
        if(next.notice&&prev.fight?.stage===next.fight.stage&&a!=='end'){
          const msg=main.querySelector('.score');
          if(msg){msg.textContent=next.notice;msg.classList.add('scored');setTimeout(()=>msg.classList.remove('scored'),2200);}
        }else flashResult(groups);
      }
      if(next.notice&&!(prev.fight&&next.fight&&prev.fight.stage===next.fight.stage)&&!(prev.fight&&next.fight&&prev.fight.stage!==next.fight.stage&&
        next.notice===T.phase(next)+' · '+T.foe(next.fight).name))toast(next.notice);
      if(a==='ask'||a==='listen')main.querySelector('.speech:last-of-type')?.scrollIntoView({block:'nearest'});
    }catch(err){
      if(err instanceof T.RuleError)toast(err.message);
      else{console.error(err);toast('操作未完成，请从菜单导出进度并刷新。');}
    }
  }
  const command = button => [button.dataset.a,JSON.parse(button.dataset.v)];
  function cancelPointer() {
    if (holdPointer) {
      clearTimeout(holdPointer.timer);
      holdPointer.el.classList.remove('pressing','held');
      holdPointer = null;
    }
    if (drag) { clearTimeout(drag.timer); drag.el.classList.remove('dragging'); drag = null; }
  }
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('button[data-a]:not(:disabled)');
    if (busy || !e.isPrimary || e.button !== 0 || !el) return;
    cancelPointer();
    preventClick = null;
    if (el.classList.contains('hold')) {
      el.setPointerCapture(e.pointerId);
      el.classList.add('pressing');
      const press = holdPointer = { el,id:e.pointerId,at:performance.now(),ms:el.dataset.a==='write'?1500:630 };
      press.timer = setTimeout(() => {
        if (holdPointer === press) { el.classList.add('held'); tone('beat'); }
      },press.ms);
      preventClick = el;
    } else if (el.classList.contains('card')) {
      el.setPointerCapture(e.pointerId);
      const start = drag = {el,id:e.pointerId,y:e.clientY,x:e.clientX};
      if (quick) start.timer = setTimeout(() => {
        if (drag === start && !el.classList.contains('dragging') && el.isConnected) {
          preventClick = el;
          inspect(command(el)[1],true);
        }
      },390);
    }
  });
  document.addEventListener('pointermove', e => {
    if (e.pointerId === holdPointer?.id) {
      const r = holdPointer.el.getBoundingClientRect();
      const pad=holdPointer.ms===1500?0:12;
      if (e.clientX < r.left-pad || e.clientX > r.right+pad || e.clientY < r.top-pad || e.clientY > r.bottom+pad) cancelPointer();
    }
    if (e.pointerId === drag?.id) drag.el.classList.toggle('dragging',drag.y - e.clientY > 35);
  });
  document.addEventListener('pointerup', e => {
    if (e.pointerId === holdPointer?.id) {
      const { el,at,ms }=holdPointer,r=el.getBoundingClientRect();
      cancelPointer();
      if(ms===1500&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))return;
      if(performance.now()-at>=ms){
        const [a,v]=command(el);
        if(a==='write'){decision={a,v,title:el.textContent};open('hold');}
        else dispatch(a,v);
      }else toast('按住直到按钮亮起，再松手。');
    }
    if (e.pointerId === drag?.id) {
      const { el, y, x } = drag;
      cancelPointer();
      if (y - e.clientY > 35) {
        preventClick = el;
        dispatch('card',command(el)[1]);
      } else if (Math.abs(y - e.clientY) > 22 || Math.abs(x - e.clientX) > 26) preventClick = el;
    }
  });
  document.addEventListener('pointercancel',cancelPointer);
  document.addEventListener('contextmenu',e => {
    if (e.target.closest('.card,.hold')) e.preventDefault();
  });
  document.addEventListener('click',e => {
    const el = e.target.closest('button[data-a]:not(:disabled)');
    if (busy || !el || !el.isConnected) return;
    if (e.detail && el === preventClick) { preventClick = null; return; }
    if (el.classList.contains('hold')) {
      if (e.detail) return;
      const [a,v] = command(el);
      decision = {a,v,title:el.textContent};
      open('hold'); return;
    }
    dispatch(...command(el));
  });

  document.addEventListener('keydown',e => {
    if (busy || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.repeat || dialog.open) return;
    const s = state();
    if (e.key === 'Escape' && mode !== 'title') { e.preventDefault(); dispatch(mode === 'create'||trial ? '#title' : '#menu'); return; }
    if (mode !== 'play') return;
    if(s.page==='folio'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      if(e.key==='ArrowRight')dispatch('read');
      else if(s.leaf)dispatch('previous');
      return;
    }
    if (s.page === 'intro' && s.scene === 0 && e.key.toLowerCase() === 'e') { dispatch('next'); return; }
    if (s.page === 'intro' && s.scene === 1) {
      const k = ['ArrowLeft','ArrowUp','ArrowRight'].indexOf(e.key);
      if (k >= 0) { e.preventDefault(); dispatch('flee',k); }
    }
    if (s.fight && !s.fight.ready) {
      if (/^[1-6]$/.test(e.key)) dispatch('#inspect',Number(e.key) - 1);
      if (e.key.toLowerCase() === 'e') dispatch('end');
    }
  });
  dialog.addEventListener('cancel',e => { e.preventDefault(); back(); });
  dialog.addEventListener('click',e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  dialog.addEventListener('change',async e => {
    if (e.target.id !== 'save-file') return;
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3000000) { inlineError('文件过大，请选取游戏导出的存档。'); return; }
    const current = panel();
    try {
      const raw = await file.text();
      if (panel() === current) preview(raw);
    } catch { inlineError('无法读取文件。'); }
  });
  document.addEventListener('visibilitychange',() => { cancelPointer(); if(document.hidden)T.stopImpacts();rain(); });
  window.addEventListener('blur',cancelPointer);
  window.addEventListener('beforeunload',e => { if (unsaved) { e.preventDefault(); e.returnValue = ''; } });
  systemReduce.addEventListener?.('change',() => settings(false));
  settings(false);
  render();
  if(store.archiveNote)toast(store.archiveNote);
  if (!document.documentElement.hasAttribute('data-portable') && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* 文件模式或无离线权限时不阻塞游戏。 */ });
  }
})(Tide);
