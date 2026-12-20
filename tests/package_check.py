"""Check both ZIPs against source and open the extracted files without network access."""
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from time import perf_counter
from zipfile import ZipFile
import sys
import json
from playwright.sync_api import sync_playwright

from browser import ROOT, ERRORS, click, create, current, trace, save

sys.path.insert(0, str(ROOT / 'tools'))
from build import NAME, OUTPUT, project_files, portable, worker, runtime

def unpack(archive, target):
    with ZipFile(archive) as z:
        assert z.testzip() is None
        assert len(z.namelist()) == len(set(z.namelist()))
        for member in z.namelist():
            item = PurePosixPath(member)
            assert not item.is_absolute() and '..' not in item.parts
            assert (target / item).resolve().is_relative_to(target.resolve())
        z.extractall(target)
        return set(z.namelist())

def check_file(b,path,reference,is_single):
    page = create(b,mobile=is_single)
    requests=[]
    page.on('request',lambda req:requests.append(req.url))
    page.context.set_offline(True)
    started=perf_counter()
    page.goto(path.as_uri())
    assert page.title()=='镜潮 · 七界救世'
    assert page.locator('.title-screen').count()==1
    assert page.evaluate("document.documentElement.hasAttribute('data-portable')")==is_single
    click(page,'#create')
    assert page.locator('button[data-a="#begin"]').is_visible()
    elapsed=round((perf_counter()-started)*1000)
    print(path.name, 'offline cold navigation through first click', elapsed, 'ms',flush=True)
    assert elapsed<3000,('check startup target on this host',elapsed)
    click(page,'#begin')
    click(page,'next')
    assert page.locator('h1').inner_text()=='旧三号镜廊'
    atlas=page.evaluate("""async sources=>{
      const results=[],urls=new Set();
      function walk(rules) {
        for(const rule of rules) {
          if(rule.cssRules)walk(rule.cssRules);
          const v=rule.style?.backgroundImage;
          if(v&&v.startsWith('url('))urls.add(v.slice(5,-2));
        }
      }
      // Linked file: stylesheets are opaque origins. Only inspect inline rules on the portable page.
      if(sources)for(const path of sources)urls.add(new URL(path,document.baseURI).href);
      else for(const sheet of document.styleSheets)walk(sheet.cssRules);
      const list=[...urls];
      for(let i=0;i<list.length;i+=6)await Promise.all(list.slice(i,i+6).map(async url=>{
        const img=new Image();
        img.src=url;
        await img.decode();
        results.push([img.naturalWidth,img.naturalHeight]);
      }));
      return results;
    }""",None if is_single else runtime()[1])
    assert len(atlas)==(80 if is_single else 134),len(atlas)
    assert atlas.count([460,998])==54
    assert atlas.count([660,1434])==(0 if is_single else 54)
    assert atlas.count([960,480])==7
    assert atlas.count([1216,608])==8
    assert atlas.count([912,684])==8
    click(page,'#menu')
    click(page,'#storage')
    page.locator('#save-file').set_input_files({
      'name':'同一局.json','mimeType':'application/json','buffer':json.dumps(save(reference,'last2')).encode()
    })
    click(page,'#replace')
    assert '共鸣' in page.locator('.combat').inner_text()
    page.reload()
    click(page,'#continue')
    assert current(page)==save(reference,'last2')
    assert '洛泽' in page.locator('.combat h1').inner_text()
    click(page,'#menu')
    click(page,'#title')
    click(page,'#practice')
    click(page,'#spar',[0,1])
    click(page,'#inspect',0)
    click(page,'card',0)
    click(page,'end')
    assert current(page)==save(reference,'last2')
    if is_single:
        assert all(req==path.as_uri() or req.startswith('data:') for req in requests),[r[:120] for r in requests[:5]]
    else:
        assert all(req.startswith(path.parent.as_uri()) or req.startswith('data:') for req in requests)
    page.context.close()
    print('ok',path.name,'offline title, first chapter, all atlases, imported final battle and resumed',flush=True)

def main():
    assert (ROOT/'sw.js').read_text(encoding='utf-8')==worker(),'sw.js is out of date'
    reference=trace()
    with TemporaryDirectory(prefix='镜潮 交付验收 ',dir=OUTPUT) as directory:
        dest=Path(directory)
        files=unpack(OUTPUT / (NAME + '-源码.zip'),dest)
        expected={'jingchao-v9/'+p.relative_to(ROOT).as_posix() for p in project_files()}
        assert files==expected
        for k in expected:
            assert (dest/k).read_bytes()==ROOT.joinpath(*PurePosixPath(k).parts[1:]).read_bytes()
        files=unpack(OUTPUT / (NAME + '-试玩.zip'),dest)
        assert files=={NAME+'.html','打开方法.txt'}
        single=dest / (NAME+'.html')
        assert single.read_bytes()==portable()==(OUTPUT/single.name).read_bytes()
        with sync_playwright() as pw:
            try:b=pw.chromium.launch(channel='msedge',headless=True)
            except Exception:b=pw.chromium.launch(headless=True)
            check_file(b,single,reference,True)
            check_file(b,dest/'jingchao-v9'/'index.html',reference,False)
            b.close()
    assert not ERRORS,ERRORS
    print('PASS release',len(expected),'source files')

if __name__=='__main__': main()
