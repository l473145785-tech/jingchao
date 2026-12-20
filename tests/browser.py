"""Headless Edge checks for the unbundled V9 game. No server or npm install required."""
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
import json
import subprocess
import sys
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT.parent / "镜潮_截图" / "v9.1-验收"
OUT.mkdir(exist_ok=True,parents=True)
FILE = (ROOT / 'index.html').as_uri()
KEY = 'jingchao_save_v9'
ERRORS = []

def trace(seed=7,rig=0,level=1,policy='plan'):
    return json.loads(subprocess.check_output(['node','tests/trace.js',str(seed),str(rig),str(level),policy],cwd=ROOT))

def save(path, key):
    i = path["views"][key] if isinstance(key,str) else key
    return {**path['initial'], 'actions':[entry[1] for entry in path['steps'][:i]]}

def action(a, v=None):
    if v is None:
        return f'button[data-a="{a}"]'
    value = json.dumps(v,ensure_ascii=False,separators=(',',':'))
    return f"""button[data-a="{a}"][data-v='{value}']"""

def visible(page, a, v=None):
    selector = action(a, v) + ':visible'
    return page.locator('body:has(dialog[open]) #sheet ' + selector + ', body:not(:has(dialog[open])) #game ' + selector).first

def click(page,a,v=None,delay=0):
    visible(page,a,v).click(delay=delay)

def game_text(page):
    return page.locator('#game').evaluate("""el=>{
      const m = el.cloneNode(true);
      m.querySelectorAll('.score,.announce').forEach(e=>e.remove());
      return m.textContent;
    }""")

def screenshot(page,key):
    page.screenshot(path=str(OUT/(key+'.png')), animations='disabled')

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

class LocalGameServer(ThreadingHTTPServer):
    request_queue_size = 64

@contextmanager
def server():
    srv = LocalGameServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT)))
    worker = threading.Thread(target=srv.serve_forever,daemon=True)
    worker.start()
    try:
        yield 'http://127.0.0.1:' + str(srv.server_port) + '/'
    finally:
        srv.shutdown()
        srv.server_close()
        worker.join()

def observe(page):
    page.set_default_timeout(7500)
    page.on('pageerror',lambda e: ERRORS.append(str(e)))
    page.on('console',lambda m: ERRORS.append(m.text[:250]) if m.type=='error' else None)

