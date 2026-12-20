/*! Directional trauma, camera roll and scoped hit-stop adapted from CodingQuests game-feel-lab (shake.gd, game_feel.gd), ported from GDScript for this canvas timeline.
 * https://github.com/CodingQuests/godot-game-feel-lab/tree/d342bf9e51a9823154f7d95545e50aefa61a5fbf
MIT License

Copyright (c) 2026 CodingQuests

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

'use strict';
(function(T){
  const TAU=Math.PI*2,unit=n=>Math.max(0,Math.min(1,n));
  const ease=t=>1-(1-unit(t))**3;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const palettes=[
    ['#8ae3ff','#286dd3'],['#efc3ff','#9150c4'],['#aaffdc','#117c6f'],['#fff6b0','#b5761f'],
    ['#ffcf70','#ae3231'],['#ffb845','#bb3317'],['#f5dfae','#82623a'],['#72eae2','#192f46']
  ];
  // 连续采样让镜头沿着受击方向运动，平方衰减让小伤害与重击的手感明显不同。
  function noise(t,id){
    const j=Math.floor(t),f=t-j;
    const at=k=>{const x=Math.sin(k*186.34+id*48.13)*53765.957;return 2*(x-Math.floor(x))-1;};
    return lerp(at(j),at(j+1),f*f*(3-2*f));
  }
  class Camera{
    constructor(el,w){
      this.el=el;this.scale=Math.min(1.15,w/540);
      this.kick=0;this.trauma=0;
    }
    add(power,dir){
      this.trauma=Math.min(1,this.trauma+.42*power);
      this.kick=dir*11*power;
    }
    tick(ms,dt){
      const dtS=dt/1000;
      this.trauma=Math.max(0,this.trauma-1.5*dtS);
      this.kick=Math.sign(this.kick)*Math.max(0,Math.abs(this.kick)-42*dtS);
      const f=this.trauma**2,t=ms*.024;
      const x=this.scale*(noise(t,0)*13*f+this.kick),y=this.scale*noise(t,100)*13*f;
      this.el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) rotate('+(noise(t,200)*.033*f).toFixed(4)+'rad)';
    }
  }
  // 将能印、护甲、复现、格挡和反击分成真实的命中批次。过场换波不会把伤害显示在新敌人身上。
  T.impactPlan=(prev,next,a,v,raw=[])=>{
    const b=prev.fight;
    if(!b)return [];
    const skill=a==='skill'&&T.skills(prev).find(x=>x.id===v[0]&&(x.value===v[1]||x.id==='forge'));
    const card=a==='card'&&T.cards[b.hand[v]];
    const title=card?.name||skill?.title||'';
    const foeOut=!next.fight&&next.page!=='rewind'&&next.end!=='flood'||next.fight&&next.fight.stage!==b.stage;
    const world=b.kind==='last'?7:b.w,heavy=b.kind==='boss'||b.kind==='last';
    const exact=raw.map(x=>({...x}));
    if(next.fight&&!foeOut){
      let excess=next.fight.enemyHp-(exact.filter(e=>e.target==='foe').at(-1)?.hp??next.fight.enemyHp);
      // 有些阶段保留最后一点生命，必须按条件完成，不能演成斩杀。
      for(let i=exact.length-1;excess>0&&i>=0;i--){
        const e=exact[i];if(e.target!=='foe')continue;
        const fixed=Math.min(excess,e.n);e.n-=fixed;excess-=fixed;e.hp+=fixed;
        if(fixed)e.locked=true;
      }
    }
    const hits=exact.filter(e=>e.target==='foe'||e.target==='gui');
    const guard=exact.filter(e=>e.target==='guard').reduce((a,e)=>a+e.n,0);
    const plan=[];
    for(const e of hits){
      const incoming=e.target==='gui',last=plan.at(-1);
      const dir=incoming?-1:1;
      if(!last||last.dir!==dir||e.cause!==last.cause){
        const name=e.cause||(incoming?T.attackName(b):last&&!last.cause?'反击':title||'协击');
        plan.push({name,cause:e.cause,dir,world,heavy:heavy&&!e.cause,style:e.cause?'hazard':incoming?'enemy':(skill||card?.type===2)?'magic':prev.rig===1?'echo':prev.rig===2?'fang':'blade',hits:[]});
      }
      plan.at(-1).hits.push(e);
    }
    if(!plan.length){
      const block=guard||(next.fight?Math.max(0,next.fight.block-b.block):0);
      const taking=next.page==='rewind'||next.end==='flood';
      const finish=skill&&['break','complete','heart'].includes(skill.id);
      const healing=next.fight?Math.max(0,next.hp-prev.hp):0;
      const style=taking?'timeout':finish?'seal':block?'shield':'boon';
      plan.push({name:taking?'时限已至':title||'收势',dir:1,world,heavy,style,
        hits:[{target:finish?'foe':'guard',n:0,blocked:0,shield:block,healing:taking?0:healing}]});
    }else if(guard)plan[0].hits[0].shield=guard;
    const first=plan[0].hits[0];
    if(first.shield)first.shieldAfter=b.block+b.shell+first.shield;
    if((card||skill)&&next.fight&&b.round===next.fight.round)first.energyAfter=next.fight.energy;
    for(const group of plan){
      const end=group.hits.at(-1);
      group.finisher=!!(group.dir>0&&(foeOut||next.fight?.ready)||group.dir<0&&next.page==='rewind');
      // 只有主角的伤害批次才带会心标志。敌方命中、格挡和机制伤害可以没有该字段。
      const critical=end.critical ? .24 : 0;
      const slam=group.dir<0&&group.heavy ? .24 : 0;
      if(group.style==='timeout')group.weight=.25;
      else if(group.finisher) group.weight=1.23;
      else if(group.style==='seal') group.weight=1.06;
      else if(group.style==='shield'||group.style==='boon') group.weight=.54;
      else if(end.dodge) group.weight=.18;
      else if(!end.n) group.weight=.48;
      else group.weight=Math.min(1.18,.56+end.n/77+critical+slam);
    }
    return plan;
  };
  function clip(g,fast){
    const multiple=g.hits.length>1;
    const anticipation=fast?107:g.cause?120:g.dir<0?(g.heavy?335:250):g.style==='seal'?173:g.style==='shield'||g.style==='boon'?118:191;
    const between=g.hits.length>4?92:125;
    const stop=multiple?46:Math.round(26+61*g.weight);
    const last=anticipation+(g.hits.length-1)*between;
    return {start:anticipation,between,last,stop,duration:last+stop+(g.finisher?348:fast?146:225)};
  }
  const audioEvent=(g,e)=>g.style==='timeout'?'warn':e.dodge?'evade':g.style==='seal'?'break':g.style==='boon'?'ally':g.style==='shield'?'guard':!e.n?'block':'hit';
  const label=(e,g)=>e.dodge?'闪避':e.n?(e.critical?'会心 ':'')+'−'+e.n:e.locked?'锚锁':g.style==='seal'?'破':e.shield?'护盾 +'+e.shield:e.healing?'生命 +'+e.healing:e.blocked?'格挡 '+e.blocked:g.name;
  function pose(el,n){
    if(!el||el.dataset.frame===String(n))return;
    el.dataset.frame=n;
    const at=+el.dataset.base+n;
    el.style.setProperty('--sx',at%4*100/3+'%');
    el.style.setProperty('--sy',Math.floor(at/4)*100/(Number(el.dataset.rows)-1)+'%');
  }
  function move(el,x,y){
    el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
  }
  function path(ctx,coords,stroke,width,alpha=1){
    ctx.globalAlpha=unit(alpha);
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();
    ctx.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1]);
    ctx.stroke();ctx.globalAlpha=1;
  }
  function ring(c,x,y,r,color,width,alpha=1,aspect=1,start=0,end=TAU){
    if(r<=0)return;
    c.globalAlpha=unit(alpha);c.lineWidth=width;c.strokeStyle=color;c.beginPath();
    c.ellipse(x,y,r,r*aspect,0,start,end);c.stroke();c.globalAlpha=1;
  }
  function halo(c,x,y,r,color,alpha){
    if(!r)return;
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
    c.globalAlpha=unit(alpha);c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;
  }
  function ribbon(c,x,y,r,a,span,wide,tint,alpha){
    c.save();c.globalAlpha=unit(alpha);c.translate(x,y);c.rotate(a);
    c.fillStyle=tint;c.beginPath();c.moveTo(r,0);
    for(let i=0;i<=32;i++){
      const f=i/32,ang=f*span,rad=r+(1-f)*5;c.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad);
    }
    for(let i=32;i>=0;i--){
      const f=i/32,ang=f*span,rad=r+(1-f)*5-Math.sin(Math.PI*f)*wide;
      c.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad);
    }
    c.closePath();c.fill();c.restore();
  }
  // 不同造型在蓄势阶段就能读出攻击方向。所有粒子只依赖演出时间，绝不改变战斗种子。
  function wind(c,g,p,from,to,u){
    const k=ease(p),x=lerp(from.x,to.x,p*p),y=lerp(from.y,to.y,p*p)-Math.sin(Math.PI*p)*u*12;
    const [light,deep]=g.dir<0?palettes[g.world]||['#fff7db','#a64a32']:['#bffff2','#038b99'];
    if(g.cause){
      halo(c,to.x,to.y,u*(70-36*p),deep,k*.67);
      for(const factor of [1,.72])ring(c,to.x,to.y,u*(64-47*k)*factor,light,u*2.2,k);
      return;
    }
    if(g.dir>0){
      if(g.style==='blade'||g.style==='fang'||g.style==='echo'){
        if(p>.34){
          for(let n=0;n<3;n++)path(c,[x-80*u,y+(n-1)*9*u,x+14*u,y+(n-1)*3*u],n===1?light:'#ffffff',u*(n===1?3:1),.87*p);
        }
      }else{
        const h=g.style==='seal'?to:from;
        ring(c,h.x,h.y,7+u*46*(1-p),light,u*2.5,k);
        ring(c,h.x,h.y,6+u*40*k,'#ffda8d',u*1.5,k);
        halo(c,h.x,h.y,u*47,light,.7*p);
      }
      return;
    }
    // 首领招式：锁环、钟波、雨柱、印玺、荆棘、炉弹、落壁、墨线。
    halo(c,from.x,from.y,58*u*k,light,k*.75);
    if(g.heavy){
      switch(g.world){
        case 0:
          for(let i=0;i<3;i++){
            const f=unit((p-.12*i)/(1-.12*i))**2;
            const X=lerp(from.x,to.x,f),Y=lerp(from.y,to.y,f)-Math.sin(Math.PI*f)*(i-1)*36*u;
            ring(c,X,Y,u*(14+8*p),deep,7*u,p+.3,.63);
            ring(c,X,Y,u*(14+8*p),i?'#fff2b3':light,3*u,p+.3,.63);
          }
          break;
        case 1:
          for(let i=0;i<4;i++)ring(c,x+12*u*i,y,(i+1)*11*u,light,2.8*u,p,.98,1.75,4.56);
          halo(c,x,y,40*u,deep,.6);break;
        case 2:
          for(let i=0;i<8;i++){
            const xx=to.x+(i-3.5)*10*u,yy=to.y+(65-((p*100+i*31)%105))*u;
            path(c,[xx,yy,xx,yy-14*u],light,u*2.3,p+.3);
          }
          ring(c,to.x,to.y+26*u,54*k*u,light,4*u,p,.28);break;
        case 3:
          c.save();c.translate(to.x,to.y-(1-p**3)*99*u);c.rotate((p-1)*.6);c.globalAlpha=k;
          c.fillStyle=deep;c.fillRect(-22*u,-22*u,44*u,44*u);
          c.strokeStyle=light;c.lineWidth=2*u;c.strokeRect(-20*u,-20*u,40*u,40*u);
          c.fillStyle=light;c.textAlign='center';c.font='bold '+(30*u)+'px serif';c.fillText('定',0,10*u);c.restore();break;
        case 4:
          for(let i=0;i<2;i++){
            const points=[];
            for(let j=0;j<=25;j++){
              const f=p*j/25;
              points.push(lerp(from.x,to.x,f),lerp(from.y,to.y,f)+u*Math.sin(j*.45+i*Math.PI)*14);
            }
            path(c,points,'#273c27',7*u,k);path(c,points,light,2*u,k);
          }
          break;
        case 5:
          halo(c,x,y,u*45,deep,1);halo(c,x,y,u*25,light,1);
          for(let i=0;i<9;i++)path(c,[x+u*6*i,y+u*Math.sin(i*3.7)*14,x,y],'#ffba42',u*(10-i),.68);break;
        case 6:
          for(let i=0;i<7;i++){
            const f=unit(p*2-i*.145),X=lerp(from.x,to.x,i/6),Y=to.y+(1-f**3)*65*u;
            c.globalAlpha=f;c.fillStyle=deep;c.fillRect(X-15*u,Y-20*u*f,30*u,47*u*f);
            path(c,[X-15*u,Y-20*u*f,X+15*u,Y-20*u*f],light,3*u,f);
          }
          break;
        case 7:
          for(let i=-2;i<=2;i++){
            const yy=from.y+i*8*u;
            path(c,[from.x,yy,x,y+i*5*u],i===0?light:deep,(i===0?3:6)*u,k);
          }
          break;
      }
    }else{
      path(c,[from.x,from.y,x,y],deep,5*u,k);path(c,[from.x,from.y,x,y],light,2*u,k);
      halo(c,x,y,24*u,light,.85);
    }
  }
  function spark(c,group,e,age,pt,u,index){
    if(age<0||age>600)return;
    const x=pt.x,y=pt.y,t=age/1000,dir=group.dir;
    const passive=e.target==='guard'||e.dodge,shield=passive||!e.n&&e.blocked;
    const W=group.weight;
    const [light,dark]=shield?['#b2fded','#08757d']:dir<0?palettes[group.world]||['#ffba65','#962b1d']:
      group.style==='fang'?['#ffd88f','#c95023']:group.style==='echo'?['#d4fbff','#2985c5']:['#97ffed','#098381'];
    const opacity=unit(1-t/.33);
    if(e.dodge){
      for(let j=0;j<7;j++)path(c,[x-u*55,y+u*(j-3)*7,x+u*36,y+u*(j-3)*7],light,u*1.5,opacity);
    }else if(passive||shield||group.style==='seal'){
      const r=u*(14+40*ease(t/.36));
      ring(c,x,y,r,dark,6*u,opacity*.9);
      ring(c,x,y,r,light,3*u,opacity);
      ring(c,x,y,r*.78,'#fff2b7',1.2*u,opacity);
      c.save();c.translate(x,y);c.rotate(t*dir*3);
      for(let j=0;j<6;j++){
        c.rotate(Math.PI/3);
        path(c,[r*.6,0,r*.79,-r*.34,r*.79,r*.34,r*.6,0],light,1.7*u,opacity);
      }
      c.restore();
    }else{
      const r=u*(23+45*ease(t/.2))*W;
      halo(c,x,y,r*1.55,dark,.76*opacity);
      halo(c,x,y,r,light,.93*opacity);
      if(dir>0&&!group.cause){
        const sign=index%2?-1:1,k=sign*(.45+ease(t/.21)*1.25);
        const times=group.style==='fang'?3:1;
        for(let j=0;j<times;j++){
          const x0=x-u*42*W,y0=y+u*4+j*10*u;
          const a=k-2.8*sign;
          ribbon(c,x0,y0,78*u*W,a,sign*2.8,14*u,dark,opacity*.96);
          ribbon(c,x0,y0,76*u*W,a,sign*2.76,8*u,light,opacity);
          ribbon(c,x0,y0,75*u*W,a,sign*2.7,3*u,'#fffbe1',opacity);
        }
        if(group.style==='echo')ring(c,x,y,r*1.16,'#a7f9ff',u*2,opacity,.46);
      }else{
        ring(c,x,y,r*1.12,light,2*u,opacity*.84,.82);
        ribbon(c,x,y,r,-.4-t*13,Math.PI*1.15,6*u,light,opacity);
      }
      if(t<.14){
        c.save();c.translate(x,y);c.rotate(dir*.65+index*.6);
        for(let j=0;j<4;j++){
          c.rotate(Math.PI/2);c.fillStyle=j%2?'#fff6ad':'#ffffff';c.globalAlpha=1-t/.14;
          c.beginPath();c.moveTo(-u*5,0);c.lineTo(0,8*u);c.lineTo((j%2?55:88)*u*W,0);c.lineTo(0,-u*8);c.fill();
        }
        c.restore();
      }
    }
    for(let j=0;j<(passive?10:16+Math.round(W*9));j++){
      const seed=j*4.71+index*22.1,angle=seed+j*.27,speed=u*(120+430*(Math.sin(seed*4)*.5+.5))*W;
      const lifetime=.21+(j%6)*.047;
      if(t>=lifetime)continue;
      const dx=(Math.cos(angle)+dir*.39)*speed,dy=(Math.sin(angle)-.48)*speed;
      const px=x+dx*t,py=y+dy*t+u*540*t*t;
      const a=1-t/lifetime;
      path(c,[px,py,px-dx*a*.034,py-(dy+u*1080*t)*a*.034],['#ffeb96',light,'#fffdf2',dark][j%4],u*(1+j%3)*1.2,a);
    }
    const text=label(e,group);
    const size=Math.round(Math.min(45,Math.max(16,(e.critical?27:e.n?24:17)*u)));
    const lift=u*(22+ease(t/.48)*29),shift=group.hits.length>1?(index%3-1)*u*37:0;
    const tx=T.bound(x+shift+dir*t*20,56,c.canvas.clientWidth-56),ty=Math.max(size,y-lift-(index%2)*size*.73);
    c.save();c.font='800 '+size+'px "Microsoft YaHei UI",system-ui,sans-serif';c.textAlign='center';
    c.globalAlpha=unit((.56-t)/.26);c.lineJoin='round';c.lineWidth=Math.max(3,size*.18);
    c.strokeStyle='#102829';c.strokeText(text,tx,ty);
    c.fillStyle=passive?'#aaffa9':e.critical?'#ffd85f':dir<0?'#ffbc93':'#fff5bc';c.fillText(text,tx,ty);
    if(e.n>0&&e.blocked>0){
      c.font='bold '+Math.max(13,Math.round(size*.58))+'px sans-serif';c.fillStyle='#bfffea';
      c.strokeText('挡 '+e.blocked,tx,ty+size*.77);c.fillText('挡 '+e.blocked,tx,ty+size*.77);
    }
    c.restore();
  }

  let token=0,currentEnd=null,lastFlash=-Infinity;
  T.stopImpacts=()=>currentEnd?.();
  function announce(main,g){
    const tag=main.querySelector('.announce');
    if(!tag)return;
    tag.textContent=(g.dir<0&&!g.cause?'敌方 · ':'')+g.name;
    tag.classList.toggle('red',g.dir<0);
    tag.classList.add('visible');
  }
  function cueCard(main,i){
    const original=main.querySelectorAll('.hand .card')[i];
    if(!original)return;
    const box=original.getBoundingClientRect(),gui=main.querySelector('.gui').getBoundingClientRect();
    if(!box.width||!gui.width)return;
    const copy=original.cloneNode(true);
    copy.className+=' soaring';copy.disabled=true;copy.setAttribute('aria-hidden','true');
    copy.removeAttribute('data-a');
    Object.assign(copy.style,{width:box.width+'px',height:box.height+'px',left:box.x+'px',top:box.y+'px'});
    original.classList.add('spent');
    document.body.appendChild(copy);
    const dx=gui.left+gui.width*.62-(box.left+box.width*.5),dy=gui.top+gui.height*.4-(box.top+box.height*.5);
    copy.animate?.([{transform:'translateY(-5px) scale(1.06)'},{offset:.38,transform:'translate('+dx*.17+'px,'+dy*.37+'px) rotate(-8deg) scale(1.08)'},{transform:'translate('+dx+'px,'+dy+'px) rotate(15deg) scale(.33)',opacity:0}],{duration:216,easing:'ease-out',fill:'forwards'});
    return copy;
  }
  T.describeImpacts=groups=>groups.map(g=>g.name+' · '+g.hits.map(e=>label(e,g)).join(' / ')).join('　');
  T.illustrate=(main,groups,a,v,voice,reduce)=>{
    if(!groups.length)return;
    const cue=(...args)=>{try{voice(...args);}catch{/* 静音降级 */}};
    if(reduce||document.hidden){
      const g=groups[0];
      if(!document.hidden)cue(audioEvent(g,g.hits[0]),g.weight*.85,g.dir,g.world);
      return;
    }
    const field=main.querySelector('.stage');
    if(!field)return;
    const find=q=>field.querySelector(q);
    const canvas=find('canvas'),c=canvas?.getContext('2d'),cameraEl=find('.camera');
    if(!c||!cameraEl)return;
    T.stopImpacts();
    const myToken=++token,rect=field.getBoundingClientRect(),width=rect.width,height=rect.height;
    const dpr=Math.min(window.devicePixelRatio||1,2),u=T.bound(Math.min(width/392,height/224),.74,1.64);
    canvas.width=width*dpr;canvas.height=height*dpr;
    c.scale(dpr,dpr);c.lineCap='round';c.lineJoin='round';
    const positions={};
    for(const role of ['gui','foe']){
      const el=find('.'+role),r=el.getBoundingClientRect();
      positions[role]={el,pose:el.querySelector('.pose'),x:r.left+r.width*.5-rect.left,y:r.top+r.height*.56-rect.top,w:r.width};
    }
    const gui=positions.gui,foe=positions.foe;
    const mob=foe.pose.dataset.sprite.startsWith('beasts');
    const camera=new Camera(cameraEl,width);
    const idling=()=>{for(const obj of [gui,foe]){move(obj.el,0,0);pose(obj.pose,0);obj.el.classList.remove('flashed');}};
    let previous,raf,timeout,ended=false,idx=0,at,hitIndex=-1,flashUntil=0,card,lastHit,freezeUntil;
    const duration=groups.reduce((ms,g,i)=>ms+clip(g,i>0).duration,0);
    return new Promise((resolve,reject)=>{
      const finish=(err)=>{
        if(ended)return;
        ended=true;
        clearTimeout(timeout);cancelAnimationFrame(raf);
        currentEnd=null;card?.remove();field.classList.remove('playing');
        cameraEl.style.transform='';find('.announce')?.classList.remove('visible');
        c.clearRect(0,0,width,height);idling();
        if(err)reject(err);else resolve();
      };
      currentEnd=()=>finish();
      timeout=setTimeout(currentEnd,duration+480);
      find('.score')?.classList.remove('scored');
      field.classList.add('playing');
      if(a==='card'){cue('draw');card=cueCard(main,v);}
      const tick=now=>{
        if(ended||myToken!==token)return;
        try{
          if(!field.isConnected||document.hidden)return finish();
          const g=groups[idx],p=clip(g,idx>0),dir=g.dir,incoming=dir===-1;
          const attacker=incoming?foe:gui,defender=incoming?gui:foe;
          const defensive=g.style==='boon'||g.style==='shield'||g.style==='timeout';
          const cast=defensive||!!g.cause||g.style==='seal'||g.style==='magic';
          if(at==null){
            at=previous=now;announce(main,g);hitIndex=-1;freezeUntil=0;
            if(g.style!=='timeout')cue(g.cause?'cast':incoming?'warn':cast?'cast':'wind',g.weight,dir,g.world);
          }
          const t=now-at,dt=Math.min(40,Math.max(0,now-previous));
          previous=now;
          const charge=unit(t/p.start);
          const impactIndex=Math.min(g.hits.length-1,Math.floor((t-p.start)/p.between));
          const latest=g.hits[Math.max(0,impactIndex)];
          while(hitIndex<impactIndex){
            const hit=g.hits[++hitIndex];
            lastHit=p.start+hitIndex*p.between;
            freezeUntil=lastHit+p.stop;
            if(!defensive&&!hit.dodge)camera.add(g.weight*(incoming?1.25:1),dir);
            // 局部描亮只给单组首击，并给下一次描亮留足间隔。
            if(hitIndex===0&&!defensive&&!hit.dodge&&now-lastFlash>355){
              lastFlash=now;flashUntil=now+Math.min(96,p.stop+12);
            }
            cue(audioEvent(g,hit),g.weight,dir,g.world);
            const update=(selector,value)=>{
              if(value==null)return;
              const el=main.querySelector(selector);
              if(el)el.textContent=value;
            };
            update('.gui-shield',hit.shieldAfter);
            update('.foe-armor',hit.armorAfter);
            update('.energy b',hit.energyAfter);
            if(hit.hp!=null){
              const el=main.querySelector(incoming?'.gui-hp':'.foe-hp');
              if(el)el.textContent=hit.hp+(incoming?'':' / '+el.textContent.split('/').at(-1).trim());
              if(!incoming){
                const bar=main.querySelector('.health .meter i');
                if(bar)bar.style.width=(hit.hp/Number(el.textContent.split('/')[1])*100)+'%';
              }
            }
          }
          const struck=hitIndex>=0,hold=struck&&t<freezeUntil;
          const elapsed=struck?Math.max(0,t-freezeUntil):0,release=ease((t-p.last-p.stop)/(p.duration-p.last-p.stop));
          const gap=Math.max(0,foe.x-gui.x);
          // 前摇、突进、定格、回收。命中时冻结角色，保留惯性碎片与镜头的运动。
          const reach=cast?0:incoming&&g.heavy?Math.min(u*37,gap*.18):Math.max(gap*.22,gap-(attacker.w*.40+defender.w*.24));
          const dash=reach*ease((charge-.46)/.54)*(1-release);
          const preload=g.cause?0:Math.sin(Math.PI*charge)*u*(incoming?10:5);
          const hop=cast?0:Math.sin(Math.PI*charge)*u*9;
          const vx=320*g.weight,friction=1150;
          const recover=unit((t-p.last-p.stop-75)/(p.duration-p.last-p.stop-75));
          const slideTime=Math.min(vx/friction,elapsed/1000);
          const push=hold?0:(vx*slideTime-.5*friction*slideTime**2)*Math.min(u,1.2)*(1-ease(recover));
          const recoil=struck&&!defensive?(latest.dodge?u*22*Math.sin(Math.PI*unit(elapsed/195)):Math.min(width*.076,push)):0;
          const dest=defensive?gui:defender;
          move(attacker.el,dir*(dash-preload),-hop);
          move(defender.el,dir*recoil,latest.dodge?-recoil*.56:0);
          let frame=0;
          if(g.cause||g.style==='timeout')frame=0;
          else if(incoming)frame=mob?Number(charge>.59&&release<.68):release>.66?0:charge<.7?1:2;
          else if(cast)frame=release>.85?0:g.style==='shield'?5:7;
          else if(!struck)frame=charge<.19?0:charge<.48?1:charge<.86?2:3;
          else if(release>.9)frame=0;
          else if(release>.36)frame=4;
          else frame=(hitIndex%2&&hold||!hold&&t<p.last)?2:3;
          pose(attacker.pose,frame);
          if(struck&&!defensive&&release<.72)pose(defender.pose,incoming?(latest.dodge?1:latest.n?6:5):mob?0:3);
          else pose(defender.pose,0);
          defender.el.classList.toggle('flashed',struck&&now<flashUntil);
          c.clearRect(0,0,width,height);
          if(g.style!=='timeout'){
            if(!struck)wind(c,g,charge,{x:attacker.x+dir*attacker.w*.22,y:attacker.y},dest,u);
            else for(let j=0;j<=hitIndex;j++)spark(c,g,g.hits[j],t-p.start-j*p.between,dest,u,j);
          }
          camera.tick(now,dt);
          if(t>=p.duration){
            if(++idx>=groups.length)return finish();
            at=null;idling();
          }
          raf=requestAnimationFrame(tick);
        }catch(err){finish(err);}
      };
      raf=requestAnimationFrame(tick);
    });
  };
})(Tide);
