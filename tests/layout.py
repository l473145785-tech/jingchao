from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
from browser import trace, ROOT as root, OUT as here, ERRORS
shots=here/'control'
shots.mkdir(exist_ok=True)
file=(root/'index.html').as_uri()
route=trace()
issues=[]
test=r"""(path)=>{
const roots=document.querySelector('#game');
let s=Tide.start(path.initial.start);
let problems={}, counts={horiz:0,table:0,small:0,mechanics:0,big:0,wrap:0,stack:0};
const seen=new Set();
function measure(name){
 const root=roots.firstChild, width=innerWidth, height=innerHeight;
 const bad=(k,...args)=>{const id=k+':'+name;if(!(id in problems))problems[id]=args;counts[k]++;};
 for(const item of root.querySelectorAll('.table,.scroll,.arena,.spread,footer,.top,.duel-head,.opponent,.sheet-body,.hand,.desk,.choices,.reader,.tricks,.touch-tricks,.seals,.card,.phase-name,.intent')){
   if(!item.offsetWidth)continue;
   if(item.scrollWidth>item.clientWidth+2)bad('horiz',item.className,item.clientWidth,item.scrollWidth);
   if(item.classList.contains('table')&&item.scrollHeight>item.clientHeight+1)bad('table',item.clientHeight,item.scrollHeight);
 }
 for (const el of root.querySelectorAll('button')) {
   const r=el.getBoundingClientRect();
   if(!r.width)continue;
   if(r.width<43.96||r.height<43.96)bad('small',el.innerText.slice(0,32),r.width,r.height);
   if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)bad('wrap',el.innerText.slice(0,40),el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight);
   if((r.x<-.5||r.right>width+.5)&&!el.closest('.scroll')||r.y<-.5&&!el.closest('.scroll'))bad('stack',el.innerText.slice(0,22),r.x,r.right,r.y);
 }
 if(root.classList.contains('combat')&&height>width){
    const a=root.querySelector('.duel-head').offsetHeight,b=root.querySelector('.opponent').offsetHeight,d=root.querySelector('.turn-line').offsetHeight;
    if(a+b+d>height*.25)bad('mechanics',a,b,d);
    let h=root.querySelector('.play-area');
    if(h&&h.offsetHeight<Math.floor(height*.32))bad('big',h.offsetHeight);
 }
}
let pages=[];
for(let i=0;i<=path.steps.length;i++){
 const b=s.fight,k=s.page+'-'+s.chapter+'-'+(b?b.kind+b.stage+'-'+b.hand.length+'-'+b.ready+'-'+Tide.skills(s).length:s.place+'-'+s.scene+'-'+(s.world?.draft?.length||0)+'-'+(s.world&&!!Tide.zone(s).asked));
 if(!seen.has(k)){
    seen.add(k);roots.innerHTML=Tide.screen(s);measure(k);
 }
 if(i<path.steps.length)s=Tide.step(s,...path.steps[i][1]);
}
return {count:seen.size,problems,counts}
}"""
with sync_playwright() as app:
 try:b=app.chromium.launch(channel='msedge',headless=True)
 except Exception:b=app.chromium.launch(headless=True)
 for w,h in [(360,640),(390,844),(430,932),(1366,768),(1024,720),(1920,1080)]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,reduced_motion='reduce')
  p.on('pageerror', lambda e:ERRORS.append(str(e)))
  p.goto(file)
  p.evaluate("document.documentElement.classList.add('still')")
  stats=p.evaluate(test,route)
  print(w,stats['count'],stats['counts'])
  (here/('layout'+str(w)+'.json')).write_text(json.dumps(stats,ensure_ascii=False,indent=2),encoding='utf8')
  if stats['problems']:issues.append((w,len(stats['problems'])))
  if w in [360,1366]:
   for key in stats['counts']:
    group=[(k,v) for k,v in stats['problems'].items() if k.startswith(key+':')]
    if group: print(key,group[:3])
  if '--shots' not in sys.argv:p.close();continue
  views=['intro','origin','folio','area','chart','home','anchor','ready0','warning','battle-dummy','boss0-0','boss1-2','boss4-2','boss6-3','last0','last2','choice','ending']
  if w in [390,360,1366]:
   for n in views:
    ix=route["views"][n]
    p.evaluate("""([path,ix])=>{
       let state=Tide.start(path.initial.start);
       for(let i=0;i<ix;i++)state=Tide.step(state,...path.steps[i][1]);
       document.querySelector('#game').innerHTML=Tide.screen(state);
     }""",[route,ix])
    p.wait_for_timeout(60)
    p.screenshot(path=str(shots/(n+str(w)+'.png')))
  if w==390:
   for n in (10,32,64,84):
    p.evaluate("""([path,level])=>{
     let s=Tide.start(path.initial.start);
     for(let i=0;i<path.views.area;i++)s=Tide.step(s,...path.steps[i][1]);
     Tide.zone(s).tide=level;
     document.querySelector('#game').innerHTML=Tide.screen(s);
    }""",[route,n])
    p.wait_for_timeout(80)
    p.screenshot(path=str(shots/('fade'+str(n)+'.png')))
  p.close()
 b.close()
assert not ERRORS,ERRORS
assert not issues,issues
print('PASS layout')