def create(b, mobile=True, size=None):
    width,height = size or ((390,844) if mobile else (1366,768))
    ctx = b.new_context(viewport={'width':width,'height':height},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
    page=ctx.new_page()
    observe(page)
    return page

def restore(page,path,key,url=FILE):
    page.goto(url)
    page.evaluate("data => localStorage.setItem(Tide.storage.key,JSON.stringify(data))",save(path,key))
    page.reload()
    click(page,'#continue')

def current(page):
    return page.evaluate("JSON.parse(localStorage.getItem(Tide.storage.key))")

def go(page,a,v):
    if a == 'card':
        click(page,'#inspect',v)
        click(page,'card',v)
        return
    if a == 'skill':
        hot = '#forge' if v[0]=='forge' else 'skill'
        val = None if hot=='#forge' else v
        if not visible(page,hot,val).count():
            click(page,'#liberate' if v[0]=='release' else '#allSkills')
        if v[0]=='forge':
            click(page,'#forge')
            for n in v[1][:2]:
                click(page,'#material',n)
    elif a in ['task','rope','boost','rest','answer','path']:
        if not page.locator('#sheet[open]').count():
            click(page,'#camp' if a in ['boost','rest'] else '#riddle' if a=='answer' else '#kit')
    elif a=='skip':
        click(page,'#skip')
    target=visible(page,a,v)
    hold=target.evaluate("e=>e.classList.contains('hold')")
    target.click(delay=1580 if a=='write' else 710 if hold else 0)
    if a=='write': click(page,'#commit')
    if page.locator('#sheet[open]').count():
        click(page,'#close')

def journey(b,path,mobile,start=0):
    page=create(b,mobile)
    suffix='mobile' if mobile else 'pc'
    restore(page,path,start)
    seen=set()
    names=['origin','folio','training','exam','puzzle','duels','award','chart','arrival','area','warning','anchor','home','choice','ending','after','rewind',
           'boss1-2','boss2-2','boss3-1','boss4-2','boss5-2','boss6-3','full4','full6','ready0','last0','last1','last2']
    at={path['views'][k]:k for k in names if k in path['views']}
    for i,(name,(a,v)) in enumerate(path['steps']):
        if i<start: continue
        try:
            if i in at:
                screenshot(page,at[i]+'-'+suffix)
            if name not in seen and name in ('chart','arrival','anchor','choice','ending'):
                print(suffix, i, name,flush=True)
            seen.add(name)
            if a=='task' and not page.locator('#sheet[open]').count():
                click(page,'#kit')
                title=page.locator('#sheet-title').inner_text()
                if title not in seen:
                    seen.add(title)
                    screenshot(page,'kit-' + str(sum(' · ' in n for n in seen))+'-'+suffix)
            if name=='anchor' and not page.locator('.hold').count():
                raise AssertionError('missing hold')
            go(page,a,v)
            actual=page.evaluate("""() => {
              const actions=JSON.parse(localStorage.getItem(Tide.storage.key)).actions;
              return [actions.length,actions.at(-1)];
            }""")
            assert actual==[i+1,[a,v]],(actual,i+1,a,v)
            if i==path['views'].get('battle-road',path['views']['battle-boss'])+2:
                before=game_text(page)
                page.reload()
                click(page,'#continue')
                assert before==game_text(page),'resumed battle differs'
        except Exception:
            print('stopped',i,name,a,v,page.locator('body').inner_text()[:350],ERRORS,flush=True)
            screenshot(page,'failed-'+suffix)
            raise
    assert page.locator('.credits').count()==1
    screenshot(page,'credits-'+suffix)
    click(page,'#cycle')
    click(page,'#begin')
    data=current(page)
    assert data['start']['cycle']==2 and 'true' in data['start']['collection']
    assert data['start']['inherit']['keptTalent'] is not None and data['start']['inherit']['loops']>=2
    print('ok',suffix,len(path['steps'])-start,'commands, credits & next cycle',flush=True)
    page.context.close()

def smoke(b):
    path=trace()
    page=create(b,False)
    page.goto(FILE)
    page.evaluate("localStorage.setItem('jingchao_save_v3','previous progress')")
    click(page,'#settings')
    for a in ['#audio','#motion','#font']: click(page,a)
    page.keyboard.press('Escape')
    click(page,'#create')
    assert not page.locator(action('#rig')).count()
    click(page,'#level',2)
    click(page,'#begin')
    assert current(page)['start']['rig']==0 and current(page)['start']['level']==2
    click(page,'next')
    click(page,'next')
    page.keyboard.press('ArrowRight')
    assert '跟着倒影' in page.locator('#toast').inner_text()
    for key in ('ArrowLeft','ArrowRight','ArrowUp'): page.keyboard.press(key)
    page.locator('.hold').click(delay=50)
    assert page.locator('.hold').is_visible(),'short hold activated'
    page.locator('.hold').focus()
    page.keyboard.press('Enter')
    click(page,'#commit')
    assert '第一次回潮' in page.locator('h1').locator('..').inner_text()
    assert page.evaluate("localStorage.getItem('jingchao_save_v3')") == 'previous progress'
    restore(page,path,'origin')
    for n in range(3): click(page,'choose',0)
    click(page,'#deck',2)
    assert page.locator('.deck-row').count()>4
    click(page,'#close')
    click(page,'choose',2)
    assert current(page)['actions'][-1]==['choose',2]
    restore(page,path,'battle-dummy')
    before=current(page)
    rect=page.locator('.card').first.bounding_box()
    x=rect['x']+rect['width']/2
    y=rect['y']+rect['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x,y-70,steps=5)
    page.mouse.up()
    assert len(current(page)['actions'])==len(before['actions'])+1
    assert current(page)['actions'][-1]==['card',0]
    page.keyboard.press('1')
    assert page.locator('.card.selected').count() == 1
    page.keyboard.press('Escape')
    click(page,'#storage')
    original=current(page)
    with page.expect_download() as dl:
        click(page,'#download')
    downloaded=dl.value.path().read_text(encoding='utf8')
    assert json.loads(downloaded)==original
    page.fill('#save-in','{bad')
    click(page,'#import')
    assert '无法识别' in page.locator('.inline-error').inner_text()
    assert current(page)==original
    click(page,'#export')
    code=page.locator('#save-out').input_value()
    assert code.startswith('JC9.')
    click(page,'#back')
    page.fill('#save-in',code)
    click(page,'#import')
    click(page,'#replace')
    assert current(page)==original
    click(page,'#menu')
    click(page,'#storage')
    page.locator('#save-file').set_input_files({
        'name':'镜潮.json','mimeType':'application/json',
        'buffer':json.dumps(save(path,'chart')).encode('utf8')})
    click(page,'#replace')
    assert current(page)==save(path,'chart')
    click(page,'#menu')
    click(page,'#storage')
    click(page,'#recover')
    click(page,'#replace')
    assert current(page)==original
    page.context.close()
    print('ok input, settings, keyboard, drag, export, preview, invalid file, restore, isolation',flush=True)
    with server() as url:
        page=create(b)
        failures=[]
        page.context.on('requestfailed',lambda q:failures.append((q.url,q.failure)))
        print('testing offline installation',flush=True)
        page.goto(url)
        try:
            page.wait_for_function('!!navigator.serviceWorker.controller',timeout=25000)
        except Exception:
            print('registration',page.evaluate("""async()=>{
                const r=await navigator.serviceWorker.getRegistration();
                return [r?.installing?.state,r?.active?.state,await caches.keys()];
            }"""),failures,ERRORS,flush=True)
            raise
        count=page.evaluate("async () => (await (await caches.open((await caches.keys()).find(k=>k.startsWith('jingchao-v10:')))).keys()).length")
        assert count == 102,count
        print('offline controller active,',count,'files',flush=True)
        page.context.set_offline(True)
        page.reload()
        assert page.evaluate("""async()=>{
          const img=new Image();
          img.src='assets/scenes-hd/rings3.webp';
          await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('HD fallback timed out')),7500))]);
          return img.naturalWidth===460;
        }""")
        page.locator(action('#create')).tap()
        page.locator(action('#begin')).tap()
        old=current(page)
        assert old and old['actions']==[]
        click(page,'next')
        click(page,'next')
        second=page.context.new_page()
        observe(second)
        second.goto(url+'index.html')
        click(second,'#continue')
        click(second,'flee',0)
        click(page,'flee',0)
        assert page.locator('#alert').is_visible() and '另一页面' in page.locator('#alert').inner_text()
        assert current(page)==current(second)
        second.close()
        page.context.close()
        print('ok cached',count,'files, offline reload, second tab conflict',flush=True)
        page=create(b)
        page.add_init_script("""Storage.prototype.setItem=function() {
          throw new DOMException('out of space','QuotaExceededError')
        }""")
        page.goto(url)
        click(page,'#create')
        click(page,'#begin')
        click(page,'next')
        assert '空间不足' in page.locator('#alert').inner_text()
        click(page,'#menu')
        click(page,'#storage')
        click(page,'#export')
        assert page.locator('#save-out').input_value().startswith('JC9.')
        page.context.close()
        print('ok quota failure with in-memory export',flush=True)

def sizes(b):
    path=trace()
    page=create(b)
    page.goto(FILE)
    page.evaluate("""path=>{
        const {initial,views,steps}=path;
        let s=Tide.start(initial.start);
        window.examples={title:Tide.ui.title(null,false),create:Tide.ui.create({rig:1,level:1,cycle:1},false)};
        const ids = new Map(Object.entries(views).map(([key,i])=>[i,key]));
        for(let i=0;i<=steps.length;i++) {
          if(ids.has(i)) examples[ids.get(i)]=Tide.screen(s);
          if(s.page==='area'&&s.world.zones[s.place].asked) examples['asked'+s.chapter]=Tide.screen(s);
          if(s.fight && s.fight.hand.length===6) examples['six'+s.fight.w]=Tide.screen(s);
          if(i<steps.length) s=Tide.step(s,...steps[i][1]);
        }
        examples.continue=Tide.ui.title(s,true);
    }""",path)
    problems={}
    for w,h in [(320,568),(360,640),(390,844),(430,932),(768,1024),(844,390),(1024,768),(1366,768),(1920,1080)]:
        page.set_viewport_size({'width':w,'height':h})
        got=page.evaluate("""()=>{
          const root=document.querySelector('#game'), errors={};
          function problem(k,key,metric) { if(!errors[k]) errors[k]=[key,metric] }
          for(const [key,html] of Object.entries(examples)) {
            root.innerHTML=html;
            const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
            const box=sel=>root.querySelector(sel)?.getBoundingClientRect();
            for(const el of root.querySelectorAll('button,.desk,.chapter,.top,.hand,.scroll,.active-rig,.values,footer,.guidance,.reader,.spread,.arena')) {
              const r=el.getBoundingClientRect();
              if(!r.width) continue;
              const name=el.className;
              const ornament=el.matches('.enter,.node-link');
              const parent=el.closest('.star-map')?.getBoundingClientRect();
              const caption=el.querySelector(':scope > span')?.getBoundingClientRect();
              if(parent&&caption&&(caption.left<parent.left-1||caption.right>parent.right+1||caption.bottom>parent.bottom+1)) problem('map caption',key,[caption.left,caption.right,caption.bottom]);
              if(r.right>vw+1 || r.left < -1 || !ornament && el.scrollWidth > el.clientWidth + 3) problem(name+'-x',key,[r.x,r.right,el.clientWidth,el.scrollWidth]);
              if(el.matches('footer,.top') && r.bottom>vh+1) problem(name+'-y',key,[r.y,r.bottom,vh]);
            }
            if(box('.controls')?.bottom>vh+1)problem('controls too low',key,box('.controls').bottom);
            if(box('.brand')?.bottom>box('.opening')?.top-4)problem('title overlap',key,[box('.brand').bottom,box('.opening').top]);
            if(box('.scroll')?.height<95)problem('scroll too small',key,box('.scroll').height);
            if(box('.intent')?.y<box('.enemy')?.bottom && box('.intent').x < box('.enemy').right)problem('intent overlap',key,[box('.intent').y,box('.enemy').bottom]);
          }
          return errors;
        }""")
        if got: problems[(w,h)]=got
        if w in [320,390,844,1366]:
            for scene in (['title','create','six4','last2','choice','chart'] if w in [320,844] else ['create','last2','choice','chart']):
                page.evaluate("key=>document.querySelector('#game').innerHTML=examples[key]",scene)
                screenshot(page,scene+'-'+str(w))
        print('checked',w,h,got or 'ok',flush=True)
    assert not problems,problems
    print(page.evaluate("Object.keys(examples).length"),'screen states each',flush=True)
    page.context.close()

def extras(b):
    path=trace()
    page=create(b,True)
    restore(page,path,'chart')
    click(page,'supply')
    assert current(page)['actions'][-1][0]=='supply'
    restore(page,path,'zone4-0')
    click(page,'#camp')
    click(page,'#shop')
    for i in range(4):
        click(page,'trade',i)
    click(page,'equip',3)
    assert '请先换下' in page.locator('#toast').inner_text()
    click(page,'equip',1)
    click(page,'equip',3)
    click(page,'#deck',-1)
    assert '刻名' in page.locator('#sheet').inner_text()
    click(page,'#close')
    click(page,'ask')
    click(page,'listen')
    click(page,'listen')
    assert '被改写的真相' in page.locator('#game').inner_text()
    page.reload()
    click(page,'#continue')
    assert '被改写的真相' in page.locator('#game').inner_text()
    click(page,'#map')
    click(page,'#realm',0)
    click(page,'visit',0)
    click(page,'#map')
    click(page,'#realm',0)
    assert page.locator(action('visit',0)).is_disabled()
    click(page,'#close')
    restore(page,path,'battle-dummy')
    click(page,'#menu')
    click(page,'#settings')
    click(page,'#quick')
    click(page,'#close')
    n=len(current(page)['actions'])
    page.locator('.card').first.click(delay=530)
    assert page.locator('.card.selected').count()==1
    assert len(current(page)['actions'])==n
    click(page,'#inspect',0)
    assert len(current(page)['actions'])==n+1
    restore(page,path,'choice')
    page.locator(action('write','stop')).click(delay=150)
    assert page.locator('.paper').count()==1
    # 拖出世界线卷即使再返回也必须取消；长按只打开确认框，尚未落笔。
    original=current(page)
    card=visible(page,'write','stop').bounding_box()
    x,y=card['x']+card['width']/2,card['y']+card['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(card['x']-2,y)
    page.mouse.move(x,y)
    page.wait_for_timeout(1550)
    page.mouse.up()
    assert not page.locator('#sheet[open]').count() and current(page)==original
    click(page,'write','stop',delay=1560)
    assert current(page)==original
    click(page,'#close')
    click(page,'write','stop',delay=1560)
    click(page,'#commit')
    assert '不上不下的潮' in page.locator('h1').inner_text()
    click(page,'retry')
    assert page.locator(action('#skip')).count()==1
    restore(page,path,'choice')
    click(page,'write','restart',delay=1560)
    click(page,'#commit')
    assert '第八次重开' in page.locator('h1').inner_text()
    restore(page,path,'choice')
    for _ in range(6): click(page,'hesitate')
    assert '不上不下的潮' in page.locator('h1').inner_text()
    restore(page,path,'last2')
    for _ in range(4):
        if page.locator('.ending').count(): break
        click(page,'end')
    assert '溢界' in page.locator('h1').inner_text()
    click(page,'retry')
    assert page.locator(action('#skip')).count()==1
    page.context.close()
    print('ok trade, equip, extra clues, aid, quick play, every alternative ending and retry',flush=True)

def reading(b):
    path=trace(8,1,0,'story')
    page=create(b,True,(360,640))
    def contents():
        click(page,'#menu')
        click(page,'#journal')
    def check_sheet():
        problems=page.locator('#sheet').evaluate("""sheet=>{
            const bad=[];
            for (const e of sheet.querySelectorAll('.sheet-body,.sheet-top,.btn,summary')) {
              const r=e.getBoundingClientRect();
              if(!r.width||!r.height)continue;
              if(e.scrollWidth>e.clientWidth+2||r.left<0||r.right>innerWidth+.5)bad.push(e.outerHTML.slice(0,100));
              if(e.matches('summary,.btn')&&(r.width<43.96||r.height<43.96))bad.push(e.innerText.slice(0,66));
            }
            return bad;
        }""")
        assert not problems,problems[:4]
    restore(page,path,'preface')
    contents()
    assert not page.locator('.shelf,.read-back,'+action('#reread')+','+action('#revisit')).count()
    click(page,'#close')
    restore(page,path,'folio')
    click(page,'#menu')
    click(page,'#settings')
    click(page,'#font')
    click(page,'#close')
    assert 'large' in page.locator('html').get_attribute('class')
    page.locator('.scroll').evaluate("e=>e.scrollTop=e.scrollHeight")
    click(page,'read')
    assert not page.locator('.scroll').evaluate('e=>e.scrollTop')
    click(page,'previous')
    contents()
    check_sheet()
    assert page.locator(action('#reread')).count()==1 and not page.locator(action('#revisit',1)).count()
    assert not page.locator('.shelf blockquote').count()
    click(page,'#revisit',0)
    assert '白潮停了三秒' in page.locator('#sheet').inner_text()
    check_sheet()
    click(page,'#back')
    click(page,'#reread',[0,0])
    assert not page.locator('#sheet '+action('#reread')).count()
    click(page,'#close')
    restore(page,path,'credits')
    original=current(page)
    contents()
    check_sheet()
    assert page.locator(action('#reread')).count()==35
    assert page.locator('details[name="volumes"]').count()==7
    assert page.locator('details[name="volumes"][open]').count()==1
    screenshot(page,'shelf-360')
    click(page,'#revisit',1)
    assert '她把手往你手里一放' in page.locator('#sheet').inner_text()
    click(page,'#back')
    page.locator('details[name="volumes"] summary').first.click()
    click(page,'#reread',[0,0])
    for i in range(35):
        j,k=divmod(i,5)
        if i:click(page,'#reread',[j,k])
        check_sheet()
        if i==0:screenshot(page,'reading-360')
        assert page.locator('.read-back').count()==4
        assert page.locator('#sheet-title').inner_text()==page.evaluate('([i,j])=>Tide.books[i].chapters[j].heading',[j,k])
        if k==4:assert page.locator('blockquote.letter').count()==1
    click(page,'#reread',[6,3])
    click(page,'#back')
    assert page.locator('#sheet-title').inner_text()=='旅程手记'
    assert '墙退以后' in page.locator('details[name="volumes"][open] summary').inner_text()
    click(page,'#companions')
    check_sheet()
    assert page.locator('.companion').count()==18
    screenshot(page,'companions-360')
    click(page,'#close')
    assert original==current(page)
    click(page,'#cycle')
    click(page,'#begin')
    contents()
    click(page,'#history')
    assert '二十一年前' in page.locator('#sheet').inner_text() and '未寄出的便条' in page.locator('#sheet').inner_text()
    click(page,'#close')
    restore(page,path,'zone2-0')
    click(page,'#camp')
    click(page,'salve')
    click(page,'fragment')
    click(page,'#gearbox')
    check_sheet()
    click(page,'gear',0)
    click(page,'wear',0)
    assert current(page)['actions'][-4:]==[['salve',None],['fragment',None],['gear',0],['wear',0]]
    screenshot(page,'gear-360')
    click(page,'#close')
    assert '浊灵界' in game_text(page)
    page.context.close()
    print('ok opening, large text, 35 sections, 7 letters, journal navigation, 18 contacts, second cycle and gear',flush=True)

def main():
    mode = sys.argv[1] if len(sys.argv)>1 else 'all'
    with sync_playwright() as pw:
        try: b=pw.chromium.launch(channel='msedge',headless=True)
        except Exception: b=pw.chromium.launch(headless=True)
        if mode in ['mobile','all']:
            journey(b,trace(),True,int(sys.argv[2]) if len(sys.argv)>2 else 0)
        if mode in ['pc','all']:
            journey(b,trace(16,2,1,'direct'),False,int(sys.argv[2]) if len(sys.argv)>2 else 0)
        if mode in ['smoke','all']:
            smoke(b)
        if mode in ['story','all']:
            journey(b,trace(8,1,0,'story'),True,int(sys.argv[2]) if len(sys.argv)>2 else 0)
        if mode in ['extras','all']:
            extras(b)
        if mode in ['reading','all']:
            reading(b)
        if mode in ['sizes','all']:
            sizes(b)
        b.close()
    assert not ERRORS,ERRORS
    print('PASS',mode,flush=True)

if __name__=='__main__': main()
