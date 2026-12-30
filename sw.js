// 只在游戏已经可操作后注册。缓存仅收录当前游戏所需的页面、图标和窗景。
const version="25126c5fc02d"
const files=[["start.html",15952499],["sunny.svg",423],["window-c1181e259e34.png",2923559],["sunny-180.png",3715],["sunny-192.png",3829],["sunny-512.png",16638],["sunny.webmanifest",401]]
const root=self.registration.scope
const prefix='sunny-home-'+root+'-'
const name=prefix+version
const url=p=>new URL(p,root).href
const start=url('start.html')
const paths=new Set(files.map(([path])=>url(path)))
const entries=new Set(['./','index.html','v42.html','v42','start.html','start'].map(url))
async function install(){
 const cache=await caches.open(name)
 for(const [path,size] of files){
  const key=url(path)
  const main=key===start
  // 首次打开时尽量复用浏览器刚收到的完整页面，网址改写后也要能保存。
  let response=await fetch(main&&self.location.host.endsWith('.chatgpt.site')?url('start'):key,{cache:main?'force-cache':'default'})
  if(!response.ok||new URL(response.url).origin!==self.location.origin)throw Error('资源不可用')
  if(main){
   let html=await response.text()
   if(!html.includes('data-build="'+version+'"')||!html.endsWith('<!--sunny-end-->')){
    response=await fetch(key,{cache:'reload'})
    html=await response.text()
    if(!response.ok||!html.includes('data-build="'+version+'"')||!html.endsWith('<!--sunny-end-->'))throw Error('页面未完整更新')
   }
   response=new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8'}})
  }else if((await response.clone().blob()).size!==size)throw Error('文件不完整')
  await cache.put(key,response)
 }
 await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(install()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(const previous of await caches.keys())if(previous.startsWith(prefix)&&previous!==name)await caches.delete(previous)
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,dest=new URL(req.url)
 if(req.method!=='GET'||dest.origin!==self.location.origin)return
 const page=req.mode==='navigate'&&entries.has(dest.origin+dest.pathname)
 const key=page?start:req.url
 if(!paths.has(key))return
 event.respondWith((async()=>{
  try{
   const saved=await caches.match(key,{cacheName:name})
   if(saved)return saved
  }catch{}
  return fetch(req)
 })())
})
