"""Check real clicks, battle animation frames and sound envelopes in a fresh browser."""
import base64
import json
import sys
import wave
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import ROOT, FILE, OUT, create, observe, click, ERRORS, save, trace

FPS=30
# Advance the real renderer on a controlled time axis. Browsers keep their own CSS animation clocks.
CLOCK=r"""()=>{
  const timers=new Map(),pending=new Map(),born=new WeakMap();
  let seq=0,now=0;
  window.cues=[];
  window.requestAnimationFrame=fn=>{pending.set(++seq,fn);return seq};
  window.cancelAnimationFrame=id=>pending.delete(id);
  window.setTimeout=(fn,ms,...a)=>{timers.set(++seq,{t:now+ms,fn,a});return seq};
  window.clearTimeout=id=>timers.delete(id);
  window.jump=t=>{
    now=t;
    for(const [id,q] of [...timers])if(t>=q.t&&timers.delete(id))q.fn(...q.a);
    for(const [id,fn] of [...pending])if(pending.delete(id))fn(t);
  };
  window.freezeStyles=()=>{
    for(const a of document.getAnimations()){
      if(!born.has(a)){
        born.set(a,now);
        a.pause();
      }
      a.currentTime=now-born.get(a);
    }
  };
  const voices=window.mixer=Tide.voices;
  Tide.voices=ctx=>{
    const play=voices(ctx);
    return (...args)=>{cues.push([now,...args]);play(...args)};
  };
  window.press=(a,v=null)=>{
    const el=[...(document.querySelector('#sheet[open]')||document.querySelector('#game')).querySelectorAll('button')].find(b=>
      b.dataset.a===a&&JSON.stringify(v)===b.dataset.v&&!b.disabled&&b.offsetWidth);
    if(!el||document.querySelector('.busy'))throw Error('Unavailable '+a+' '+JSON.stringify(v)+' at '+now);
    el.click();
  };
}"""

AUDIO=r"""async end=>{
  const rate=44100;
  const ctx=new OfflineAudioContext(2,Math.ceil(rate*end/1000),rate);
  // Replay the very same cue parameters into the game's mixer at their recorded offsets.
  let at=0;
  const clocked=new Proxy(ctx,{get(o,p){
    if(p==='currentTime')return at;
    const v=o[p];
    return typeof v==='function'?v.bind(o):v;
  }});
  const play=mixer(clocked);
  for(const [ms,...a] of cues){at=ms/1000;play(...a)}
  const audio=await ctx.startRendering(),frames=audio.length;
  const out=new Int16Array(frames*2),levels=[];
  for(let ch=0;ch<2;ch++){
    const buf=audio.getChannelData(ch);
    let peak=0,energy=0;
    for(let j=0;j<frames;j++){
      const s=buf[j];
      peak=Math.max(peak,Math.abs(s));energy+=s*s;
      out[j*2+ch]=Math.round(32767*Math.max(-1,Math.min(1,s)));
    }
    levels.push([peak,Math.sqrt(energy/frames)]);
  }
  let raw='';
  const bytes=new Uint8Array(out.buffer);
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return {rate,levels,pcm:btoa(raw)};
}"""

