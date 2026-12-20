/* 静态资源白名单只覆盖当前镜潮 V9 安装范围。用 python tools/build.py 重新生成 sw.js。 */
'use strict';
const prefix = 'jingchao-v10:' + self.registration.scope + ':';
const previous = 'jingchao-v9:' + self.registration.scope + ':';
const current = prefix + __VERSION__;
const shell = __SHELL__;
const art = __ART__;
const hd = __DENSITY__;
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
