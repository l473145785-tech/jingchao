"""Build two web targets from local, unpublished triptychs. Usage: python tools/scenes.py <art-folder>."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess as sp
import sys

game=Path(__file__).resolve().parents[1]
root=Path(sys.argv[1]).resolve()
keys=['serca','rings','mist','dew','fate','thorn','forge','wall','finale']
def pack(data):
    i,n,w,h,folder=data
    name=keys[i]+str(n)
    src=(['s0','s1'][n//3] if i==0 else ['f0','f1'][n//3] if i==8 else f'w{i}'+('a' if n<3 else 'b'))
    filt=f'crop=464:1008:{512*(n%3)+24}:8,scale={w}:{h}:flags=lanczos'
    target=game/'assets'/folder/(name+'.webp')
    target.parent.mkdir(exist_ok=True)
    q=82 if w==460 else 74
    for _ in range(8):
        sp.run(['ffmpeg','-loglevel','error','-y','-i',str(root/(src+'.png')),'-vf',filt,'-pix_fmt','yuv420p','-c:v','libwebp','-quality',str(q),'-compression_level','5',str(target)],check=True)
        size=target.stat().st_size
        if size<=139880: break
        q=max(35,q-max(2,int((size-135000)/3500)))
    assert size<=140000,(name,size,q)
    return name,size
sets=[(460,998,'scenes'),(660,1434,'scenes-hd')]
css='/* 按显示密度选图。区域、立绘和头像均由当前画面按需解码。 */\n'
for w,h,folder in sets:
    with ThreadPoolExecutor(5) as pool:
        names=dict(pool.map(pack,[(i,j,w,h,folder) for i in range(9) for j in range(6)]))
    print(folder,len(names),sum(names.values()),min(names.values()),max(names.values()),[sum(v for k,v in names.items() if k.startswith(n) and k[-1]!='5') for n in keys])
    sheets=''.join('[data-scene="'+name+'"]>i{background-image:url(assets/'+folder+'/'+name+'.webp)}\n' for name in names)
    css+=sheets if w==460 else '@media(min-resolution:1.5dppx){\n'+sheets+'}\n'
sp.run(['ffmpeg','-loglevel','error','-y','-i',str(root/'cover.png'),'-vf','crop=1668:938:2:2','-c:v','libwebp','-quality','86','-compression_level','5',str(game/'assets/tide.webp')],check=True)
art=game/'art.css'
cast=art.read_text(encoding='utf8').partition('/* Cast */')[2] if art.exists() else ''
art.write_text(css+'/* Cast */'+cast,encoding='utf8',newline='\n')
