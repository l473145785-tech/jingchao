/* 静态资源白名单只覆盖当前镜潮 V9 安装范围。用 python tools/build.py 重新生成 sw.js。 */
'use strict';
const prefix = 'jingchao-v10:' + self.registration.scope + ':';
const previous = 'jingchao-v9:' + self.registration.scope + ':';
const current = prefix + "9.1.0-d083ad1284ab";
const shell = [
  "index.html",
  "manifest.webmanifest",
  "assets/seal.svg",
  "style.css",
  "art.css",
  "data/realms.js",
  "data/story.js",
  "data/rules.js",
  "data/heirlooms.js",
  "data/chronicle.js",
  "data/crossings.js",
  "js/crossing.js",
  "js/equipment.js",
  "js/journey.js",
  "js/battle.js",
  "js/storage.js",
  "js/views.js",
  "js/duel.js",
  "js/ledger.js",
  "js/synthesis.js",
  "js/impact.js",
  "js/app.js"
];
const art = [
  "assets/cards.webp",
  "assets/cast/beasts0.webp",
  "assets/cast/beasts1.webp",
  "assets/cast/beasts2.webp",
  "assets/cast/beasts3.webp",
  "assets/cast/beasts4.webp",
  "assets/cast/beasts5.webp",
  "assets/cast/beasts6.webp",
  "assets/cast/beasts7.webp",
  "assets/cast/gui.webp",
  "assets/cast/master0.webp",
  "assets/cast/master1.webp",
  "assets/cast/master2.webp",
  "assets/cast/master3.webp",
  "assets/cast/master4.webp",
  "assets/cast/master5.webp",
  "assets/cast/portraits0.webp",
  "assets/cast/portraits1.webp",
  "assets/cast/portraits2.webp",
  "assets/cast/portraits3.webp",
  "assets/cast/portraits4.webp",
  "assets/cast/portraits5.webp",
  "assets/cast/portraits6.webp",
  "assets/cast/relics.webp",
  "assets/logo.webp",
  "assets/scenes/dew0.webp",
  "assets/scenes/dew1.webp",
  "assets/scenes/dew2.webp",
  "assets/scenes/dew3.webp",
  "assets/scenes/dew4.webp",
  "assets/scenes/dew5.webp",
  "assets/scenes/fate0.webp",
  "assets/scenes/fate1.webp",
  "assets/scenes/fate2.webp",
  "assets/scenes/fate3.webp",
  "assets/scenes/fate4.webp",
  "assets/scenes/fate5.webp",
  "assets/scenes/finale0.webp",
  "assets/scenes/finale1.webp",
  "assets/scenes/finale2.webp",
  "assets/scenes/finale3.webp",
  "assets/scenes/finale4.webp",
  "assets/scenes/finale5.webp",
  "assets/scenes/forge0.webp",
  "assets/scenes/forge1.webp",
  "assets/scenes/forge2.webp",
  "assets/scenes/forge3.webp",
  "assets/scenes/forge4.webp",
  "assets/scenes/forge5.webp",
  "assets/scenes/mist0.webp",
  "assets/scenes/mist1.webp",
  "assets/scenes/mist2.webp",
  "assets/scenes/mist3.webp",
  "assets/scenes/mist4.webp",
  "assets/scenes/mist5.webp",
  "assets/scenes/rings0.webp",
  "assets/scenes/rings1.webp",
  "assets/scenes/rings2.webp",
  "assets/scenes/rings3.webp",
  "assets/scenes/rings4.webp",
  "assets/scenes/rings5.webp",
  "assets/scenes/serca0.webp",
  "assets/scenes/serca1.webp",
  "assets/scenes/serca2.webp",
  "assets/scenes/serca3.webp",
  "assets/scenes/serca4.webp",
  "assets/scenes/serca5.webp",
  "assets/scenes/thorn0.webp",
  "assets/scenes/thorn1.webp",
  "assets/scenes/thorn2.webp",
  "assets/scenes/thorn3.webp",
  "assets/scenes/thorn4.webp",
  "assets/scenes/thorn5.webp",
  "assets/scenes/wall0.webp",
  "assets/scenes/wall1.webp",
  "assets/scenes/wall2.webp",
  "assets/scenes/wall3.webp",
  "assets/scenes/wall4.webp",
  "assets/scenes/wall5.webp",
  "assets/tide.webp"
];
const hd = [
  "assets/scenes-hd/dew0.webp",
  "assets/scenes-hd/dew1.webp",
  "assets/scenes-hd/dew2.webp",
  "assets/scenes-hd/dew3.webp",
  "assets/scenes-hd/dew4.webp",
  "assets/scenes-hd/dew5.webp",
  "assets/scenes-hd/fate0.webp",
  "assets/scenes-hd/fate1.webp",
  "assets/scenes-hd/fate2.webp",
  "assets/scenes-hd/fate3.webp",
  "assets/scenes-hd/fate4.webp",
  "assets/scenes-hd/fate5.webp",
  "assets/scenes-hd/finale0.webp",
  "assets/scenes-hd/finale1.webp",
  "assets/scenes-hd/finale2.webp",
  "assets/scenes-hd/finale3.webp",
  "assets/scenes-hd/finale4.webp",
  "assets/scenes-hd/finale5.webp",
  "assets/scenes-hd/forge0.webp",
  "assets/scenes-hd/forge1.webp",
  "assets/scenes-hd/forge2.webp",
  "assets/scenes-hd/forge3.webp",
  "assets/scenes-hd/forge4.webp",
  "assets/scenes-hd/forge5.webp",
  "assets/scenes-hd/mist0.webp",
  "assets/scenes-hd/mist1.webp",
  "assets/scenes-hd/mist2.webp",
  "assets/scenes-hd/mist3.webp",
  "assets/scenes-hd/mist4.webp",
  "assets/scenes-hd/mist5.webp",
  "assets/scenes-hd/rings0.webp",
  "assets/scenes-hd/rings1.webp",
  "assets/scenes-hd/rings2.webp",
  "assets/scenes-hd/rings3.webp",
  "assets/scenes-hd/rings4.webp",
  "assets/scenes-hd/rings5.webp",
  "assets/scenes-hd/serca0.webp",
  "assets/scenes-hd/serca1.webp",
  "assets/scenes-hd/serca2.webp",
  "assets/scenes-hd/serca3.webp",
  "assets/scenes-hd/serca4.webp",
  "assets/scenes-hd/serca5.webp",
  "assets/scenes-hd/thorn0.webp",
  "assets/scenes-hd/thorn1.webp",
  "assets/scenes-hd/thorn2.webp",
  "assets/scenes-hd/thorn3.webp",
  "assets/scenes-hd/thorn4.webp",
  "assets/scenes-hd/thorn5.webp",
  "assets/scenes-hd/wall0.webp",
  "assets/scenes-hd/wall1.webp",
  "assets/scenes-hd/wall2.webp",
  "assets/scenes-hd/wall3.webp",
  "assets/scenes-hd/wall4.webp",
  "assets/scenes-hd/wall5.webp"
];
const files = new Set([...shell,...art,...hd].map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(current);
  await cache.addAll(shell.map(p=>new Request(p,{cache:'reload'})));
  // 预取基础图，分批控制并发。高密度图按需缓存，离线缺图时回落到同场景基础图。
  for(let i=0;i<art.length;i+=6)
    await Promise.allSettled(art.slice(i,i+6).map(p=>cache.add(new Request(p,{cache:'reload'}))));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const k of await caches.keys())if((k.startsWith(prefix)||k.startsWith(previous))&&k!==current)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const key=new URL(event.request.url);
  if(key.href===self.registration.scope)key.pathname+='index.html';
  if(!files.has(key.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(current);
    const stored=await cache.match(key.href);
    if(stored)return stored;
    let resp;
    try {
      resp=await fetch(key.href);
      if(resp.ok){
        await cache.put(key.href,resp.clone()).catch(()=>{});
        return resp;
      }
    } catch {}
    if(key.pathname.includes('/assets/scenes-hd/')){
      const standard=await cache.match(key.href.replace('/assets/scenes-hd/','/assets/scenes/'));
      if(standard)return standard;
    }
    return resp||Response.error();
  })());
});
