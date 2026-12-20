// Game-specific ffmpeg atlas compiler, invoked from the source root of Mirror Tide.
// Finds the shallowest alpha gutters, registers feet, and packs frames into n x n tiles.
const fs=require('node:fs'),path=require('node:path'),proc=require('node:child_process');
if (!process.argv[2]) throw Error('node tools/cast.cjs <art-folder> [--rebuild] [--only portraits0]');
const root=path.resolve(process.argv[2]),out='assets/cast';
process.chdir(path.resolve(__dirname,'..'));
fs.mkdirSync(out,{recursive:true});
function ff(args){const r=proc.spawnSync('ffmpeg',['-y','-hide_banner','-loglevel','error',...args],{maxBuffer:32*1024*1024});if(r.status)throw Error(r.stderr);return r.stdout;}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function atlas(name){
  const source=path.join(root,name+'.png'),dest=path.join(out,name+'.webp');
  if(!fs.existsSync(source))return;
  if(fs.existsSync(dest)&&!process.argv.includes('--rebuild')&&fs.statSync(source).mtimeMs<=fs.statSync(dest).mtimeMs)return;
  const bytes=fs.readFileSync(source),W=bytes.readUInt32BE(16),H=bytes.readUInt32BE(20);
  if(name==='relics'){
    ff(['-i',source,'-vf','scale=1216:608:flags=lanczos','-quality','89','-compression_level','5',dest]);return;
  }
  if(name.startsWith('portraits')){
    ff(['-i',source,'-vf','scale=960:480:flags=lanczos','-quality','84','-compression_level','5',dest]);return;
  }
  const master=name.startsWith('master'),gui=name==='gui',rows=master||gui?2:3;
  const cols=4,cw=W/cols,ch=H/rows,size=gui||master?304:228;
  const alpha=ff(['-i',source,'-vf','alphaextract','-pix_fmt','gray','-f','rawvideo','-']);
  const cuts=[],a=(x,y)=>alpha[y*W+x];
  function cut(center,y1,y2,step,vertical){
    if(center<1||center>=(vertical?W:H)-1)return Math.round(center);
    let best=Infinity,at=center;
    for(let k=Math.round(center-step*.22);k<center+step*.22;k++){
      let score=Math.abs(k-center)/step*9;
      for(let j=Math.floor(y1);j<y2;j++)score+=Math.max(0,((vertical?a(k,j):a(j,k))-150)/105);
      if(score<best){best=score;at=k;}
    }
    return at;
  }
  for(let row=0;row<rows;row++){
    const x0=Array.from({length:5},(_,i)=>cut(i*cw,(row+.05)*ch,(row+.95)*ch,cw,true));
    for(let col=0;col<cols;col++){
      let l=x0[col],r=x0[col+1];
      let t=cut(row*ch,l+3,r-3,ch,false),b=cut((row+1)*ch,l+3,r-3,ch,false);
      let x1=r,x2=l,y1=b,y2=t,count=0;
      for(let y=t;y<b;y++)for(let x=l;x<r;x++)if(a(x,y)>178){
        x1=Math.min(x1,x);x2=Math.max(x2,x);
        y1=Math.min(y1,y);y2=Math.max(y2,y);count++;
      }
      if(count<1500)throw Error('empty region '+name+' '+row+','+col);
      const rect=[Math.max(l,x1-3),Math.max(t,y1-3),Math.min(r,x2+4),Math.min(b,y2+4)];
      const [x,y,u,v]=rect;
      cuts.push({x,y,w:u-x,h:v-y,group:gui?0:master?row:row*2+Math.floor(col/2)});
    }
  }
  const pipes=['[0:v]format=rgba,lutrgb=a=\'clip((val-'+(gui?'32)*255/210':'128)*255/106')+',0,255)\',split='+cuts.length+cuts.map((_,i)=>'[a'+i+']').join('')];
  for(const [i,c] of cuts.entries()){
    const max=Math.max(...cuts.filter(k=>k.group===c.group).map(k=>Math.max(k.w,k.h)));
    const scale=(size-10)/max,sw=Math.round(c.w*scale),sh=Math.round(c.h*scale);
    pipes.push('[a'+i+']crop='+[c.w,c.h,c.x,c.y].join(':')+',scale='+sw+':'+sh+':flags=lanczos,format=rgba,pad='+[size,size,Math.floor((size-sw)/2),size-sh-4,'0x00000000'].join(':')+'[b'+i+']');
  }
  pipes.push(cuts.map((_,i)=>'[b'+i+']').join('')+'xstack=inputs='+cuts.length+':layout='+cuts.map((_,i)=>(i%cols)*size+'_'+Math.floor(i/cols)*size).join('|')+',format=yuva420p[dst]');
  ff(['-i',source,'-filter_complex_threads','3','-filter_complex',pipes.join(';'),'-map','[dst]','-c:v','libwebp','-quality','84','-compression_level','5',dest]);
  fs.writeFileSync(path.join(root,name+'-dims.json'),JSON.stringify(cuts));
  console.log(name,W,H,fs.statSync(dest).size);
}
const names=['gui',...Array.from({length:6},(_,i)=>'master'+i),...Array.from({length:8},(_,i)=>'beasts'+i),...Array.from({length:7},(_,i)=>'portraits'+i)];
for(const n of names)if(!process.argv.includes('--only')||process.argv.includes(n))atlas(n);
if (!process.argv.includes('--only')||process.argv.includes('relics'))atlas('relics');
let css=fs.readFileSync('art.css','utf8').split('/* Cast */')[0]+'/* Cast */\n';
for(const n of names){
  const attr=n.startsWith('portraits')?'[data-portrait="'+n.at(-1)+'"]>i':'[data-sprite="'+n+'"]';
  css+=attr+'{background-image:url(assets/cast/'+n+'.webp)}\n';
}
fs.writeFileSync('art.css',css);
