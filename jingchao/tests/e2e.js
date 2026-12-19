/* 端到端冒烟 v4：无头 Chrome + CDP
 * 创世 → 五页签 → 永昼岛岛图 → 灯楼(小互动/打探/对话) → 夜市(摊子/委托) → 后巷赌档 → 暗渠(地洞) → Boss → 下钉
 * → 六岛全部场景截图巡检 → 本地出身对话 → 镜心 → 真结局 → 图鉴/回潮/解锁后的创世页
 * 运行：node tests/e2e.js
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;
const ROOT = path.join(__dirname, '..');
const shotDir = path.join(__dirname, 'shots');
fs.mkdirSync(shotDir, { recursive: true });
const url = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'jc-chrome4-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile, '--window-size=430,900', '--force-device-scale-factor=2', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let ok = false;
  for (let i = 0; i < 50; i++) { try { const r = await fetch('http://127.0.0.1:' + PORT + '/json/version'); if (r.ok) { ok = true; break; } } catch (e) {} await sleep(200); }
  if (!ok) throw new Error('chrome debug port not ready');
  const t = await (await fetch('http://127.0.0.1:' + PORT + '/json/new?url=about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; errors.push('EXC: ' + (d.exception && (d.exception.description || d.exception.value) || d.text)); }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map(a => a.value || a.description || '').join(' '));
  };
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.result && r.result.exceptionDetails) errors.push('EVAL: ' + ((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) + ' :: ' + expr.slice(0, 70));
    return r.result && r.result.result ? r.result.result.value : undefined;
  };
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); if (r.result && r.result.data) fs.writeFileSync(path.join(shotDir, name + '.png'), Buffer.from(r.result.data, 'base64')); };
  const click = (sel) => evalJs(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'no-el'; el.click(); return 'ok';})()`);
  const waitFor = async (sel, ms = 3500) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await evalJs(`!!document.querySelector(${JSON.stringify(sel)})`)) return true; await sleep(80); } return false; };
  const route = () => evalJs(`App.route`);
  const closeOv = async () => { await evalJs(`(()=>{const x=document.querySelector('#overlay [data-ovx], #overlay [data-ovclose]'); if(x) x.click(); return !!x;})()`); await sleep(200); };

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 880, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url });
  await sleep(1200);
  await shot('01-title');

  // 创世
  console.log('enter', await click('#btn-enter')); await waitFor('#btn-start'); await sleep(400);
  await shot('02-create');
  // v8：难度五选一（切到绝本看天赋 6 选 / 命签 4 张，再切回困难）
  console.log('diff cards:', await evalJs(`document.querySelectorAll('[data-diff]').length`));
  await click('[data-diff="extreme"]'); await sleep(280);
  console.log('extreme create:', await evalJs(`JSON.stringify({diff:App.create.difficulty, talents:document.querySelectorAll('[data-talent]').length, fates:document.querySelectorAll('.fate-card').length})`));
  await shot('02b-create-extreme');
  await click('[data-diff="hard"]'); await sleep(280);
  console.log('hard create:', await evalJs(`JSON.stringify({diff:App.create.difficulty, talents:document.querySelectorAll('[data-talent]').length, fates:document.querySelectorAll('.fate-card').length})`));
  await click('[data-rig="glutton"]'); await click('[data-talent]'); await sleep(200);
  await shot('03-create-selected');
  await click('#btn-start'); await waitFor('#btn-opening-ok'); await sleep(300); await shot('04-opening');
  await click('#btn-opening-ok'); await sleep(350);
  await shot('05-sea-child');

  // 五个页签
  await click('[data-tab="char"]'); await sleep(350); await shot('06-char-attr');
  await click('[data-chartab="clue"]'); await sleep(300); await shot('07-char-clue');
  await click('[data-tab="bag"]'); await sleep(350); await shot('08-bag');
  await click('#bag-equip'); await waitFor('[data-eqslot]'); await sleep(300);
  await evalJs(`(()=>{const b=document.querySelector('[data-eqslot]'); if(b) b.click(); return !!b;})()`); await sleep(300); await shot('09-equip');
  await click('#btn-equip-done'); await sleep(200);
  await click('[data-tab="people"]'); await sleep(300); await shot('10-people');
  console.log('people avatars:', await evalJs(`document.querySelectorAll('#tab-body .avatar-svg').length`));
  await click('[data-tab="settings"]'); await sleep(300); await shot('11-settings');
  await click('[data-tab="sea"]'); await sleep(300);

  // 时间流逝到成年
  let growthShot = false, oppShot = false;
  async function doTimeEvent(first) {
    await click('#btn-time'); await waitFor('.choice'); await sleep(150);
    if (first) await shot('12-event');
    let seq = 0;
    while (seq < 5) {
      if (!(await evalJs(`!!document.querySelector('.choice:not(.locked)')`))) break;
      seq++;
      if (first && seq === 2) await shot('12b-event-second');
      await evalJs(`(()=>{const c=document.querySelector('.choice:not(.locked)'); if(c) c.click(); return !!c;})()`);
      await sleep(200); if (first && seq === 1) await shot('13-event-result');
      await click('#btn-ev-continue'); await sleep(300);
      // v8：有机会弹出「机遇」卡（难度越高越常出现）
      if (await evalJs(`!!document.querySelector('#btn-opp-ok')`)) {
        if (!oppShot) { oppShot = true; await shot('13b-opportunity'); }
        console.log('opportunity:', await evalJs(`(document.querySelector('.opp-sheet .ev-title')||{}).textContent`));
        await click('#btn-opp-ok'); await sleep(320);
      }
      if (await evalJs(`!!document.querySelector('[data-growth]')`)) { if (!growthShot) { growthShot = true; await shot('14-growth'); } await click('[data-growth]'); await sleep(320); break; }
    }
    return seq;
  }
  for (let i = 0; i < 9; i++) {
    const st = await evalJs(`App.save.run && App.save.run.stage`);
    if (st === 'adult') break;
    await doTimeEvent(i === 0);
  }
  console.log('stage:', await evalJs(`App.save.run.stage`), 'difficulty:', await evalJs(`App.save.run.difficulty`));
  await sleep(250); await shot('15-sea-adult');
  console.log('sea v6 life1:', await evalJs(`JSON.stringify({shown:[...document.querySelectorAll('[data-goisl]')].map(e=>e.getAttribute('data-goisl')), fog:!!document.querySelector('.isl-fog'), hiddenHuiyin:!document.querySelector('[data-goisl="huiyin"]'), lockedRows:[...document.querySelectorAll('[data-goisl].locked')].length})`));
  console.log('hero avatar:', await evalJs(`!!document.querySelector('#hero-card-btn .avatar-svg')`), 'font:', await evalJs(`getComputedStyle(document.body).fontFamily.split(',')[0]`));
  await click('#hero-card-btn'); await waitFor('.cc-sheet'); await sleep(300); await shot('15b-hero-card');
  await evalJs(`(()=>{const b=document.querySelector('[data-react="praise"]'); if(b) b.click(); return !!b;})()`); await sleep(350); await shot('15c-hero-card-react');
  await evalJs(`(()=>{const x=document.querySelector('#overlay .sheet-x'); if(x) x.click(); return !!x;})()`); await sleep(250);

  // ============ 永昼岛：岛图 → 四个地点 ============
  await click('[data-goisl="yongzhou"]'); await waitFor('.screen-hub'); await sleep(500); await shot('16-hub-yongzhou');
  console.log('yongzhou hub markers:', await evalJs(`document.querySelectorAll('[data-loc]').length`), 'frame:', await evalJs(`(()=>{const f=document.querySelector('.scene-frame'); return f? Math.round(f.clientWidth)+'x'+Math.round(f.clientHeight):'none';})()`));
  await click('#hub-map-toggle'); await sleep(450); await shot('16b-hub-map-yongzhou');
  console.log('yongzhou map pins:', await evalJs(`JSON.stringify({pins:document.querySelectorAll('.map-pin').length, svg:!!document.querySelector('.isle-map-svg'), visited:document.querySelectorAll('.map-pin.visited').length})`));

  // 长明灯楼
  await click('[data-loc="tower"]'); await waitFor('.screen-place'); await sleep(500); await shot('17-place-tower');
  console.log('tower spots:', await evalJs(`document.querySelectorAll('[data-spot]').length`));
  await click('[data-spot="warm"]'); await waitFor('#btn-sheet-ok'); await sleep(250); await shot('18-special-warm'); await click('#btn-sheet-ok'); await sleep(250);
  await click('[data-spot="ledger"]'); await waitFor('#btn-sheet-ok'); await sleep(250); await shot('19-scout-result'); await click('#btn-sheet-ok'); await sleep(300);
  console.log('after scout route:', await route());
  console.log('npc pin avatar:', await evalJs(`!!document.querySelector('[data-spot="keeper"] .avatar-svg')`));
  await click('[data-spot="keeper"]'); await waitFor('[data-topic]'); await sleep(250); await shot('20-dialogue');
  await click('[data-topic="ask"]'); await waitFor('#btn-dlg-more'); await sleep(300); await shot('21-dialogue-reply');
  console.log('dialogue emote:', await evalJs(`!!document.querySelector('.emote-bubble .emote-svg')`));
  await click('#btn-dlg-card2'); await waitFor('.cc-sheet'); await sleep(300); await shot('21b-char-card');
  await click('[data-react="tease"]'); await sleep(350); await shot('21c-char-card-react');
  console.log('char card react:', await evalJs(`JSON.stringify({emote:!!document.querySelector('.cc-sheet .emote-bubble'), line:(document.querySelector('#cc-line')||{}).textContent})`));
  await evalJs(`(()=>{const x=document.querySelector('.cc-sheet .sheet-x'); if(x) x.click(); return !!x;})()`); await sleep(200); await closeOv();
  await click('#place-back'); await sleep(400); await shot('22-hub-after-tower');

  // 新地点：搁浅船骸（一次性翻找奖励含模组碎片）
  await click('[data-loc="wreck"]'); await waitFor('.screen-place'); await sleep(450); await shot('22b-place-wreck');
  await click('[data-spot="stash"]'); await waitFor('#btn-sheet-ok'); await sleep(250); await shot('22c-wreck-stash');
  console.log('wreck stash notes:', await evalJs(`(()=>{const el=document.querySelector('.sheet .result-extra'); return el? el.textContent : '';})()`));
  await click('#btn-sheet-ok'); await sleep(250);
  await click('#place-back'); await sleep(350);

  // 不夜市集
  await click('[data-loc="market"]'); await waitFor('.screen-place'); await sleep(500); await shot('23-place-market');
  await click('[data-spot="dumpling"]'); await waitFor('[data-buy]'); await sleep(250); await shot('24-shop-dumpling');
  await click('[data-buy="salve"]'); await sleep(350); await shot('25-shop-bought'); await closeOv();
  await click('[data-spot="lottery"]'); await waitFor('[data-buy]'); await sleep(250); await click('[data-buy="frag"]'); await sleep(350); await closeOv();
  await click('[data-spot="zhou"]'); await waitFor('[data-topic]'); await sleep(200); await closeOv();
  await click('[data-spot="yz1"]'); await waitFor('[data-comm]'); await sleep(250); await shot('26-commission');
  await click('[data-comm="yz1"]'); await waitFor('#btn-sheet-ok'); await sleep(250); await shot('27-commission-result'); await click('#btn-sheet-ok'); await sleep(300);
  console.log('after commission route:', await route());
  await click('#place-back'); await sleep(350);

  // 后巷赌档
  await click('[data-loc="gamble"]'); await waitFor('.screen-place'); await sleep(500); await shot('28-place-gamble');
  await click('[data-spot="table"]'); await waitFor('[data-gamble]'); await sleep(250); await shot('29-gamble');
  await click('[data-gamble="odd:5"]'); await sleep(350); await shot('30-gamble-result'); await closeOv();
  await click('#place-back'); await sleep(350);

  // 灯棚暗渠（地洞）
  await click('[data-loc="canal"]'); await waitFor('.screen-place'); await sleep(500); await shot('31-place-canal');
  await evalJs(`(()=>{ JC.getHub(App.save,'yongzhou').tide=4; return true; })()`); // 让下洞后余潮=3，避免提前翻涌打断流程
  await click('[data-spot="dive"]'); await waitFor('#btn-dungeon-yes'); await sleep(250); await shot('32-dungeon-confirm');
  await click('#btn-dungeon-yes'); await waitFor('#b-stage'); await sleep(450); await shot('33-mob-battle');
  console.log('mob hand size:', await evalJs(`App.battle ? App.battle.hand.length : -1`), 'cap:', await evalJs(`App.battle ? JC.Battle.handCap(App.battle) : -1`));

  async function autoBattleToEnd(max = 700) {
    for (let i = 0; i < max; i++) {
      const r = await evalJs(`(()=>{
        const b = App.battle;
        if (!b || b.status !== 'active') return 'over';
        if (App.busy) return 'busy';
        if (b.trueBattle && b.mech.guardianPhase === 3) return 'pull';
        const acts = JC.Battle.actions(b).filter(a => !a.disabled && a.id !== 'endturn' && a.id !== 'token:wager');
        const tok = acts.find(a => a.type === 'token');
        if (tok) { App.doUseToken(tok.id.replace('token:', '')); return tok.id; }
        const card = acts.find(a => /^(attack|skill|power)$/.test(a.type));
        if (card) { App.doPlayCard(card.uid); return 'play:' + card.label; }
        App.doEndTurn(); return 'endturn';
      })()`);
      if (r === 'over' || r === 'none') break;
      if (r === 'busy') { await sleep(25); continue; }
      if (r === 'pull') {
        await evalJs(`(()=>{const el=document.querySelector('#btn-pull'); if(!el) return false; const r=el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerId:1,pointerType:'mouse'})); return true;})()`);
        await sleep(950);
        await evalJs(`(()=>{const el=document.querySelector('#btn-pull'); if(el){const r=el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerId:1,pointerType:'mouse'}));} return true;})()`);
        await sleep(900); break;
      }
      await sleep(45);
    }
    for (let i = 0; i < 140; i++) {
      const st = JSON.parse(await evalJs(`JSON.stringify({busy:!!App.busy, status: App.battle && App.battle.status, route: App.route})`));
      if (!st.busy && (st.status !== 'active' || st.route !== 'battle')) break;
      await sleep(50);
    }
    await sleep(350);
  }

  // 动效演示（正常速度）：点选一张牌 → 截图 → 再点打出（截命中瞬间）
  console.log('select card:', await evalJs(`(()=>{const c=document.querySelector('.hcard:not(.dis)') || document.querySelector('.hcard'); if(!c) return 'no-card'; c.click(); return c.getAttribute('data-card');})()`));
  await sleep(280); await shot('33b-mob-card-selected');
  console.log('play card:', await evalJs(`(()=>{const c=document.querySelector('.hcard.sel'); if(!c) return 'no-sel'; c.click(); return 'played';})()`));
  await sleep(262); await shot('33c-mob-card-hit');
  await sleep(1700);
  await shot('33d-mob-after-card');
  // 结束回合（正常速度）截一张敌方出手
  await evalJs(`(()=>{ App.doEndTurn(); return true; })()`);
  await sleep(640); await shot('33e-mob-enemy-attack');
  await sleep(2100);
  await evalJs(`(()=>{ App.fxFast = true; return true; })()`);
  await autoBattleToEnd();
  await autoBattleToEnd();
  console.log('after mob battle route:', await route(), 'over:', await evalJs(`JSON.stringify(App.battle && App.battle.over)`));
  if (await waitFor('#btn-sheet-ok', 1400)) { await shot('34-mob-result'); await click('#btn-sheet-ok'); await sleep(320); }
  console.log('back in place:', await evalJs(`JSON.stringify({route:App.route, loc:App.placeLocId})`));

  // 迎战潮像（在暗渠地点页也能直接迎战）
  await evalJs(`(()=>{ const s=App.save; s.run.hp=JC.derived(s).maxHp; return true; })()`);
  await click('#btn-enter-boss'); await waitFor('#btn-fight-yes'); await sleep(250); await shot('35-fight-confirm');
  await click('#btn-fight-yes'); await waitFor('#b-stage'); await sleep(420); await shot('36-boss-battle');
  await evalJs(`(()=>{ App.fxFast = true; return true; })()`);
  await autoBattleToEnd();
  console.log('boss over → route:', await route());
  if ((await route()) === 'battle') { await sleep(400); await autoBattleToEnd(); }
  if (!(await waitFor('#hold-wrap', 2000))) { console.log('no nail screen, route=', await route()); }
  else {
    await shot('37-nail');
    await evalJs(`(()=>{const el=document.querySelector('#hold-wrap'); const r=el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerId:2,pointerType:'touch'})); return true;})()`);
    await sleep(2300);
    await evalJs(`(()=>{const el=document.querySelector('#hold-wrap'); if(el) el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:2,pointerType:'touch'})); return true;})()`);
    await sleep(500); await shot('38-nail-result'); await click('#btn-nail-back'); await sleep(450);
  }
  if ((await route()) === 'life') { await sleep(250); await shot('39-sea-after-island'); console.log('cleared:', await evalJs(`JSON.stringify({cleared:App.save.run.islandsCleared, clues:JC.clueCount(App.save.meta), keyItems:App.save.run.keyItems})`));
    console.log('sea rows after yongzhou:', await evalJs(`JSON.stringify([...document.querySelectorAll('[data-goisl]')].map(e=>e.getAttribute('data-goisl')+':'+(e.classList.contains('locked')?'locked':'open')))`));
  }

  // ============ 六岛全部场景巡检 + 截图 ============
  const ISL = ['yongzhou', 'huiyin', 'daoxuan', 'zhiyue', 'tingfeng', 'yiwang'];
  for (const isl of ISL) {
    await evalJs(`(()=>{ App.hubIslandId='${isl}'; App.placeLocId=null; App.hubMapOpen=false; App.route='hub'; App.go('hub'); return true; })()`);
    await sleep(500);
    const info = await evalJs(`(()=>{const f=document.querySelector('.scene-frame'); const spots=document.querySelectorAll('[data-loc]').length; return JSON.stringify({spots:spots, frame:f?Math.round(f.clientWidth)+'x'+Math.round(f.clientHeight):'none', svg:!!document.querySelector('.scene-svg')});})()`);
    console.log('gallery hub', isl, info);
    await shot('g-hub-' + isl);
    await evalJs(`(()=>{ const b=document.querySelector('#hub-map-toggle'); if(b) b.click(); return !!b; })()`); await sleep(420);
    const mapInfo = await evalJs(`(()=>{ const pins=document.querySelectorAll('.map-pin').length; const f=document.querySelector('.scene-frame'); return JSON.stringify({pins:pins, svg:!!document.querySelector('.isle-map-svg'), frame:f?Math.round(f.clientWidth)+'x'+Math.round(f.clientHeight):'none'}); })()`);
    console.log('gallery map', isl, mapInfo);
    await shot('g-map-' + isl);
    const locs = await evalJs(`(()=>{ App.hubIslandId='${isl}'; return JSON.stringify(GameData.islandPlaces['${isl}'].locations.map(function(l){return {id:l.id, n:l.spots.length};})); })()`);
    const arr = JSON.parse(locs);
    for (const loc of arr) {
      await evalJs(`(()=>{ App.hubIslandId='${isl}'; App.placeLocId='${loc.id}'; App.route='place'; App.go('place'); return true; })()`);
      await sleep(420);
      const chk = await evalJs(`(()=>{const f=document.querySelector('.scene-frame'); const spots=document.querySelectorAll('[data-spot]').length; return JSON.stringify({spots:spots, frame:f?Math.round(f.clientWidth)+'x'+Math.round(f.clientHeight):'none', svg:!!document.querySelector('.scene-svg')});})()`);
      const c = JSON.parse(chk);
      if (c.spots !== loc.n) errors.push('SPOT COUNT MISMATCH ' + isl + '/' + loc.id + ' got ' + c.spots + ' want ' + loc.n);
      if (!c.svg) errors.push('NO SVG ' + isl + '/' + loc.id);
      console.log('gallery loc', isl + '/' + loc.id, chk);
      await shot('g-loc-' + isl + '-' + loc.id);
    }
  }

  // ============ 后期存档：本地出身 + 镜心 + 真结局 ============
  await evalJs(`(()=>{
    const s=JC.newSave();
    s.meta.loops=6; s.meta.rules=['r1','r2','r3','r4','r5','r6','r7'];
    ['t_yz','t_hy','t_dx','t_zy','t_tf','t_yw'].forEach(t=>s.meta.truths[t]=true);
    ['yongzhou','huiyin','daoxuan','zhiyue','tingfeng','yiwang'].forEach(c=>s.meta.clues[c]=true);
    ['home','yongzhou','huiyin','daoxuan','zhiyue','tingfeng','yiwang'].forEach(o=>{ if(s.meta.origins.indexOf(o)<0) s.meta.origins.push(o); });
    ['changming','huixiang','fanjing','zhiyue','feng','ming'].forEach(b=>JC._addModule(s.meta,b,2,'boss'));
    [['fengren',2],['houjia',2],['ruimu',2],['shixue',2],['liansuo',2],['fuzhi',2],['yuyin',2],['xianfa',2],['lianji',2]].forEach(x=>JC._addModule(s.meta,x[0],x[1],'frag'));
    ['zhou','ling','zhi','paper','fan','nian'].forEach(c=>{ s.meta.contracts[c]={base:65,bonded:true,bond:'brother',gift:true}; });
    s.meta.keptTalent='chongming'; s.meta.endings=['anwen','trueEnding']; s.meta.mirrorFix=true;
    App.save=s;
    JC.startLife(s,{originId:'yongzhou',rigId:'echo',talentId:'dang',fateIds:['shunchao','guideng'],startStage:'adult'});
    const r=s.run; r.stage='adult'; r.turnsLeft=4; r.level=5;
    ['brave','body','dex','charm','intel'].forEach(k=>{ r.attrs[k]+=7; }); r.attrs.stamina+=3;
    ['zhou','ling','zhi','paper','fan','nian'].forEach(c=>{ r.bonds[c].met=true; r.bonds[c].affinity=94; r.bonds[c].gift=true; });
    r.hp=JC.derived(s).maxHp; r.coins=88;
    JC.saveGame(s);
    App.hubIslandId=null; App.placeLocId=null; App.hubMapOpen=false; App.tab='sea'; App.route='life'; App.go('life'); return true;
  })()`);
  await sleep(450); await shot('40-sea-ready');
  await click('[data-goisl="yongzhou"]'); await waitFor('.screen-hub'); await sleep(400);
  await click('[data-loc="market"]'); await waitFor('.screen-place'); await sleep(400);
  await click('[data-spot="zhou"]'); await waitFor('[data-topic]'); await sleep(250);
  console.log('local topic exists:', await evalJs(`!!document.querySelector('[data-topic="local"]')`));
  await shot('41-local-origin-dialogue');
  await click('[data-topic="local"]'); await waitFor('#btn-dlg-more'); await sleep(250); await shot('42-local-dialogue-reply'); await closeOv();
  // 六岛皆钉 + 六线索 → 隐藏关卡「镜桥」（5 波）→ 走通后镜心出现
  await evalJs(`(()=>{ const s=App.save; s.run.islandsCleared=['yongzhou','huiyin','daoxuan','zhiyue','tingfeng','yiwang']; s.run.mirrorBridgeCleared=false; s.run.hubs={}; App.hubIslandId=null; App.placeLocId=null; App.tab='sea'; App.route='life'; App.go('life'); return true; })()`);
  await sleep(500); await shot('43-sea-jingqiao');
  console.log('bridge card open:', await evalJs(`!!document.querySelector('[data-jq]')`), 'jingxin before bridge:', await evalJs(`!!document.querySelector('[data-jxin]')`));
  await click('[data-jq]'); await waitFor('#btn-jq-go'); await sleep(300); await shot('43b-bridge-confirm');
  await click('#btn-jq-go'); await waitFor('#b-stage'); await sleep(420); await shot('43c-bridge-battle');
  console.log('bridge start:', await evalJs(`JSON.stringify({kind:App.battleKind, waves:App.battle.waveTotal, name:App.battle.bossName})`));
  await evalJs(`(()=>{ App.fxFast = true; return true; })()`);
  await autoBattleToEnd();
  console.log('after bridge route:', await route(), 'bridgeCleared:', await evalJs(`App.save && App.save.run ? App.save.run.mirrorBridgeCleared : 'no-run'`));
  if (await waitFor('#btn-sheet-ok', 2000)) { await shot('43d-bridge-win'); await click('#btn-sheet-ok'); await sleep(450); }
  await shot('43e-sea-jingxin');
  console.log('jingxin card open:', await evalJs(`!!document.querySelector('[data-jxin]')`));
  await click('[data-jxin]'); await waitFor('#btn-jx-go'); await sleep(250); await shot('44-jingxin-confirm');
  await click('#btn-jx-go'); await waitFor('#b-stage'); await sleep(450); await shot('45-true-battle');
  await evalJs(`(()=>{ App.fxFast = true; return true; })()`);
  await autoBattleToEnd();
  console.log('true battle route:', await route());
  await sleep(700); await shot('46-true-ending');
  if (await click('#btn-true-codex') === 'ok') { await waitFor('[data-codex]'); await sleep(350); await shot('47-codex'); await closeOv(); }
  await evalJs(`(()=>{ App.lastReinc={loopNo:8,loops:7,newRules:[],extra:['第七世 · 六真相六线索俱在，镜心为你开了门。']}; App.go('reinc'); return true; })()`);
  await sleep(400); await shot('48-reinc');
  await click('#btn-wake'); await waitFor('#btn-start'); await sleep(400); await shot('49-create-unlocked');

  console.log('--- ERRORS ---');
  console.log(errors.length ? errors.join('\n') : '(none)');
  ws.close(); try { proc.kill(); } catch (e) {} await sleep(300);
  process.exit(errors.length ? 2 : 0);
}
main().catch(e => { console.error('E2E FAILED', e); console.log('ERRORS:', errors.join('\n')); process.exit(1); });
