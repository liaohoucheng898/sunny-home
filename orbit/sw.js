// 只接管 orbit 文件夹。整套资源可用后，游戏才会替换已存好的入口。
const root=self.registration.scope,home=new URL('./',root).href,html=home+'index.html';
const store='orbit-quick:'+root;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url),key=u.origin+u.pathname;
 if(r.method!=='GET'||!key.startsWith(home))return;
 if(r.mode==='navigate'&&(key===home||key===html||key===home+'start.html')){
  event.respondWith((async()=>{
   const saved=await caches.match(home,{cacheName:store}).catch(()=>null);
   if(!saved){
    const old=await caches.match(home+'start.html');
    if(!old)return fetch(r);
    if(u.searchParams.has('saved'))return old;
    return fetch(r,{cache:'no-cache'}).then(v=>v.ok?v:old).catch(()=>old)
   }
   if(u.searchParams.has('saved'))return saved;
   const fresh=fetch(r,{cache:'no-cache'}).then(async res=>{
    if(!res.ok||res.redirected)return saved;
    const body=await res.text();
    if(!body.includes('name="orbit-release"')||!body.trim().endsWith('</html>'))return saved;
    return new Response(body,{headers:{'Content-Type':'text/html; charset=utf-8'}})
   }).catch(()=>saved);
   return Promise.race([fresh,new Promise(resolve=>setTimeout(()=>resolve(saved),2500))])
  })())
 }else if(/\/((?:orbit|star)\.webmanifest|star-(180|192|512)\.png)$/.test(key)){
  event.respondWith(caches.match(key,{cacheName:store}).then(saved=>saved||fetch(r)).catch(()=>fetch(r)))
 }
})
