"""Produce a double-click HTML build and two shareable ZIP files, using Python 3 only."""
from pathlib import Path
import base64
import re
import hashlib
import json
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'release'
NAME = '镜潮-七界救世-V9.1'


def data_url(filename):
    path = ROOT / filename
    mime = {'.webp': 'image/webp', '.svg': 'image/svg+xml'}[path.suffix]
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def source(filename):
    return (ROOT / filename).read_text(encoding='utf-8')

def runtime():
    html = source('index.html')
    shell = ['index.html','manifest.webmanifest','assets/seal.svg']
    shell.extend(re.findall(r'<link rel="stylesheet" href="([^"]+)"',html))
    shell.extend(re.findall(r'<script src="([^"]+)"',html))
    art = sorted(set(re.findall(r'url\((assets/[\w/-]+\.webp)\)',source('style.css')+source('art.css'))))
    if len(art)<133 or len(shell)!=len(set(shell)):
        raise ValueError('Check stylesheet assets or duplicate scripts')
    return shell,art

def worker():
    shell,art = runtime()
    template = source('tools/sw.template.js')
    fingerprint = hashlib.sha256(template.encode('utf-8'))
    for name in shell+art:
        fingerprint.update(name.encode('utf-8'))
        raw=(ROOT/name).read_bytes()
        if name in shell: raw=raw.replace(b'\r\n',b'\n')
        fingerprint.update(raw)
    version=re.search(r"T.version\s*=\s*'([^']+)'",source('data/rules.js'))[1]
    manifest = {'VERSION':version+'-'+fingerprint.hexdigest()[:12],'SHELL':shell,
                'ART':[a for a in art if '/scenes-hd/' not in a],
                'DENSITY':[a for a in art if '/scenes-hd/' in a]}
    for key,data in manifest.items():
        template=template.replace('__'+key+'__',json.dumps(data,ensure_ascii=False,indent=2))
    return template

def portable():
    doc = source('index.html')
    css = source('style.css')+'\n'+source('art.css')
    # 单文件只嵌入一档主图，保留桌面、手机共用的 460 x 998 基础版。网页端按屏幕密度选图。
    css = re.sub(r'@media\(min-resolution:1\.5dppx\)\{.*?\n\}\n','',css,flags=re.S)
    css = re.sub(r'url\((assets/[\w/-]+\.webp)\)',lambda m:'url('+data_url(m[1])+')',css)
    doc = doc.replace('<link rel="stylesheet" href="art.css">','')
    doc = doc.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-portable>')
    doc = doc.replace('href="assets/seal.svg"', 'href="' + data_url('assets/seal.svg') + '"')
    doc = re.sub(r'^  <link rel="(?:manifest|preload)"[^\n]*\n', '', doc, flags=re.MULTILINE)
    doc = doc.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')

    def inline(m):
        src = (ROOT / m[1]).read_text(encoding='utf-8')
        return '<script>\n' + src.replace('</script', '<\\/script') + '\n</script>'

    doc = re.sub(r'<script src="((?:data|js)/[\w-]+\.js)"></script>', inline, doc)
    if '<script src=' in doc or 'url(assets/' in doc or 'rel="stylesheet"' in doc or '<link rel="manifest"' in doc:
        raise ValueError('A local dependency was not included')
    if doc.count('data:image/webp;base64,') != len([a for a in runtime()[1] if '/scenes-hd/' not in a]):
        raise ValueError('Check atlas and title image references')
    if '<html lang="zh-CN" data-portable>' not in doc:
        raise ValueError('Standalone marker missing')
    return doc.encode('utf-8')


def put(z, name, content):
    info = zipfile.ZipInfo(name)
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o100644 << 16
    z.writestr(info, content)


def project_files():
    shell,art = runtime()
    for f in shell+art+['sw.js','README.md','.gitignore','CHANGELOG.md']:
        yield ROOT/f
    for folder,extensions in [('tools',{'.py','.js','.cjs'}),('tests',{'.py','.js'}),('docs',{'.md','.txt','.json'})]:
        for path in sorted((ROOT / folder).rglob('*')):
            if path.is_file() and path.suffix in extensions:
                yield path

def build():
    (ROOT/'sw.js').write_text(worker(),encoding='utf-8',newline='\n')
    if '--worker' in sys.argv:
        print('sw.js',sum(map(len,runtime())),'static paths')
        return
    OUTPUT.mkdir(exist_ok=True)
    html = portable()
    single = OUTPUT / (NAME + '.html')
    single.write_bytes(html)
    play = OUTPUT / (NAME + '-试玩.zip')
    readme = (
        '《镜潮 · 七界救世》V9.1 试玩版\r\n\r\n'
        '解压后，用 Edge 或 Chrome 打开同目录的 HTML。可离线游玩，不必安装。\r\n'
        '标题点「试招」可直达七位首领和洛泽，随意切换三副牌，不会覆盖剧情存档。\r\n'
        '主线初玩建议选「简易」。各区可追问并清除错位，随后与同伴同行。手记可重读。\r\n'
        '终章落笔要按住 1.5 秒再确认，移出按钮会取消。\r\n'
        '点牌看详情，再点一次打出，也可以向上划。长按操作等按钮亮起再松手。\r\n'
        '方向键逃生，数字键选牌，E 结束回合。设置里可以开启单击出牌。\r\n'
        '进度保存在本机浏览器。更换文件位置、浏览器、设备或版本以前，请先从菜单下载存档。\r\n'
        '如聊天软件只显示源代码或空白页，请保存文件后在系统浏览器中打开。\r\n'
    )
    with zipfile.ZipFile(play,'w') as z:
        put(z, single.name, html)
        put(z, '打开方法.txt', readme.encode('utf-8-sig'))
    source = OUTPUT / (NAME + '-源码.zip')
    with zipfile.ZipFile(source,'w') as z:
        for path in project_files():
            put(z, 'jingchao-v9/' + path.relative_to(ROOT).as_posix(), path.read_bytes())
    for path in [single,play,source]:
        print(path.name, path.stat().st_size, 'bytes')


if __name__ == '__main__':
    build()