def framecheck(b,movie=None,portable=None):
    path=movie or OUT/'打击验收'
    path.mkdir(exist_ok=True,parents=True)
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2 if movie else 1,
                      is_mobile=True,has_touch=True,reduced_motion='no-preference')
    page=ctx.new_page()
    observe(page)
    page.on('console',lambda m:ERRORS.append(m.text) if m.type=='warning' and '跳过' in m.text else None)
    page.goto(portable.as_uri() if portable else FILE)
    page.evaluate(CLOCK)
    frame=0
    def step(n,shots=None):
        nonlocal frame
        for j in range(n):
            page.evaluate('t=>{jump(t);queueMicrotask(freezeStyles)}',frame*1000/FPS)
            if movie:
                page.screenshot(path=path/('%05d.jpg'%frame),type='jpeg',quality=96,timeout=15000)
            if shots and j in shots:
                name=shots[j]
                page.screenshot(path=path/(name+'.png'),timeout=15000)
                if name.startswith('hit-'):
                    result=page.evaluate("""()=>{
                      const c=document.querySelector('canvas.effects');
                      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                      const pixels=data.filter((x,i)=>i%4===3&&x>30).length;
                      const field=document.querySelector('.stage');
                      return [field.classList.contains('playing')&&!field.querySelector('.scored'),pixels,field.querySelector('.announce').textContent,
                              field.querySelector('.camera').style.transform,field.querySelector('.flashed')?.className];
                    }""")
                    assert result[0] and result[1]>100 and result[2] and result[3] and 'NaN' not in result[3],(name,result)
                    snapshots={'hit-one':(3,1),'hit-guard':(2,6),'hit-boss':(2,0)}
                    if name in snapshots:
                        assert int(page.locator('.energy b').inner_text())==snapshots[name][0]
                        assert int(page.locator('.gui-shield').inner_text())==snapshots[name][1]
                    print(name,result,flush=True)
            frame+=1
    def press(a,v=None):
        page.evaluate('([a,v])=>press(a,v)',[a,v])
    def act(k,anticipate=15,rest=31,shots=None):
        press('#inspect',k)
        step(anticipate)
        press('card',k)
        step(rest,shots)
    step(25)
    press('#practice')
    step(19)
    press('#spar',[0,1])
    step(26,{23:'duel'})
    act(0,16,31,{3:'card',7:'hit-one',11:'hit-two',14:'recoil'})
    act(0,13,29,{5:'hit-guard'})
    press('end')
    step(51,{6:'warn',11:'hit-boss',16:'pain',27:'hit-return',49:'after'})
    press('skill',['break',None])
    step(30,{6:'hit-break'})
    act(1,11,42,{8:'hit-echo'})
    assert page.evaluate('!document.querySelector("#game.busy")')
    assert not page.evaluate('localStorage.getItem(Tide.storage.key)')
    if movie:
        for opponent,rig,index in [(5,0,1),(6,2,5),(7,0,3)]:
            press('#practice')
            step(9)
            press('#sample',rig)
            step(7)
            press('#spar',[opponent,rig])
            step(18)
            act(index,11,39,{7:'hit-finale'+str(opponent)})
            press('end')
            step(48,{11:'hit-incoming'+str(opponent)})
        press('#title')
        step(33)
    cues=page.evaluate('cues')
    assert sum(1 for q in cues if q[1]=='hit' and q[3]==1)>=3
    assert any(q[1]=='hit' and q[3]==-1 for q in cues)
    assert {'wind','warn','guard','break','draw'}<=set(q[1] for q in cues)
    (path/'cues.json').write_text(json.dumps(cues,ensure_ascii=False,indent=1),encoding='utf8')
    data=page.evaluate(AUDIO,frame*1000/FPS)
    for peak,rms in data['levels']:
        assert .07<peak<=1 and .002<rms<.32,(peak,rms)
    with wave.open(str(path/'combat.wav'),'wb') as f:
        f.setparams((2,2,data['rate'],0,'NONE','none'))
        f.writeframes(base64.b64decode(data['pcm']))
    assert not page.evaluate('localStorage.getItem(Tide.storage.key)')
    print('native renderer',frame,'ticks,',len(cues),'cues, channel peak and RMS',data['levels'],flush=True)
    ctx.close()

def livecheck(b):
    page=create(b,True)
    page.emulate_media(reduced_motion='no-preference')
    page.on('console',lambda m:ERRORS.append(m.text) if m.type=='warning' and '跳过' in m.text else None)
    page.goto(FILE)
    fixture=save(trace(),'area')
    page.evaluate("s=>localStorage.setItem(Tide.storage.key,JSON.stringify(s))",fixture)
    page.reload()
    page.evaluate("""()=>{
      const orig=Tide.voices;
      window.live=[];
      window.statuses=[];
      Tide.voices=ctx=>{
        const fn=orig(ctx);
        return (...a)=>{live.push(a);statuses.push(ctx.state);fn(...a)};
      };
    }""")
    for i in range(8):
        click(page,'#practice')
        click(page,'#spar',[i,1])
        page.evaluate('live.length=0')
        click(page,'end')
        page.wait_for_function('!document.querySelector("#game.busy")')
        seq=page.evaluate('live')
        assert any(k[0]=='warn' for k in seq) and any(k[0]=='hit' and k[3]==i for k in seq),(i,seq)
        assert page.evaluate('JSON.parse(localStorage.getItem(Tide.storage.key))')==fixture
        click(page,'#title')
    assert page.evaluate("statuses.includes('running')")
    click(page,'#audio')
    click(page,'#practice')
    click(page,'#spar',[0,1])
    page.evaluate('live.length=0')
    click(page,'#inspect',0)
    click(page,'#inspect',0)
    page.wait_for_function('!document.querySelector("#game.busy")')
    assert page.evaluate('live')==[]
    click(page,'#title')
    click(page,'#continue')
    assert '环渣场' in page.locator('#game').inner_text()
    page.context.close()
    print('live 8 enemy turns, Web Audio running, mute, intact save',flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        try:b=pw.chromium.launch(channel='msedge',headless=True)
        except Exception:b=pw.chromium.launch(headless=True)
        if len(sys.argv)>1 and sys.argv[1]=='--frames':
            framecheck(b,Path(sys.argv[2]).resolve(),Path(sys.argv[3]).resolve() if len(sys.argv)>3 else None)
        else:
            framecheck(b)
            livecheck(b)
        b.close()
    assert not ERRORS,ERRORS
    print('PASS battle feedback')
