// 只处理星轨相逢范围内的游戏和图标，不接管其它作品。
const rev='4b01d9e83efebe08',root=self.registration.scope,assetPaths=["star.webmanifest", "star-180.png", "star-192.png", "star-512.png"];
const url=p=>new URL(p,root).href;
const prefix='orbit-tablet:'+root+':',name=prefix+rev,game=url('start.html');
const entries=new Set([url('./'),url('index.html'),game]);
const assets=new Set(assetPaths.map(url));
async function install(){
 const store=await caches.open(name);
 let page;
 for(const mode of ['force-cache','reload']){
  const r=await fetch(game,{cache:mode});
  if(!r.ok)continue;
  const source=await r.text();
  if(source.endsWith('<!--star-'+rev+'-->')){
   page=new Response(source,{headers:{'Content-Type':'text/html;charset=utf-8'}});break
  }
 }
 if(!page)throw Error('等待版本同步');
 await store.put(game,page);
 await store.addAll([...assets]);
 await self.skipWaiting()
}
self.addEventListener('install',e=>e.waitUntil(install()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k)
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 const key=u.origin+u.pathname;
 if(r.mode==='navigate'&&entries.has(key)){
  e.respondWith((async()=>{
   const stored=await caches.match(game,{cacheName:name});
   if(stored)return stored;
   return fetch(r)
  })())
 }else if(assets.has(key))e.respondWith(caches.match(key,{cacheName:name}).then(x=>x||fetch(r)))
})
