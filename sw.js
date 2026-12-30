// 只在游戏已经可操作后注册。缓存仅收录当前游戏所需的页面、图标、安装封面和窗景。
const version="0d05725e23ad"
const files=[["play44.html",25665571],["sunny.svg",423],["window-c1181e259e34.png",2923559],["sunny-180.png",3715],["sunny-192.png",3829],["sunny-512.png",16638],["ipad44.html",3646],["portal44.png",438620],["sunny44.webmanifest",405]]
const root=self.registration.scope
const prefix='sunny-home-'+root+'-'
const name=prefix+version
const url=p=>new URL(p,root).href
const start=url('play44.html')
const paths=new Set(files.map(([path])=>url(path)))
const entries=new Set(['./','index.html','v42.html','v42','start.html','start','play44.html','play44'].map(url))
async function install(){
 const cache=await caches.open(name)
 for(const [path,size] of files){
  const key=url(path)
  const main=key===start
  // 首次打开时尽量复用浏览器刚收到的完整页面，网址改写后也要能保存。
  let response=await fetch(main&&self.location.host.endsWith('.chatgpt.site')?url('play44'):key,{cache:main?'force-cache':'default'})
  if(!response.ok||new URL(response.url).origin!==self.location.origin)throw Error('资源不可用')
  if(main){
   // 用二进制保存整页，只解码首尾，避免在游戏运行时再展开一整份大字符串。
   const valid=data=>data.byteLength===size&&new TextDecoder().decode(data.slice(0,512)).includes('name="sunny-build" content="'+version+'"')&&
    new TextDecoder().decode(data.slice(-32)).endsWith('<!--sunny-end-->')
   let data=await response.arrayBuffer()
   if(!valid(data)){
    response=await fetch(key,{cache:'reload'})
    data=await response.arrayBuffer()
    if(!response.ok||!valid(data))throw Error('页面未完整更新')
   }
   response=new Response(data,{headers:{'Content-Type':'text/html;charset=utf-8'}})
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
 const install=req.mode==='navigate'&&[url('ipad44.html'),url('ipad44')].includes(dest.origin+dest.pathname)
 const key=page?start:install?url('ipad44.html'):req.url
 if(!paths.has(key))return
 event.respondWith((async()=>{
  try{
   const saved=await caches.match(key,{cacheName:name})
   if(saved)return saved
  }catch{}
  return fetch(req)
 })())
})
