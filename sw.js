// 只拦截小屋入口与图标，星轨相逢的两个目录独立更新。
const home=self.registration.scope,store='sunny-parts:'+home
const entries=new Set(['','index.html','start','start.html','v42','v42.html','play44','play44.html'])
const resources=new Set(['sunny.svg','sunny-180.png','sunny-192.png','sunny-512.png','sunny44.webmanifest','sunny.webmanifest','portal44.png','ipad44.html'])
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url),p=u.origin+u.pathname
 if(r.method!=='GET'||!p.startsWith(home))return
 let path=p.slice(home.length)
 if(path==='ipad44')path='ipad44.html'
 const game=r.mode==='navigate'&&entries.has(path)
 if(!game&&!resources.has(path))return
 event.respondWith((async()=>{
  const dest=home+(game?'play44.html':path)
  const saved=await caches.match(dest,{cacheName:store}).catch(()=>null)||await caches.match(dest).catch(()=>null)
  if(!saved)return fetch(r)
  if(u.searchParams.has('saved')||!game&&path!=='ipad44.html')return saved
  const live=fetch(dest,{cache:'no-cache'}).then(async res=>{
   if(!res.ok)return saved
   if(!game)return res
   const html=await res.text()
   if(!html.includes('name="sunny-build"')||!html.endsWith('<!--sunny-end-->'))return saved
   return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8'}})
  }).catch(()=>saved)
  return Promise.race([live,new Promise(resolve=>setTimeout(()=>resolve(saved),2500))])
 })())
})
