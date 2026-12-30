// This worker serves only the game files listed by the builder.
const version="f04c96bf8ded"
const files=[["./",172178],["play-6d4a5da63f69.js",1194298],["sunny.svg",423],["window-c1181e259e34.png",2923559],["cat-871d9ee15b82.bin",4194304],["cat-35fd9092dbfb.bin",4194304],["cat-346c4632ecae.bin",4194304],["cat-fc03b8d342e0.bin",4194304],["cat-d5248c877adb.bin",4194304],["cat-ed03c7997beb.bin",4194304],["cat-347180f6a5d6.bin",2612431],["sunny-180.png",3715],["sunny-192.png",3829],["sunny-512.png",16638],["sunny.webmanifest",391]]
const prefix='sunny-home-'+self.registration.scope+'-'
const name=prefix+version
const root=self.registration.scope
const url=path=>new URL(path,root).href
const paths=new Set(files.map(([path])=>url(path)))
async function install(){
 const cache=await caches.open(name)
 let count=0,total=files.reduce((sum,[,size])=>sum+size,0)
 const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 await Promise.all(files.map(async ([path,size])=>{
  const key=url(path)
  // Content-addressed assets can be reused after a retry or a shell update.
  const reusable=/^(?:cat|window|play)-[a-f0-9]+\./.test(path)
  let result=reusable&&await caches.match(key)
  if(!result)result=await fetch(key,{cache:'no-cache',credentials:'same-origin'})
  if(!result.ok||result.redirected)throw new Error('Missing game asset')
  if(path==='./'){
   if(!(await result.clone().text()).includes('data-build="'+version+'"'))throw new Error('Game version changed')
  }else if((await result.clone().blob()).size!==size)throw new Error('Incomplete game asset')
  await cache.put(key,result)
  count+=size
  for(const page of pages)page.postMessage({type:'sunny-progress',version,percent:Math.floor(100*count/total)})
 }))
 await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(install()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(const previous of await caches.keys())if(previous.startsWith(prefix)&&previous!==name)await caches.delete(previous)
})()))
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET')return
 const dest=new URL(request.url)
 if(dest.origin!==self.location.origin)return
 const key=request.mode==='navigate'&&['./','index.html','v42.html','v42'].some(path=>url(path)===dest.origin+dest.pathname)?root:request.url
 if(!paths.has(key))return
 event.respondWith((async()=>{
  const cache=await caches.open(name)
  const saved=await cache.match(key)
  if(saved)return saved
  const result=await fetch(request)
  if(result.ok&&!result.redirected&&key!==root)await cache.put(key,result.clone()).catch(()=>{})
  return result
 })())
})
